/**
 * Tiempo máximo de cada pedido a Supabase (AV3, 24-dic). Sin él, una respuesta que nunca llega
 * (la señal se cae a mitad del pedido) dejaba el skeleton de la zona para siempre: el navegador
 * puede esperar minutos. Pasado este tiempo el pedido falla, TanStack lo reintenta una vez y la zona
 * termina en su error con «Reintentar» (peor caso: ~21 s).
 *
 * Más que el límite de la base para el visitante (3 s) y para el panel (8 s): nunca corta una
 * consulta que la base iba a terminar. Este archivo lo importa vite.config.ts: sin importaciones.
 */
export const REQUEST_TIMEOUT_MS = 10_000;
