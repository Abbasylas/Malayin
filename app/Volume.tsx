"use client";

import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { books } from "./data";

const Scene = dynamic(() => import("./VolumeScene"), { ssr: false });

export type VolumeProps = {
  index: number;
  open: boolean;
  en: boolean;
  onOpen: () => void;
  onSelect: (i: number) => void;
};

class CanvasBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function Volume({
  index,
  en,
  open,
  onOpen,
  onSelect,
}: VolumeProps) {
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const { image, title } = books[index];
  const lang = en ? 1 : 0;
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReady(false);
      let canRender = false;
      if (!reduce.matches) {
        const context = document.createElement("canvas").getContext("webgl2");
        canRender = !!context;
        context?.getExtension("WEBGL_lose_context")?.loseContext();
      }
      setEnabled(canRender);
    };
    let started = false;
    const start = () => {
      if (!started) {
        started = true;
        sync();
      }
    };
    // Start the 3D scene once the page is idle (it is hidden behind the intro anyway),
    // or immediately when the book is already open.
    let idle: number | undefined;
    if (open) start();
    else if (!matchMedia("(max-width: 760px), (pointer: coarse)").matches) {
      const ric = (window as unknown as { requestIdleCallback?: (f: () => void, o: { timeout: number }) => number }).requestIdleCallback;
      idle = ric ? ric(start, { timeout: 1500 }) : window.setTimeout(start, 600);
    }
    const warm = window.setTimeout(start, 1600);
    const focus = (event: Event) => {
      if ((event.target as Element)?.closest?.(".hero")) start();
    };
    document.addEventListener("pointerdown", focus);
    document.addEventListener("focusin", focus);
    reduce.addEventListener("change", sync);
    return () => {
      window.clearTimeout(warm);
      const cancel = (window as unknown as { cancelIdleCallback?: (n: number) => void }).cancelIdleCallback;
      if (idle !== undefined) {
        if (cancel) cancel(idle);
        else window.clearTimeout(idle);
      }
      document.removeEventListener("pointerdown", focus);
      document.removeEventListener("focusin", focus);
      reduce.removeEventListener("change", sync);
    };
  }, []);

  // Never cut from a static spread to a canvas that arrives mid-turn.
  const previous = useRef(open);
  const [turning, turn] = useState(false);
  useEffect(() => {
    if (previous.current === open) {
      if (!ready) turn(false);
      return;
    }
    previous.current = open;
    if (!ready) {
      turn(false);
      return;
    }
    turn(true);
    const timer = setTimeout(() => turn(false), 1000);
    return () => clearTimeout(timer);
  }, [open, ready]);
  const live = ready && turning;
  // Without a live 3D turn, matched posters still animate so opening is always visible.
  const [swap, setSwap] = useState(false);
  const mounted = useRef(false);
  useEffect(() => {
    if (mounted.current) setSwap(true);
    mounted.current = true;
  }, [open]);
  const label = open
    ? en
      ? "View book details"
      : "عرض تفاصيل الكتاب"
    : en
      ? "Open the book"
      : "افتح الكتاب";

  return (
    <div
      data-index={index}
      data-volume={ready ? "ready" : "fallback"}
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        isolation: "isolate",
      }}
    >
      <img className={"pose" + (swap && !live ? " pose-swap" : "")} key={open ? "open" : "shut"} alt="" draggable={false} fetchPriority="high"
        style={{opacity:live?0:1}}
        src={"/pose-"+(open?(en?"en":"ar"):"shut")+"-"+index+".webp"}/>
      {enabled && image && (
        <div style={{position:"absolute",inset:0,opacity:live?1:0}}>
        <CanvasBoundary>
          <Scene index={index} en={en} open={open} onReady={setReady} />
        </CanvasBoundary>
        </div>
      )}
      <button
        type="button"
        aria-label={label + " — " + title[lang]}
        aria-description={open ? books[index].summary[lang] : undefined}
        onClick={() => (open ? onSelect(index) : onOpen())}
        style={{
          position: "absolute",
          inset: open ? "10% 5%" : "8% 23%",
          background: "transparent",
          cursor: "pointer",
          padding: 0,
          border: 0,
          color: "inherit",
          touchAction: "manipulation",
          zIndex: 1,
        }}
      />
    </div>
  );
}
