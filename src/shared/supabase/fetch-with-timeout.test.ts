import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchWithTimeout } from './fetch-with-timeout';

/** Un fetch que nunca responde, salvo que lo cancelen. */
function hangingFetch() {
  return vi.fn(
    (_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal!.reason));
      }),
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe('fetchWithTimeout', () => {
  it('una respuesta que nunca llega falla pasado el tiempo máximo', async () => {
    vi.useFakeTimers();
    const base = hangingFetch();
    const request = fetchWithTimeout(10_000, () => base)('https://ejemplo.cr/rest');
    const outcome = expect(request).rejects.toMatchObject({ name: 'TimeoutError' });
    await vi.advanceTimersByTimeAsync(9_999);
    expect(base).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await outcome;
  });

  it('una respuesta a tiempo pasa igual', async () => {
    const response = new Response('[]', { status: 200 });
    const base = vi.fn(() => Promise.resolve(response));
    await expect(fetchWithTimeout(10_000, () => base)('https://ejemplo.cr/rest')).resolves.toBe(
      response,
    );
  });

  it('respeta la cancelación de quien llama', async () => {
    const base = hangingFetch();
    const caller = new AbortController();
    const request = fetchWithTimeout(10_000, () => base)('https://ejemplo.cr/rest', {
      signal: caller.signal,
    });
    caller.abort(new DOMException('cancelada', 'AbortError'));
    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('conserva el método, las cabeceras y el cuerpo del pedido', async () => {
    const base = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) =>
      Promise.resolve(new Response('{}')),
    );
    await fetchWithTimeout(10_000, () => base)('https://ejemplo.cr/rpc', {
      method: 'POST',
      headers: { apikey: 'clave' },
      body: '{"q":"casco"}',
    });
    const init = base.mock.calls[0]![1]!;
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ apikey: 'clave' });
    expect(init.body).toBe('{"q":"casco"}');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });
});
