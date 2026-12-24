// Closes the window of the contact form after `wait` milliseconds, or never when it is null. Gives
// what stops it: a form that goes away with its window takes its timer along, and cannot close the
// next one.
export function closeAfter(wait: number | null, close: () => void): (() => void) | undefined {
  if (wait === null) {
    return undefined;
  }
  const timer = setTimeout(close, wait);
  return () => clearTimeout(timer);
}
