/**
 * Callback ref for a "Recent …" rail, same behaviour as the design prototype: the rail scrolls up with the
 * page until it reaches the top of the content area, then sticks there while the charts keep scrolling.
 * Its height is capped to the visible area so a long list scrolls inside the rail.
 *
 *   <div ref={stickyRailRef} className="an-card an-rail"> … </div>
 *
 * A plain function (not a hook), so it can be added to a component without touching hook order.
 */
const cleanups = new WeakMap<HTMLElement, () => void>();

function scrollParent(el: HTMLElement): HTMLElement | null {
  let p = el.parentElement;
  while (p && p !== document.body) {
    const oy = getComputedStyle(p).overflowY;
    if ((oy === "auto" || oy === "scroll") && p.scrollHeight > p.clientHeight) return p;
    p = p.parentElement;
  }
  return null; // the window scrolls
}

export function stickyRailRef(el: HTMLElement | null): void {
  if (!el) return;
  cleanups.get(el)?.();

  const apply = () => {
    const sc = scrollParent(el);
    const viewH = sc ? sc.clientHeight : window.innerHeight;
    // When the window scrolls, the app's fixed header covers the top of the screen; <main> reserves that
    // space as padding-top, so stick just below it.
    const top = sc ? 0 : parseFloat(getComputedStyle(el.closest("main") ?? document.body).paddingTop) || 0;
    el.style.position = "sticky";
    el.style.top = `${top}px`;
    el.style.alignSelf = "flex-start";
    el.style.maxHeight = `${Math.max(240, viewH - top - 16)}px`;
  };

  apply();
  const t1 = window.setTimeout(apply, 300);
  const t2 = window.setTimeout(apply, 1200);
  window.addEventListener("resize", apply);

  cleanups.set(el, () => {
    window.clearTimeout(t1);
    window.clearTimeout(t2);
    window.removeEventListener("resize", apply);
  });
}
