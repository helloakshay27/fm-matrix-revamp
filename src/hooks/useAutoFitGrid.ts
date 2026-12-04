import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type GridLayout from "react-grid-layout";

/**
 * The grid runs on a fine 4px row (20px step with the 16px gap) so a card can wrap its content
 * tightly; the coded/saved layouts are still authored in the old 48px-row units. `toFine` /
 * `fromFine` convert at the react-grid-layout boundary.
 */
export const FINE_ROW_HEIGHT = 4;
export const FINE_MARGIN = 16;
const OLD_STEP = 48 + 16;
const FINE_STEP = FINE_ROW_HEIGHT + FINE_MARGIN;
const SCALE = OLD_STEP / FINE_STEP; // 3.2

export const toFine = (layout: GridLayout.Layout[]): GridLayout.Layout[] =>
  layout.map((it) => ({
    ...it,
    y: Math.round(it.y * SCALE),
    h: Math.max(1, Math.round(it.h * SCALE)),
    minH: it.minH === undefined ? undefined : Math.max(1, Math.round(it.minH * SCALE)),
  }));

export const fromFine = (layout: GridLayout.Layout[]): GridLayout.Layout[] =>
  layout.map((it) => ({
    ...it,
    y: Math.round(it.y / SCALE),
    h: Math.max(1, Math.round(it.h / SCALE)),
    minH: it.minH === undefined ? undefined : Math.max(1, Math.round(it.minH / SCALE)),
  }));

interface Options {
  rowHeight?: number;
  margin?: number;
  /** Re-measure when this changes (e.g. active tab). */
  resetKey?: string;
  storageKey?: string;
  /** Card keys that sit in one row and must share the tallest card's height. */
  equalGroups?: string[][];
}

/**
 * Sizes every react-grid-layout card to its own content so cards don't open with a blank gap
 * below them. The grid item is briefly switched to `height:auto` to read its natural height
 * (synchronously, before paint), then converted to grid rows. Cards the user has resized by
 * hand are left alone.
 */
export function useAutoFitGrid(containerRef: RefObject<HTMLElement>, opts: Options = {}) {
  const { rowHeight = FINE_ROW_HEIGHT, margin = FINE_MARGIN, resetKey = "", storageKey, equalGroups } = opts;
  const groupsRef = useRef(equalGroups);
  groupsRef.current = equalGroups;
  const [fit, setFit] = useState<Record<string, number>>({});
  const manual = useRef<Set<string>>(new Set());

  useEffect(() => {
    manual.current = new Set();
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(`${storageKey}-manual`);
      if (raw) manual.current = new Set(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, [storageKey, resetKey]);

  const measure = useCallback(() => {
    const root = containerRef.current;
    if (!root) return;
    const next: Record<string, number> = {};
    root.querySelectorAll<HTMLElement>(".react-grid-item[chart_code]").forEach((el) => {
      const key = (el.getAttribute("chart_code") || "").replace(/^fm-/, "");
      if (!key || manual.current.has(key)) return;
      const prevHeight = el.style.height;
      el.style.height = "auto";
      const natural = el.offsetHeight;
      el.style.height = prevHeight;
      if (natural <= 0) return;
      next[key] = Math.max(1, Math.ceil((natural + margin) / (rowHeight + margin)));
    });
    groupsRef.current?.forEach((group) => {
      const present = group.filter((k) => next[k] !== undefined);
      if (present.length < 2) return;
      const tallest = Math.max(...present.map((k) => next[k]));
      present.forEach((k) => (next[k] = tallest));
    });
    setFit((prev) => {
      const keys = Object.keys(next);
      if (keys.length === Object.keys(prev).length && keys.every((k) => prev[k] === next[k])) return prev;
      return next;
    });
  }, [containerRef, rowHeight, margin]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, 120);
    };
    schedule();
    const mo = new MutationObserver(schedule);
    mo.observe(root, { childList: true, subtree: true, characterData: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.clearTimeout(timer);
      mo.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, [containerRef, measure, resetKey]);

  const markManual = useCallback(
    (key: string) => {
      manual.current.add(key);
      if (storageKey) {
        try {
          localStorage.setItem(`${storageKey}-manual`, JSON.stringify([...manual.current]));
        } catch {
          /* ignore */
        }
      }
    },
    [storageKey]
  );

  const clearManual = useCallback(() => {
    manual.current = new Set();
    if (storageKey) {
      try {
        localStorage.removeItem(`${storageKey}-manual`);
      } catch {
        /* ignore */
      }
    }
    measure();
  }, [storageKey, measure]);

  const applyFit = useCallback(
    (layout: GridLayout.Layout[]): GridLayout.Layout[] =>
      toFine(layout).map((item) => {
        const h = fit[item.i];
        if (!h || manual.current.has(item.i)) return item;
        return { ...item, h, minH: Math.min(item.minH ?? h, h) };
      }),
    [fit]
  );

  return { applyFit, markManual, clearManual };
}
