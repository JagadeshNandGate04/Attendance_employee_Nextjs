'use client';

import { useEffect, useRef, useState } from 'react';

/* Earthy Warm themed time picker. Value format: "HH:mm" (24h, same as <input type="time">). */

const pad = (n: number) => String(n).padStart(2, '0');

const parseTime = (value: string) => {
  const match = /^(\d{2}):(\d{2})/.exec(value);
  if (!match) return null;
  const h24 = Number(match[1]);
  const minute = Number(match[2]);
  return { h12: h24 % 12 === 0 ? 12 : h24 % 12, minute, ap: h24 >= 12 ? 'PM' : 'AM' } as const;
};

const build = (h12: number, minute: number, ap: 'AM' | 'PM') => {
  const h24 = (h12 % 12) + (ap === 'PM' ? 12 : 0);
  return `${pad(h24)}:${pad(minute)}`;
};

// Display helper, e.g. "09:30" -> "09:30 AM". Returns "" for an empty value.
export const formatTime12 = (value: string) => {
  const t = parseTime(value);
  return t ? `${pad(t.h12)}:${pad(t.minute)} ${t.ap}` : '';
};

type TimePickerProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel: string;
  align?: 'left' | 'right';
  disabled?: boolean;
};

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

export default function TimePicker({
  value,
  onChange,
  placeholder = 'Select time',
  ariaLabel,
  align = 'left',
  disabled = false,
}: TimePickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const current = parseTime(value);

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

    // Scroll selected hour/minute into view inside their own columns (not the page).
    rootRef.current?.querySelectorAll<HTMLElement>('[data-selected="true"]').forEach((el) => {
      const column = el.parentElement;
      if (column && column.dataset.scroll === 'true') {
        column.scrollTop = el.offsetTop - column.clientHeight / 2 + el.clientHeight / 2;
      }
    });

    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const base = current ?? { h12: 9, minute: 0, ap: 'AM' as const };
  const setHour = (h: number) => onChange(build(h, base.minute, base.ap));
  const setMinute = (m: number) => onChange(build(base.h12, m, base.ap));
  const setAp = (ap: 'AM' | 'PM') => onChange(build(base.h12, base.minute, ap));

  const optionClass = (active: boolean) =>
    `w-full rounded-xl px-2 py-2 text-center text-sm font-bold tabular-nums transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#5D6953] ${
      active ? 'bg-[#5D6953] text-white shadow-sm' : 'text-stone-700 hover:bg-[#EAF0E6] hover:text-[#46513F]'
    }`;

  return (
    <div ref={rootRef} className="relative mt-2">
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (!disabled) setOpen((o) => !o);
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-2xl border bg-white px-4 py-3 text-left text-sm font-semibold shadow-xs outline-none transition hover:border-[#707C65]/60 focus-visible:border-[#5D6953] focus-visible:ring-2 focus-visible:ring-[#5D6953]/20 ${
          open ? 'border-[#5D6953] ring-2 ring-[#5D6953]/20' : 'border-[#E5DDCE]'
        } ${value ? 'text-stone-900' : 'font-medium text-stone-400'} ${
          disabled ? 'cursor-not-allowed bg-[#F6F8F3] opacity-80' : ''
        }`}
      >
        <span>{formatTime12(value) || placeholder}</span>
        <svg className="h-4 w-4 shrink-0 text-[#5D6953]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`${ariaLabel} picker`}
          className={`absolute top-full z-30 mt-2 w-[17rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#E5DDCE] bg-white shadow-[0_16px_40px_rgba(72,60,45,0.18)] ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="flex items-center justify-between bg-gradient-to-br from-[#5D6953] to-[#414B3A] px-4 py-3 text-white">
            <span className="text-xs font-black uppercase tracking-wider text-[#E8EEDF]">Select time</span>
            <span className="text-sm font-black tabular-nums">{formatTime12(value) || '—'}</span>
          </div>

          <div className="grid grid-cols-[1fr_1fr_0.8fr] gap-2 p-3">
            <div>
              <p className="pb-1 text-center text-xs font-black uppercase text-[#9B6A38]">Hour</p>
              <div data-scroll="true" className="relative h-52 snap-y snap-mandatory space-y-1 overflow-y-auto overscroll-contain pr-1">
                {HOURS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    data-selected={current?.h12 === h}
                    onClick={() => setHour(h)}
                    className={`${optionClass(current?.h12 === h)} snap-center`}
                  >
                    {pad(h)}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="pb-1 text-center text-xs font-black uppercase text-[#9B6A38]">Min</p>
              <div data-scroll="true" className="relative h-52 snap-y snap-mandatory space-y-1 overflow-y-auto overscroll-contain pr-1">
                {MINUTES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    data-selected={current?.minute === m}
                    onClick={() => setMinute(m)}
                    className={`${optionClass(current?.minute === m)} snap-center`}
                  >
                    {pad(m)}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="pb-1 text-center text-xs font-black uppercase text-[#9B6A38]">AM/PM</p>
              <div className="space-y-1">
                {(['AM', 'PM'] as const).map((ap) => (
                  <button
                    key={ap}
                    type="button"
                    onClick={() => setAp(ap)}
                    className={optionClass(current?.ap === ap)}
                  >
                    {ap}
                  </button>
                ))}
              </div>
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
              onClick={() => setOpen(false)}
              className="rounded-lg bg-[#C87961] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#B86A54] active:scale-95"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}