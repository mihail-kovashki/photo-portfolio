"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A row of pills that scrolls sideways below lg and wraps from there up. An edge fades only
 * while there is more past it, so the last pill reads clearly once you reach it. The pill
 * marked aria-current is brought into view when `active` changes.
 */
export function PillRow({ label, active, className = "", children }: { label: string; active?: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const row = ref.current;
    if (!row) return;
    const left = row.scrollLeft > 4;
    const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 4;
    setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
  }, []);

  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    row.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", measure);
    };
  }, [measure]);

  useEffect(() => {
    const row = ref.current;
    const current = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && current) row.scrollTo({ left: current.offsetLeft - row.offsetLeft - (row.clientWidth - current.offsetWidth) / 2 });
  }, [active]);

  const mask =
    more.left || more.right
      ? `linear-gradient(to right, ${more.left ? "transparent, black 3rem" : "black"}, ${more.right ? "black calc(100% - 3rem), transparent" : "black"})`
      : undefined;
  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      style={{ maskImage: mask, WebkitMaskImage: mask }}
      className={`scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 py-1.5 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 ${className}`}
    >
      {children}
    </div>
  );
}
