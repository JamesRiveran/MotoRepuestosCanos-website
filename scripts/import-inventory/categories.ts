/**
 * Árbol de categorías de la base (secciones → categorías → subcategorías), copiado de Supabase el
 * 5 de diciembre de 2026. Solo sirve para nombrar las categorías en el reporte; la carga real
 * comprueba contra la base que cada slug exista antes de escribir.
 */
type Node = readonly [name: string, slug: string, children?: readonly Node[]];

const TREE: readonly Node[] = [
  [
    'Motor',
    'motor',
    [
      ['Carburación y combustible', 'motor--carburacion-y-combustible'],
      ['Cigüeñal y bielas', 'motor--ciguenal-y-bielas'],
      [
        'Transmisión',
        'transmision',
        [
          ['Cadenas', 'transmision--cadenas'],
          ['Caja de cambios', 'transmision--caja-de-cambios'],
          ['Clutch', 'transmision--clutch'],
          ['Piñones y kits de arrastre', 'transmision--pinones-y-kits-de-arrastre'],
        ],
      ],
      ['Cilindros, pistones y anillos', 'motor--cilindros-pistones-y-anillos'],
      ['Culata y distribución', 'motor--culata-y-distribucion'],
      ['Empaques y retenedores', 'motor--empaques-y-retenedores'],
      ['Filtros', 'motor--filtros'],
      ['Lubricación y enfriamiento', 'motor--lubricacion-y-enfriamiento'],
      ['Sistema de arranque', 'motor--sistema-de-arranque'],
      ['Escape', 'escape'],
      ['Lubricantes y químicos', 'lubricantes-y-quimicos'],
    ],
  ],
  [
    'Eléctrico',
    'electrico',
    [
      ['Baterías', 'sistema-electrico--baterias'],
      ['Cableado y fusibles', 'sistema-electrico--cableado-y-fusibles'],
      ['Carga (estator y regulador)', 'sistema-electrico--carga-estator-y-regulador'],
      ['Encendido', 'sistema-electrico--encendido'],
      ['Iluminación', 'sistema-electrico--iluminacion'],
      ['Instrumentos', 'sistema-electrico--instrumentos'],
      ['Interruptores, llavines y pitos', 'sistema-electrico--interruptores-llavines-y-pitos'],
    ],
  ],
  [
    'Chasis',
    'chasis',
    [
      [
        'Frenos',
        'frenos',
        [
          ['Calipers, bombas y mandos', 'frenos--calipers-bombas-y-mandos'],
          ['Discos de freno', 'frenos--discos-de-freno'],
          ['Pastillas y zapatas', 'frenos--pastillas-y-zapatas'],
        ],
      ],
      [
        'Llantas y ruedas',
        'llantas-y-ruedas',
        [
          ['Aros y radios', 'llantas-y-ruedas--aros-y-radios'],
          ['Bocinas y ejes', 'llantas-y-ruedas--bocinas-y-ejes'],
          ['Llantas', 'llantas-y-ruedas--llantas'],
          ['Neumáticos (tubos)', 'llantas-y-ruedas--neumaticos-tubos'],
        ],
      ],
      [
        'Suspensión y dirección',
        'suspension-y-direccion',
        [
          ['Dirección', 'suspension-y-direccion--direccion'],
          ['Rodamientos', 'suspension-y-direccion--rodamientos'],
          ['Suspensión', 'suspension-y-direccion--suspension'],
        ],
      ],
      [
        'Controles y manubrio',
        'controles-y-manubrio',
        [
          ['Cables', 'controles-y-manubrio--cables'],
          ['Espejos', 'controles-y-manubrio--espejos'],
          ['Manillas', 'controles-y-manubrio--manillas'],
          ['Manubrios', 'controles-y-manubrio--manubrios'],
          ['Pedales de cambio', 'controles-y-manubrio--pedales-de-cambio'],
          ['Puños y acelerador', 'controles-y-manubrio--punos-y-acelerador'],
        ],
      ],
      [
        'Carrocería y plásticos',
        'carroceria-y-plasticos',
        [
          ['Asientos', 'carroceria-y-plasticos--asientos'],
          ['Descansapiés y patillas', 'carroceria-y-plasticos--descansapies-y-patillas'],
          [
            'Fibras, guardabarros y caretas',
            'carroceria-y-plasticos--fibras-guardabarros-y-caretas',
          ],
          ['Parrillas y maleteros', 'carroceria-y-plasticos--parrillas-y-maleteros'],
          ['Tanques', 'carroceria-y-plasticos--tanques'],
        ],
      ],
      ['Tornillería', 'tornilleria'],
    ],
  ],
  [
    'Cascos',
    'cascos',
    [
      ['Cross', 'cascos--cross'],
      ['Pisteros', 'cascos--pisteros'],
      ['Modulares', 'cascos--modulares'],
      ['Abiertos', 'cascos--abiertos'],
      ['Niños y juveniles', 'cascos--ninos'],
      ['Visores y accesorios para casco', 'cascos--visores-y-accesorios'],
    ],
  ],
  [
    'Equipo del motociclista',
    'equipo-del-motociclista',
    [
      ['Bolsos y mochilas', 'equipo-del-motociclista--bolsos-y-mochilas'],
      ['Botas', 'equipo-del-motociclista--botas'],
      ['Chaquetas y ropa', 'equipo-del-motociclista--chaquetas-y-ropa'],
      ['Guantes', 'equipo-del-motociclista--guantes'],
      ['Protecciones y complementos', 'equipo-del-motociclista--protecciones-y-complementos'],
      ['Ropa para lluvia', 'equipo-del-motociclista--ropa-para-lluvia'],
    ],
  ],
  ['Accesorios', 'accesorios'],
  ['Herramientas', 'herramientas'],
  ['Otros repuestos', 'otros-repuestos'],
];

/** Ruta de nombres de cada slug, de la sección hacia abajo: «Chasis › Frenos › Discos de freno». */
export const CATEGORY_PATHS: ReadonlyMap<string, readonly string[]> = (() => {
  const paths = new Map<string, readonly string[]>();
  const walk = (nodes: readonly Node[], parents: readonly string[]) => {
    for (const [name, slug, children] of nodes) {
      const path = [...parents, name];
      paths.set(slug, path);
      if (children) walk(children, path);
    }
  };
  walk(TREE, []);
  return paths;
})();

export function categoryPath(slug: string): readonly string[] {
  const path = CATEGORY_PATHS.get(slug);
  if (!path) throw new Error(`Categoría desconocida: ${slug}`);
  return path;
}
