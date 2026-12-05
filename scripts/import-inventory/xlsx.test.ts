// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { columnIndex, decodeXml, parseSheet, readFirstSheet, unzip } from './xlsx.ts';
import { buildXlsx, columnLetter } from './xlsx-writer.ts';

const dir = mkdtempSync(join(tmpdir(), 'canos-xlsx-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('xlsx', () => {
  it('convierte columnas entre letras e índices', () => {
    expect(columnIndex('A1')).toBe(0);
    expect(columnIndex('AB12')).toBe(27);
    expect(columnLetter(0)).toBe('A');
    expect(columnLetter(27)).toBe('AB');
  });

  it('decodifica entidades XML', () => {
    expect(decodeXml('a &amp; b &lt;c&gt; &#241; &#xF1;')).toBe('a & b <c> ñ ñ');
  });

  it('lee cadenas compartidas, números y celdas vacías intermedias', () => {
    const xml =
      '<sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1"><v>12.5</v></c></row>' +
      '<row r="2"><c r="B2" t="inlineStr"><is><t>Hola</t></is></c></row><row r="3"/></sheetData>';
    expect(parseSheet(xml, ['SKU'])).toEqual([['SKU', null, 12.5], [null, 'Hola'], []]);
  });

  it('lo que escribe el reporte se vuelve a leer igual (primera hoja)', () => {
    const file = join(dir, 'reporte.xlsx');
    const book = buildXlsx([
      {
        name: 'Resumen',
        columns: [
          { header: 'Dato', width: 20 },
          { header: 'Valor', width: 10, format: 'colones' },
        ],
        rows: [
          ['Ñandú & «comillas» <x>', 17975],
          ['Vacío', null],
        ],
      },
      { name: 'Otra', columns: [{ header: 'A', width: 5 }], rows: [] },
    ]);
    writeFileSync(file, book);
    expect(readFirstSheet(file)).toEqual([
      ['Dato', 'Valor'],
      ['Ñandú & «comillas» <x>', 17975],
      ['Vacío'],
    ]);
    expect([...unzip(book).keys()]).toContain('xl/worksheets/sheet2.xml');
  });
});
