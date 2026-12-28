"use client";

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type MouseEventHandler,
  type ReactNode,
} from "react";
import { TextSwap } from "./TextSwap";
import s from "./AgentCard.module.css";

/*
 * Shared building blocks for the agent cards (Commerce, Travel, Schedule,
 * Message Draft). Internal to the package: each card category imports what it
 * needs from here, so every card has the same surface, header, track and
 * buttons.
 */

export const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export function wait(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

/**
 * State that follows a prop but can move on its own: a card shows `status`,
 * and an action inside the card (Pay, Send, Turn on) can advance it without
 * the parent having to wire every step.
 */
export function useSynced<T>(value: T, onChange?: (next: T) => void) {
  const [state, setState] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setState(value);
  }
  const change = useRef(onChange);
  change.current = onChange;
  const set = (next: T) => {
    setState(next);
    change.current?.(next);
  };
  return [state, set] as const;
}

/**
 * Remembers that a button inside the card was just pressed, so the result
 * that replaces it can take focus instead of dropping it to the page.
 */
const FocusIntent = createContext<{ current: boolean } | null>(null);

/** False until the card has painted once: content that is there from the start does not animate in. */
const Ready = createContext<{ current: boolean }>({ current: true });

function useStill() {
  const ready = useContext(Ready);
  const [still] = useState(() => !ready.current);
  return still;
}

/* ---------- Icons: one set, 1.25px stroke at any size ---------- */

type IconProps = { size?: number; className?: string; style?: CSSProperties };

function Glyph({ size = 14, className, style, children, fill }: IconProps & { children: ReactNode; fill?: boolean }) {
  return (
    <svg
      className={className}
      style={style}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={fill ? "currentColor" : "none"}
      stroke={fill ? "none" : "currentColor"}
      strokeWidth={1.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const V = { vectorEffect: "non-scaling-stroke" } as const;

export const Icon = {
  check: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M20 6 9 17l-5-5" />
    </Glyph>
  ),
  x: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M18 6 6 18M6 6l12 12" />
    </Glyph>
  ),
  bag: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path {...V} d="M3 6h18" />
      <path {...V} d="M16 10a4 4 0 0 1-8 0" />
    </Glyph>
  ),
  box: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />
      <path {...V} d="M12 22V12" />
      <path {...V} d="m3.3 7 8.7 5 8.7-5" />
      <path {...V} d="m7.5 4.27 9 5.15" />
    </Glyph>
  ),
  truck: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
      <path {...V} d="M15 18H9" />
      <path {...V} d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
      <circle {...V} cx="17" cy="18" r="2" />
      <circle {...V} cx="7" cy="18" r="2" />
    </Glyph>
  ),
  home: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <path {...V} d="M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </Glyph>
  ),
  alert: (p: IconProps) => (
    <Glyph {...p}>
      <circle {...V} cx="12" cy="12" r="9.5" />
      <path {...V} d="M12 7.5v5" />
      <path {...V} d="M12 16.25h.01" strokeWidth={2} />
    </Glyph>
  ),
  clock: (p: IconProps) => (
    <Glyph {...p}>
      <circle {...V} cx="12" cy="12" r="9.5" />
      <path {...V} d="M12 6.5V12l3.5 2" />
    </Glyph>
  ),
  repeat: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="m17 2 4 4-4 4" />
      <path {...V} d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <path {...V} d="m7 22-4-4 4-4" />
      <path {...V} d="M21 13v1a4 4 0 0 1-4 4H3" />
    </Glyph>
  ),
  calendar: (p: IconProps) => (
    <Glyph {...p}>
      <rect {...V} x="3" y="4" width="18" height="18" rx="2.5" />
      <path {...V} d="M16 2v4M8 2v4M3 10h18" />
    </Glyph>
  ),
  pin: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M20 10c0 5-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 15 4 10a8 8 0 0 1 16 0" />
      <circle {...V} cx="12" cy="10" r="3" />
    </Glyph>
  ),
  directions: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M3 11 22 2l-9 19-2-8-8-2z" />
    </Glyph>
  ),
  phone: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
    </Glyph>
  ),
  star: (p: IconProps) => (
    <Glyph {...p} fill>
      <path d="M11.53 2.3a.53.53 0 0 1 .94 0l2.31 4.68a2.12 2.12 0 0 0 1.6 1.16l5.16.75a.53.53 0 0 1 .3.9l-3.74 3.65a2.12 2.12 0 0 0-.61 1.88l.88 5.14a.53.53 0 0 1-.77.56l-4.62-2.43a2.12 2.12 0 0 0-1.97 0L6.4 21.01a.53.53 0 0 1-.77-.56l.88-5.14a2.12 2.12 0 0 0-.61-1.88L2.16 9.8a.53.53 0 0 1 .3-.9l5.16-.76a2.12 2.12 0 0 0 1.6-1.16z" />
    </Glyph>
  ),
  plane: (p: IconProps) => (
    <Glyph {...p} fill>
      <path d="M21.5 12c0-.83-.67-1.5-1.5-1.5h-5.2L10.3 3.6a1 1 0 0 0-.84-.46H8.2a.5.5 0 0 0-.47.67l2.42 6.69H5.6L4.18 8.6a.75.75 0 0 0-.58-.27H2.75a.5.5 0 0 0-.48.63L3.3 12l-1.03 3.04a.5.5 0 0 0 .48.63h.85c.22 0 .44-.1.58-.27L5.6 13.5h4.55l-2.42 6.69a.5.5 0 0 0 .47.67h1.26a1 1 0 0 0 .84-.46l4.5-6.9H20c.83 0 1.5-.67 1.5-1.5Z" />
    </Glyph>
  ),
  car: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
      <circle {...V} cx="7" cy="17" r="2" />
      <path {...V} d="M9 17h6" />
      <circle {...V} cx="17" cy="17" r="2" />
    </Glyph>
  ),
  card: (p: IconProps) => (
    <Glyph {...p}>
      <rect {...V} x="2" y="5" width="20" height="14" rx="2.5" />
      <path {...V} d="M2 10h20M6 15h3" />
    </Glyph>
  ),
  copy: (p: IconProps) => (
    <Glyph {...p}>
      <rect {...V} x="8" y="8" width="14" height="14" rx="2.5" />
      <path {...V} d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </Glyph>
  ),
  mail: (p: IconProps) => (
    <Glyph {...p}>
      <rect {...V} x="2" y="4" width="20" height="16" rx="2.5" />
      <path {...V} d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </Glyph>
  ),
  send: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M14.54 21.69a.5.5 0 0 0 .93-.03l6.5-19a.5.5 0 0 0-.63-.63l-19 6.5a.5.5 0 0 0-.03.93l7.93 3.18a2 2 0 0 1 1.11 1.11z" />
      <path {...V} d="m21.85 2.15-10.94 10.94" />
    </Glyph>
  ),
  clip: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
    </Glyph>
  ),
  tag: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z" />
      <circle cx="7.5" cy="7.5" r="1.25" fill="currentColor" stroke="none" />
    </Glyph>
  ),
  trendDown: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M16 17h6v-6" />
      <path {...V} d="m22 17-8.5-8.5-5 5L2 7" />
    </Glyph>
  ),
  external: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M7 7h10v10" />
      <path {...V} d="M7 17 17 7" />
    </Glyph>
  ),
  undo: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path {...V} d="M3 3v5h5" />
    </Glyph>
  ),
  receipt: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
      <path {...V} d="M8 8h8M8 12h8M8 16h5" />
    </Glyph>
  ),
  download: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path {...V} d="m7 10 5 5 5-5" />
      <path {...V} d="M12 15V3" />
    </Glyph>
  ),
  pause: (p: IconProps) => (
    <Glyph {...p}>
      <rect {...V} x="14" y="4" width="4" height="16" rx="1" />
      <rect {...V} x="6" y="4" width="4" height="16" rx="1" />
    </Glyph>
  ),
  play: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" />
    </Glyph>
  ),
  bell: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M10.27 21a2 2 0 0 0 3.46 0" />
      <path {...V} d="M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33" />
    </Glyph>
  ),
  video: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="m16 13 5.22 3.48a.5.5 0 0 0 .78-.42V7.87a.5.5 0 0 0-.75-.43L16 10.5" />
      <rect {...V} x="2" y="6" width="14" height="12" rx="2.5" />
    </Glyph>
  ),
  pencil: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z" />
    </Glyph>
  ),
  globe: (p: IconProps) => (
    <Glyph {...p}>
      <circle {...V} cx="12" cy="12" r="9.5" />
      <path {...V} d="M12 2.5a14 14 0 0 0 0 19 14 14 0 0 0 0-19M2.5 12h19" />
    </Glyph>
  ),
  message: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </Glyph>
  ),
  ticket: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
      <path {...V} d="M13 5v2M13 17v2M13 11v2" />
    </Glyph>
  ),
  search: (p: IconProps) => (
    <Glyph {...p}>
      <circle {...V} cx="11" cy="11" r="7" />
      <path {...V} d="m20 20-4-4" />
    </Glyph>
  ),
  refresh: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path {...V} d="M3 3v5h5" />
      <path {...V} d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path {...V} d="M16 16h5v5" />
    </Glyph>
  ),
  coffee: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M10 2v2M14 2v2M6 2v2" />
      <path {...V} d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" />
    </Glyph>
  ),
  user: (p: IconProps) => (
    <Glyph {...p}>
      <circle {...V} cx="12" cy="8" r="4.5" />
      <path {...V} d="M20 21a8 8 0 0 0-16 0" />
    </Glyph>
  ),
  chevron: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="m6 9 6 6 6-6" />
    </Glyph>
  ),
  arrowRight: (p: IconProps) => (
    <Glyph {...p}>
      <path {...V} d="M5 12h14M13 6l6 6-6 6" />
    </Glyph>
  ),
};

export type IconName = keyof typeof Icon;

export function Spinner({ size = 14 }: { size?: number }) {
  return (
    <svg className={s.spin} viewBox="0 0 16 16" width={size} height={size} fill="none" aria-hidden>
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.25" vectorEffect="non-scaling-stroke" opacity="0.28" />
      <path d="M8 2.5a5.5 5.5 0 0 1 5.5 5.5" stroke="currentColor" strokeWidth="1.25" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  );
}

/* ---------- Surface ---------- */

export function Card({
  label,
  busy,
  announce,
  className,
  style,
  children,
  ...data
}: {
  label: string;
  busy?: boolean;
  /** Read out by screen readers when it changes, for example "Paid". */
  announce?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  [data: `data-${string}`]: string | undefined;
}) {
  const intent = useRef(false);
  const ready = useRef(false);
  useEffect(() => {
    ready.current = true;
  }, []);
  return (
    <Ready.Provider value={ready}>
    <FocusIntent.Provider value={intent}>
      <section
        className={cx(s.card, className)}
        style={style}
        aria-label={label}
        aria-busy={busy || undefined}
        data-busy={busy ? "" : undefined}
        {...data}
      >
        {children}
        {/* Always mounted, so a change of text is announced. */}
        <span className={s.srOnly} role="status" aria-live="polite">
          {announce}
        </span>
      </section>
    </FocusIntent.Provider>
    </Ready.Provider>
  );
}

/**
 * Eases its height to whatever the content measures, so swapping a section
 * (a footer turning into a receipt, a map appearing) never jumps the
 * conversation below it.
 */
export function AutoHeight({ children, gap = 12 }: { children: ReactNode; gap?: number }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  const [still, setStill] = useState(true);

  useIsoLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    // Layout height, not the box on screen: a scaled parent (zoom, preview) must not change it.
    // Fractions included: rounded heights make a slow ease step from pixel to pixel.
    const measure = () => setHeight(parseFloat(getComputedStyle(el).height) || el.offsetHeight);
    measure();
    const raf = requestAnimationFrame(() => setStill(false));
    if (typeof ResizeObserver === "undefined") return () => cancelAnimationFrame(raf);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <div className={s.auto} data-still={still ? "" : undefined} style={height === null ? undefined : { height: height + 24 }}>
      <div ref={inner} style={{ display: "flex", flexDirection: "column", gap }}>
        {children}
      </div>
    </div>
  );
}

/**
 * A section that comes and goes with the state (a map while out for delivery):
 * it opens its own row while fading in, and closes it again on the way out,
 * so what sits below glides instead of jumping. `gap` is the AutoHeight gap.
 * Pass `follow={false}` when other parts change height at the same moment, so
 * the card eases over all of it.
 */
export function Reveal({ show, gap = 12, follow = true, children }: { show: boolean; gap?: number; follow?: boolean; children: ReactNode }) {
  const still = useStill();
  // Only content that is open from the first paint skips the animation; any later change animates.
  const [calm, setCalm] = useState(still && show);
  const [kept, setKept] = useState<ReactNode>(show ? children : null);
  const [mounted, setMounted] = useState(show);
  const [open, setOpen] = useState(show);
  const root = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  if (show && kept !== children) setKept(children);
  if (show && !mounted) setMounted(true);
  if (calm && !show) setCalm(false);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (show) return;
    }
    // The row eases itself, so the AutoHeight around it follows frame by frame instead of easing behind it.
    const autos: HTMLElement[] = [];
    for (let el = follow ? (root.current?.parentElement ?? null) : null; el; el = el.parentElement) {
      if (el.classList.contains(s.auto)) autos.push(el);
    }
    autos.forEach((el) => (el.dataset.follow = ""));
    const release = window.setTimeout(() => autos.forEach((el) => delete el.dataset.follow), 740);
    if (show) {
      setCalm(false);
      // One frame shut, then open: the row eases from zero.
      const raf = requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
      return () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(release);
      };
    }
    setOpen(false);
    const timer = window.setTimeout(() => setMounted(false), 640);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(release);
    };
    // `follow` counts at the moment `show` changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  if (!mounted) return null;
  return (
    <div
      ref={root}
      className={s.reveal}
      data-shut={open ? undefined : ""}
      data-still={calm ? "" : undefined}
      style={{ ["--ac-reveal-gap" as string]: `${gap}px` }}
      aria-hidden={show ? undefined : true}
    >
      <div>{show ? children : kept}</div>
    </div>
  );
}

/** Wraps a section that appears after the first paint, so it rises in instead of popping. */
export function Enter({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const still = useStill();
  return (
    <div className={cx(s.enter, className)} data-still={still ? "" : undefined} style={style}>
      {children}
    </div>
  );
}

/**
 * Crossfades between two versions of a part of the card when `k` changes:
 * the old one blurs out while the new one rises in, in the same spot, and
 * the card eases its height once the old one is gone. Nothing pops.
 */
export function Crossfade({
  k,
  children,
  align = "stretch",
  className,
}: {
  k: string;
  children: ReactNode;
  align?: "stretch" | "start" | "end";
  className?: string;
}) {
  const still = useStill();
  const last = useRef<ReactNode>(children);
  const [shown, setShown] = useState(k);
  const [outs, setOuts] = useState<{ k: string; node: ReactNode }[]>([]);
  const [entered, setEntered] = useState(!still);
  if (shown !== k) {
    setShown(k);
    setOuts((cur) => [...cur.slice(-1), { k: shown, node: last.current }]);
    if (!entered) setEntered(true);
  }
  useEffect(() => {
    last.current = children;
  });
  useEffect(() => {
    if (!outs.length) return;
    const timer = window.setTimeout(() => setOuts([]), 240);
    return () => window.clearTimeout(timer);
  }, [outs]);

  return (
    <div className={cx(s.xfade, className)} data-align={align}>
      {outs.map((o) => (
        <div key={`out-${o.k}`} className={s.xfadeItem} data-out="" aria-hidden>
          {o.node}
        </div>
      ))}
      <div key={`in-${k}`} className={s.xfadeItem} data-first={entered ? undefined : ""}>
        {children}
      </div>
    </div>
  );
}

/**
 * Versions of one part of the card stacked in one cell; the one named by `k`
 * is shown. The cell is always as tall as its tallest version, so nothing
 * around it moves: the old one lifts out while the new one rises in.
 */
export function Layers({ k, layers, align = "start" }: { k: string; layers: Record<string, ReactNode>; align?: "start" | "center" | "end" }) {
  const [last, setLast] = useState(k);
  const [moved, setMoved] = useState(false);
  if (last !== k) {
    setLast(k);
    setMoved(true);
  }
  return (
    <div className={s.layers} style={{ alignItems: align }}>
      {Object.entries(layers).map(([key, node]) => (
        <div key={key} className={s.layer} data-on={key === k ? "" : undefined} data-still={moved ? undefined : ""} aria-hidden={key === k ? undefined : true}>
          {node}
        </div>
      ))}
    </div>
  );
}

/* ---------- Brand logo ---------- */

export type Brand = {
  name: string;
  /** Tile color. */
  color?: string;
  /** Tile color on a dark card, for brands whose tile is near black. */
  darkColor?: string;
  /** Glyph color, white by default. */
  ink?: string;
  /** SVG content drawn in a 24 by 24 box. Initials are used without one. */
  glyph?: ReactNode;
  /** Draws the glyph edge to edge, for icons that are a whole tile of their own. */
  full?: boolean;
  /** A full image instead of a glyph. */
  src?: string;
};

function initials(name: string) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => !/^(dr|mr|mrs|ms|prof)\.?$/i.test(part));
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function Logo({ brand, size = "md" }: { brand: Brand; size?: "md" | "lg" | "xl" }) {
  const px = brand.full ? "100%" : size === "xl" ? 24 : size === "lg" ? 20 : 14;
  return (
    <span
      className={s.logo}
      data-size={size}
      style={
        {
          "--ac-logo": brand.src ? "var(--ac-card)" : (brand.color ?? "#6b7280"),
          "--ac-logo-dark": brand.src ? "var(--ac-card)" : brand.darkColor,
          "--ac-logo-ink": brand.ink ?? "#ffffff",
        } as CSSProperties
      }
      aria-hidden
    >
      {brand.src ? (
        <img src={brand.src} alt="" width="100%" height="100%" style={{ objectFit: "cover" }} />
      ) : brand.glyph ? (
        <svg viewBox="0 0 24 24" width={px} height={px} fill="currentColor">
          {brand.glyph}
        </svg>
      ) : (
        initials(brand.name)
      )}
    </span>
  );
}

/* ---------- Header ---------- */

export function Header({
  brand,
  icon,
  source,
  working,
  meta,
  metaKey,
}: {
  brand?: Brand;
  /** Stands in for the logo when the card has no single brand. */
  icon?: IconName;
  source: ReactNode;
  /** The agent is on it: the source shimmers like the AICSS thinking state. */
  working?: boolean;
  meta?: ReactNode;
  /** When it changes, the meta crossfades instead of swapping. */
  metaKey?: string;
}) {
  return (
    <div className={s.header}>
      {brand ? <Logo brand={brand} /> : icon ? <IconTile icon={icon} /> : null}
      {typeof source === "string" ? (
        <Crossfade k={source} align="start" className={s.sourceBox}>
          <span className={cx(s.source, working && s.shimmer)}>{source}</span>
        </Crossfade>
      ) : (
        <span className={s.source}>{source}</span>
      )}
      {meta != null &&
        (metaKey !== undefined ? (
          <Crossfade k={metaKey} align="end" className={s.meta}>
            {meta}
          </Crossfade>
        ) : (
          <span className={s.meta}>{meta}</span>
        ))}
    </div>
  );
}

/** An old value struck through next to the new one (a moved date, a new price). */
/** An old value struck through, read as "was ..., now" by screen readers. */
export function Was({ children }: { children: ReactNode }) {
  return (
    <>
      <s className={s.strike}>
        <span className={s.srOnly}>was </span>
        {children}
      </s>
      <span className={s.srOnly}>now </span>
    </>
  );
}

/* ---------- Text ---------- */

export function Title({ children }: { children: ReactNode }) {
  return <p className={s.title}>{children}</p>;
}

export function Sub({ children, clamp, one, tone }: { children: ReactNode; clamp?: boolean; one?: boolean; tone?: Tone }) {
  return (
    <p className={cx(s.sub, clamp && s.clamp, one && s.one, tone && s.tone)} data-tone={tone}>
      {children}
    </p>
  );
}

export function Fine({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx(s.fine, className)}>{children}</p>;
}

export function Stack({ children, gap = 2 }: { children: ReactNode; gap?: number }) {
  return (
    <div className={s.body} style={{ gap }}>
      {children}
    </div>
  );
}

export type Tone = "neutral" | "good" | "warn" | "bad";

export function Pill({ tone = "neutral", icon, children }: { tone?: Tone; icon?: ReactNode; children: ReactNode }) {
  return (
    <span className={s.pill} data-tone={tone}>
      {icon}
      {children}
    </span>
  );
}

export function Notice({ tone = "neutral", icon, children }: { tone?: Tone; icon?: ReactNode; children: ReactNode }) {
  const intent = useContext(FocusIntent);
  const still = useStill();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Takes focus when it replaced the button that was just pressed.
    if (!intent?.current || ref.current?.closest("[data-out]")) return;
    intent.current = false;
    const active = document.activeElement;
    if (!active || active === document.body || !active.isConnected || (active as HTMLButtonElement).disabled) {
      ref.current?.focus({ preventScroll: true });
    }
  }, [intent]);
  const fallback =
    tone === "good" ? <Icon.check size={14} /> : tone === "neutral" ? <Icon.clock size={14} /> : <Icon.alert size={14} />;
  return (
    <div ref={ref} tabIndex={-1} className={cx(s.notice, s.enter)} data-still={still ? "" : undefined} data-tone={tone}>
      {icon ?? fallback}
      <div className={s.noticeText}>{children}</div>
    </div>
  );
}

/* ---------- Rows and facts ---------- */

export type Row = { label: ReactNode; value: ReactNode; total?: boolean };

export function Rows({ rows }: { rows: Row[] }) {
  return (
    <dl className={s.rows} data-sum={rows.some((row) => row.total) ? "" : undefined}>
      {rows.map((row, i) => (
        <div key={i} className={s.row} data-total={row.total ? "" : undefined}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export type Fact = { label: string; value: ReactNode; changed?: boolean };

export function Facts({ facts }: { facts: Fact[] }) {
  return (
    <dl className={s.facts} style={{ "--ac-cols": facts.length } as CSSProperties}>
      {facts.map((fact) => (
        <div key={fact.label} className={s.fact} data-changed={fact.changed ? "" : undefined}>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Divider() {
  return <hr className={s.divider} />;
}

/* ---------- Progress track ---------- */

export type TrackStep = { label: string; icon: IconName };

/**
 * A row of steps joined by lines. `current` is the step the process is on;
 * everything before it is done. When `current` moves forward, the lines fill
 * one after another, so a jump of two steps still reads as a sequence.
 */
export function Track({
  steps,
  current,
  tone,
  labels = false,
  label = "Progress",
}: {
  steps: TrackStep[];
  current: number;
  /** "warn" and "bad" color the current step, "muted" greys the whole track. */
  tone?: "warn" | "bad" | "muted";
  labels?: boolean;
  label?: string;
}) {
  // The step it came from, captured during render so the very render that
  // advances already knows where to start the sequence.
  const [seen, setSeen] = useState({ current, from: current });
  if (seen.current !== current) setSeen({ current, from: seen.current });
  const from = seen.current !== current ? seen.current : seen.from;
  const still = useStill();

  const stepDelay = (i: number) => {
    // Lines and nodes past the old position wait their turn.
    const rank = i - Math.min(from, current);
    return rank > 0 && current !== from ? (rank - 1) * 260 : 0;
  };

  return (
    <div>
      <ol className={s.track} data-tone={tone === "muted" ? "muted" : undefined} data-still={still && from === current ? "" : undefined} aria-label={label}>
        {steps.map((step, i) => {
          const state = i < current ? "done" : i === current ? "current" : "todo";
          const StepIcon = Icon[i === current && (tone === "warn" || tone === "bad") ? "alert" : step.icon];
          const delay = `${stepDelay(i)}ms`;
          return (
            <li
              key={step.label}
              className={s.step}
              aria-current={i === current ? "step" : undefined}
              style={{ "--ac-delay": delay } as CSSProperties}
            >
              {i > 0 && (
                <span
                  className={s.line}
                  data-before-current={i === current ? "" : undefined}
                  data-after-current={i - 1 === current ? "" : undefined}
                  style={{ "--ac-fill-to": i <= current ? 1 : 0, "--ac-delay": `${Math.max(0, stepDelay(i) - 260)}ms` } as CSSProperties}
                  aria-hidden
                />
              )}
              <span
                className={s.node}
                data-state={state}
                data-tone={i === current && (tone === "warn" || tone === "bad") ? tone : undefined}
              >
                <span className={s.nodeIcon}>
                  <StepIcon key={i === current ? `${tone}` : "i"} size={12} className={s.swapIcon} />
                </span>
              </span>
              <span className={s.srOnly}>
                {step.label}
                {state === "done" ? ", done" : state === "current" ? ", current" : ""}
              </span>
            </li>
          );
        })}
      </ol>
      {labels && (
        <div className={s.trackLabels} aria-hidden>
          {steps.map((step, i) => (
            <span key={step.label} data-on={i === current ? "" : undefined}>
              {step.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Buttons ---------- */

export function Button({
  kind = "secondary",
  block,
  loading,
  icon,
  href,
  children,
  className,
  disabled,
  ...rest
}: {
  kind?: "primary" | "secondary" | "quiet";
  block?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  href?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  const inner = (
    <>
      <span className={s.btnLabel}>
        {icon}
        {children}
      </span>
      {loading && (
        <span className={s.btnSpin}>
          <Spinner />
        </span>
      )}
    </>
  );
  const intent = useContext(FocusIntent);
  const data = {
    "data-kind": kind,
    "data-block": block ? "" : undefined,
    "data-loading": loading ? "" : undefined,
    "data-icon-only": !children ? "" : undefined,
  };
  if (href) {
    return (
      <a
        className={cx(s.btn, className)}
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={rest["aria-label"]}
        onClick={rest.onClick as unknown as MouseEventHandler<HTMLAnchorElement>}
        {...data}
      >
        {inner}
      </a>
    );
  }
  return (
    <button
      type="button"
      className={cx(s.btn, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...data}
      {...rest}
      onClick={(event) => {
        if (intent) intent.current = true;
        rest.onClick?.(event);
      }}
    >
      {inner}
    </button>
  );
}

export function Actions({ children, split }: { children: ReactNode; split?: boolean }) {
  return (
    <div className={s.actions} data-split={split ? "" : undefined}>
      {children}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={s.switch}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    />
  );
}

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setDone(false), 1400);
    return () => window.clearTimeout(t);
  }, [done]);
  return (
    <button
      type="button"
      className={s.copy}
      aria-label={done ? "Copied" : label}
      onClick={() => {
        navigator.clipboard?.writeText(value).catch(() => {});
        setDone(true);
      }}
    >
      <span key={done ? "done" : "copy"} className={s.swapIcon}>
        {done ? <Icon.check size={12} /> : <Icon.copy size={12} />}
      </span>
    </button>
  );
}

/* ---------- Thumbs, items, avatars ---------- */

export type ProductArt = "keyboard" | "charger" | "laptop" | "box" | "headphones" | "earbuds" | "on-ear";

/** The dark parts of an illustration; they step up to grey on a dark card. */
const BODY: CSSProperties = { fill: "var(--ac-art-body, #2b2b2b)" };

/** A small product illustration, so demo items never show an empty tile. */
export function Art({ art = "box", tint = "#e9e9ec", size = 40 }: { art?: ProductArt; tint?: string; size?: number }) {
  const ink = "rgba(0, 0, 0, 0.16)";
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
      <rect width="40" height="40" style={{ fill: `var(--ac-art-bg, ${tint})` }} />
      {art === "keyboard" && (
        <>
          <rect x="5" y="13" width="30" height="14" rx="2.5" style={BODY} />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <rect key={`a${k}`} x={7.5 + k * 4.25} y="15.5" width="3.25" height="3" rx="0.6" fill="#ffffff" fillOpacity="0.9" />
          ))}
          {[0, 1, 2, 3, 4].map((k) => (
            <rect key={`b${k}`} x={9.5 + k * 4.25} y="19.5" width="3.25" height="3" rx="0.6" fill="#ffffff" fillOpacity="0.9" />
          ))}
          <rect x="12" y="23.5" width="16" height="2" rx="0.6" fill="#ffffff" fillOpacity="0.9" />
        </>
      )}
      {art === "charger" && (
        // Nudged down: the prongs on top make the plug look high when centered by its box.
        <g transform="translate(0 2.9)">
          <rect x="12" y="10" width="16" height="18" rx="4" fill="#ffffff" fillOpacity="0.95" />
          <rect x="12" y="10" width="16" height="18" rx="4" fill="none" stroke={ink} strokeWidth="0.5" />
          <rect x="16.5" y="6" width="2" height="5" rx="0.6" fill="#9a9a9a" />
          <rect x="21.5" y="6" width="2" height="5" rx="0.6" fill="#9a9a9a" />
          <rect x="18" y="28" width="4" height="4" rx="1" fill="#d4d4d4" />
          <path d="M20.6 15.5 18 20h3l-1.6 3.5" fill="none" stroke="#2b2b2b" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {art === "laptop" && (
        <>
          <rect x="9" y="11" width="22" height="14" rx="1.5" style={BODY} />
          <rect x="10.5" y="12.5" width="19" height="11" rx="0.5" fill={tint} />
          <path d="M6 26.5h28l-1.5 2.5h-25Z" fill="#9a9a9a" />
        </>
      )}
      {art === "box" && (
        <>
          <path d="M8 14 20 8l12 6v13l-12 6-12-6Z" fill="#ffffff" fillOpacity="0.9" stroke={ink} strokeWidth="0.5" />
          <path d="M8 14 20 20l12-6M20 20v13" fill="none" stroke={ink} strokeWidth="0.75" />
        </>
      )}
      {art === "earbuds" && (
        <g>
          <path d="M12.2 11.2a3.7 3.7 0 0 1 3.7 3.7v7.2a1.6 1.6 0 0 1-3.2 0v-3.6a3.7 3.7 0 0 1-.5-7.3Z" style={BODY} />
          <path d="M27.8 11.2a3.7 3.7 0 0 0-3.7 3.7v7.2a1.6 1.6 0 0 0 3.2 0v-3.6a3.7 3.7 0 0 0 .5-7.3Z" style={BODY} />
          <path d="M10.5 25.8h19v1.6a5 5 0 0 1-5 5h-9a5 5 0 0 1-5-5Z" style={BODY} />
          <rect x="18" y="27.6" width="4" height="1.1" rx="0.55" fill="#ffffff" fillOpacity="0.7" />
        </g>
      )}
      {art === "on-ear" && (
        <g transform="translate(0 -0.4)">
          <path d="M11.5 23v-3.5a8.5 8.5 0 0 1 17 0V23" fill="none" style={{ stroke: "var(--ac-art-body, #2b2b2b)" }} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="11.5" cy="25.5" r="5" style={BODY} />
          <circle cx="28.5" cy="25.5" r="5" style={BODY} />
          <circle cx="11.5" cy="25.5" r="2.4" fill="#ffffff" fillOpacity="0.28" />
          <circle cx="28.5" cy="25.5" r="2.4" fill="#ffffff" fillOpacity="0.28" />
        </g>
      )}
      {art === "headphones" && (
        <g transform="translate(0 -0.9)">
          <path d="M10 24v-4a10 10 0 0 1 20 0v4" fill="none" style={{ stroke: "var(--ac-art-body, #2b2b2b)" }} strokeWidth="2.5" strokeLinecap="round" />
          <rect x="7.5" y="22" width="6" height="11" rx="2.5" style={BODY} />
          <rect x="26.5" y="22" width="6" height="11" rx="2.5" style={BODY} />
        </g>
      )}
    </svg>
  );
}

export type LineItem = {
  name: string;
  detail?: string;
  price?: string;
  qty?: number;
  art?: ProductArt;
  tint?: string;
  /** Your own image instead of the illustration. Best cut out (transparent), so it sits on the tile in both themes. */
  image?: string;
  /** The image brings its own white backdrop: its tile stays white on a dark card too. */
  opaque?: boolean;
};

export function Thumb({ item, size = 40 }: { item: LineItem; size?: number }) {
  return (
    <span className={s.thumb} data-photo={item.image ? "" : undefined} data-opaque={item.image && item.opaque ? "" : undefined} style={{ width: size, height: size }}>
      {item.image ? (
        // Product photos get room around them, so the product never runs edge to edge.
        <img src={item.image} alt="" className={s.photo} />
      ) : (
        <Art art={item.art} tint={item.tint} size={size} />
      )}
      {item.qty && item.qty > 1 ? <span className={s.qty}>{item.qty}</span> : null}
    </span>
  );
}

export function Item({
  item,
  price = true,
  priceHidden,
}: {
  item: LineItem;
  price?: boolean;
  /** Keeps the place of the price and fades it in once it is due. */
  priceHidden?: boolean;
}) {
  return (
    <div className={s.item}>
      <Thumb item={item} />
      <span className={s.itemText}>
        <span className={s.itemName}>{item.name}</span>
        {item.detail && <span className={s.itemDetail}>{item.detail}</span>}
      </span>
      {price && item.price && (
        <span className={s.itemPrice} data-hidden={priceHidden ? "" : undefined} aria-hidden={priceHidden || undefined}>
          {item.price}
        </span>
      )}
    </div>
  );
}

const AVATARS = [
  ["#e9e5ff", "#4b3fc9"],
  ["#dff3e6", "#1b7a43"],
  ["#ffe8d6", "#b45309"],
  ["#dcecff", "#1f5fbf"],
  ["#fde2ec", "#b4235a"],
  ["#ececec", "#4a4a4a"],
];

function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

export function Avatar({ name, size = "md", src }: { name: string; size?: "sm" | "md"; src?: string }) {
  const [bg, fg] = AVATARS[hash(name) % AVATARS.length];
  return (
    <span className={s.avatar} data-size={size} style={{ "--ac-av": bg, "--ac-av-fg": fg } as CSSProperties} title={name}>
      {src ? <img src={src} alt="" width="100%" height="100%" style={{ borderRadius: "inherit", objectFit: "cover" }} /> : initials(name)}
    </span>
  );
}

export function Avatars({ names, max = 4 }: { names: string[]; max?: number }) {
  const shown = names.slice(0, max);
  return (
    <span className={s.stack} role="img" aria-label={names.join(", ")}>
      {shown.map((name) => (
        <Avatar key={name} name={name} size="sm" />
      ))}
    </span>
  );
}

export function Skeleton({ width, height = 12, radius, style }: { width: number | string; height?: number; radius?: number; style?: CSSProperties }) {
  return <span className={s.skel} style={{ width, height, borderRadius: radius, ...style }} aria-hidden />;
}

/* ---------- Map ---------- */

type Pt = [number, number];

/** The map is drawn in this box; markers are placed in the same units. */
const MAP_W = 340;
const MAP_H = 150;

function routeLength(points: Pt[]) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return total;
}

/** Splits a polyline at `t` (0 to 1) into the part behind and the part ahead. */
function splitRoute(points: Pt[], t: number): { behind: Pt[]; ahead: Pt[]; at: Pt } {
  const total = routeLength(points);
  let goal = total * Math.min(1, Math.max(0, t));
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (goal <= seg) {
      const k = seg === 0 ? 0 : goal / seg;
      const at: Pt = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      return { behind: [...points.slice(0, i), at], ahead: [at, ...points.slice(i)], at };
    }
    goal -= seg;
  }
  const end = points[points.length - 1];
  return { behind: points, ahead: [end], at: end };
}

const toPath = (points: Pt[]) => points.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");

/* ---------- Real maps ---------- */

export type GeoPoint = { lat: number; lng: number };

/**
 * What a card wants to show on its map, in real coordinates. Pass
 * `renderMap` to a card and draw this with Mapbox, Google Maps, MapLibre or
 * a static map image; the card keeps its frame, radius and overlay chip.
 * Without `renderMap` the card draws its built-in placeholder map.
 */
export type MapRequest = {
  kind: "place" | "delivery" | "ride" | "flight";
  /** Describes the map for screen readers. */
  label: string;
  /** Width over height of the frame the map is drawn into. */
  aspect: number;
  markers: { role: "destination" | "origin" | "you" | "pickup" | "dropoff" | "vehicle"; at?: GeoPoint }[];
  /** Polyline for the route or trip, start to end. */
  route?: GeoPoint[];
  /** 0 to 1: how far along the route the vehicle or plane is. */
  progress?: number;
  /** The status of the card, to style the map (for example grey once a trip is over). */
  status: string;
};

export type RenderMap = (request: MapRequest) => ReactNode;

/** The frame a real map is drawn into: same size, radius and edge as the placeholder. */
export function MapFrame({ label, aspect, chip, children }: { label: string; aspect: number; chip?: ReactNode; children: ReactNode }) {
  return (
    <div className={s.map} style={{ aspectRatio: String(aspect) }} role="img" aria-label={label}>
      <div className={s.mapCustom}>{children}</div>
      {chip && <span className={s.mapChip}>{typeof chip === "string" ? <TextSwap value={chip} /> : chip}</span>}
    </div>
  );
}

/**
 * Follows a 0 to 1 value with a soft ease, frame by frame. The route and the
 * vehicle both read it, so the line never runs ahead of the vehicle.
 */
export function useEasedProgress(target: number | undefined, ms = 700) {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const from = current.current;
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (target === undefined || from === undefined || reduce) {
      current.current = target;
      setShown(target);
      return;
    }
    if (Math.abs(target - from) < 1e-5) return;
    const start = performance.now();
    let raf = 0;
    const step = () => {
      const k = Math.min(1, (performance.now() - start) / ms);
      const eased = 1 - (1 - k) ** 3;
      current.current = from + (target - from) * eased;
      setShown(current.current);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return shown;
}

/** A picture of a vehicle from straight above, nose to the right. Sizes in map pixels (a card's map is 340 wide). */
export type VehicleArt = { src: string; width: number; height: number };

/**
 * A vehicle lying flat in the map, part of the drawing like the streets. A new
 * picture fades over the old one, so a change of car never blinks.
 */
export function MapSprite({ art, x, y, angle, air }: { art: VehicleArt; x: number; y: number; angle: number; air?: boolean }) {
  const [items, setItems] = useState([{ key: 0, art }]);
  const last = items[items.length - 1];
  if (last.art.src !== art.src) setItems([last, { key: last.key + 1, art }]);
  useEffect(() => {
    if (items.length < 2) return;
    const t = setTimeout(() => setItems((all) => all.slice(-1)), 520);
    return () => clearTimeout(t);
  }, [items]);
  return (
    <g className={s.sprite} data-air={air ? "" : undefined} transform={`translate(${x} ${y})`}>
      <g transform={`rotate(${angle})`}>
        {items.map((it, i) => {
          const out = i < items.length - 1;
          // The one on show follows the prop, so a new size counts even when the picture stays.
          const { src, width, height } = out ? it.art : art;
          return (
            <g key={it.key} className={s.spriteItem} data-first={it.key === 0 ? "" : undefined} data-out={out ? "" : undefined}>
              <image href={src} x={-width / 2} y={-height / 2} width={width} height={height} />
            </g>
          );
        })}
      </g>
    </g>
  );
}

/** Where a vehicle is and where it points: averaged over a stretch of road, so it steers through corners. */
function steer(points: Pt[], t: number, reach = 8) {
  const total = routeLength(points);
  const at = (d: number) => splitRoute(points, Math.min(1, Math.max(0, t + d / total))).at;
  let x = 0;
  let y = 0;
  for (let i = -8; i <= 8; i++) {
    const p = at((i / 8) * reach);
    x += p[0] / 17;
    y += p[1] / 17;
  }
  const [a, b] = [at(-reach), at(reach)];
  return { x, y, angle: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI };
}

export const MAP_ASPECT = { tall: 340 / 150, short: 340 / 124 };

export type MapMarker =
  | { kind: "pin"; at: Pt; label?: string }
  /** `live` marks where the person is right now and pulses. `passed` is a start left behind: grey, and under the vehicle. */
  | { kind: "dot"; at: Pt; hollow?: boolean; live?: boolean; passed?: boolean; label?: string };

export const MAP_POINTS = {
  center: [178, 78] as Pt,
  /** A route through the street grid, start to end. */
  route: [
    [46, 106],
    [46, 96],
    [118, 96],
    [118, 58],
    [214, 58],
    [214, 40],
    [290, 40],
  ] as Pt[],
};

/**
 * A drawn city map: blocks, a park, a river and two avenues. No tiles, no
 * key, works offline and in both themes. Pass a route to draw a trip, and
 * `progress` to place a vehicle along it.
 */
export function MapView({
  label,
  markers = [],
  route,
  progress,
  vehicle,
  art,
  chip,
  short,
  dashed,
  faded,
}: {
  label: string;
  markers?: MapMarker[];
  route?: Pt[];
  /** 0 to 1: where the vehicle is along the route. */
  progress?: number;
  vehicle?: "car" | "truck";
  /** A picture of the vehicle, instead of the round marker. */
  art?: VehicleArt;
  chip?: ReactNode;
  /** A shorter crop for compact cards. */
  short?: boolean;
  /** Dotted route, for walking directions. */
  dashed?: boolean;
  /** Greys the route, for trips that are over. */
  faded?: boolean;
}) {
  const vb = short ? { x: 0, y: 4, w: MAP_W, h: 124 } : { x: 0, y: 0, w: MAP_W, h: MAP_H };
  const place = (p: Pt) => ({ left: `${((p[0] - vb.x) / vb.w) * 100}%`, top: `${((p[1] - vb.y) / vb.h) * 100}%` });
  const shown = useEasedProgress(progress);
  const split = route && shown !== undefined ? splitRoute(route, shown) : null;
  const VehicleIcon = vehicle === "truck" ? Icon.truck : Icon.car;

  return (
    <div className={s.map} style={{ aspectRatio: `${vb.w} / ${vb.h}` }} role="img" aria-label={label}>
      <svg viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} preserveAspectRatio="xMidYMid slice" aria-hidden>
        <rect className={s.mapLand} x="0" y="0" width={MAP_W} height={MAP_H} />
        {/* River */}
        <path className={s.mapWater} d="M250 150 C262 128 290 120 312 104 C326 94 334 82 340 74 L340 150 Z" />
        {/* Park */}
        <rect className={s.mapPark} x="128" y="68" width="76" height="20" rx="3" />
        <circle className={s.mapPark} cx="26" cy="20" r="20" />
        {/* Blocks */}
        {[
          [56, 6, 52, 30],
          [56, 46, 52, 40],
          [8, 46, 28, 40],
          [128, 6, 76, 40],
          [128, 98, 76, 44],
          [224, 6, 56, 24],
          [224, 50, 56, 36],
          [300, 6, 40, 24],
          [300, 50, 40, 20],
          [56, 106, 52, 40],
          [8, 128, 28, 22],
          [224, 98, 26, 30],
        ].map(([x, y, w, h]) => (
          <rect key={`${x}-${y}`} className={s.mapBlock} x={x} y={y} width={w} height={h} rx="2.5" />
        ))}
        {/* Streets */}
        <g>
          {[
            "M0 96 H340",
            "M0 40 H340",
            "M46 0 V150",
            "M118 0 V150",
            "M214 0 V150",
            "M290 0 V96",
          ].map((d) => (
            <g key={d}>
              <path className={s.mapRoadEdge} d={d} strokeWidth="9" />
              <path className={s.mapRoad} d={d} strokeWidth="8" />
            </g>
          ))}
          {["M0 58 H118 M214 58 H340", "M0 118 H118", "M118 140 H214"].map((d) => (
            <g key={d}>
              <path className={s.mapRoadEdge} d={d} strokeWidth="5.5" />
              <path className={s.mapRoad} d={d} strokeWidth="4.5" />
            </g>
          ))}
        </g>
        {/* Route */}
        {route && !split && !dashed && (
          <>
            <path className={s.mapRouteBase} d={toPath(route)} strokeWidth="6" />
            {!faded && <path className={s.mapRoute} d={toPath(route)} strokeWidth="3" />}
          </>
        )}
        {route && dashed && <path className={s.mapRoute} data-dashed="" d={toPath(route)} strokeWidth="3.5" />}
        {split && (
          <>
            <path className={s.mapRouteBase} d={toPath(split.behind)} strokeWidth="3" />
            <path className={s.mapRouteBase} d={toPath(split.ahead)} strokeWidth="6" />
            <path className={s.mapRoute} d={toPath(split.ahead)} strokeWidth="3" />
          </>
        )}
        {markers.map((m, i) => m.kind === "dot" && m.passed && <circle key={i} className={s.dotPassed} cx={m.at[0]} cy={m.at[1]} r="4.85" />)}
        {/* Drawn into the map, not laid over it: circle, icon and route share one position and never round apart. */}
        {split && art && route && <MapSprite art={art} {...steer(route, shown ?? 0)} />}
        {split && vehicle && !art && (
          <g className={s.vehicle} transform={`translate(${split.at[0]} ${split.at[1]})`}>
            <circle className={s.vehicleRing} r="13" />
            <circle className={s.vehicleBody} r="11" />
            {/* The car glyph sits low in its box. */}
            <g transform={`translate(-6 ${vehicle === "car" ? -6.5 : -6})`}>
              <VehicleIcon size={12} />
            </g>
          </g>
        )}
      </svg>

      {markers.map((m, i) =>
        m.kind === "pin" ? (
          <span key={i} className={cx(s.marker, s.pin)} style={place(m.at)} aria-hidden>
            <svg width="22" height="28" viewBox="0 0 22 28">
              <path className={s.pinBody} d="M11 0C4.92 0 0 4.85 0 10.83 0 18.2 9.1 26.6 10.2 27.6a1.2 1.2 0 0 0 1.6 0C12.9 26.6 22 18.2 22 10.83 22 4.85 17.08 0 11 0Z" />
              <circle className={s.pinDot} cx="11" cy="10.8" r="3.6" />
            </svg>
          </span>
        ) : m.passed ? null : (
          <span key={i} className={s.marker} style={place(m.at)} aria-hidden>
            {m.live && (
              <>
                <span className={s.radar} />
                <span className={s.radar} data-late="" />
              </>
            )}
            <span className={s.dot} data-hollow={m.hollow ? "" : undefined} />
          </span>
        ),
      )}

      {chip && <span className={s.mapChip}>{typeof chip === "string" ? <TextSwap value={chip} /> : chip}</span>}
    </div>
  );
}

export { s as agentCardStyles };

/* ---------- Icon tile (for cards without a brand, like routines) ---------- */

export function IconTile({ icon, size = "md" }: { icon: IconName; size?: "md" | "lg" }) {
  const Glyph = Icon[icon];
  return (
    <span className={s.logo} data-size={size} data-tile="" aria-hidden>
      <Glyph size={size === "lg" ? 16 : 12} />
    </span>
  );
}

/* ---------- Star rating ---------- */

export function Rating({ value, onChange, label = "Rate" }: { value: number; onChange?: (next: number) => void; label?: string }) {
  const [hover, setHover] = useState(0);
  // How many stars the first pick lit: only that one is celebrated, a correction just changes the colour.
  const [pop, setPop] = useState<number | null>(null);
  const pick = (next: number) => {
    setPop(pop === null && !value ? next : 0);
    onChange?.(next);
  };
  const shown = hover || value;
  if (!onChange) {
    return (
      <span className={s.rating} role="img" aria-label={`Rated ${value} out of 5`}>
        <Icon.star size={12} />
        <span className={s.num}>{value.toFixed(1)}</span>
      </span>
    );
  }
  return (
    <span className={s.stars} role="radiogroup" aria-label={label} onPointerLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          // One tab stop; arrows move between the stars.
          tabIndex={(value || 1) === n ? 0 : -1}
          className={s.star}
          data-on={n <= shown ? "" : undefined}
          onPointerEnter={() => setHover(n)}
          onClick={() => pick(n)}
          onKeyDown={(event) => {
            const step = event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : 0;
            if (!step) return;
            event.preventDefault();
            const next = Math.min(5, Math.max(1, n + step));
            pick(next);
            const sibling = (event.currentTarget.parentElement?.children[next - 1] as HTMLButtonElement | undefined);
            sibling?.focus();
          }}
        >
          <span className={s.starShape} data-pop={n <= (pop ?? 0) && n <= value ? "" : undefined} style={{ "--i": n - 1 } as CSSProperties}>
            <Icon.star size={20} />
          </span>
        </button>
      ))}
    </span>
  );
}

export function Chip({ children, lead }: { children: ReactNode; lead?: ReactNode }) {
  return (
    <span className={s.chip} data-plain={lead ? undefined : ""}>
      {lead}
      <span>{children}</span>
    </span>
  );
}

/* ---------- Handler warnings ---------- */

const warned = new Set<string>();

/**
 * Actions only move a card on when their handler is passed, so a card never
 * claims "Paid" or "Sent" for something that did not happen. In development
 * this says which handler is missing.
 */
export function warnNoHandler(card: string, handler: string) {
  const env = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV;
  if (env === "production") return;
  const key = `${card}:${handler}`;
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(`[aicss] ${card}: pass \`${handler}\` to make this action work. Without it the card stays as it is.`);
}


/* ---------- Payment card logos ---------- */

export type CardBrand = "visa" | "mastercard" | "amex" | "card";

const CARD_NAMES: Record<CardBrand, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  card: "Card",
};

/**
 * The network mark on a small card-shaped badge, the way wallets and
 * checkouts show a saved card. Falls back to a plain card outline.
 */
export function CardLogo({ brand = "card" }: { brand?: CardBrand }) {
  return (
    <span className={s.cardLogo} data-brand={brand} role="img" aria-label={CARD_NAMES[brand]}>
      {brand === "visa" && (
        // Drawn on the whole badge: a smaller svg lands on a half pixel and gets snapped upwards.
        <svg viewBox="0 0 28 18" width="28" height="18" aria-hidden>
          <path
            transform="translate(3.5 -1.49) scale(0.875)"
            fill="var(--ac-visa, #1434cb)"
            d="M9.11 8.26 5.97 15.76H3.92L2.37 9.78c-.09-.37-.17-.5-.46-.66C1.45 8.86.68 8.63 0 8.48l.05-.22h3.3c.42 0 .8.28.89.76l.82 4.34 2.02-5.1zm8.04 5.05c.01-1.98-2.74-2.09-2.72-2.97.01-.27.26-.56.82-.63a3.66 3.66 0 0 1 1.91.34l.34-1.59a5.2 5.2 0 0 0-1.81-.33c-1.92 0-3.27 1.02-3.28 2.48-.01 1.08.96 1.68 1.7 2.04.76.37 1.01.6 1 .93 0 .5-.6.73-1.16.73-.97.02-1.54-.26-1.99-.47l-.35 1.64c.45.21 1.29.39 2.16.4 2.04 0 3.37-1.01 3.38-2.57m5.06 2.45H24l-1.57-7.5h-1.65a.88.88 0 0 0-.83.55l-2.9 6.95h2.03l.4-1.12h2.5zm-2.16-2.66 1.02-2.81.59 2.81zm-8.16-4.84-1.6 7.5H8.34l1.6-7.5z"
          />
        </svg>
      )}
      {brand === "mastercard" && (
        <svg viewBox="0 0 28 18" width="28" height="18" aria-hidden>
          <g transform="translate(3 2.125) scale(0.9167)">
            <circle cx="7.5" cy="7.5" r="7" fill="#eb001b" />
            <circle cx="16.5" cy="7.5" r="7" fill="#f79e1b" />
            <path d="M12 2.14a7 7 0 0 1 0 10.72 7 7 0 0 1 0-10.72Z" fill="#ff5f00" />
          </g>
        </svg>
      )}
      {brand === "amex" && (
        <svg viewBox="0 0 28 18" width="28" height="18" aria-hidden>
          <rect width="28" height="18" fill="#016fd0" />
          <text
            x="14"
            y="11.6"
            fill="#ffffff"
            fontSize="7.4"
            fontWeight="800"
            textAnchor="middle"
            fontFamily="Arial, Helvetica, sans-serif"
            letterSpacing="0.2"
          >
            AMEX
          </text>
        </svg>
      )}
      {brand === "card" && <Icon.card size={12} />}
    </span>
  );
}

/** "Visa ending 4242" with its network badge in front. */
export function PayMethod({ brand, label }: { brand?: CardBrand; label: ReactNode }) {
  return (
    <span className={s.payMethod}>
      <CardLogo brand={brand} />
      <span>{label}</span>
    </span>
  );
}
