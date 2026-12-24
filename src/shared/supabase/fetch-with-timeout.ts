/**
 * `fetch` con tiempo máximo para el cliente de Supabase (AV3): pasado `timeoutMs`, el pedido se
 * cancela y falla con un `TimeoutError`. Respeta la señal de quien llama (una consulta cancelada se
 * cancela igual). `baseFetch` se lee en cada pedido, así las pruebas pueden simular `fetch`.
 */
export function fetchWithTimeout(
  timeoutMs: number,
  baseFetch: () => typeof fetch = () => globalThis.fetch,
): typeof fetch {
  return async (input, init) => {
    const controller = new AbortController();
    const outer = init?.signal;
    const abortFromOuter = () => controller.abort(outer?.reason);
    if (outer?.aborted) abortFromOuter();
    else outer?.addEventListener('abort', abortFromOuter, { once: true });
    const timer = setTimeout(() => {
      controller.abort(new DOMException('El pedido tardó demasiado', 'TimeoutError'));
    }, timeoutMs);
    try {
      return await baseFetch()(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
      outer?.removeEventListener('abort', abortFromOuter);
    }
  };
}
