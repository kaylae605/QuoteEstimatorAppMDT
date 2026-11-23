import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import type { Tone } from '../lib/jobs';
import { CameraIcon, ChevronDown } from './Icons';
import { monthLabel } from '../lib/format';

/* ---------- Pill ---------- */
export function Pill({ tone = 'neutral', round, children }: { tone?: Tone | 'on-navy'; round?: boolean; children: ReactNode }) {
  return <span className={`pill pill--${tone}${round ? ' pill--round' : ''}`}>{children}</span>;
}

/* ---------- Field ---------- */
export function Field({
  label,
  error,
  children,
  htmlFor,
}: {
  label: string;
  error?: string;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className={`field${error ? ' field--error' : ''}`}>
      <label className="field__label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error && <span className="field__error">{error}</span>}
    </div>
  );
}

/* ---------- Photo (real image or placeholder) ---------- */
export function PhotoView({ src, label, className = '' }: { src: string; label?: string; className?: string }) {
  if (src.startsWith('placeholder:')) {
    const name = src.slice('placeholder:'.length);
    const text = label ?? (/^\d+$/.test(name) ? `Photo ${name}` : name[0]!.toUpperCase() + name.slice(1));
    return (
      <div className={`photo--placeholder ${className}`} role="img" aria-label={text}>
        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <CameraIcon />
          {text}
        </span>
      </div>
    );
  }
  return <img src={src} alt={label ?? 'Job photo'} className={className} />;
}

/** Row of customer photos; tap one to enlarge. */
export function PhotoStrip({ photos, height = 64 }: { photos: string[]; height?: number }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <div className="photo-strip">
        {photos.map((p, i) => (
          <button key={i} type="button" className="photo" style={{ height }} onClick={() => setOpen(p)} aria-label={`Open photo ${i + 1}`}>
            <PhotoView src={p} />
          </button>
        ))}
      </div>
      {open && (
        <button type="button" className="lightbox" onClick={() => setOpen(null)} aria-label="Close photo">
          <PhotoView src={open} />
        </button>
      )}
    </>
  );
}

/* ---------- Month picker ---------- */
export function MonthPicker({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="row" style={{ minHeight: 32 }}>
      <h2 className="section-title">{monthLabel(value)}</h2>
      <label className="month-picker">
        Month <ChevronDown />
        <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Change month">
          {options.map((m) => (
            <option key={m} value={m}>
              {monthLabel(m)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

/* ---------- Toasts ---------- */
const ToastContext = createContext<(msg: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = useCallback((m: string) => {
    setMsg(m);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(null), 2600);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/* ---------- Empty state ---------- */
export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;
