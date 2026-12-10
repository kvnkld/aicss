"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import {
  ACTIVITY_LABELS,
  STILL_TIME,
  activityViewBox,
  createActivityRenderer,
  type ActivityKind,
} from "./engine";
import styles from "./ActivityIndicator.module.css";

export interface ActivityIndicatorProps {
  /** What the agent is doing. */
  activity: ActivityKind;
  /** Width and height in px. */
  size?: number;
  /** Hairline width. Defaults to 0.5px below 32px, 1px above. */
  strokeWidth?: number;
  /** Freeze on a still pose. */
  paused?: boolean;
  /** Accessible label. Defaults to the activity name; pass "" when a visible label sits next to it. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * A small isometric illustration of what the agent is doing:
 * a puzzle cube for thinking, keys for writing, rising steps for planning and so on.
 */
export function ActivityIndicator({
  activity,
  size = 20,
  strokeWidth,
  paused = false,
  label,
  className,
  style,
}: ActivityIndicatorProps) {
  const layer = useRef<SVGGElement>(null);
  const viewBox = useMemo(() => activityViewBox(activity), [activity]);
  const stroke = strokeWidth ?? (size < 32 ? 0.5 : 1);
  // The still pose is in the first paint, so nothing is blank before the loop starts.
  const still = useMemo(() => ({ __html: createActivityRenderer(activity)(STILL_TIME) }), [activity]);

  useEffect(() => {
    const g = layer.current;
    if (!g) return;
    const render = createActivityRenderer(activity);
    const still = paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      g.innerHTML = render(STILL_TIME);
      return;
    }
    let raf = 0;
    let visible = true;
    const start = performance.now();
    const tick = (now: number) => {
      g.innerHTML = render(now - start);
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    // Off screen, the loop sleeps; the rhythm continues where the clock is when it returns.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    io.observe(g.ownerSVGElement ?? g);
    raf = requestAnimationFrame(tick);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [activity, paused]);

  return (
    <svg
      role={label === "" ? undefined : "img"}
      aria-label={label === "" ? undefined : (label ?? ACTIVITY_LABELS[activity])}
      aria-hidden={label === "" || undefined}
      className={[styles.root, className].filter(Boolean).join(" ")}
      width={size}
      height={size}
      viewBox={viewBox}
      style={{ "--ai-stroke": `${stroke}px`, ...style } as CSSProperties}
    >
      <g ref={layer} dangerouslySetInnerHTML={still} />
    </svg>
  );
}
