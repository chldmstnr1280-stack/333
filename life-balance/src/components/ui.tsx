import { useEffect, useState, type ReactNode } from 'react';
import { num } from '../lib/format';

export function Field({ label, hint, children, className = '', group }: { label: string; hint?: ReactNode; children: ReactNode; className?: string; group?: boolean }) {
  const C = group ? 'div' : 'label';
  return (
    <C className={`block ${className}`} role={group ? 'group' : undefined} aria-label={group ? label : undefined}>
      <span className="block text-[13px] text-muted mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-xs text-faint mt-1">{hint}</span>}
    </C>
  );
}

export function MoneyInput({ value, onChange, placeholder = '0', autoFocus }: { value: number; onChange: (n: number) => void; placeholder?: string; autoFocus?: boolean }) {
  const [text, setText] = useState(value ? num(value) : '');
  useEffect(() => {
    const cur = Number(text.replace(/[^0-9]/g, '')) || 0;
    if (cur !== value) setText(value ? num(value) : '');
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="relative">
      <input
        inputMode="numeric"
        className="input pr-8 text-right tabular-nums"
        value={text}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onChange={(e) => {
          const n = Number(e.target.value.replace(/[^0-9]/g, '')) || 0;
          setText(n ? num(n) : '');
          onChange(n);
        }}
      />
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted text-sm">원</span>
    </div>
  );
}

export function NumInput({ value, onChange, step = 1, suffix, placeholder }: { value: number | undefined; onChange: (n: number | undefined) => void; step?: number; suffix?: string; placeholder?: string }) {
  return (
    <div className="relative">
      <input
        type="number"
        inputMode="decimal"
        step={step}
        className={`input tabular-nums ${suffix ? 'pr-10' : ''}`}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
      />
      {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted text-sm">{suffix}</span>}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, size = 'md' }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; size?: 'sm' | 'md' }) {
  return (
    <div className="flex p-1 rounded-xl bg-sunken" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded-[10px] ${size === 'sm' ? 'h-8 text-[13px]' : 'h-9 text-sm'} font-medium transition-colors ${value === o.value ? 'bg-surface text-ink shadow-sm' : 'text-muted'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, sub }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; sub?: ReactNode }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="w-full flex items-center justify-between gap-3 py-2.5 text-left" role="switch" aria-checked={checked}>
      <span>
        <span className="block text-[15px]">{label}</span>
        {sub && <span className="block text-xs text-muted mt-0.5">{sub}</span>}
      </span>
      <span className={`relative shrink-0 w-11 h-[26px] rounded-full transition-colors ${checked ? 'bg-sage-deep' : 'bg-line'}`}>
        <span className={`absolute top-[3px] w-5 h-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[21px]' : 'left-[3px]'}`} />
      </span>
    </button>
  );
}

export function Score({ value, onChange, labels, invert }: { value?: number; onChange: (v: number | undefined) => void; labels?: [string, string]; invert?: boolean }) {
  return (
    <div>
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => {
          const on = value === n;
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange(on ? undefined : n)}
              className={`h-10 rounded-lg text-[15px] font-semibold tabular-nums transition-colors ${on ? (invert ? 'bg-beige text-ink' : 'bg-sage-deep text-white') : 'bg-sunken text-muted'}`}
            >
              {n}
            </button>
          );
        })}
      </div>
      {labels && (
        <div className="flex justify-between text-[11px] text-faint mt-1 px-0.5">
          <span>{labels[0]}</span>
          <span>{labels[1]}</span>
        </div>
      )}
    </div>
  );
}

export function Chips({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button key={o} type="button" onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])} className={`px-3 h-8 rounded-full text-[13px] border transition-colors ${on ? 'bg-sage-soft border-sage text-ink' : 'border-line text-muted'}`}>
            {o}
          </button>
        );
      })}
    </div>
  );
}

export function Progress({ value, color = 'rgb(var(--sage-deep))', h = 6 }: { value: number; color?: string; h?: number }) {
  const v = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div className="w-full rounded-full bg-sunken overflow-hidden" style={{ height: h }}>
      <div className="h-full rounded-full" style={{ width: `${v}%`, background: color }} />
    </div>
  );
}

export function Section({ title, action, children, className = '' }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`mt-6 ${className}`}>
      {(title || action) && (
        <div className="flex items-end justify-between mb-2 px-1">
          {title && <h3 className="text-[13px] font-semibold text-muted tracking-wide">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-surface border border-line/70 ${className}`}>{children}</div>;
}

export function Row({ left, right, sub, onClick, dot }: { left: ReactNode; right?: ReactNode; sub?: ReactNode; onClick?: () => void; dot?: string }) {
  const C = onClick ? 'button' : 'div';
  return (
    <C onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 text-left ${onClick ? 'active:bg-sunken' : ''}`}>
      {dot && <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: dot }} />}
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] truncate">{left}</span>
        {sub && <span className="block text-xs text-muted mt-0.5 truncate">{sub}</span>}
      </span>
      {right != null && <span className="shrink-0 text-[15px] tabular-nums text-right">{right}</span>}
    </C>
  );
}

export function Divided({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-line/70">{children}</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-5 text-center text-sm text-faint">{children}</p>;
}

export function PrimaryButton({ children, onClick, disabled, type = 'button' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; type?: 'button' | 'submit' }) {
  return (
    <button type={type} disabled={disabled} onClick={onClick} className="w-full h-12 rounded-xl bg-sage-deep text-white font-semibold text-[15px] disabled:opacity-40 active:opacity-90">
      {children}
    </button>
  );
}

export function Stat({ label, value, sub, tone }: { label: ReactNode; value: ReactNode; sub?: ReactNode; tone?: 'plus' | 'minus' | 'muted' }) {
  const c = tone === 'plus' ? 'text-plus' : tone === 'minus' ? 'text-minus' : tone === 'muted' ? 'text-muted' : '';
  return (
    <div className="min-w-0">
      <div className="text-xs text-muted truncate">{label}</div>
      <div className={`mt-0.5 text-[17px] font-semibold tabular-nums tracking-tight truncate ${c}`}>{value}</div>
      {sub && <div className="text-[11px] text-faint mt-0.5 truncate">{sub}</div>}
    </div>
  );
}

export const Icon = {
  plus: (p: { size?: number }) => (
    <svg width={p.size ?? 22} height={p.size ?? 22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
  ),
  chevL: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
  ),
  chevR: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
  ),
  gear: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
  ),
};
