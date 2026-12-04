import type { SurfacePage } from "@reinss/core";

interface Entry {
  page: SurfacePage;
  at: number;
}

const cache = new Map<string, Entry>();
const LIMIT = 16;

export function readSurfaceCache(key: string): SurfacePage | null {
  return cache.get(key)?.page ?? null;
}

export function isSurfaceCacheFresh(key: string, maxAgeMs = 10_000): boolean {
  const entry = cache.get(key);
  return Boolean(entry && Date.now() - entry.at < maxAgeMs);
}

export function writeSurfaceCache(key: string, page: SurfacePage): void {
  if (cache.size >= LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { page, at: Date.now() });
}

export function clearSurfaceCache(): void {
  cache.clear();
}
