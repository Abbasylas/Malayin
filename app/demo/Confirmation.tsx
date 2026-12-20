"use client";
/**
 * Order confirmation: bilingual receipt header, a short illustrated parcel animation, then the
 * publisher's circular mark with a separate drawn check beside it. The mark image is never altered.
 * Motion is CSS transforms, opacity and SVG strokes only and is skipped under prefers-reduced-motion.
 */
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { books } from "../data";
import type { Order } from "./domain";
import { digits, orderRef } from "./format";
import { invoice } from "./invoice";
import { demoNote } from "./Tracking";
import s from "./Confirmation.module.css";

const query = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (notify) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", notify);
      return () => m.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches,
    () => true,
  );
}

const tr = (en: boolean, a: string, b: string) => (en ? b : a);
const HOLD = 350;
const READY_CAP = 3000;
const ParcelScene = dynamic(() => import("./ParcelScene"), { ssr: false });

function canRender() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** Cover images of the ordered books, bottom of the stack first; catalogue-only artwork, never invented. */
function coversOf(order: Order) {
  const out: (string | null)[] = [];
  for (const line of order.lines)
    for (let i = 0; i < line.quantity && out.length < 5; i++) {
      const b = books[line.id];
      out.push(b?.image ? "/" + b.image + (b.image.endsWith(".webp") ? "" : ".webp") : null);
    }
  return out.length ? out : [null];
}

export function Confirmation({ en, order }: { en: boolean; order: Order }) {
  const reduced = useReducedMotion();
  const head = useRef<HTMLHeadingElement>(null);
  const section = useRef<HTMLElement>(null);
  const [phase, setPhase] = useState<"parcel" | "done">("parcel");
  const [announce, setAnnounce] = useState("");
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const ref = digits(orderRef(order.id), en);
  const covers = useMemo(() => coversOf(order), [order]);
  const playing = !reduced && live && phase === "parcel";
  const state = playing ? "parcel" : "done";
  const finish = useCallback(() => setPhase("done"), []);
  useEffect(() => {
    head.current?.focus({ preventScroll: true });
    // Scroll the whole receipt (stage included) below the header, not just the heading.
    section.current?.scrollIntoView({
      block: "start",
      behavior: "auto",
    });
    setAnnounce(
      tr(
        en,
        `تم تأكيد الطلب التجريبي. رقم الطلب ${ref}. الدفع نقداً عند الاستلام، ولا يوجد دفع حقيقي.`,
        `Demo order confirmed. Order reference ${ref}. Cash on delivery; no real payment.`,
      ),
    );
    // Announce once per confirmation.
  }, []);
  // The live 3D wrap needs WebGL and motion; anything else shows the finished parcel straight away.
  useEffect(() => {
    if (reduced || !canRender()) {
      setPhase("done");
      return;
    }
    setLive(true);
    const cap = setTimeout(() => setPhase((p) => (p === "parcel" && !readyRef.current ? "done" : p)), READY_CAP);
    return () => clearTimeout(cap);
  }, [reduced]);
  const readyRef = useRef(false);
  useEffect(() => {
    if (!playing) return;
    const skip = () => finish();
    document.addEventListener("keydown", skip, true);
    return () => document.removeEventListener("keydown", skip, true);
  }, [playing, finish]);
  const base = `/${en ? "en" : "ar"}`;
  return (
    <section ref={section} className={s.confirm} data-testid="confirmation" data-phase={state}>
      <p className={s.live} role="status" aria-live="polite">
        {announce}
      </p>
      {playing && (
        <div
          className={s.screen}
          data-testid="parcel"
          data-animated=""
          aria-hidden="true"
          onPointerDown={finish}
        >
          {/* While the 3D scene is being prepared the publisher's mark rests quietly, so a short wait never looks broken. */}
          <img className={s.wait} data-ready={ready || undefined} src="/logo.jpg.webp" alt="" width={96} height={96} />
          <div className={s.scene} data-ready={ready || undefined}>
            <ParcelScene
              covers={covers}
              onReady={() => {
                readyRef.current = true;
                setReady(true);
              }}
              onDone={() => setTimeout(finish, HOLD)}
            />
          </div>
          <button type="button" className={s.skip} onClick={finish} aria-label={tr(en, "تخطي الحركة", "Skip the animation")}>
            {tr(en, "تخطي", "Skip")}
          </button>
        </div>
      )}
      <div className={s.stage} aria-hidden="true" data-testid="confirm-stage">
        <img className={s.still} src="/parcel.webp" alt="" width={220} height={187} />
        <div className={s.mark} data-testid="mark">
          {/* The publisher's mark is shown unchanged; the check is a separate overlay. */}
          <img src="/logo.jpg.webp" alt="" width={64} height={64} />
          <svg className={s.check} viewBox="0 0 40 40" data-testid="check">
            <circle cx="20" cy="20" r="18" className={s.checkDisc} />
            <path d="M11 21l6 6 12-14" className={s.checkMark} pathLength={1} />
          </svg>
        </div>
      </div>
      <h1 ref={head} tabIndex={-1}>
        {tr(en, "تم تأكيد الطلب التجريبي", "Demo order confirmed")}
      </h1>
      <p>
        {tr(en, "رقم الطلب", "Order reference")}{" "}
        <bdi dir="ltr">
          <strong data-testid="confirm-ref">{ref}</strong>
        </bdi>
      </p>
      <p className={s.cod} data-testid="confirm-cod">
        {tr(
          en,
          "الدفع نقداً عند الاستلام · لم يُحصَّل أي مبلغ بعد",
          "Cash on delivery · nothing has been collected yet",
        )}
      </p>
      <p className={s.note}>{demoNote[+en]}</p>
      <div className={s.actions}>
        <a href={`${base}/account?order=${orderRef(order.id)}`} data-testid="track-link">
          {tr(en, "تتبع الطلب", "Track order")}
        </a>
        <button type="button" onClick={() => void invoice(order, en)}>
          {tr(en, "تحميل الفاتورة PDF", "Download PDF")}
        </button>
      </div>
    </section>
  );
}
