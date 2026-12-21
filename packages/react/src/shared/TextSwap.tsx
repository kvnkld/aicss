"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import s from "./TextSwap.module.css";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type Item = { key: number; node: ReactNode; out: boolean; dir: "up" | "down" };

/**
 * Swaps text in place: the old value lifts out with a short blur while the
 * new one rises in, and the width eases to the new text so nothing beside it
 * jumps. `value` decides when a swap happens; `children` is what is shown
 * (defaults to the value).
 */
export function TextSwap({
  value,
  children,
  dir = "up",
  align = "start",
  className,
}: {
  value: string | number;
  children?: ReactNode;
  /** "up" lifts the old text out upwards, "down" mirrors it. */
  dir?: "up" | "down";
  /** Which edge stays put while the width eases. */
  align?: "start" | "end" | "center";
  className?: string;
}) {
  const node = children ?? value;
  const [live, setLive] = useState({ key: 0, dir });
  const [outs, setOuts] = useState<Item[]>([]);
  const last = useRef(value);
  const keyRef = useRef(0);
  const lastNode = useRef<ReactNode>(node);
  const liveRef = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number | null>(null);

  useIsoLayoutEffect(() => {
    if (value === last.current) {
      lastNode.current = node;
      return;
    }
    const old = lastNode.current;
    last.current = value;
    lastNode.current = node;
    const prevKey = keyRef.current;
    keyRef.current += 1;
    // Keep at most two exiting copies, so fast updates do not pile up.
    setOuts((o) => [...o.slice(-1), { key: prevKey, node: old, out: true, dir }]);
    setLive({ key: keyRef.current, dir });
  });

  // Drop exited copies once their animation is over.
  useEffect(() => {
    if (!outs.length) return;
    const t = setTimeout(() => setOuts([]), 300);
    return () => clearTimeout(t);
  }, [outs]);

  // Ease the width towards the live text. Measured, so fonts loading late are fine.
  useIsoLayoutEffect(() => {
    const el = liveRef.current;
    if (!el) return;
    // Layout width, not the box on screen: a scaled parent (zoom, preview) must not change it.
    const measure = () => setWidth(parseFloat(getComputedStyle(el).width) || el.offsetWidth);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [live.key]);

  return (
    <span
      className={[s.swap, className].filter(Boolean).join(" ")}
      data-align={align}
      style={width === null ? undefined : { width }}
    >
      {outs.map((it) => (
        <span key={it.key} className={s.item} data-out data-dir={it.dir} aria-hidden>
          {it.node}
        </span>
      ))}
      <span
        key={live.key}
        ref={liveRef}
        className={s.item}
        data-dir={live.dir}
        data-first={live.key === 0 || undefined}
      >
        {node}
      </span>
    </span>
  );
}

/**
 * A number that rolls up when it grows and down when it shrinks. Each digit
 * swaps on its own, so in 20 to 19 only the changing digits move. Tabular, so
 * the width holds.
 */
export function Count({ value, className }: { value: number; className?: string }) {
  const prev = useRef(value);
  const dir = value < prev.current ? "down" : "up";
  useEffect(() => {
    prev.current = value;
  }, [value]);
  const chars = String(value).split("");
  return (
    <span className={[s.count, className].filter(Boolean).join(" ")} aria-label={String(value)}>
      {chars.map((ch, i) => (
        // Keyed from the right, so a new leading digit does not shift the others.
        <TextSwap key={chars.length - i} value={ch} dir={dir} align="center" />
      ))}
    </span>
  );
}
