import type { ZodType } from 'zod';
import type { StateStorage } from 'zustand/middleware';

/**
 * Creates a safe localStorage wrapper validated against a Zod schema on read.
 * Corrupted or incompatible payloads are discarded gracefully instead of crashing hydration.
 */
export function createValidatedStorage<T>(schema: ZodType<T>): StateStorage {
  return {
    getItem(name: string): string | null {
      try {
        const raw = window.localStorage.getItem(name);
        if (!raw) return null;
        const parsed: unknown = JSON.parse(raw);
        if (
          typeof parsed === 'object' &&
          parsed !== null &&
          'state' in parsed
        ) {
          const result = schema.safeParse((parsed as { state: unknown }).state);
          if (!result.success) {
            window.localStorage.removeItem(name);
            return null;
          }
          return JSON.stringify({
            ...(parsed as Record<string, unknown>),
            state: result.data,
          });
        }
        return null;
      } catch {
        return null;
      }
    },
    setItem(name: string, value: string): void {
      try {
        window.localStorage.setItem(name, value);
      } catch {
        // Ignore quota or private-browsing storage errors
      }
    },
    removeItem(name: string): void {
      try {
        window.localStorage.removeItem(name);
      } catch {
        // Ignore storage errors
      }
    },
  };
}
