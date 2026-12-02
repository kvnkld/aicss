"use client";

import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import styles from "./cues.module.css";
import { TextSwap } from "../shared/TextSwap";

/* Shared tooltip system for the action rows. Internal: not exported from index. */
export const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type CueApi = {
  aim: (anchor: HTMLElement, label: string) => void;
  hide: () => void;
};

export const CueContext = createContext<CueApi | null>(null);

export function Cue({
  label,
  children,
  quiet = false,
  solo = false,
  className,
}: {
  label: string;
  children: ReactNode;
  quiet?: boolean;
  /** For a lone icon button outside a CueRoot row: the tip hides when the
      pointer or focus leaves this button instead of the row. */
  solo?: boolean;
  className?: string;
}) {
  const cue = useContext(CueContext);
  const ref = useRef<HTMLSpanElement>(null);

  useIsoLayoutEffect(() => {
    const node = ref.current;
    if (!node || !cue) return;
    const hot = node.matches(":hover") || node.contains(document.activeElement);
    if (!hot) return;
    if (quiet) cue.hide();
    else cue.aim(node, label);
  }, [cue, label, quiet]);

  return (
    <span
      ref={ref}
      className={className ? `${styles.hit} ${className}` : styles.hit}
      onMouseLeave={solo ? () => cue?.hide() : undefined}
      onBlur={solo ? () => cue?.hide() : undefined}
      onPointerDown={solo ? () => cue?.hide() : undefined}
      onMouseEnter={(event) => {
        if (quiet) return;
        cue?.aim(event.currentTarget, label);
      }}
      onFocus={(event) => {
        if (quiet) return;
        // A click focuses the button too; a lone tip only follows keyboard focus.
        if (solo && !(event.target as HTMLElement).matches(":focus-visible")) return;
        cue?.aim(event.currentTarget, label);
      }}
    >
      {children}
    </span>
  );
}

export function RowCues({ children }: { children: ReactNode }) {
  const tipId = useId();
  const bubbleRef = useRef<HTMLDivElement>(null);
  const gaugeRef = useRef<HTMLSpanElement>(null);
  const anchorRef = useRef<HTMLElement | null>(null);
  const labelRef = useRef("");
  const openRef = useRef(false);
  const describedRef = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  // A new key whenever the tip arrives or moves to another button: the label
  // then just appears. A change on the same button swaps the text in place.
  const [swapKey, setSwapKey] = useState(0);
  const hostRef = useRef<HTMLElement | null>(null);
  const [tipTheme, setTipTheme] = useState<"light" | "dark">("light");

  useEffect(() => setMounted(true), []);

  const write = (bubble: HTMLDivElement, x: number, y: number, width: number) => {
    bubble.style.setProperty("--cue-x", `${x}px`);
    bubble.style.setProperty("--cue-y", `${y}px`);
    bubble.style.setProperty("--cue-w", `${width}px`);
  };

  const measure = (anchor: HTMLElement, next: string) => {
    const bubble = bubbleRef.current;
    const gauge = gaugeRef.current;
    if (!bubble || !gauge) return null;
    gauge.textContent = next;
    const host = (anchor.querySelector("button, time") as HTMLElement | null) ?? anchor;
    const rect = host.getBoundingClientRect();
    const width = Math.ceil(gauge.offsetWidth + 10);
    const height = Math.ceil(gauge.offsetHeight + 8);
    return {
      host,
      x: Math.round(rect.left + rect.width / 2 - width / 2),
      y: Math.round(rect.top - height - 6),
      width,
    };
  };

  const place = useCallback((anchor: HTMLElement, next: string, reveal: boolean) => {
    const bubble = bubbleRef.current;
    const spot = measure(anchor, next);
    if (!bubble || !spot) return;
    const arriving = reveal && !openRef.current;
    if (arriving || hostRef.current !== spot.host) setSwapKey((k) => k + 1);
    hostRef.current = spot.host;
    if (arriving) {
      bubble.dataset.hold = "true";
      write(bubble, spot.x, spot.y, spot.width);
      void bubble.offsetWidth;
      delete bubble.dataset.hold;
      openRef.current = true;
      setOpen(true);
    } else if (openRef.current) {
      write(bubble, spot.x, spot.y, spot.width);
    }
    if (describedRef.current && describedRef.current !== spot.host) {
      describedRef.current.removeAttribute("aria-describedby");
    }
    spot.host.setAttribute("aria-describedby", tipId);
    describedRef.current = spot.host;
    const from = anchor.closest("[data-theme]")?.getAttribute("data-theme");
    setTipTheme(from === "dark" ? "dark" : "light");
    setLabel((current) => (current === next ? current : next));
  }, [tipId]);

  const aim = useCallback((anchor: HTMLElement, next: string) => {
    anchorRef.current = anchor;
    labelRef.current = next;
    place(anchor, next, true);
  }, [place]);

  const hide = useCallback(() => {
    openRef.current = false;
    anchorRef.current = null;
    describedRef.current?.removeAttribute("aria-describedby");
    describedRef.current = null;
    setOpen(false);
  }, []);

  useIsoLayoutEffect(() => {
    if (!open) return;
    const follow = () => {
      const anchor = anchorRef.current;
      const bubble = bubbleRef.current;
      if (!anchor || !bubble || !openRef.current) return;
      // The hovered button was swapped out without a mouseleave: let the tip go.
      if (!anchor.isConnected) {
        hide();
        return;
      }
      const spot = measure(anchor, labelRef.current);
      if (!spot) return;
      bubble.dataset.hold = "true";
      write(bubble, spot.x, spot.y, spot.width);
      void bubble.offsetWidth;
      delete bubble.dataset.hold;
    };
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    return () => {
      window.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", follow);
    };
  }, [open]);

  const api = useMemo<CueApi>(() => ({ aim, hide }), [aim, hide]);

  return (
    <CueContext.Provider value={api}>
      {children}
      {mounted
        ? createPortal(
            <>
              <span ref={gaugeRef} className={styles.tipGauge} aria-hidden="true" />
              <div
                ref={bubbleRef}
                id={tipId}
                role="tooltip"
                data-theme={tipTheme}
                data-up={open ? "true" : undefined}
                className={styles.tip}
                aria-hidden={open ? undefined : true}
              >
                <TextSwap key={swapKey} value={label} align="center" />
              </div>
            </>,
            document.body,
          )
        : null}
    </CueContext.Provider>
  );
}

export function CueRoot({
  rootRef,
  className,
  children,
}: {
  rootRef: RefObject<HTMLDivElement | null>;
  className?: string;
  children: ReactNode;
}) {
  const cue = useContext(CueContext);
  return (
    <div
      ref={rootRef}
      className={className}
      onMouseLeave={() => cue?.hide()}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        cue?.hide();
      }}
    >
      {children}
    </div>
  );
}

/*
 * Tip: the one tooltip for lone icon buttons across AICSS. Wrap a group in
 * TipScope (one shared bubble) and each icon button in Tip. Shows on hover and
 * keyboard focus only, hides on press, slides between neighbouring buttons via
 * a short grace period, and stays off on touch screens (aria-labels carry it).
 */
type TipApi = { enter: () => void; leave: () => void };
const TipContext = createContext<TipApi | null>(null);

function TipBridge({ children }: { children: ReactNode }) {
  const cue = useContext(CueContext);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const api = useMemo<TipApi>(
    () => ({
      enter: () => {
        if (timer.current) clearTimeout(timer.current);
        timer.current = null;
      },
      leave: () => {
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          timer.current = null;
          cue?.hide();
        }, 120);
      },
    }),
    [cue],
  );
  return <TipContext.Provider value={api}>{children}</TipContext.Provider>;
}

/** Provides one shared tooltip bubble for every `Tip` inside it. */
export function TipScope({ children }: { children: ReactNode }) {
  return (
    <RowCues>
      <TipBridge>{children}</TipBridge>
    </RowCues>
  );
}

/**
 * Shows `label` above the wrapped icon button. `quiet` suppresses it (e.g. while
 * its menu is open). `keep` leaves it up on press, for buttons whose label
 * changes with each click (it then swaps in place).
 */
export function Tip({ label, quiet = false, keep = false, children }: { label: string; quiet?: boolean; keep?: boolean; children: ReactNode }) {
  const api = useContext(TipContext);
  const cue = useContext(CueContext);
  const ref = useRef<HTMLSpanElement>(null);
  const [canHover, setCanHover] = useState(true);
  useEffect(() => {
    if (window.matchMedia?.("(hover: none)").matches) setCanHover(false);
  }, []);
  // Keep a visible tip in sync when its label changes (Send to Stop) or it goes quiet.
  useIsoLayoutEffect(() => {
    const node = ref.current;
    if (!node || !cue || !canHover) return;
    const hot = node.matches(":hover") || node.querySelector(":focus-visible") !== null;
    if (!hot) return;
    if (quiet) cue.hide();
    else cue.aim(node, label);
  }, [cue, label, quiet, canHover]);
  const leave = () => (api ? api.leave() : cue?.hide());
  return (
    <span
      ref={ref}
      style={{ display: "inline-flex", flex: "none" }}
      onMouseEnter={
        canHover
          ? (e) => {
              api?.enter();
              if (!quiet) cue?.aim(e.currentTarget, label);
            }
          : undefined
      }
      onMouseLeave={canHover ? leave : undefined}
      onFocus={
        canHover
          ? (e) => {
              if (quiet || !(e.target as HTMLElement).matches(":focus-visible")) return;
              api?.enter();
              cue?.aim(e.currentTarget, label);
            }
          : undefined
      }
      onBlur={
        canHover
          ? (e) => {
              if (!e.currentTarget.matches(":hover")) leave();
            }
          : undefined
      }
      onPointerDown={canHover && !keep ? () => cue?.hide() : undefined}
    >
      {children}
    </span>
  );
}
