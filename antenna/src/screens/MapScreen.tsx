import { useEffect, useMemo, useState } from 'react';
import BodyThumb from '../components/BodyThumb';
import { Card, Dot, Empty, Button, Header, Icon, Segmented, SectionTitle } from '../components/ui';
import { ACTIVITY_MAP, sensationRegions } from '../lib/care';
import { WEEKDAYS, addDays, addMonths, daysInMonth, md, monthStart, parseDay, seoulDate, weekStart, timeLabel } from '../lib/date';
import { go } from '../lib/nav';
import { SENSATIONS, SENSATION_MAP, countWord, josa, type SensationId } from '../lib/sensations';
import { useStore } from '../lib/store';
import type { Side } from '../lib/body';
import { RecordRow } from './Home';
import { SessionRow } from './Care';

type Period = 'day' | 'week' | 'month';

function range(period: Period, anchor: string) {
  if (period === 'day') return { from: anchor, to: anchor };
  if (period === 'week') {
    const from = weekStart(anchor);
    return { from, to: addDays(from, 6) };
  }
  const from = monthStart(anchor);
  return { from, to: addDays(from, daysInMonth(from) - 1) };
}

function periodLabel(period: Period, from: string, to: string, today: string) {
  if (period === 'day') return from === today ? `오늘 · ${md(from)}` : `${md(from)}(${WEEKDAYS[parseDay(from).getUTCDay()]})`;
  if (period === 'week') return `${md(from)} – ${from.slice(5, 7) === to.slice(5, 7) ? `${Number(to.slice(8))}일` : md(to)}`;
  const [y, m] = from.split('-').map(Number);
  return `${y}년 ${m}월`;
}

function phrase(period: Period, from: string, today: string) {
  if (period === 'day') return from === today ? '오늘' : `${md(from)}에`;
  if (period === 'week') return from === weekStart(today) ? '이번 주에' : `${md(from)} 주간에`;
  return from === monthStart(today) ? '이번 달에' : `${Number(from.slice(5, 7))}월에`;
}

export default function MapScreen() {
  const records = useStore((s) => s.records);
  const sessions = useStore((s) => s.sessions);
  const marks = useStore((s) => s.meta.showMarks);
  const today = seoulDate();
  const [period, setPeriod] = useState<Period>('week');
  const [anchor, setAnchor] = useState(today);
  const [side, setSide] = useState<Side>('front');
  const [lapse, setLapse] = useState<number | null>(null);
  const { from, to } = range(period, anchor);
  const recs = useMemo(() => records.filter((r) => r.kind === 'record' && r.date >= from && r.date <= to), [records, from, to]);
  const sess = useMemo(() => sessions.filter((s) => s.date >= from && s.date <= to), [sessions, from, to]);
  const groups = useMemo(() => recs.map((r) => r.strokes), [recs]);
  const lapseGroups = useMemo(() => (lapse == null ? null : groups.slice(0, lapse + 1)), [groups, lapse]);

  useEffect(() => {
    if (lapse == null) return;
    if (lapse >= recs.length - 1) {
      const t = setTimeout(() => setLapse(null), 1600);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setLapse((i) => (i == null ? null : i + 1)), 750);
    return () => clearTimeout(t);
  }, [lapse, recs.length]);
  useEffect(() => setLapse(null), [from, to]);

  const counts = useMemo(() => {
    const c = new Map<SensationId, number>();
    for (const r of recs) for (const id of Object.keys(r.intensities) as SensationId[]) c.set(id, (c.get(id) ?? 0) + 1);
    return SENSATIONS.filter((s) => c.has(s.id)).map((s) => ({ id: s.id, n: c.get(s.id)! })).sort((a, b) => b.n - a.n);
  }, [recs]);

  const insights = useMemo(() => {
    const out: string[] = [];
    const ph = phrase(period, from, today);
    const pairCount = new Map<string, { label: string; id: SensationId; n: number }>();
    for (const r of recs) {
      const seen = new Set<string>();
      for (const p of sensationRegions(r)) {
        const k = `${p.label}|${p.sensation}`;
        if (seen.has(k)) continue;
        seen.add(k);
        const cur = pairCount.get(k) ?? { label: p.label, id: p.sensation, n: 0 };
        cur.n++;
        pairCount.set(k, cur);
      }
    }
    const top = [...pairCount.values()].filter((x) => x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 3);
    for (const t of top) {
      out.push(`${ph} ${t.label}에서 ${josa(SENSATION_MAP[t.id].short, '을', '를')} ${countWord(t.n)} 번 기록했어요.`);
    }
    const comfortDays = new Set(recs.filter((r) => SENSATIONS.some((s) => s.comfort && r.intensities[s.id] != null)).map((r) => r.date));
    if (comfortDays.size && period !== 'day') out.push(`편안한 감각을 기록한 날이 ${comfortDays.size}일 있었어요.`);
    const ctx = new Map<string, number>();
    for (const r of recs) for (const c of r.contexts) ctx.set(c, (ctx.get(c) ?? 0) + 1);
    const topCtx = [...ctx.entries()].sort((a, b) => b[1] - a[1])[0];
    if (topCtx && topCtx[1] >= 2) out.push(`기록할 때 ‘${topCtx[0]}’ 상황을 ${countWord(topCtx[1])} 번 함께 남겼어요.`);
    if (sess.length) {
      const act = new Map<string, number>();
      for (const s of sess) act.set(s.activity, (act.get(s.activity) ?? 0) + 1);
      const fav = [...act.entries()].sort((a, b) => b[1] - a[1])[0];
      out.push(`자기돌봄을 ${countWord(sess.length)} 번 했고, ${josa(ACTIVITY_MAP[fav[0]]?.title ?? fav[0], '을', '를')} 가장 자주 했어요.`);
      const scored = sess.filter((s) => s.recoveryDelta != null);
      if (scored.length) {
        const lower = scored.filter((s) => (s.recoveryDelta ?? 0) > 0).length;
        out.push(`돌봄 후 불편감을 남긴 ${countWord(scored.length)} 번 중 ${lower ? `${countWord(lower)} 번은 스스로 느낀 불편감이 낮아졌어요` : '낮아진 기록은 아직 없어요'}.`);
      }
    }
    return out;
  }, [recs, sess, period, from, today]);

  // 전반적 불편감 흐름
  const series = useMemo(() => {
    if (period === 'day') {
      return recs.filter((r) => r.overall != null).map((r) => ({ label: timeLabel(r.createdAt).replace(/^오[전후] /, ''), v: r.overall as number }));
    }
    const n = period === 'week' ? 7 : daysInMonth(from);
    return Array.from({ length: n }, (_, i) => {
      const d = addDays(from, i);
      const vs = recs.filter((r) => r.date === d && r.overall != null).map((r) => r.overall as number);
      return { label: period === 'week' ? WEEKDAYS[parseDay(d).getUTCDay()] : String(i + 1), v: vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null };
    });
  }, [recs, period, from]);

  const shift = (n: number) => setAnchor((a) => (period === 'day' ? addDays(a, n) : period === 'week' ? addDays(a, n * 7) : addMonths(a, n)));
  const isCurrent = to >= today;

  return (
    <div>
      <Header title="나의 감각 지도" />
      <div className="mx-auto max-w-md px-5 pb-8">
        <div className="flex justify-center">
          <Segmented label="기간" value={period} onChange={(p) => { setPeriod(p); setAnchor(today); }} options={[{ value: 'day', label: '일간' }, { value: 'week', label: '주간' }, { value: 'month', label: '월간' }]} />
        </div>
        <div className="mt-3 flex items-center justify-between">
          <button className="grid h-11 w-11 place-items-center rounded-full active:bg-mist" aria-label="이전 기간" onClick={() => shift(-1)}><Icon name="back" size={20} /></button>
          <p className="text-[15px] font-semibold text-ink" aria-live="polite">{periodLabel(period, from, to, today)}</p>
          <button className="grid h-11 w-11 place-items-center rounded-full active:bg-mist disabled:opacity-30" aria-label="다음 기간" disabled={isCurrent} onClick={() => shift(1)}><Icon name="chevron" size={20} /></button>
        </div>

        {!recs.length ? (
          <Card className="mt-3">
            <Empty title="이 기간에는 기록이 없어요" desc="몸의 감각을 기록하면 이곳에 나만의 지도가 쌓여요." action={<Button variant="soft" onClick={() => go.push({ name: 'paint', mode: 'new' })}><Icon name="brush" size={18} />감각 그리기</Button>} />
          </Card>
        ) : (
          <>
            <Card className="mt-3">
              <SectionTitle right={<span className="text-[12px] text-muted">{recs.length}번 기록</span>}>{period === 'day' ? '이날의' : period === 'week' ? '이 주의' : '이 달의'} 감각 패턴</SectionTitle>
              <div className="flex gap-4">
                <div className="flex shrink-0 flex-col items-center">
                  <div className="relative">
                    <BodyThumb groups={lapseGroups ?? groups} side={side} width={118} groupAlpha={recs.length > 1 ? 0.55 : 1} marks={marks} label="누적 감각 지도" />
                    {lapse != null && (
                      <span className="absolute inset-x-0 bottom-0 rounded-full bg-paper/90 py-0.5 text-center text-[11px] text-ink">
                        {md(recs[lapse].date)} {timeLabel(recs[lapse].createdAt)}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex gap-1">
                    {(['front', 'back'] as Side[]).map((s) => (
                      <button key={s} className={`h-8 rounded-full px-3 text-[12px] ${side === s ? 'bg-sage-deep text-white' : 'bg-mist text-muted'}`} aria-pressed={side === s} onClick={() => setSide(s)}>{s === 'front' ? '앞' : '뒤'}</button>
                    ))}
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <ul className="space-y-2">
                    {counts.slice(0, 7).map((c) => (
                      <li key={c.id} className="flex items-center gap-2 text-[13.5px]">
                        <Dot id={c.id} />
                        <span className="flex-1 truncate text-ink">{SENSATION_MAP[c.id].short}</span>
                        <span className="tabular-nums text-muted">{c.n}회</span>
                      </li>
                    ))}
                  </ul>
                  {recs.length > 1 && (
                    <button className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-lavender/40 px-3 text-[12.5px] text-forest" onClick={() => setLapse(lapse == null ? 0 : null)}>
                      <Icon name={lapse == null ? 'play' : 'stop'} size={14} fill strokeWidth={0} />{lapse == null ? '타임랩스' : '멈추기'}
                    </button>
                  )}
                </div>
              </div>
            </Card>

            {series.filter((x) => x.v != null).length > 0 && (
              <Card className="mt-3">
                <SectionTitle>전반적 불편감의 흐름</SectionTitle>
                <LineChart data={series} />
                <p className="mt-1 text-[11.5px] text-faint">스스로 남긴 0~10점 기록{period !== 'day' ? '의 하루 평균' : ''}이에요.</p>
              </Card>
            )}

            {insights.length > 0 && (
              <Card className="mt-3">
                <SectionTitle>알아차림</SectionTitle>
                <ul className="space-y-2.5">
                  {insights.map((t) => (
                    <li key={t} className="flex gap-2 text-[14px] leading-relaxed text-ink">
                      <Icon name="sparkle" size={16} className="mt-1 shrink-0 text-amber" />{t}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[11.5px] text-faint">기록된 사실만 보여드려요. 원인이나 질환을 추정하지 않아요.</p>
              </Card>
            )}

            {sess.length > 0 && (
              <Card className="mt-3">
                <SectionTitle>자기돌봄</SectionTitle>
                <div className="-mx-2 space-y-1">{[...sess].reverse().map((s) => <SessionRow key={s.id} s={s} />)}</div>
              </Card>
            )}

            <Card className="mt-3">
              <SectionTitle>기록</SectionTitle>
              <div className="-mx-2 space-y-1">
                {[...recs].reverse().map((r) => <RecordRow key={r.id} rec={r} showDate={period !== 'day'} onClick={() => go.push({ name: 'record', id: r.id })} />)}
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}

function LineChart({ data }: { data: { label: string; v: number | null }[] }) {
  const W = 320, H = 130, pl = 22, pr = 8, pt = 10, pb = 22;
  const n = data.length;
  const x = (i: number) => (n === 1 ? (pl + W - pr) / 2 : pl + (i * (W - pl - pr)) / (n - 1));
  const y = (v: number) => pt + (1 - v / 10) * (H - pt - pb);
  const segs: string[] = [];
  let cur = '';
  data.forEach((d, i) => {
    if (d.v == null) {
      if (cur) segs.push(cur);
      cur = '';
      return;
    }
    cur += `${cur ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.v).toFixed(1)}`;
  });
  if (cur) segs.push(cur);
  const every = n > 14 ? 5 : 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`불편감 흐름: ${data.filter((d) => d.v != null).map((d) => `${d.label} ${Math.round((d.v as number) * 10) / 10}`).join(', ')}`}>
      {[0, 5, 10].map((v) => (
        <g key={v}>
          <line x1={pl} x2={W - pr} y1={y(v)} y2={y(v)} stroke="#E2D9CB" strokeDasharray={v === 0 ? undefined : '2 4'} />
          <text x={pl - 6} y={y(v) + 3.5} fontSize="9" textAnchor="end" fill="#ABA99F">{v}</text>
        </g>
      ))}
      {segs.map((d, i) => <path key={i} d={d} fill="none" stroke="#9A8FC4" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)}
      {data.map((d, i) => d.v != null && <circle key={i} cx={x(i)} cy={y(d.v)} r="3.2" fill="#FFFCF6" stroke="#9A8FC4" strokeWidth="1.8" />)}
      {data.map((d, i) => (i % every === 0 || i === n - 1) && (
        <text key={`l${i}`} x={x(i)} y={H - 6} fontSize="9.5" textAnchor="middle" fill="#7D8178">{d.label}</text>
      ))}
    </svg>
  );
}
