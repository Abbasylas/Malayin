"use client";
/**
 * Order confirmation: bilingual receipt header, a short illustrated parcel animation, then the
 * publisher's circular mark with a separate drawn check beside it. The mark image is never altered.
 * Motion is CSS transforms, opacity and SVG strokes only and is skipped under prefers-reduced-motion.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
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
const DURATION = 2400;

export function Confirmation({ en, order }: { en: boolean; order: Order }) {
  const reduced = useReducedMotion();
  const head = useRef<HTMLHeadingElement>(null);
  const [phase, setPhase] = useState<"parcel" | "done">("parcel");
  const [announce, setAnnounce] = useState("");
  const ref = digits(orderRef(order.id), en);
  const state = reduced ? "done" : phase;
  useEffect(() => {
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({
      block: "start",
      behavior: reduced ? "auto" : "smooth",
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
  useEffect(() => {
    if (reduced) return;
    const id = setTimeout(() => setPhase("done"), DURATION);
    return () => clearTimeout(id);
  }, [reduced]);
  const base = `/${en ? "en" : "ar"}`;
  return (
    <section className={s.confirm} data-testid="confirmation" data-phase={state}>
      <p className={s.live} role="status" aria-live="polite">
        {announce}
      </p>
      <div className={s.stage} aria-hidden="true" data-testid="confirm-stage">
        {!reduced && (
          <svg
            className={s.parcel}
            viewBox="0 0 160 130"
            data-testid="parcel"
            data-animated=""
          >
            <g className={s.books}>
              <rect x="40" y="38" width="22" height="46" rx="2" className={s.bookA} />
              <rect x="64" y="30" width="20" height="54" rx="2" className={s.bookB} />
              <rect x="86" y="42" width="30" height="42" rx="2" className={s.bookC} />
            </g>
            <rect x="26" y="70" width="108" height="48" rx="3" className={s.box} />
            <g className={s.lid}>
              <rect x="22" y="56" width="116" height="20" rx="3" className={s.lidShape} />
            </g>
            <path d="M80 56V118" className={s.band} pathLength={1} />
            <path d="M26 94H134" className={s.band2} pathLength={1} />
            <g className={s.bow}>
              <path d="M80 56C66 40 56 52 80 56C104 52 94 40 80 56Z" className={s.bowShape} />
            </g>
          </svg>
        )}
        <div className={s.mark} data-testid="mark">
          {/* The publisher's mark is shown unchanged; the check is a separate overlay. */}
          <img src="/logo.jpg.webp" alt="" width={84} height={84} />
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
