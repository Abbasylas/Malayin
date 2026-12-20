/** Pure validation helpers for the administration slice (no React, no storage). */
import type { Pair } from "../data";

/** Local artwork the administrator may choose from. Only files that exist in /public. */
export const LOCAL_ART = ["/beirut.webp", "/harbour.webp", "/logo.jpg.webp"] as const;
export const MEDIA_KEYS = ["hero", "intro", "login"] as const;
export type MediaKey = (typeof MEDIA_KEYS)[number];
export const validMedia = (value: unknown) =>
  typeof value === "string" &&
  value.length <= 100 &&
  ((LOCAL_ART as readonly string[]).includes(value) ||
    /^idb:[a-f0-9]{24}$/.test(value));

/** Featured volumes that can open the hero (source IDs 0-7). */
export const OPENING_IDS = [0, 1, 2, 3, 4, 5, 6, 7];
export type HeroCopy = { title?: Pair; caption?: Pair; meta?: Pair };
export type HeroMap = Record<string, HeroCopy>;
const HERO_MAX = { title: 200, caption: 600, meta: 200 } as const;
const pairOk = (v: unknown, max: number) =>
  Array.isArray(v) &&
  v.length === 2 &&
  v.every((x) => typeof x === "string" && x.length <= max);

export function validHero(map: unknown): boolean {
  if (map === undefined) return true;
  if (!map || typeof map !== "object" || Array.isArray(map)) return false;
  return Object.entries(map as HeroMap).every(
    ([id, copy]) =>
      OPENING_IDS.includes(+id) &&
      String(+id) === id &&
      !!copy &&
      typeof copy === "object" &&
      Object.entries(copy).every(
        ([k, v]) =>
          k in HERO_MAX && pairOk(v, HERO_MAX[k as keyof typeof HERO_MAX]),
      ),
  );
}
/** Drop empty overrides so "reset" really removes them. */
export function cleanHero(map: HeroMap | undefined): HeroMap | undefined {
  if (!map) return undefined;
  const out: HeroMap = {};
  for (const [id, copy] of Object.entries(map)) {
    const kept: HeroCopy = {};
    for (const k of ["title", "caption", "meta"] as const) {
      const v = copy[k];
      if (v && v.some((x) => x.trim())) kept[k] = [v[0], v[1]];
    }
    if (Object.keys(kept).length) out[id] = kept;
  }
  return out;
}

/**
 * Deterministic fictional stock for the source catalogue: most titles hold 3-19 copies, a few
 * (never the eight featured volumes) are nearly out, and some are sold out.
 */
export function sampleStock(i: number) {
  if (i > 8 && i % 19 === 0) return 0;
  if (i > 8 && i % 23 === 0) return 1;
  if (i > 8 && i % 29 === 0) return 2;
  return 3 + (i % 17);
}
export const LOW_STOCK = 3;
/** Demo books are fictional additions; their IDs start after the last source ID. */
export const demoCode = /^DEMO-[A-Za-z0-9-]{1,40}$/;
