import { useEffect, useState, type ReactNode } from 'react';
import { num } from '../lib/format';
import { CAT, CATS, type Cat } from '../lib/values';

export function CatChips({ value, onChange, max }: { value: Cat[]; onChange: (v: Cat[]) => void; max?: number }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {CATS.map((c) => {
        const i = value.indexOf(c.key);
        const on = i >= 0;
        return (
          <button key={c.key} type="button" aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== c.key) : max && value.length >= max ? [...value.slice(1), c.key] : [...value, c.key])}
            className={`relative text-left rounded-2xl px-3.5 py-3 border transition-colors ${on ? 'border-transparent' : 'border-line bg-surface'}`}
            style={on ? { background: `${c.color}1F`, boxShadow: `inset 0 0 0 1.5px ${c.color}` } : undefined}>
            <span className="flex items-center gap-1.5 text-[15px] font-semibold"><span className="w-2 h-2 rounded-full" style={{ background: c.color }} />{c.name}</span>
            <span className="block text-xs text-muted mt-0.5">{c.desc}</span>
            {on && max && max > 1 && <span className="absolute top-2.5 right-3 text-xs font-bold" style={{ color: c.color }}>{i + 1}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Pills({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o);
        return <button key={o} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])} className={`px-3.5 h-10 rounded-full text-[14px] border transition-colors ${on ? 'bg-sage-deep border-sage-deep text-white' : 'border-line bg-surface text-ink'}`}>{o}</button>;
      })}
    </div>
  );
}

export function CatTag({ cat }: { cat: Cat }) {
  const c = CAT[cat];
  return <span className="inline-flex items-center gap-1 px-2 h-6 rounded-full text-[12px] font-medium" style={{ background: `${c.color}1F`, color: c.color }}>{c.short}</span>;
}

export function MoneyInput({ value, onChange, placeholder = '0', id }: { value: number; onChange: (n: number) => void; placeholder?: string; id?: string }) {
  const [t, setT] = useState(value ? num(value) : '');
  useEffect(() => { if ((Number(t.replace(/\D/g, '')) || 0) !== value) setT(value ? num(value) : ''); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="relative">
      <input id={id} inputMode="numeric" className="input pr-9 text-right tabular-nums text-[18px] font-semibold" value={t} placeholder={placeholder}
        onChange={(e) => { const n = Number(e.target.value.replace(/\D/g, '')) || 0; setT(n ? num(n) : ''); onChange(n); }} />
      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted">원</span>
    </div>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl bg-surface p-5 ${className}`}>{children}</div>;
}

export function H({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="flex items-end justify-between mt-8 mb-3 px-1"><h2 className="text-[18px] font-bold">{children}</h2>{action}</div>;
}

export function Bar({ value, color }: { value: number; color: string }) {
  return <div className="h-2 rounded-full bg-sunken overflow-hidden"><div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} /></div>;
}
