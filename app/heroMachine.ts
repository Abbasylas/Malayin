/**
 * Hero transition machine. One committed state (book + spread), at most one active
 * transition, and one replaceable pending request. Title, URL, detail link and pager
 * read the committed state, so they only change when a transition completes.
 */
export type HeroAction =
  | { type: "next"; step: number }
  | { type: "open" }
  | { type: "close" };

export type HeroTransition = {
  kind: "switch" | "open" | "close";
  /** Increments for every started transition so stale timers can be ignored. */
  version: number;
  to: { pos: number; open: boolean };
};

export type HeroState = {
  pos: number;
  open: boolean;
  count: number;
  version: number;
  active: HeroTransition | null;
  pending: HeroAction | null;
};

export const initialHero = (pos: number, open: boolean, count: number): HeroState => ({
  pos,
  open,
  count,
  version: 0,
  active: null,
  pending: null,
});

const wrap = (n: number, count: number) => ((n % count) + count) % count;

/** Resolve a request against the committed state; null when it would change nothing. */
function plan(s: HeroState, a: HeroAction): HeroTransition["to"] & { kind: HeroTransition["kind"] } | null {
  if (a.type === "next") {
    if (!a.step) return null;
    return { kind: "switch", pos: wrap(s.pos + a.step, s.count), open: s.open };
  }
  if (a.type === "open") return s.open ? null : { kind: "open", pos: s.pos, open: true };
  return s.open ? { kind: "close", pos: s.pos, open: false } : null;
}

function begin(s: HeroState, a: HeroAction, instant: boolean): HeroState {
  const p = plan(s, a);
  if (!p) return { ...s, pending: null };
  if (instant) return { ...s, pos: p.pos, open: p.open, active: null, pending: null };
  const version = s.version + 1;
  return {
    ...s,
    version,
    pending: null,
    active: { kind: p.kind, version, to: { pos: p.pos, open: p.open } },
  };
}

export type HeroEvent =
  | { type: "request"; action: HeroAction; instant?: boolean }
  | { type: "settle"; version: number }
  /** External source of truth (URL, locale remount) replaced the committed book. */
  | { type: "reset"; pos: number; open: boolean };

export function heroReducer(s: HeroState, e: HeroEvent): HeroState {
  if (e.type === "reset") return { ...s, pos: e.pos, open: e.open, active: null, pending: null, version: s.version + 1 };
  if (e.type === "request") {
    if (s.active) return { ...s, pending: e.action };
    return begin(s, e.action, !!e.instant);
  }
  if (!s.active || s.active.version !== e.version) return s;
  const done: HeroState = { ...s, pos: s.active.to.pos, open: s.active.to.open, active: null };
  if (!s.pending) return done;
  return begin(done, s.pending, false);
}

/** Spread state the 3D book should show: the target while a turn is under way. */
export const visualOpen = (s: HeroState) => s.active?.to.open ?? s.open;
