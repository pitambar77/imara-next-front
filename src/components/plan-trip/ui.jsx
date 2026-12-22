"use client";

import { useState } from "react";

const selected = "border-[#D87028] bg-white text-[#3C2313] shadow-sm";
const idle = "border-[#efe9e2] bg-[#faf7f3] text-[#7a6353] hover:border-[#D87028]/50";
const focus = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D87028] focus-visible:ring-offset-2";

function Check() {
  return (
    <span className="absolute right-2 top-2 z-10 grid h-6 w-6 place-items-center rounded-full bg-[#D87028] text-sm text-white">✓</span>
  );
}

export function Photo({ src, className = "" }) {
  return (
    <span aria-hidden className={`block w-full bg-gradient-to-br from-[#f8e6d7] to-[#eed3bd] ${className}`}>
      <span className="block h-full w-full bg-cover bg-center" style={{ backgroundImage: `url("${src}")` }} />
    </span>
  );
}

export function ImageCard({ active, onClick, image, label }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={`relative overflow-hidden rounded-2xl border-2 transition ${active ? selected : idle} ${focus}`}>
      {active && <Check />}
      <Photo src={image} className="h-28 sm:h-36" />
      <span className="block py-4 text-sm font-medium uppercase">{label}</span>
    </button>
  );
}

export function Pill({ active, onClick, children, disabled }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} disabled={disabled}
      className={`rounded-2xl border-2 px-5 py-3 text-sm transition disabled:cursor-not-allowed disabled:opacity-35 ${active ? selected : idle} ${focus}`}>
      {children}
    </button>
  );
}

export function InfoCard({ active, onClick, badge, children }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={`relative flex h-full w-full flex-col items-center overflow-visible rounded-2xl border-2 pb-4 transition ${active ? selected : idle} ${focus}`}>
      {badge && (
        <span className="absolute -top-3 rounded bg-[#f6d9c2] px-3 py-1 text-xs font-medium text-[#3C2313]">{badge}</span>
      )}
      {active && <Check />}
      {children}
    </button>
  );
}

export function Counter({ label, hint, value, min, max = 30, onChange }) {
  const round = `grid h-10 w-10 place-items-center rounded-full border border-[#d9c9bb] text-xl text-[#3C2313] disabled:opacity-30 ${focus}`;
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 text-sm uppercase text-[#9a7f6b]">
        {label}
        {hint && <span className="block text-xs normal-case">{hint}</span>}
      </span>
      <button type="button" className={round} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`Fewer ${label}`}>−</button>
      <span className="w-8 text-center" aria-live="polite">{value}</span>
      <button type="button" className={round} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`More ${label}`}>+</button>
    </div>
  );
}

export function SeasonBadge({ title, season }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center justify-center gap-3" aria-live="polite">
      <span className="uppercase text-[#9a7f6b]">{title}</span>
      <span className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
        <button type="button" aria-expanded={open} aria-label={`${season.label}: show season guide`}
          onClick={() => setOpen(true)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          className={`flex items-center gap-3 rounded-full ${focus}`}>
          <span className={`rounded-full px-5 py-2 text-sm font-medium ${season.tone}`}>{season.label}</span>
          <span className="grid h-6 w-6 place-items-center rounded-full border border-[#c9b8a8] text-xs text-[#9a7f6b]">?</span>
        </button>
        {open && (
          <span role="tooltip" className="absolute left-1/2 top-full z-20 block w-72 -translate-x-1/2 pt-3 text-left">
            <span className="block rounded-2xl border border-[#efe9e2] bg-[#faf7f3] p-5 shadow-lg">
              <span className="block text-lg text-[#3C2313]">{season.icon} {season.label}</span>
              <span className={`mt-3 block rounded-full px-3 py-1.5 text-center text-sm ${season.tone}`}>{season.range}</span>
              <span className="mt-3 block text-sm text-[#7a6353]">{season.note}</span>
            </span>
          </span>
        )}
      </span>
    </div>
  );
}
