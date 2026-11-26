import { useLayoutEffect, useState, type RefObject } from 'react';

/** Rendered width of an element, kept up to date with a ResizeObserver. */
export function useElementWidth(ref: RefObject<Element | null>, fallback = 800): number {
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(el.getBoundingClientRect().width || fallback);
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, fallback]);
  return width;
}

/**
 * How much to enlarge drawing units on small screens so vertices stay
 * finger-sized and labels stay readable. 1 on desktop, up to `max` on phones.
 */
export const touchScale = (renderedWidth: number, comfortable: number, max: number) =>
  Math.max(1, Math.min(max, comfortable / Math.max(1, renderedWidth)));
