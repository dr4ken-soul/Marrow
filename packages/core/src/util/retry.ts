export interface RetryOptions {
  /** Number of extra attempts after the first one. */
  retries?: number;
  /** Delay between attempts in milliseconds. */
  delayMs?: number;
  /** Called before every attempt with the 1-based attempt number. */
  onAttempt?: (attempt: number) => void;
}

/**
 * Runs an operation and retries it when it throws.
 *
 * The last error is rethrown once the retry budget is exhausted, so a failure
 * is never swallowed. The attempt observer lets the compile job record how
 * many attempts a run took.
 */
export async function withRetries<T>(
  operation: (attempt: number) => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const retries = Math.max(0, options.retries ?? 0);
  const delayMs = options.delayMs ?? 0;
  let lastError: unknown;

  for (let attempt = 1; attempt <= retries + 1; attempt += 1) {
    options.onAttempt?.(attempt);
    try {
      return await operation(attempt);
    } catch (error) {
      lastError = error;
      if (attempt <= retries && delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}
