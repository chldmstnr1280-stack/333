import { useMemo, useState } from 'react';
import { catLabel, GOAL_EXAMPLES } from '../data/defaults';
import { updateSettings, useStore } from '../data/store';
import { cashFlowUntil, goalBalance, monthFinance, workExpectations } from '../lib/calc';
import { addMonths, diffDays, fmtDate, fmtMonth, monthEnd, thisMonth, today } from '../lib/date';
import { pct, won } from '../lib/format';
import { Divided, Empty, Icon, MoneyInput, Panel, PrimaryButton, Progress, Row, Section, Stat } from '../components/ui';
import { openGoal, openRecurring, openTransfer, openTx, openTxEdit } from '../components/open';
import { openSheet, toast } from '../components/sheet';

type Filter = 'all' | 'income' | 'expense' | 'planned' | 'business' | 'transfer';

export function Assets() {
  const st = useStore((s) => s);
  const [m, setM] = useState(thisMonth());
  const [filter, setFilter] = useState<Filter>('all');
  const t = today();
  const fin = useMemo(() => monthFinance(st, m), [st, m]);
  const goals = st.goals.filter((g) => !g.archived).sort((a, b) => a.order - b.order);
  const cash = st.settings.cashBase + cashFlowUntil(st.transactions, t);
  const expectations = useMemo(() => workExpectations(st, `${m}-01`, monthEnd(m)).filter((e) => !e.settled), [st, m]);
  const goalName = new Map(st.goals.map((g) => [g.id, g.name]));

  const list = st.transactions
    .filter((x) => x.date.startsWith(m))
    .filter((x) =>
      filter === 'all' ? true : filter === 'income' ? x.type === 'income' : filter === 'expense' ? x.type === 'expense' : filter === 'planned' ? x.status === 'planned' : filter === 'business' ? x.scope === 'business' && x.type === 'expense' : x.type === 'transfer',
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt);
  const grouped = list.reduce<Record<string, typeof list>>((acc, x) => ((acc[x.date] ??= []).push(x), acc), {});

  const setCash = () =>
    openSheet((close) => <CashForm current={st.settings.cashSet ? cash : 0} onSave={(v) => { updateSettings({ cashBase: v - cashFlowUntil(st.transactions, t), cashSet: true }); toast('보유 현금을 맞췄어요'); close(); }} />, '보유 현금 맞추기');

  return (
    <div>
      <header className="flex items-center justify-between pt-2 pb-1">
        <h1 className="text-[22px] font-bold tracking-tight">자산</h1>
        <div className="flex items-center">
          <button className="w-9 h-9 grid place-items-center text-muted" onClick={() => setM(addMonths(m, -1))} aria-label="이전 달"><Icon.chevL /></button>
          <span className="text-[15px] font-medium tabular-nums w-[92px] text-center">{fmtMonth(m)}</span>
          <button className="w-9 h-9 grid place-items-center text-muted" onClick={() => setM(addMonths(m, 1))} aria-label="다음 달"><Icon.chevR /></button>
        </div>
      </header>

      <Section title="현금 흐름" className="!mt-3">
        <Panel className="p-4">
          <div className="grid grid-cols-2 gap-x-4 gap-y-4">
            <Stat label="실제 수입" value={won(fin.actualIncome)} tone="plus" />
            <Stat label="예정 수입" value={won(fin.plannedIncome)} tone="muted" sub={fin.expectedWork ? `근무 예상 ${won(fin.expectedWork)}` : undefined} />
            <Stat label="실제 지출" value={won(fin.actualExpense)} tone="minus" sub={fin.businessExpense ? `개인 ${won(fin.personalExpense)} · 사업 ${won(fin.businessExpense)}` : undefined} />
            <Stat label="예정 지출" value={won(fin.plannedExpense)} tone="muted" />
          </div>
          <div className="mt-4 pt-3 border-t border-line/70 grid grid-cols-2 gap-4">
            <Stat label="실제 순수입" value={won(fin.net)} tone={fin.net >= 0 ? 'plus' : 'minus'} />
            <Stat label="월말 예상 순수입" value={won(fin.expectedNet)} sub="예정 포함" />
          </div>
          <div className="mt-3 pt-3 border-t border-line/70 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted">보유 현금 (오늘 기준)</div>
              <div className="text-[17px] font-semibold tabular-nums">{st.settings.cashSet ? won(cash) : '미설정'}</div>
            </div>
            <button className="px-3 h-8 rounded-full bg-sunken text-[13px]" onClick={setCash}>{st.settings.cashSet ? '잔액 맞추기' : '설정'}</button>
          </div>
          {fin.savedIn !== 0 && <p className="text-[11px] text-faint mt-2">이번 달 저축 이체 {won(fin.savedIn)}은 지출이 아닌 자산 이동으로 계산됩니다.</p>}
        </Panel>
      </Section>

      <Section title="저축 목표" action={<button className="text-[13px] text-sage-deep" onClick={() => openGoal()}>+ 목표 추가</button>}>
        <Panel>
          <Divided>
            {goals.map((g) => {
              const cur = goalBalance(g, st.transactions);
              const rate = g.target ? (cur / g.target) * 100 : 0;
              const left = Math.max(0, g.target - cur);
              const monthsLeft = g.dueDate ? Math.max(1, Math.ceil(diffDays(g.dueDate, t) / 30.4)) : 0;
              return (
                <div key={g.id} className="px-4 py-3.5">
                  <div className="flex items-center justify-between">
                    <button className="flex items-center gap-2 min-w-0" onClick={() => openGoal(g)}>
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: g.color }} />
                      <span className="font-medium truncate">{g.name}</span>
                    </button>
                    <button className="px-3 h-7 rounded-full bg-sage-soft text-[12px] font-medium shrink-0" onClick={() => openTransfer(g.id)}>저축</button>
                  </div>
                  <div className="flex items-baseline justify-between mt-2">
                    <span className="text-[17px] font-semibold tabular-nums">{won(cur)}</span>
                    <span className="text-xs text-muted tabular-nums">/ {won(g.target)} · {pct(rate)}</span>
                  </div>
                  <div className="mt-1.5"><Progress value={rate} color={g.color} /></div>
                  <div className="text-[11px] text-faint mt-1.5">
                    {g.dueDate ? `${fmtDate(g.dueDate, false)}까지 · ` : ''}
                    {left > 0 ? `남은 금액 ${won(left)}${monthsLeft ? ` · 월 ${won(Math.ceil(left / monthsLeft / 1000) * 1000)}씩` : ''}` : '목표 달성 🎉'}
                  </div>
                </div>
              );
            })}
            {!goals.length && (
              <div className="p-4">
                <p className="text-sm text-muted mb-2.5">예시에서 골라 바로 추가할 수 있어요</p>
                <div className="flex flex-wrap gap-1.5">
                  {GOAL_EXAMPLES.map((g) => (
                    <button key={g.name} className="px-3 h-8 rounded-full border border-line text-[13px]" onClick={() => openGoal(undefined, g)}>{g.name}</button>
                  ))}
                </div>
              </div>
            )}
          </Divided>
        </Panel>
      </Section>

      {expectations.length > 0 && (
        <Section title="입금 대기 중인 예상 근무수입">
          <Panel>
            <Divided>
              {expectations.slice(0, 8).map((e) => (
                <Row key={e.key} dot={st.settings.colors.work} left={e.label} sub={`${fmtDate(e.date)} · ${e.kind === 'shift' ? '일급' : e.kind === 'weekly' ? '주휴' : '월 보너스'}`} right={<span className="text-muted">{won(e.amount)}</span>} />
              ))}
            </Divided>
            <div className="px-4 py-3 border-t border-line/70 flex items-center justify-between">
              <span className="text-sm text-muted">{expectations.length}건 · {won(expectations.reduce((a, e) => a + e.amount, 0))}</span>
              <button className="px-3 h-8 rounded-full bg-sage-deep text-white text-[13px]" onClick={() => openTx({ type: 'income', status: 'actual', category: 'salary', date: t })}>입금 기록·정산</button>
            </div>
          </Panel>
        </Section>
      )}

      <Section title="고정 수입 · 지출" action={<button className="text-[13px] text-sage-deep" onClick={() => openRecurring()}>+ 추가</button>}>
        <Panel>
          <Divided>
            {st.recurring.map((r) => (
              <Row key={r.id} dot={r.type === 'income' ? st.settings.colors.income : st.settings.colors.expense} left={r.title} sub={`매월 ${r.day}일 · ${catLabel(r.category)}${r.scope === 'business' ? ' · 사업' : ''}${r.active ? '' : ' · 중지됨'}`} right={<span className={r.type === 'income' ? 'text-plus' : ''}>{won(r.amount)}</span>} onClick={() => openRecurring(r)} />
            ))}
            {!st.recurring.length && <Empty>월세·통신비 같은 고정지출을 등록하면 매월 예정 지출로 자동 등록돼요</Empty>}
          </Divided>
          {st.recurring.length > 0 && (
            <div className="px-4 py-2.5 border-t border-line/70 text-xs text-muted flex justify-between">
              <span>월 고정지출</span>
              <span className="tabular-nums">{won(st.recurring.filter((r) => r.active && r.type === 'expense').reduce((a, r) => a + r.amount, 0))}</span>
            </div>
          )}
        </Panel>
      </Section>

      <Section title="내역">
        <div className="overflow-x-auto no-scrollbar -mx-4 px-4 mb-2">
          <div className="flex gap-1.5 w-max">
            {([['all', '전체'], ['income', '수입'], ['expense', '지출'], ['planned', '예정'], ['business', '사업 지출'], ['transfer', '저축 이체']] as [Filter, string][]).map(([k, l]) => (
              <button key={k} onClick={() => setFilter(k)} className={`px-3 h-8 rounded-full text-[13px] ${filter === k ? 'bg-ink text-bg' : 'bg-sunken text-muted'}`}>{l}</button>
            ))}
          </div>
        </div>
        <Panel>
          {Object.entries(grouped).map(([d, xs]) => (
            <div key={d}>
              <div className="px-4 pt-3 pb-1 text-xs text-muted">{fmtDate(d)}</div>
              {xs.map((x) => (
                <Row
                  key={x.id}
                  left={x.type === 'transfer' ? `${goalName.get(x.goalId ?? '') ?? '저축'} ${x.direction === 'out' ? '인출' : '저축'}` : x.title ?? catLabel(x.category)}
                  sub={`${x.type === 'transfer' ? '저축 이체' : catLabel(x.category)}${x.status === 'planned' ? ' · 예정' : ''}${x.scope === 'business' ? ' · 사업' : ''}${x.recurringId ? ' · 고정' : ''}`}
                  right={<span className={`${x.type === 'income' ? 'text-plus' : x.type === 'transfer' ? 'text-muted' : ''} ${x.status === 'planned' ? 'opacity-55' : ''}`}>{x.type === 'income' ? '+' : x.type === 'expense' ? '−' : '→'}{won(x.amount)}</span>}
                  onClick={() => openTxEdit(x)}
                />
              ))}
            </div>
          ))}
          {!list.length && <Empty>내역이 없어요. 오른쪽 아래 + 버튼으로 기록하세요</Empty>}
        </Panel>
      </Section>
      <div className="h-6" />
    </div>
  );
}

function CashForm({ current, onSave }: { current: number; onSave: (v: number) => void }) {
  const [v, setV] = useState(current);
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted leading-relaxed">지금 통장·지갑에 있는 현금(저축 목표 제외)을 입력하세요. 이후에는 실제 수입·지출·저축 이체 기록으로 자동 계산됩니다.</p>
      <MoneyInput value={v} onChange={setV} autoFocus />
      <PrimaryButton onClick={() => onSave(v)}>저장</PrimaryButton>
    </div>
  );
}
