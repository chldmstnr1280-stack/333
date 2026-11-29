import { useState } from 'react';
import { shortWon, won } from '../lib/format';

/** 도넛 차트 + 범례 */
export function Donut({ data, total, center }: { data: { label: string; value: number; color: string }[]; total?: number; center?: string }) {
  const sum = total ?? data.reduce((a, d) => a + d.value, 0);
  const R = 52, r = 34, C = 2 * Math.PI * ((R + r) / 2), W = R - r;
  let acc = 0;
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 120 120" className="w-32 h-32 shrink-0 -rotate-90" role="img" aria-label="카테고리별 비중">
        <circle cx="60" cy="60" r={(R + r) / 2} fill="none" stroke="rgb(var(--sunken))" strokeWidth={W} />
        {sum > 0 &&
          data.map((d) => {
            const len = (d.value / sum) * C;
            const el = (
              <circle key={d.label} cx="60" cy="60" r={(R + r) / 2} fill="none" stroke={d.color} strokeWidth={W} strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`} strokeDashoffset={-acc}>
                <title>{`${d.label} ${won(d.value)}`}</title>
              </circle>
            );
            acc += len;
            return el;
          })}
        {center && (
          <text x="60" y="64" textAnchor="middle" className="fill-ink" fontSize="13" fontWeight="600" transform="rotate(90 60 60)">
            {center}
          </text>
        )}
      </svg>
      <ul className="flex-1 min-w-0 space-y-1.5">
        {data.slice(0, 7).map((d) => (
          <li key={d.label} className="flex items-center gap-2 text-[13px]">
            <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: d.color }} />
            <span className="flex-1 truncate">{d.label}</span>
            <span className="tabular-nums text-muted">{sum ? Math.round((d.value / sum) * 100) : 0}%</span>
          </li>
        ))}
        {data.length > 7 && <li className="text-xs text-faint">외 {data.length - 7}개</li>}
      </ul>
    </div>
  );
}

/** 월별 막대 비교 (수입/지출 등 2계열) + 선택 시 값 표시 */
export function MonthBars({ items, series }: { items: { label: string; values: number[] }[]; series: { name: string; color: string }[] }) {
  const [sel, setSel] = useState(items.length - 1);
  const max = Math.max(1, ...items.flatMap((i) => i.values));
  const H = 120;
  const cur = items[sel];
  return (
    <div>
      <div className="flex gap-3 text-xs text-muted mb-2">
        {series.map((s, k) => (
          <span key={s.name} className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-sm" style={{ background: s.color }} />
            {s.name} <b className="font-semibold text-ink tabular-nums">{cur ? shortWon(cur.values[k]) : ''}</b>
          </span>
        ))}
      </div>
      <div className="flex items-end gap-2" style={{ height: H + 20 }}>
        {items.map((it, i) => (
          <button key={it.label} className="flex-1 flex flex-col items-center gap-1" onClick={() => setSel(i)} aria-label={it.label}>
            <div className="flex items-end gap-[3px] w-full justify-center" style={{ height: H }}>
              {it.values.map((v, k) => (
                <div key={k} className="w-[38%] max-w-[16px] rounded-t-[3px]" style={{ height: `${Math.max(v > 0 ? 2 : 0, (v / max) * H)}px`, background: series[k].color, opacity: i === sel ? 1 : 0.45 }} />
              ))}
            </div>
            <span className={`text-[11px] ${i === sel ? 'text-ink font-semibold' : 'text-faint'}`}>{it.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** 연속 근무일(막대) + 수면/컨디션(선) 복합 차트 */
export function StreakChart({ points }: { points: { date: string; streak: number; sleep?: number; overall?: number }[] }) {
  const [sel, setSel] = useState<number | null>(null);
  const W = 340, H = 150, P = { l: 22, r: 22, t: 10, b: 20 };
  const n = points.length;
  const iw = W - P.l - P.r, ih = H - P.t - P.b;
  const bw = iw / n;
  const maxStreak = Math.max(3, ...points.map((p) => p.streak));
  const x = (i: number) => P.l + i * bw + bw / 2;
  const ySleep = (v: number) => P.t + ih - (Math.min(v, 12) / 12) * ih;
  const yCond = (v: number) => P.t + ih - ((v - 1) / 4) * ih;
  const path = (key: 'sleep' | 'overall', y: (v: number) => number) => {
    let d = '';
    let pen = false;
    points.forEach((p, i) => {
      const v = p[key];
      if (v == null) { pen = false; return; }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };
  const sp = sel != null ? points[sel] : null;
  return (
    <div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted mb-1.5">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-beige" />연속 근무일</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-[#5E7FA0]" />수면(시간)</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-sage-deep" />컨디션(1~5)</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none" onPointerLeave={() => setSel(null)}>
        {[0, 0.5, 1].map((f) => (
          <line key={f} x1={P.l} x2={W - P.r} y1={P.t + ih * f} y2={P.t + ih * f} stroke="rgb(var(--line))" strokeDasharray="2 3" />
        ))}
        <text x={2} y={P.t + 4} fontSize="8" className="fill-faint">12h</text>
        <text x={2} y={P.t + ih + 3} fontSize="8" className="fill-faint">0</text>
        <text x={W - 2} y={P.t + 4} fontSize="8" textAnchor="end" className="fill-faint">5</text>
        <text x={W - 2} y={P.t + ih + 3} fontSize="8" textAnchor="end" className="fill-faint">1</text>
        {points.map((p, i) => (
          <rect key={p.date} x={P.l + i * bw + bw * 0.15} width={bw * 0.7} y={P.t + ih - (p.streak / maxStreak) * ih * 0.6} height={(p.streak / maxStreak) * ih * 0.6} rx="1.5" fill="rgb(var(--beige))" opacity={sel == null || sel === i ? 0.9 : 0.4} />
        ))}
        <path d={path('sleep', ySleep)} fill="none" stroke="#5E7FA0" strokeWidth="1.6" strokeLinejoin="round" />
        <path d={path('overall', yCond)} fill="none" stroke="rgb(var(--sage-deep))" strokeWidth="1.8" strokeLinejoin="round" />
        {points.map((p, i) => (
          <g key={`d${p.date}`}>
            {p.sleep != null && <circle cx={x(i)} cy={ySleep(p.sleep)} r={sel === i ? 3 : 1.6} fill="#5E7FA0" />}
            {p.overall != null && <circle cx={x(i)} cy={yCond(p.overall)} r={sel === i ? 3.2 : 1.8} fill="rgb(var(--sage-deep))" />}
          </g>
        ))}
        {points.map((p, i) =>
          i % 7 === 0 || (i === n - 1 && i % 7 > 3) ? (
            <text key={`t${p.date}`} x={x(i)} y={H - 5} fontSize="8.5" textAnchor="middle" className="fill-faint">
              {Number(p.date.slice(5, 7))}/{Number(p.date.slice(8))}
            </text>
          ) : null,
        )}
        {sel != null && <line x1={x(sel)} x2={x(sel)} y1={P.t} y2={P.t + ih} stroke="rgb(var(--muted))" strokeWidth="0.6" />}
        {points.map((p, i) => (
          <rect key={`h${p.date}`} x={P.l + i * bw} y={0} width={bw} height={H} fill="transparent" onPointerEnter={() => setSel(i)} onPointerDown={() => setSel(i)} />
        ))}
      </svg>
      <div className="h-5 text-xs text-muted tabular-nums">
        {sp ? (
          <>
            {Number(sp.date.slice(5, 7))}/{Number(sp.date.slice(8))} · {sp.streak ? `연속 ${sp.streak}일째 근무` : '휴무'} · 수면 {sp.sleep ?? '-'}h · 컨디션 {sp.overall ?? '-'}
          </>
        ) : (
          '그래프를 눌러 날짜별 값을 확인하세요'
        )}
      </div>
    </div>
  );
}

/** 가로 비교 막대 */
export function CompareBars({ rows, max, fmt }: { rows: { label: string; value: number; color?: string; note?: string }[]; max: number; fmt: (n: number) => string }) {
  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="flex justify-between text-[13px] mb-1">
            <span>{r.label}{r.note && <span className="text-faint text-xs ml-1">{r.note}</span>}</span>
            <span className="tabular-nums font-medium">{Number.isFinite(r.value) ? fmt(r.value) : '-'}</span>
          </div>
          <div className="h-2 rounded-full bg-sunken overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${Number.isFinite(r.value) && max > 0 ? Math.min(100, (r.value / max) * 100) : 0}%`, background: r.color ?? 'rgb(var(--sage-deep))' }} />
          </div>
        </div>
      ))}
    </div>
  );
}
