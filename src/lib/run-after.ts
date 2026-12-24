// Runs something after a while, unless its signal is aborted, before or meanwhile. For what a
// window leaves pending, which must not act once that window is closed.
export function runAfter(delay: number, callback: () => void, signal?: AbortSignal): void {
  if (signal?.aborted) {
    return;
  }
  const timer = setTimeout(callback, delay);
  signal?.addEventListener('abort', () => clearTimeout(timer), { once: true });
}
