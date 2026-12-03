import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface ModuleTab {
  name: string;
  label?: string;
  count?: number;
}

interface Props {
  tabs: ModuleTab[];
  active: string | null;
  onSelect: (name: string) => void;
}

/**
 * Single-row, horizontally scrolling module tabs (scrollbar hidden, edge
 * arrows on overflow). Deliberately avoids role="tablist"/"tab": global
 * theme.css rules target those roles and force wrapping + restyle tabs.
 */
export const ModuleTabStrip: React.FC<Props> = ({ tabs, active, onSelect }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({
      left: el.scrollLeft > 1,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    });
  }, []);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update, tabs.length]);

  // Keep the active tab in view, scrolling only the strip (not the page)
  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    const btn = el.querySelector<HTMLElement>(
      `[data-module-tab="${CSS.escape(active)}"]`
    );
    if (!btn) return;
    const pad = 32; // room for the edge arrows
    if (btn.offsetLeft - pad < el.scrollLeft) {
      el.scrollTo({ left: btn.offsetLeft - pad, behavior: "smooth" });
    } else if (
      btn.offsetLeft + btn.offsetWidth + pad >
      el.scrollLeft + el.clientWidth
    ) {
      el.scrollTo({
        left: btn.offsetLeft + btn.offsetWidth + pad - el.clientWidth,
        behavior: "smooth",
      });
    }
  }, [active]);

  const scrollBy = (dir: 1 | -1) =>
    ref.current?.scrollBy({
      left: dir * ref.current.clientWidth * 0.6,
      behavior: "smooth",
    });

  return (
    <div className="relative min-w-0 flex-1 flex items-center rounded-lg border border-gray-200 bg-gray-50">
      {edges.left && (
        <button
          type="button"
          aria-label="Scroll modules left"
          onClick={() => scrollBy(-1)}
          className="absolute left-0 inset-y-0 z-10 w-8 flex items-center justify-center rounded-l-lg bg-gradient-to-r from-gray-50 via-gray-50 to-transparent text-gray-500 hover:text-gray-900"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}
      <div
        ref={ref}
        onScroll={update}
        className="relative min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex flex-nowrap w-max gap-0.5 p-0.5">
          {tabs.map(({ name, label, count = 0 }) => {
            const isActive = active === name;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={isActive}
                data-module-tab={name}
                onClick={() => onSelect(name)}
                className={`h-8 px-3 rounded-md text-[13px] whitespace-nowrap inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 ${
                  isActive
                    ? "bg-white text-gray-900 font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-gray-200"
                    : "text-gray-500 font-medium hover:text-gray-900"
                }`}
              >
                {label || name}
                {count > 0 && (
                  <span
                    className={`min-w-[18px] h-[18px] px-1 rounded text-[10px] font-semibold inline-flex items-center justify-center ${
                      isActive ? "bg-brand text-white" : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      {edges.right && (
        <button
          type="button"
          aria-label="Scroll modules right"
          onClick={() => scrollBy(1)}
          className="absolute right-0 inset-y-0 z-10 w-8 flex items-center justify-center rounded-r-lg bg-gradient-to-l from-gray-50 via-gray-50 to-transparent text-gray-500 hover:text-gray-900"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export default ModuleTabStrip;
