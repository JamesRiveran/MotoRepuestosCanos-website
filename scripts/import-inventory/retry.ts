/** Reintenta una operación de red con espera creciente; al agotar los intentos, lanza el último error. */
export async function withRetries<T>(
  label: string,
  operation: () => Promise<T>,
  delaysMs: readonly number[] = [1000, 3000, 9000],
  wait: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      const delay = delaysMs[attempt];
      if (delay === undefined) throw error;
      console.warn(
        `  ${label}: falló (${(error as Error).message}); reintento en ${delay / 1000} s`,
      );
      await wait(delay);
    }
  }
}

/** Divide una lista en lotes. */
export function chunks<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
