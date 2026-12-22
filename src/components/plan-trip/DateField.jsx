"use client";

import { useEffect, useRef, useState } from "react";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const pad = (n) => String(n).padStart(2, "0");
const toIso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const parse = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const ring = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D87028]";

// Themed date picker. All values are "YYYY-MM-DD" strings.
export default function DateField({ label, value, min, max, rangeStart, rangeEnd, onChange, align = "left" }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ y: 2000, m: 0 });
  const box = useRef(null);
  const trigger = useRef(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e) => !box.current?.contains(e.target) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const toggle = () => {
    const d = parse(value || min);
    setView({ y: d.getFullYear(), m: d.getMonth() });
    setOpen(!open);
  };

  const shift = (step) => {
    const d = new Date(view.y, view.m + step, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  const blanks = (new Date(view.y, view.m, 1).getDay() + 6) % 7; // week starts Monday
  const count = new Date(view.y, view.m + 1, 0).getDate();
  const monthStart = toIso(view.y, view.m, 1);
  const monthEnd = toIso(view.y, view.m, count);
  const arrow = `grid h-8 w-8 place-items-center rounded-full text-lg text-[#D87028] hover:bg-[#f6d9c2] disabled:opacity-25 disabled:hover:bg-transparent ${ring}`;

  return (
    <div ref={box} className="relative text-center text-sm text-[#7a6353]" onKeyDown={(e) => e.key === "Escape" && open && close()}>
      <span className="block">{label}</span>
      <button ref={trigger} type="button" onClick={toggle} aria-haspopup="dialog" aria-expanded={open}
        className={`mt-2 flex min-w-[9.5rem] items-center gap-2 rounded-xl border bg-white px-4 py-3.5 text-[#3C2313] ${open ? "border-[#D87028]" : "border-[#e8ded5]"} ${ring}`}>
        <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 text-[#D87028]" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
        {value ? parse(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Select date"}
      </button>

      {open && (
        <div role="dialog" aria-label={`Choose ${label}`}
          className={`absolute top-full z-30 mt-2 w-72 rounded-2xl border border-[#efe9e2] bg-white p-4 shadow-xl ${align === "right" ? "right-0" : "left-0"}`}>
          <div className="flex items-center justify-between">
            <button type="button" className={arrow} disabled={monthStart <= min} onClick={() => shift(-1)} aria-label="Previous month">‹</button>
            <span className="font-semibold text-[#3C2313]" aria-live="polite">
              {new Date(view.y, view.m).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
            </span>
            <button type="button" className={arrow} disabled={!!max && monthEnd >= max} onClick={() => shift(1)} aria-label="Next month">›</button>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-y-1 text-center">
            {WEEKDAYS.map((d) => <span key={d} className="text-xs font-medium text-[#9a7f6b]">{d}</span>)}
            {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
            {Array.from({ length: count }, (_, i) => {
              const day = toIso(view.y, view.m, i + 1);
              const chosen = day === rangeStart || day === rangeEnd;
              const between = rangeStart && rangeEnd && day > rangeStart && day < rangeEnd;
              return (
                <button key={day} type="button" disabled={day < min || (!!max && day > max)} aria-pressed={chosen}
                  aria-label={parse(day).toDateString()} onClick={() => { onChange(day); close(); }}
                  className={`mx-auto grid h-9 w-9 place-items-center rounded-full disabled:cursor-not-allowed disabled:text-[#d3c6bb] disabled:hover:bg-transparent ${
                    chosen ? "bg-[#D87028] font-semibold text-white" : between ? "bg-[#f8e6d7] text-[#3C2313]" : "text-[#3C2313] hover:bg-[#f6d9c2]"} ${ring}`}>
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
