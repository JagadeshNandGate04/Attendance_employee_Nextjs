'use client';

import { useEffect, useRef, useState } from 'react';

/* Earthy Warm themed calendar. Value format: "YYYY-MM-DD" (same as <input type="date">). */

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const pad = (n: number) => String(n).padStart(2, '0');
const toISO = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const parse = (v: string) =>
  ISO.test(v) ? { y: Number(v.slice(0, 4)), m: Number(v.slice(5, 7)) - 1, d: Number(v.slice(8, 10)) } : null;

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const todayISO = () => {
  const now = new Date();
  return toISO(now.getFullYear(), now.getMonth(), now.getDate());
};

const displayDate = (value: string) => {
  if (!ISO.test(value)) return '';
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

type DatePickerProps = {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  ariaLabel: string;
  align?: 'left' | 'right';
};

export default function DatePicker({
  value,
  onChange,
  min,
  max,
  placeholder = 'Select date',
  ariaLabel,
  align = 'left',
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  // No `new Date()` during render/prerender (Next.js rejects it in Client Components).
  // The real "today" is read after mount and the visible month is set when the popup opens.
  const [view, setView] = useState(() => {
    const p = parse(value);
    return { y: p?.y ?? 2000, m: p?.m ?? 0 };
  });
  const [today, setToday] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setToday(todayISO());
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = () => {
    if (!open) {
      const p = parse(value) ?? parse(todayISO())!;
      setView({ y: p.y, m: p.m });
    }
    setOpen((current) => !current);
  };

  const shiftMonth = (delta: number) =>
    setView((current) => {
      const total = current.y * 12 + current.m + delta;
      return { y: Math.floor(total / 12), m: ((total % 12) + 12) % 12 };
    });

  const firstWeekday = new Date(view.y, view.m, 1).getDay();
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const isDisabled = (iso: string) => (min && ISO.test(min) && iso < min) || (max && ISO.test(max) && iso > max);
  const pick = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  const navBtn =
    'flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

  return (
    <div ref={rootRef} className="relative mt-2">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
        className={`flex w-full items-center justify-between gap-2 rounded-2xl border bg-white px-4 py-3 text-left text-sm font-semibold shadow-xs outline-none transition hover:border-[#707C65]/60 focus-visible:border-[#5D6953] focus-visible:ring-2 focus-visible:ring-[#5D6953]/20 ${
          open ? 'border-[#5D6953] ring-2 ring-[#5D6953]/20' : 'border-[#E5DDCE]'
        } ${value ? 'text-stone-900' : 'font-medium text-stone-400'}`}
      >
        <span>{displayDate(value) || placeholder}</span>
        <svg className="h-4 w-4 shrink-0 text-[#5D6953]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`${ariaLabel} calendar`}
          className={`absolute top-full z-30 mt-2 w-[19rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#E5DDCE] bg-white shadow-[0_16px_40px_rgba(72,60,45,0.18)] ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="flex items-center justify-between gap-2 bg-gradient-to-br from-[#5D6953] to-[#414B3A] px-4 py-3 text-white">
            <button type="button" aria-label="Previous month" onClick={() => shiftMonth(-1)} className={navBtn}>
              <span aria-hidden="true">‹</span>
            </button>
            <span className="text-sm font-black tracking-wide">
              {MONTHS[view.m]} {view.y}
            </span>
            <button type="button" aria-label="Next month" onClick={() => shiftMonth(1)} className={navBtn}>
              <span aria-hidden="true">›</span>
            </button>
          </div>

          <div className="p-3">
            <div className="grid grid-cols-7 gap-1 pb-1">
              {WEEKDAYS.map((day) => (
                <span key={day} className="py-1 text-center text-xs font-black uppercase text-[#9B6A38]">
                  {day}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((day, index) => {
                if (day === null) return <span key={`blank-${index}`} />;
                const iso = toISO(view.y, view.m, day);
                const selected = iso === value;
                const disabled = Boolean(isDisabled(iso));
                const isToday = iso === today;
                return (
                  <button
                    key={iso}
                    type="button"
                    disabled={disabled}
                    aria-pressed={selected}
                    aria-label={displayDate(iso)}
                    onClick={() => pick(iso)}
                    className={`h-9 rounded-xl text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#5D6953] ${
                      selected
                        ? 'bg-[#5D6953] text-white shadow-sm'
                        : disabled
                          ? 'cursor-not-allowed text-stone-300'
                          : `text-stone-700 hover:bg-[#EAF0E6] hover:text-[#46513F] ${
                              isToday ? 'border border-[#C85D44] text-[#C85D44]' : ''
                            }`
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#ECE3D3] bg-[#FAF7F0] px-4 py-2.5">
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              className="rounded-lg px-2 py-1 text-xs font-bold text-stone-500 transition hover:text-[#C85D44]"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={!today || Boolean(isDisabled(today))}
              onClick={() => pick(today)}
              className="rounded-lg bg-[#C87961] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#B86A54] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}