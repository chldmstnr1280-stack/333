import type { ReactNode, CSSProperties } from 'react';
import { SENSATION_MAP, rgba, type SensationId } from '../lib/sensations';

type IconName =
  | 'home' | 'map' | 'leaf' | 'book' | 'user' | 'back' | 'close' | 'brush' | 'eraser' | 'undo' | 'redo'
  | 'trash' | 'plus' | 'minus' | 'expand' | 'play' | 'pause' | 'restart' | 'stop' | 'chevron' | 'arrow'
  | 'download' | 'upload' | 'shield' | 'sparkle' | 'tag' | 'check' | 'clock' | 'flip';

const PATHS: Record<IconName, ReactNode> = {
  home: <><path d="M4 11.5 12 5l8 6.5" /><path d="M6.5 10v9h11v-9" /><path d="M10 19v-4.5h4V19" /></>,
  map: <><circle cx="12" cy="5.5" r="2.4" /><path d="M8.5 10.5c1-1 2.2-1.5 3.5-1.5s2.5.5 3.5 1.5l.8 5.5h-2.2l-.6 4.5h-3l-.6-4.5H7.7z" /></>,
  leaf: <><path d="M5 19c0-8 5-13 14-14-.5 9-5.5 14-14 14Z" /><path d="M5 19c3-4 6-7 9.5-9" /></>,
  book: <><path d="M4 5.5c3-1 5.5-.8 8 1 2.5-1.8 5-2 8-1V18c-3-1-5.5-.8-8 1-2.5-1.8-5-2-8-1z" /><path d="M12 6.5V19" /></>,
  user: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 19.5c1.2-3.5 3.8-5 7-5s5.8 1.5 7 5" /></>,
  back: <path d="M14.5 5.5 8 12l6.5 6.5" />,
  close: <><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>,
  brush: <><path d="M14.5 4.5 19.5 9.5 11 18l-5-5z" /><path d="M6 13c-2 .5-2.5 2.5-2.5 6.5 4 0 6-.5 6.5-2.5" /></>,
  eraser: <><path d="m4.5 15.5 9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8l-7.3 7.3H8z" /><path d="M9 10.9 14.9 16.8" /><path d="M11.2 18.8H20" /></>,
  undo: <><path d="M8.5 6.5 4.5 10.5l4 4" /><path d="M4.5 10.5H14a5 5 0 0 1 0 10h-3" /></>,
  redo: <><path d="M15.5 6.5l4 4-4 4" /><path d="M19.5 10.5H10a5 5 0 0 0 0 10h3" /></>,
  trash: <><path d="M5 7h14" /><path d="M9.5 7V5h5v2" /><path d="M7 7l1 12.5h8L17 7" /></>,
  plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
  minus: <path d="M5 12h14" />,
  expand: <><path d="M4.5 9V4.5H9" /><path d="M19.5 9V4.5H15" /><path d="M4.5 15v4.5H9" /><path d="M19.5 15v4.5H15" /></>,
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  pause: <><path d="M9 5.5v13" /><path d="M15 5.5v13" /></>,
  restart: <><path d="M5 12a7 7 0 1 0 2.1-5" /><path d="M5 4.5V8h3.5" /></>,
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="2" />,
  chevron: <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />,
  arrow: <><path d="M4.5 12h15" /><path d="m13.5 6 6 6-6 6" /></>,
  download: <><path d="M12 4.5v10" /><path d="m7.5 10.5 4.5 4.5 4.5-4.5" /><path d="M5 19.5h14" /></>,
  upload: <><path d="M12 15V5" /><path d="M7.5 9 12 4.5 16.5 9" /><path d="M5 19.5h14" /></>,
  shield: <><path d="M12 3.5 19 6v5.5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6z" /><path d="M12 8.5v4" /><path d="M12 15.5h.01" /></>,
  sparkle: <path d="M12 3.5c.6 4.3 2.2 6 6.5 8.5-4.3 2.5-5.9 4.2-6.5 8.5-.6-4.3-2.2-6-6.5-8.5 4.3-2.5 5.9-4.2 6.5-8.5Z" />,
  tag: <><path d="M4.5 12.5V5h7.5l8 8-7.5 7.5z" /><circle cx="8.5" cy="9" r="1.2" /></>,
  check: <path d="m5.5 12.5 4 4 9-9.5" />,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></>,
  flip: <><path d="M7 7.5h10.5l-3-3" /><path d="M17 16.5H6.5l3 3" /></>,
};

export function Icon({ name, size = 22, className = '', strokeWidth = 1.6, fill = false }: { name: IconName; size?: number; className?: string; strokeWidth?: number; fill?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}

export function Header({ title, onBack, right, backIcon = 'back' }: { title: ReactNode; onBack?: () => void; right?: ReactNode; backIcon?: 'back' | 'close' }) {
  return (
    <header className="safe-t sticky top-0 z-20 bg-ivory/90 backdrop-blur">
      <div className="relative flex h-14 items-center justify-center px-14">
        {onBack && (
          <button className="absolute left-2 grid h-11 w-11 place-items-center rounded-full text-ink active:bg-mist" onClick={onBack} aria-label={backIcon === 'close' ? '닫기' : '뒤로'}>
            <Icon name={backIcon} />
          </button>
        )}
        <h1 className="truncate text-[17px] font-semibold text-forest">{title}</h1>
        {right && <div className="absolute right-2 flex items-center">{right}</div>}
      </div>
    </header>
  );
}

export function Button({
  children, onClick, variant = 'primary', className = '', disabled, type = 'button', ariaLabel,
}: { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'soft' | 'ghost' | 'outline'; className?: string; disabled?: boolean; type?: 'button' | 'submit'; ariaLabel?: string }) {
  const base = 'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[.98] disabled:opacity-40 disabled:active:scale-100';
  const v = {
    primary: 'h-14 px-6 bg-sage-deep text-white shadow-[0_6px_18px_rgba(111,132,98,.35)] text-[16px]',
    soft: 'h-12 px-5 bg-sage-soft text-forest text-[15px]',
    ghost: 'h-11 px-4 text-muted text-[14px]',
    outline: 'h-12 px-5 border border-line bg-paper text-ink text-[15px]',
  }[variant];
  return (
    <button type={type} className={`${base} ${v} ${className}`} onClick={onClick} disabled={disabled} aria-label={ariaLabel}>
      {children}
    </button>
  );
}

export function Chip({ active, children, onClick, className = '' }: { active?: boolean; children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      className={`h-10 rounded-full border px-4 text-[14px] transition ${active ? 'border-sage-deep bg-sage-deep text-white' : 'border-line bg-paper text-ink'} ${className}`}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, className = '', label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; className?: string; label?: string }) {
  return (
    <div className={`inline-flex rounded-full bg-mist p-1 ${className}`} role="tablist" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={o.value === value}
          className={`h-9 min-w-[72px] rounded-full px-4 text-[14px] transition ${o.value === value ? 'bg-sage-deep font-semibold text-white shadow' : 'text-muted'}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Slider({ value, min, max, step = 1, onChange, label, color, valueText }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void; label: string; color?: string; valueText?: string }) {
  const pct = ((value - min) / (max - min)) * 100;
  const c = color ?? '#6F8462';
  return (
    <input
      type="range"
      className="slider"
      min={min}
      max={max}
      step={step}
      value={value}
      aria-label={label}
      aria-valuetext={valueText}
      style={{ ['--track' as string]: `linear-gradient(90deg, ${c} ${pct}%, #E2D9CB ${pct}%)` } as CSSProperties}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  );
}

export function Swatch({ id, size = 44, active }: { id: SensationId; size?: number; active?: boolean }) {
  const s = SENSATION_MAP[id];
  return (
    <span
      className="relative inline-grid shrink-0 place-items-center rounded-full"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 45% 42%, ${rgba(s.color, 0.95)} 0%, ${rgba(s.color, 0.7)} 42%, ${rgba(s.color, 0.18)} 72%, transparent 76%)`,
        boxShadow: active ? `0 0 0 2px #FFFCF6, 0 0 0 4px ${s.color}` : undefined,
      }}
      aria-hidden="true"
    >
      <span className="text-[11px] font-bold text-white/90" style={{ fontSize: Math.max(9, size * 0.26) }}>{s.mark}</span>
    </span>
  );
}

export function Dot({ id, size = 10 }: { id: SensationId; size?: number }) {
  return <span className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: SENSATION_MAP[id].color }} aria-hidden="true" />;
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl border border-line/70 bg-paper/90 p-5 shadow-[0_2px_12px_rgba(120,100,70,.05)] ${className}`}>{children}</section>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-[15px] font-semibold text-forest">{children}</h2>
      {right}
    </div>
  );
}

/** 안테나 로고 마크 */
export function AntennaMark({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M16 3c.5 5 2 6.6 6 8-4 1.4-5.5 3-6 8-.5-5-2-6.6-6-8 4-1.4 5.5-3 6-8Z" fill="#E0BA80" />
      <path d="M16 19v10" stroke="#C9A46A" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="16" cy="11" r="11" fill="none" stroke="#E0BA80" strokeOpacity=".35" strokeWidth=".8" />
    </svg>
  );
}

/** 도서관 친구 캐릭터 (이야기용 비유, 단순한 오리지널 일러스트) */
export function Friend({ who, size = 72 }: { who: 'yunseul' | 'nubi' | 'oni'; size?: number }) {
  const conf = {
    yunseul: { body: '#B9CFE0', shade: '#9DB8CF', cheek: '#E8B9BE', accent: '#E8F1F7' },
    nubi: { body: '#EFC0B2', shade: '#DFA595', cheek: '#E58F8A', accent: '#F8E0D6' },
    oni: { body: '#F2D59A', shade: '#E3BE76', cheek: '#E8A796', accent: '#FBEBC6' },
  }[who];
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
      <ellipse cx="40" cy="70" rx="22" ry="4" fill="#27443A" opacity=".08" />
      {who === 'yunseul' && <path d="M24 26c-2-8 4-14 8-10 1-6 8-8 11-3 4-4 11-1 10 6 5 0 7 6 3 9" fill={conf.body} />}
      {who === 'oni' && (
        <>
          <path d="M28 22 30 10l7 9" fill={conf.body} />
          <path d="M52 22 50 10l-7 9" fill={conf.body} />
        </>
      )}
      <path d="M14 46c0-17 11-28 26-28s26 11 26 28c0 14-11 22-26 22S14 60 14 46Z" fill={conf.body} />
      <path d="M18 54c4 8 12 12 22 12s18-4 22-12c-4 4-12 7-22 7s-18-3-22-7Z" fill={conf.shade} opacity=".6" />
      <ellipse cx="40" cy="30" rx="12" ry="5" fill={conf.accent} opacity=".7" />
      {who === 'nubi' && <path d="M22 40c6-2 10-2 18 0s12 2 18 0" stroke={conf.accent} strokeWidth="2" fill="none" opacity=".8" />}
      <circle cx="32" cy="44" r="2.6" fill="#3B3A3A" />
      <circle cx="48" cy="44" r="2.6" fill="#3B3A3A" />
      <circle cx="32.8" cy="43.2" r=".8" fill="#fff" />
      <circle cx="48.8" cy="43.2" r=".8" fill="#fff" />
      <ellipse cx="27" cy="50" rx="3.6" ry="2.2" fill={conf.cheek} opacity=".7" />
      <ellipse cx="53" cy="50" rx="3.6" ry="2.2" fill={conf.cheek} opacity=".7" />
      <path d="M37 50c1.5 1.5 4.5 1.5 6 0" stroke="#3B3A3A" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Empty({ title, desc, action }: { title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <AntennaMark size={36} />
      <p className="mt-3 text-[15px] font-medium text-ink">{title}</p>
      {desc && <p className="mt-1 text-sm leading-relaxed text-muted">{desc}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
