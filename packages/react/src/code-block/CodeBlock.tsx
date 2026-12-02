"use client";

import styles from "./CodeBlock.module.css";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type CopyState = "idle" | "copied" | "failed";

/** Writes text to the clipboard, falling back to execCommand where the
    async Clipboard API is missing or blocked (insecure origins, iframes). */
export async function copyCodeText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.left = "0";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

/** Scroll cue for a horizontally scrolling code body. Only marks the element
    once its code is wider than the card, then sets how far each edge fades
    (up to 16px, shrinking as that edge is reached). Writes straight to the
    element, so scrolling never re-renders the block. */
export function useCodeScrollFade(ref: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 1) {
        el.removeAttribute("data-overflow");
        return;
      }
      const x = Math.max(0, Math.min(max, el.scrollLeft));
      el.style.setProperty("--cb-fl", `${Math.min(16, x)}px`);
      el.style.setProperty("--cb-fr", `${Math.min(16, max - x)}px`);
      el.setAttribute("data-overflow", "");
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    el.addEventListener("scroll", schedule, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    ro?.observe(el);
    if (el.firstElementChild) ro?.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", schedule);
      ro?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}

const LABELS: Record<CopyState, string> = { idle: "Copy", copied: "Copied", failed: "Failed" };

/** The header copy action. The label column animates its width between
    "Copy", "Copied" and "Failed", so the button grows to the left only. */
export function CodeBlockCopy({
  text,
  disabled = false,
  label = "Copy code",
}: {
  text: string | (() => string);
  disabled?: boolean;
  label?: string;
}) {
  const [state, setState] = useState<CopyState>("idle");
  const [width, setWidth] = useState<number | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const labels = useRef<HTMLSpanElement>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  useIsoLayoutEffect(() => {
    const measure = () => {
      const el = labels.current?.querySelector<HTMLElement>(`[data-key="${state}"]`);
      if (el) setWidth(el.offsetWidth);
    };
    measure();
    // Web fonts can land after the first measure and change the width.
    document.fonts?.ready.then(measure).catch(() => {});
  }, [state]);

  const copy = async () => {
    if (disabled) return;
    const ok = await copyCodeText(typeof text === "function" ? text() : text);
    setState(ok ? "copied" : "failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), ok ? 1200 : 2000);
  };

  return (
    <button
      type="button"
      className={styles.cbCopy}
      data-state={state}
      disabled={disabled}
      onClick={copy}
      aria-label={state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label}
    >
      <span className={styles.cbCopyIcons} aria-hidden="true">
        <svg data-on={state === "idle"} viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.5" /><path d="M5 15a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2" /></svg>
        <svg data-on={state === "copied"} viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m4.5 12.75 6 6 9-13.5" /></svg>
        <svg data-on={state === "failed"} viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.25M12 16.25v.25" /></svg>
      </span>
      <span ref={labels} className={styles.cbCopyLabel} style={{ width }} aria-hidden="true">
        {(Object.keys(LABELS) as CopyState[]).map((k) => (
          <span key={k} data-key={k} data-on={state === k}>{LABELS[k]}</span>
        ))}
      </span>
      <span className={styles.cbSrOnly} role="status">
        {state === "copied" ? "Copied to clipboard" : state === "failed" ? "Copy failed" : ""}
      </span>
    </button>
  );
}

export function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const lines = code.split("\n");
  const bodyRef = useRef<HTMLDivElement>(null);
  useCodeScrollFade(bodyRef, [code]);
  return (
    <div className={styles.cb}>
      <div className={styles.cbHead}>
        <span className={styles.cbFile}>
          <svg className={styles.cbIcon} viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="m8 6-6 6 6 6M16 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span className={styles.cbLang}>{lang}</span>
        </span>
        <CodeBlockCopy text={code} />
      </div>
      <div ref={bodyRef} className={styles.cbBody}>
        <div className={styles.cbLines}>
          {lines.map((line, i) => (
            <div className={styles.cbRow} key={i}>
              <span className={styles.cbLn}>{i + 1}</span>
              <code className={styles.cbCode}>{line || " "}</code>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
