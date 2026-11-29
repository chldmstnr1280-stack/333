import { useMemo } from 'react';
import { CAL_LABELS, catLabel, SHIFT_STATUS_LABEL } from '../data/defaults';
import { upsert, useStore } from '../data/store';
import { periodInfo, settledKeys, shiftPay, workExpectations } from '../lib/calc';
import { addDays, fmtDateFull, today } from '../lib/date';
import { holidayName } from '../lib/holidays';
import { won } from '../lib/format';
import { Divided, Empty, Panel, Row } from '../components/ui';
import { openCondition, openEvent, openShift, openTx, openTxEdit } from '../components/open';
import { closeTop, openSheet, toast } from '../components/sheet';

export function DaySheet({ date }: { date: string }) {
  const st = useStore((s) => s);
  const colors = st.settings.colors;
  const tpl = useMemo(() => new Map(st.templates.map((t) => [t.id, t])), [st.templates]);
  const settled = useMemo(() => settledKeys(st.transactions), [st.transactions]);
  const shifts = st.shifts.filter((s) => s.date === date);
  const events = st.events.filter((e) => e.date === date).sort((a, b) => Number(b.allDay) - Number(a.allDay) || (a.start ?? '').localeCompare(b.start ?? ''));
  const txs = st.transactions.filter((x) => x.date === date);
  const bonus = workExpectations(st, date, date).filter((e) => e.kind !== 'shift');
  const cond = st.conditions.find((c) => c.date === date);
  const goals = new Map(st.goals.map((g) => [g.id, g.name]));
  const period = useMemo(() => periodInfo(st.conditions, st.settings.cycleLength), [st.conditions, st.settings.cycleLength]);
  const hol = holidayName(date);
  const t = today();

  const btn = (label: string, fn: () => void) => (
    <button className="h-10 rounded-xl bg-sunken text-[13px] font-medium active:opacity-80" onClick={fn}>{label}</button>
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[19px] font-bold tracking-tight">{fmtDateFull(date)}</h2>
        <div className="text-sm text-muted mt-0.5 flex gap-2">
          {date === t && <span className="text-sage-deep">오늘</span>}
          {hol && <span className="text-minus">{hol}</span>}
          {period.set.has(date) && <span style={{ color: colors.period }}>생리 중</span>}
          {!period.set.has(date) && date >= t && period.predicted.has(date) && <span style={{ color: colors.period }}>생리 예정일(추정)</span>}
        </div>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {btn('근무', () => openShift([date]))}
        {btn('일정', () => openEvent([date]))}
        {btn('지출', () => openTx({ type: 'expense', date }))}
        {btn('수입', () => openTx({ type: 'income', date }))}
        {btn('컨디션', () => openCondition(date > t ? t : date))}
      </div>

      <Panel>
        <Divided>
          {shifts.map((s) => {
            const tp = tpl.get(s.templateId);
            const p = shiftPay(s, tp, st.shifts);
            const isSettled = settled.has(`shift:${s.id}`);
            return (
              <Row
                key={s.id}
                dot={colors.work}
                left={<>{tp?.name ?? '근무'} <span className={`ml-1 text-[11px] px-1.5 py-0.5 rounded ${s.status === 'done' ? 'bg-sage-soft text-ink' : s.status === 'canceled' ? 'bg-sunken text-faint' : 'bg-beige-soft text-ink'}`}>{SHIFT_STATUS_LABEL[s.status]}</span></>}
                sub={`${tp?.start}~${tp?.end}${s.overtime ? ` · 연장 ${s.overtimeMinutes ?? tp?.overtimeMinutes}분` : ''}${s.holiday ? ' · 공휴일' : ''}${isSettled ? ' · 입금 완료' : ''}`}
                right={<span className={isSettled ? 'text-faint line-through' : 'text-muted'}>{won(p.net)}</span>}
                onClick={() => openShift([date], s)}
              />
            );
          })}
          {bonus.map((b) => (
            <Row key={b.key} dot={colors.income} left={b.label} sub={b.settled ? '입금 완료' : '예상 · 미입금'} right={<span className={b.settled ? 'text-faint line-through' : 'text-muted'}>{won(b.amount)}</span>} onClick={b.settled ? undefined : () => openTx({ type: 'income', status: 'actual', date, category: b.category, amount: b.amount, title: b.label, settles: [b.key] })} />
          ))}
          {events.map((e) => (
            <Row key={e.id} dot={colors[e.category]} left={<>{e.important && <span className="text-beige mr-1">★</span>}{e.title}</>} sub={`${e.allDay ? '하루 종일' : `${e.start}~${e.end}`} · ${CAL_LABELS[e.category]}${e.repeatGroupId ? ' · 반복' : ''}${e.memo ? ` · ${e.memo}` : ''}`} onClick={() => openEvent([date], e)} />
          ))}
          {!shifts.length && !events.length && !bonus.length && <Empty>근무·일정이 없어요</Empty>}
        </Divided>
      </Panel>

      <Panel>
        <div className="px-4 pt-3 text-[13px] font-semibold text-muted">수입 · 지출</div>
        <Divided>
          {txs.map((x) => (
            <Row
              key={x.id}
              dot={x.type === 'income' ? colors.income : x.type === 'expense' ? colors.expense : '#A3A09A'}
              left={x.type === 'transfer' ? `${goals.get(x.goalId ?? '') ?? '저축'} ${x.direction === 'out' ? '인출' : '저축'}` : x.title ?? catLabel(x.category)}
              sub={`${x.type === 'transfer' ? '저축 이체' : catLabel(x.category)} · ${x.status === 'planned' ? '예정' : '실제'}${x.scope === 'business' ? ' · 사업' : ''}${x.settles?.length ? ` · 근무 ${x.settles.length}건 정산` : ''}`}
              right={
                <span className="flex items-center gap-2">
                  <span className={`${x.type === 'income' ? 'text-plus' : x.type === 'transfer' ? 'text-muted' : ''} ${x.status === 'planned' ? 'opacity-60' : ''}`}>{x.type === 'income' ? '+' : x.type === 'expense' ? '−' : ''}{won(x.amount)}</span>
                  {x.status === 'planned' && (
                    <span role="button" tabIndex={0} className="text-[11px] px-2 py-1 rounded-md bg-sage-soft" onClick={(e) => { e.stopPropagation(); upsert('transactions', { ...x, status: 'actual' }); toast('실제로 처리했어요'); }}>완료</span>
                  )}
                </span>
              }
              onClick={() => openTxEdit(x)}
            />
          ))}
          {!txs.length && <Empty>기록이 없어요</Empty>}
        </Divided>
      </Panel>

      <Panel>
        <button className="w-full flex items-center justify-between px-4 py-3 text-left" onClick={() => openCondition(date > t ? t : date)} disabled={date > t}>
          <span>
            <span className="block text-[13px] font-semibold text-muted">컨디션</span>
            <span className="block text-[15px] mt-0.5">
              {cond
                ? [cond.overall && `컨디션 ${cond.overall}`, cond.energy && `에너지 ${cond.energy}`, cond.mood && `기분 ${cond.mood}`, cond.stress && `스트레스 ${cond.stress}`, cond.sleepHours != null && `수면 ${cond.sleepHours}h`, cond.exercise && '운동', cond.period && '생리'].filter(Boolean).join(' · ') || '기록됨'
                : date > t ? '미래 날짜는 기록할 수 없어요' : '기록 없음 · 눌러서 기록'}
            </span>
            {cond?.memo && <span className="block text-xs text-muted mt-1">{cond.memo}</span>}
          </span>
        </button>
      </Panel>
      <div className="flex justify-between text-sm text-muted">
        <button className="px-2 h-9" onClick={() => openDayReplace(addDays(date, -1))}>‹ 전날</button>
        <button className="px-2 h-9" onClick={() => openDayReplace(addDays(date, 1))}>다음날 ›</button>
      </div>
    </div>
  );
}

function openDayReplace(d: string) {
  closeTop();
  setTimeout(() => openSheet(() => <DaySheet date={d} />), 190);
}
