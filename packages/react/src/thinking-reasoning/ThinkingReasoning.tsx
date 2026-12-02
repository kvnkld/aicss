"use client";

import styles from "./ThinkingReasoning.module.css";
import { useEffect, useRef, useState } from "react";

const SENTENCES = [
  "Reading the request and the current selection, then locating the jwt.verify call inside the auth middleware.",
  "The verify call sets no algorithms allowlist, so a token signed with 'none' or a weak cipher could be accepted.",
  "Tracing where the signing secret is loaded from and confirming it is never logged or sent back to the client.",
  "Planning to pin the algorithm to HS256 and to validate the issuer and audience claims on every incoming request.",
  "Scanning the existing tests around the middleware so the fix stays covered and nothing downstream regresses.",
  "Drafting the patch with a focused regression test that rejects tampered, expired, and unsigned tokens.",
];

// Per-sentence reveal cadence (ms). Sums to ~5s of "thinking".
const DELAYS = [700, 900, 800, 850, 800, 900];
const DEFAULT_DELAY = 800;
const COLLAPSE_BEAT = 360;

// Geometry - keep in sync with the CSS below.
const SENT_H = 40; // 2 lines × 20px
const GAP = 4;
const MAX_H = 180; // viewport grows with content up to this, then scrolls
const FADE = 16; // top/bottom fade once the viewport is capped

export type ThinkingReasoningProps = {
  /** Reasoning steps, one per line. Defaults to a demo trace. */
  steps?: string[];
  /** Reveal cadence per step in ms when the component plays itself. */
  delays?: number[];
  /**
   * Controlled mode. While true, every step in `steps` shows as soon as it
   * arrives; once false the trace folds into the summary.
   */
  thinking?: boolean;
  /** Seconds shown in "Thought for Ns". Measured or derived when omitted. */
  duration?: number;
  /** Replaces the whole "Thought for Ns" summary. */
  label?: string;
  /** Replaces "Thinking…" while the trace streams. */
  thinkingLabel?: string;
};

export function ThinkingReasoning({
  steps,
  delays,
  thinking,
  duration,
  label,
  thinkingLabel = "Thinking…",
}: ThinkingReasoningProps = {}) {
  const lines = steps ?? SENTENCES;
  const controlled = thinking !== undefined;
  const timings = delays ?? (steps ? lines.map(() => DEFAULT_DELAY) : DELAYS);
  const playKey = lines.join("\n") + "|" + timings.join(",");
  // "thinking" | "done"
  const [phase, setPhase] = useState(controlled && !thinking ? "done" : "thinking");
  const [revealed, setRevealed] = useState(0);
  const [measured, setMeasured] = useState<number | null>(null);
  const startedAt = useRef(0);
  // While thinking the reasoning is always open; once done it folds into
  // the summary and the user can toggle it back open.
  const [open, setOpen] = useState(false);
  // Which soft fades to show while scrolling the unfolded reasoning.
  const [fade, setFade] = useState({ top: false, bottom: true });
  const viewportRef = useRef<HTMLDivElement>(null);

  // Self-playing demo: reveal each step on its own beat, then fold.
  useEffect(() => {
    if (controlled) return;
    setPhase("thinking");
    setRevealed(0);
    setOpen(false);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setRevealed(lines.length);
      setPhase("done");
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    let t = 0;
    lines.forEach((_, i) => {
      t += timings[i] ?? DEFAULT_DELAY;
      at(t, () => setRevealed(i + 1));
    });
    at(t + COLLAPSE_BEAT, () => setPhase("done"));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlled, playKey]);

  // Controlled: stream while `thinking`, measure the run, fold when it ends.
  useEffect(() => {
    if (!controlled) return;
    if (thinking) {
      startedAt.current = performance.now();
      setMeasured(null);
      setOpen(false);
      setPhase("thinking");
      return;
    }
    if (!startedAt.current) return;
    setMeasured((performance.now() - startedAt.current) / 1000);
    const id = setTimeout(() => setPhase("done"), COLLAPSE_BEAT);
    return () => clearTimeout(id);
  }, [controlled, thinking]);

  const done = phase === "done";
  const expanded = done ? open : true;
  const count = done || controlled ? lines.length : revealed;
  const totalMs = timings.slice(0, lines.length).reduce((a, b) => a + b, 0);
  const elapsed = Math.max(1, Math.round(duration ?? measured ?? totalMs / 1000));
  const contentH = count > 0 ? count * SENT_H + (count - 1) * GAP : 0;
  const capped = contentH > MAX_H;
  const viewH = capped ? MAX_H : contentH;
  const scrollable = done && open;
  const translate = scrollable ? 0 : capped ? MAX_H - FADE - contentH : 0;

  const showTop = scrollable ? fade.top : capped;
  const showBottom = scrollable ? fade.bottom : capped;
  const mask = capped
    ? `linear-gradient(to bottom, transparent 0, #000 ${showTop ? FADE : 0}px, #000 calc(100% - ${showBottom ? FADE : 0}px), transparent 100%)`
    : "none";

  const onScroll = () => {
    const el = viewportRef.current;
    if (!el) return;
    setFade({
      top: el.scrollTop > 1,
      bottom: el.scrollTop + el.clientHeight < el.scrollHeight - 1,
    });
  };

  const toggle = () => {
    const next = !open;
    if (next) {
      setFade({ top: false, bottom: true });
      if (viewportRef.current) viewportRef.current.scrollTop = 0;
    }
    setOpen(next);
  };

  return (
    <div className={styles.tr}>
      <button
        type="button"
        className={styles.trHeader + (done ? " " + styles.isClickable : "")}
        aria-expanded={expanded}
        aria-label="Toggle thought"
        onClick={done ? toggle : undefined}
      >
        {done ? (
          <span className={styles.trLabel}>
            {label ?? (
              <>
                <span className={styles.trVerb}>Thought</span> for {elapsed}s
              </>
            )}
          </span>
        ) : (
          <span className={styles.trLabel + " " + styles.trShimmer}>{thinkingLabel}</span>
        )}
        {done && (
          <svg className={styles.trChevron} viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
            <path d="m4.5 15.75 7.5-7.5 7.5 7.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>

      <div className={styles.trCollapsible + (expanded ? "" : " " + styles.isCollapsed)}>
        <div className={styles.trInner}>
          <div
            ref={viewportRef}
            className={styles.trViewport + (scrollable ? " " + styles.isScroll : "")}
            style={{ height: `${viewH}px`, WebkitMaskImage: mask, maskImage: mask }}
            onScroll={scrollable ? onScroll : undefined}
          >
            <div className={styles.trStream} style={{ transform: `translateY(${translate}px)` }}>
              {lines.slice(0, count).map((line, i) => (
                <p key={i} className={styles.trSentence}>{line}</p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
