import { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { aggregate, priorityGap, summaryLine } from '../lib/stats';
import { CAT, CATS } from '../lib/values';
import { addDays, addMonths, fmtMonth, fmtShort, mondayOf, monthEnd, today } from '../lib/date';
import { josa, num, won } from '../lib/format';
import { Bar, Card, H, MoneyInput } from '../components/ui';
import { openRecord } from './RecordSheet';

type Period = 'week' | 'month';

export function Report() {
  const records = useStore((s) => s.records);
  const profile = useStore((s) => s.profile);
  const [period, setPeriod] = useState<Period>('month');
  const [offset, setOffset] = useState(0);
  const t = today();
  const [from, to, label] = useMemo(() => {
    if (period === 'week') {
      const mon = addDays(mondayOf(t), offset * 7);
      return [mon, addDays(mon, 6), `${fmtShort(mon)} ~ ${fmtShort(addDays(mon, 6))}`];
    }
    const m = addMonths(t.slice(0, 7), offset);
    return [`${m}-01`, monthEnd(m), fmtMonth(m)];
  }, [period, offset, t]);
  const st = useMemo(() => aggregate(records, from, to), [records, from, to]);
  const inRange = records.filter((r) => r.date >= from && r.date <= to);
  const totalTags = CATS.reduce((a, c) => a + st[c.key].count, 0);
  const gap = priorityGap(profile, st);
  const moments = inRange.filter((r) => r.cats.includes('heart') || r.cats.includes('bond')).sort((a, b) => b.date.localeCompare(a.date));
  const top = [...CATS].sort((a, b) => st[b.key].count - st[a.key].count)[0];

  return (
    <div>
      <header className="pt-4">
        <h1 className="text-[24px] font-bold">가치 축적 리포트</h1>
        <div className="flex p-1 rounded-2xl bg-sunken mt-4">
          {([['week', '주간'], ['month', '월간']] as [Period, string][]).map(([k, l]) => (
            <button key={k} onClick={() => { setPeriod(k); setOffset(0); }} className={`flex-1 h-10 rounded-xl text-[15px] font-medium ${period === k ? 'bg-surface shadow-sm' : 'text-muted'}`}>{l}</button>
          ))}
        </div>
        <div className="flex items-center justify-between mt-3">
          <button className="w-10 h-10 grid place-items-center text-muted" onClick={() => setOffset(offset - 1)} aria-label="이전">‹</button>
          <span className="text-[16px] font-semibold tabular-nums">{label}</span>
          <button className="w-10 h-10 grid place-items-center text-muted disabled:opacity-25" disabled={offset >= 0} onClick={() => setOffset(offset + 1)} aria-label="다음">›</button>
        </div>
      </header>

      {inRange.length === 0 ? (
        <Card className="mt-3"><p className="text-[15px] text-muted">이 기간에는 기록이 없어요. 기록하지 않은 날에도 정원은 그대로 있어요.</p></Card>
      ) : (
        <>
          <Card className="mt-3">
            <div className="text-[14px] text-muted">이 기간 동안</div>
            <div className="text-[22px] font-bold mt-1 leading-snug">{inRange.length}개의 가치를 쌓았어요</div>
            {top && st[top.key].count > 0 && <p className="text-[15px] mt-2">가장 많이 쌓인 건 <b style={{ color: top.color }}>{top.name}</b>{josa(top.name, '이예').slice(top.name.length)}.</p>}
            <div className="flex h-3 rounded-full overflow-hidden mt-4 bg-sunken">
              {CATS.map((c) => st[c.key].count > 0 && <div key={c.key} style={{ width: `${(st[c.key].count / totalTags) * 100}%`, background: c.color }} title={c.name} />)}
            </div>
          </Card>

          {period === 'week' && (
            <div className="grid grid-cols-7 gap-1 mt-3">
              {Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d) => {
                const rs = records.filter((r) => r.date === d);
                return (
                  <div key={d} className={`rounded-2xl bg-surface py-2 flex flex-col items-center gap-1 min-h-[72px] ${d === t ? 'ring-1 ring-sage' : ''}`}>
                    <span className="text-[11px] text-muted">{'월화수목금토일'[i(d, from)]}</span>
                    <span className="flex flex-wrap justify-center gap-0.5 px-1">{rs.flatMap((r) => r.cats).slice(0, 8).map((c, k) => <span key={k} className="w-2 h-2 rounded-full" style={{ background: CAT[c].color }} />)}</span>
                  </div>
                );
              })}
            </div>
          )}

          <H>영역별 축적</H>
          <div className="rounded-3xl bg-surface divide-y divide-line/70">
            {CATS.map((c) => (
              <div key={c.key} className="px-5 py-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[15px]"><span className="w-2.5 h-2.5 rounded-full" style={{ background: c.color }} />{c.name}</span>
                  <span className="text-[15px] font-semibold">{st[c.key].count ? summaryLine(c.key, st[c.key]) : <span className="text-faint font-normal">아직 없어요</span>}</span>
                </div>
                <div className="mt-2"><Bar value={totalTags ? (st[c.key].count / totalTags) * 100 : 0} color={c.color} /></div>
              </div>
            ))}
          </div>

          {gap.length > 0 && (
            <>
              <H>나의 우선순위와 실제 활동</H>
              <Card className="space-y-3">
                {gap.map((g) => (
                  <div key={g.cat} className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full grid place-items-center text-[12px] font-bold text-white shrink-0" style={{ background: CAT[g.cat].color }}>{g.wanted}</span>
                    <span className="flex-1 text-[15px]">{CAT[g.cat].name}</span>
                    <span className="text-[14px] text-muted">{g.actualRank ? `활동 ${g.actualRank}위 · ${g.count}번` : '이번엔 기록 없음'}</span>
                  </div>
                ))}
                <p className="text-[14px] text-muted pt-2 border-t border-line/70 leading-relaxed">{gapMessage(gap)}</p>
              </Card>
            </>
          )}

          {moments.length > 0 && (
            <>
              <H>행복했던 순간</H>
              <div className="rounded-3xl bg-surface divide-y divide-line/70">
                {moments.slice(0, 12).map((r) => (
                  <button key={r.id} className="w-full text-left px-5 py-3.5 flex gap-3" onClick={() => openRecord(r)}>
                    <span className="text-[13px] text-muted w-10 shrink-0 pt-0.5 tabular-nums">{fmtShort(r.date)}</span>
                    <span className="text-[15px]">{r.text}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}

      <Simulator />
      <div className="h-8" />
    </div>
  );
}
const i = (d: string, from: string) => Math.round((Date.parse(d) - Date.parse(from)) / 86400000);

function gapMessage(gap: ReturnType<typeof priorityGap>) {
  const first = gap[0];
  if (!first) return '';
  if (!first.count) return `가장 중요하게 여긴 ${josa(CAT[first.cat].name, '은는')} 이번에 기록이 없었어요. 바빴던 시기였을 수도 있어요. 작은 것 하나부터 시작해도 충분해요.`;
  if (first.actualRank === 1) return `가장 중요하게 여긴 ${CAT[first.cat].name}에 가장 많은 시간을 쓰고 있어요.`;
  return `가장 중요하게 여긴 ${CAT[first.cat].name}에 ${first.count}번의 가치를 쌓았어요. 다른 영역에도 고르게 나누어 쓰고 있어요.`;
}

interface Habit { id: string; label: string; kind: 'minutes' | 'amount' | 'count'; value: number; per: 'day' | 'week' }
const HABITS: Habit[] = [
  { id: 'study', label: '공부', kind: 'minutes', value: 30, per: 'day' },
  { id: 'save', label: '절약', kind: 'amount', value: 5000, per: 'day' },
  { id: 'exp', label: '새로운 경험', kind: 'count', value: 1, per: 'week' },
  { id: 'walk', label: '산책', kind: 'minutes', value: 20, per: 'day' },
];

function Simulator() {
  const [habits, setHabits] = useState(HABITS);
  const upd = (id: string, p: Partial<Habit>) => setHabits((hs) => hs.map((h) => (h.id === id ? { ...h, ...p } : h)));
  const yearly = (h: Habit) => h.value * (h.per === 'day' ? 365 : 52);
  const fmtTotal = (h: Habit, n: number) => (h.kind === 'amount' ? won(n) : h.kind === 'minutes' ? `${num(Math.round((n / 60) * 10) / 10)}시간` : `약 ${num(n)}개`);
  return (
    <>
      <H>미래 가치 계산</H>
      <Card className="space-y-4">
        <p className="text-[14px] text-muted -mt-1">지금의 작은 습관이 계속되면 얼마나 쌓일까요? 단순히 더한 값이에요.</p>
        {habits.map((h) => (
          <div key={h.id} className="rounded-2xl bg-sunken/70 p-4">
            <div className="flex items-center gap-2">
              <input id={`hb-${h.id}`} className="bg-transparent font-semibold text-[16px] w-24 outline-none" value={h.label} onChange={(e) => upd(h.id, { label: e.target.value })} aria-label="습관 이름" />
              <div className="flex-1" />
              <select className="bg-surface rounded-lg h-9 px-2 text-[14px]" value={h.per} onChange={(e) => upd(h.id, { per: e.target.value as Habit['per'] })} aria-label="주기">
                <option value="day">하루</option><option value="week">일주일</option>
              </select>
              {h.kind === 'amount' ? (
                <div className="w-32"><MoneyInput value={h.value} onChange={(v) => upd(h.id, { value: v })} /></div>
              ) : (
                <div className="relative w-24">
                  <input inputMode="numeric" className="input !h-9 !rounded-lg !bg-surface pr-8 text-right text-[15px]" value={h.value || ''} onChange={(e) => upd(h.id, { value: Number(e.target.value.replace(/\D/g, '')) || 0 })} aria-label="양" />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted text-[13px]">{h.kind === 'minutes' ? '분' : '번'}</span>
                </div>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 mt-3 text-center">
              {[1, 3, 5].map((y) => (
                <div key={y}><div className="text-[12px] text-muted">{y}년</div><div className="text-[15px] font-bold tabular-nums">{fmtTotal(h, yearly(h) * y)}</div></div>
              ))}
            </div>
          </div>
        ))}
        <p className="text-[12px] text-faint">시간과 금액은 단순 누적이에요. 건강이나 행복의 변화는 숫자로 단정하지 않아요.</p>
      </Card>
    </>
  );
}
