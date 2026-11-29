import { useMemo } from 'react';
import { getState, restore, updateSettings, upsert, useStore } from '../data/store';
import { CAL_LABELS, catLabel, SHIFT_STATUS_LABEL } from '../data/defaults';
import { cashFlowUntil, goalBalance, monthFinance, monthWork, shiftPay, workExpectations } from '../lib/calc';
import { addDays, fmtDate, fmtDateFull, thisMonth, today } from '../lib/date';
import { holidayName } from '../lib/holidays';
import { pct, won } from '../lib/format';
import { buildSample } from '../lib/sample';
import { Divided, Empty, Icon, Panel, Progress, Row, Section, Stat } from '../components/ui';
import { openCondition, openEvent, openShift, openTxEdit } from '../components/open';
import { confirmSheet, toast } from '../components/sheet';
import { markPastDone } from '../forms/ShiftForm';
import type { Tab } from '../App';

const SCORE_FACE = ['', '매우 나쁨', '나쁨', '보통', '좋음', '매우 좋음'];

export function Home({ go, openDay }: { go: (t: Tab) => void; openDay: (d: string) => void }) {
  const st = useStore((s) => s);
  const t = today();
  const m = thisMonth();
  const colors = st.settings.colors;

  const fin = useMemo(() => monthFinance(st, m), [st, m]);
  const work = useMemo(() => monthWork(st, m), [st, m]);
  const tplMap = useMemo(() => new Map(st.templates.map((x) => [x.id, x])), [st.templates]);
  const todayShifts = st.shifts.filter((s) => s.date === t);
  const todayEvents = st.events.filter((e) => e.date === t).sort((a, b) => (a.start ?? '').localeCompare(b.start ?? ''));
  const todayTx = st.transactions.filter((x) => x.date === t && x.type !== 'transfer');
  const todayExpected = workExpectations(st, t, t).filter((e) => !e.settled).reduce((a, e) => a + e.amount, 0) + todayTx.filter((x) => x.type === 'income' && x.status === 'planned').reduce((a, x) => a + x.amount, 0);
  const todayCond = st.conditions.find((c) => c.date === t);
  const goals = st.goals.filter((g) => !g.archived);
  const saved = goals.reduce((a, g) => a + goalBalance(g, st.transactions), 0);
  const target = goals.reduce((a, g) => a + g.target, 0);
  const cash = st.settings.cashBase + cashFlowUntil(st.transactions, t);
  const pending = st.shifts.filter((s) => (s.status === 'planned' || s.status === 'confirmed') && s.date < t).length;
  const upcoming = st.events
    .filter((e) => e.date > t && e.date <= addDays(t, 45) && (e.important || ['medical', 'travel', 'education'].includes(e.category)))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? '').localeCompare(b.start ?? ''))
    .filter((e, i, arr) => !(e.repeatGroupId && arr.findIndex((x) => x.repeatGroupId === e.repeatGroupId) !== i))
    .slice(0, 5);
  const isEmpty = !st.shifts.length && !st.transactions.length && !st.events.length && !st.conditions.length && !st.goals.length;

  return (
    <div>
      <header className="flex items-start justify-between pt-2">
        <div>
          <div className="text-[13px] text-muted tracking-wide">LIFE BALANCE</div>
          <h1 className="text-[22px] font-bold mt-0.5 tracking-tight">{fmtDateFull(t)}</h1>
          {holidayName(t) && <div className="text-sm text-minus mt-0.5">{holidayName(t)}</div>}
        </div>
        <button onClick={() => go('prefs')} className="w-10 h-10 -mr-2 grid place-items-center text-muted" aria-label="설정"><Icon.gear /></button>
      </header>

      {isEmpty && !st.settings.onboarded && (
        <Panel className="mt-5 p-4">
          <div className="font-semibold">환영합니다</div>
          <p className="text-sm text-muted mt-1 leading-relaxed">일정·돈·컨디션을 하나의 캘린더에서 관리해요. 모든 데이터는 이 기기에만 저장됩니다. 먼저 예시 데이터로 둘러볼 수도 있어요.</p>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <button className="btn-ghost h-11" onClick={() => updateSettings({ onboarded: true })}>빈 상태로 시작</button>
            <button className="h-11 rounded-xl bg-sage-deep text-white font-semibold" onClick={async () => { await restore(buildSample()); toast('예시 데이터를 불러왔어요'); }}>예시 데이터 보기</button>
          </div>
        </Panel>
      )}

      <Section title="오늘" action={<button className="text-[13px] text-sage-deep" onClick={() => openDay(t)}>캘린더에서 보기</button>}>
        <Panel>
          <Divided>
            {todayShifts.map((s) => {
              const tp = tplMap.get(s.templateId);
              return (
                <Row key={s.id} dot={colors.work} left={tp?.name ?? '근무'} sub={`${tp?.start}~${tp?.end} · ${SHIFT_STATUS_LABEL[s.status]}${s.overtime ? ' · 연장' : ''}`} right={<span className="text-muted text-sm">{won(shiftPay(s, tp, st.shifts).net)}</span>} onClick={() => openShift([t], s)} />
              );
            })}
            {todayEvents.map((e) => (
              <Row key={e.id} dot={colors[e.category]} left={e.title} sub={`${e.allDay ? '하루 종일' : `${e.start}~${e.end}`} · ${CAL_LABELS[e.category]}`} onClick={() => openEvent([t], e)} />
            ))}
            {todayTx.map((x) => (
              <Row key={x.id} dot={x.type === 'income' ? colors.income : colors.expense} left={x.title ?? catLabel(x.category)} sub={x.status === 'planned' ? '예정' : '실제'} right={<span className={x.type === 'income' ? 'text-plus' : ''}>{x.type === 'income' ? '+' : '−'}{won(x.amount)}</span>} onClick={() => openTxEdit(x)} />
            ))}
            {!todayShifts.length && !todayEvents.length && !todayTx.length && <Empty>오늘 등록된 일정이 없어요</Empty>}
          </Divided>
          <div className="flex items-center justify-between px-4 py-3 border-t border-line/70">
            <span className="text-sm text-muted">오늘 예상 수입</span>
            <span className="font-semibold tabular-nums">{won(todayExpected)}</span>
          </div>
        </Panel>
      </Section>

      <Section title="이번 달 돈" action={<button className="text-[13px] text-sage-deep" onClick={() => go('assets')}>자산 보기</button>}>
        <Panel className="p-4">
          <div className="grid grid-cols-2 gap-x-4 gap-y-4">
            <Stat label="누적 수입 (실제 입금)" value={won(fin.actualIncome)} />
            <Stat label="예정 수입 (미입금)" value={won(fin.plannedIncome)} tone="muted" sub={fin.expectedWork ? `근무 예상 ${won(fin.expectedWork)} 포함` : undefined} />
            <Stat label="지출 (실제)" value={won(fin.actualExpense)} sub={fin.plannedExpense ? `예정 지출 ${won(fin.plannedExpense)}` : undefined} />
            <Stat label="순수입 (실제)" value={won(fin.net)} tone={fin.net >= 0 ? 'plus' : 'minus'} sub={`월말 예상 ${won(fin.expectedNet)}`} />
          </div>
          <p className="text-[11px] text-faint mt-3">예정 수입은 근무 예상 급여·예정 입금으로, 실제 입금과 따로 집계됩니다. 예상 급여는 실제 급여와 다를 수 있어요.</p>
        </Panel>
      </Section>

      <Section title="저축">
        <Panel className="p-4">
          <div className="flex items-end justify-between">
            <Stat label="현재 저축액" value={won(saved)} />
            <div className="text-right">
              <div className="text-xs text-muted">목표 달성률</div>
              <div className="text-[17px] font-semibold tabular-nums">{target ? pct((saved / target) * 100) : '-'}</div>
            </div>
          </div>
          <div className="mt-3"><Progress value={target ? (saved / target) * 100 : 0} /></div>
          <div className="flex justify-between text-xs text-muted mt-2">
            <span>{goals.length ? `목표 ${goals.length}개 · 합계 ${won(target)}` : '저축 목표를 추가해 보세요'}</span>
            {st.settings.cashSet && <span>보유 현금 {won(cash)}</span>}
          </div>
        </Panel>
      </Section>

      <Section title="이번 달 근무">
        <Panel className="p-4">
          <div className="grid grid-cols-3 gap-3">
            <Stat label="근무일" value={`${work.workDays}일`} sub={`완료 ${work.done} · 예정 ${work.planned + work.confirmed}`} />
            <Stat label="휴식일" value={`${work.restDays}일`} />
            <Stat label="목표" value={`${st.settings.monthlyWorkGoal}일`} sub={pct((work.workDays / Math.max(1, st.settings.monthlyWorkGoal)) * 100)} />
          </div>
          <div className="mt-3"><Progress value={(work.workDays / Math.max(1, st.settings.monthlyWorkGoal)) * 100} color="rgb(var(--beige))" /></div>
          {pending > 0 && (
            <button
              className="mt-3 w-full h-10 rounded-xl bg-sunken text-sm"
              onClick={async () => {
                if (await confirmSheet(`지난 날짜의 예정·확정 근무 ${pending}건을 ‘완료’로 처리할까요?`)) toast(`${markPastDone(t)}건 완료 처리했어요`);
              }}
            >
              지난 근무 {pending}건 완료 처리
            </button>
          )}
        </Panel>
      </Section>

      <Section title="오늘의 컨디션" action={<button className="text-[13px] text-sage-deep" onClick={() => go('condition')}>추이 보기</button>}>
        <Panel>
          {todayCond ? (
            <button className="w-full p-4 text-left" onClick={() => openCondition(t)}>
              <div className="flex items-center gap-4">
                <div className="text-[28px] font-bold tabular-nums leading-none">{todayCond.overall ?? '-'}<span className="text-sm text-faint font-normal">/5</span></div>
                <div className="text-sm text-muted leading-relaxed">
                  {todayCond.overall ? SCORE_FACE[todayCond.overall] : '전체 점수 미기록'}
                  <br />
                  {[todayCond.energy && `에너지 ${todayCond.energy}`, todayCond.mood && `기분 ${todayCond.mood}`, todayCond.stress && `스트레스 ${todayCond.stress}`, todayCond.sleepHours != null && `수면 ${todayCond.sleepHours}h`].filter(Boolean).join(' · ') || '세부 항목 없음'}
                </div>
              </div>
            </button>
          ) : (
            <div className="p-4">
              <div className="text-sm text-muted mb-2.5">지금 컨디션은 어떤가요?</div>
              <QuickScore />
            </div>
          )}
        </Panel>
      </Section>

      <Section title="다가오는 주요 일정">
        <Panel>
          <Divided>
            {upcoming.map((e) => (
              <Row key={e.id} dot={colors[e.category]} left={e.title} sub={`${fmtDate(e.date)} · D-${Math.round((Date.parse(e.date) - Date.parse(t)) / 86400000)}`} right={<span className="text-xs text-muted">{CAL_LABELS[e.category]}</span>} onClick={() => openEvent([e.date], e)} />
            ))}
            {!upcoming.length && <Empty>주요 일정으로 표시한 일정이나 병원·교육·여행 일정이 여기에 보여요</Empty>}
          </Divided>
        </Panel>
      </Section>
      <div className="h-6" />
    </div>
  );
}

export function QuickScore() {
  return (
    <div>
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            className="h-12 rounded-xl bg-sunken text-[17px] font-semibold tabular-nums active:bg-sage-deep active:text-white"
            onClick={() => {
              const t = today();
              const ex = getState().conditions.find((c) => c.date === t);
              upsert('conditions', { ...(ex ?? { date: t, updatedAt: 0 }), overall: n });
              toast('기록했어요 · 눌러서 세부 항목 추가');
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-faint mt-1 px-0.5"><span>나쁨</span><button className="text-sage-deep" onClick={() => openCondition(today())}>자세히 기록</button><span>좋음</span></div>
    </div>
  );
}
