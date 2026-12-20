"use client";
import type { Pair } from "../data";
import { resolveContent } from "./contentRegistry";
import { useDemo } from "./store";
export * from "./contentRegistry";

/** Effective [Arabic, English] text for one registry key; edits made in the admin show at once. */
export function useContent(key: string, fallback: Pair): Pair {
  return resolveContent(useDemo().content, key, fallback);
}
/** Resolver for loops and many keys on one page: `const c = useCopy(); c(key, fallback)[l]`. */
export function useCopy(): (key: string, fallback: Pair) => Pair {
  const { content } = useDemo();
  return (key, fallback) => resolveContent(content, key, fallback);
}
