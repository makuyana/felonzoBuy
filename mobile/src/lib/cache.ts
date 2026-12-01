type Entry = { at: number; data: unknown };

const memory = new Map<string, Entry>();

export function readCache<T>(key: string): T | null {
  const hit = memory.get(key);
  return hit ? (hit.data as T) : null;
}

export function writeCache<T>(key: string, data: T) {
  memory.set(key, { at: Date.now(), data });
}

export function isFresh(key: string, ttlMs: number) {
  const hit = memory.get(key);
  return Boolean(hit && Date.now() - hit.at < ttlMs);
}
