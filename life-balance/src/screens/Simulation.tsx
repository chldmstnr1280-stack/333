import { useMemo, useState } from 'react';
import { useStore } from '../data/store';
import { cashFlowUntil, goalBalance, minDaysToCover, monthFinance, simulate, type SimInput } from '../lib/calc';
import { addMonths, fmtMonth, thisMonth, today } from '../lib/date';
import { signedWon, won } from '../lib/format';
import { Field, MoneyInput, Panel, Section } from '../components/ui';

function Slider({ label, value, onChange, max, unit }: { label: string; value: number; onChange: (n: number) => void; max: number; unit: string }) {
  return (
    <div>
      <div className="flex justify-between items-baseline mb-1">
        <span className="text-[13px] text-muted">{label}</span>
        <span className="flex items-center gap-1">
          <button className="w-7 h-7 rounded-lg bg-sunken" onClick={() => onChange(Math.max(0, value - 1))} aria-label={`${label} 줄이기`}>−</button>
          <span className="w-12 text-center text-[17px] font-semibold tabular-nums">{value}{unit}</span>
          <button className="w-7 h-7 rounded-lg bg-sunken" onClick={() => onChange(Math.min(max, value + 1))} aria-label={`${label} 늘리기`}>+</button>
        </span>
      </div>
      <input type="range" min={0} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[rgb(var(--sage-deep))]" />
    </div>
  );
}

export function Simulation() {
  const st = useStore((s) => s);
  const tpl0 = st.templates.find((x) => x.id === st.settings.defaultTemplateId) ?? st.templates[0];
  const [tid, setTid] = useState(tpl0?.id);
  const tpl = st.templates.find((x) => x.id === tid) ?? tpl0;
  const [target, setTarget] = useState<'this' | 'next'>('next');
  const month = target === 'this' ? thisMonth() : addMonths(thisMonth(), 1);

  const baseline = useMemo<SimInput>(() => {
    const shifts = st.shifts.filter((s) => s.date.startsWith(month) && s.status !== 'canceled');
    const fixed = st.recurring.filter((r) => r.active && r.type === 'expense').reduce((a, r) => a + r.amount, 0);
    const fixedIncome = st.recurring.filter((r) => r.active && r.type === 'income').reduce((a, r) => a + r.amount, 0);
    // 최근 3개월 비고정 실제 지출 평균
    const ms = [1, 2, 3].map((i) => addMonths(thisMonth(), -i));
    const living = Math.round(
      ms.map((m) => st.transactions.filter((x) => x.type === 'expense' && x.status === 'actual' && !x.recurringId && x.date.startsWith(m)).reduce((a, x) => a + x.amount, 0)).reduce((a, b) => a + b, 0) / 3 / 10000,
    ) * 10000;
    const cash = st.settings.cashSet ? st.settings.cashBase + cashFlowUntil(st.transactions, today()) : 0;
    // 이번 달: 월초 잔액 = 현재 현금 − 이번 달 실제 순수입 (월 전체 기준으로 계산)
    const fin = target === 'this' ? monthFinance(st, month) : null;
    return {
      days: Math.max(shifts.length, target === 'next' ? st.settings.monthlyWorkGoal : 0),
      overtimeCount: shifts.length >= st.settings.monthlyWorkGoal || target === 'this'
        ? shifts.filter((s) => s.overtime).length
        : shifts.filter((s) => s.overtime).length + (tpl?.overtimeDefault ? st.settings.monthlyWorkGoal - shifts.length : 0),
      otherIncome: fixedIncome,
      fixedExpense: fixed,
      livingExpense: living,
      savings: st.settings.savingsMonthlyGoal,
      purchase: 0,
      startCash: fin ? Math.max(0, cash - fin.net) : cash,
    };
  }, [st, month, target, tpl]);

  const [inp, setInp] = useState<SimInput | null>(null);
  const cur = inp ?? baseline;
  const set = (p: Partial<SimInput>) => setInp({ ...cur, ...p, overtimeCount: Math.min(p.days ?? cur.days, p.overtimeCount ?? cur.overtimeCount) });

  if (!tpl) return <p className="text-sm text-muted py-8 text-center">근무 템플릿이 필요합니다.</p>;
  const r = simulate(tpl, cur);
  const b = simulate(tpl, baseline);
  const otRatio = cur.days ? cur.overtimeCount / cur.days : 0;
  const needLiving = minDaysToCover(tpl, cur, false, otRatio);
  const needSave = minDaysToCover(tpl, cur, true, otRatio);
  const laptop = st.goals.find((g) => /노트북/.test(g.name));
  const changed = !!inp;

  const presets: { label: string; apply: () => void }[] = [
    { label: '15일 근무하면?', apply: () => set({ days: 15, overtimeCount: Math.min(cur.overtimeCount, 15) }) },
    { label: '연장 5회 줄이면?', apply: () => set({ overtimeCount: Math.max(0, cur.overtimeCount - 5) }) },
    { label: laptop ? `${laptop.name}하면?` : '노트북 사면?', apply: () => set({ purchase: laptop ? Math.max(0, laptop.target - goalBalance(laptop, st.transactions)) || laptop.target : 1500000 }) },
    { label: '저축 없이', apply: () => set({ savings: 0 }) },
  ];

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(['this', 'next'] as const).map((k) => (
            <button key={k} onClick={() => { setTarget(k); setInp(null); }} className={`px-3 h-8 rounded-full text-[13px] ${target === k ? 'bg-ink text-bg' : 'bg-sunken text-muted'}`}>{k === 'this' ? '이번 달' : '다음 달'}</button>
          ))}
        </div>
        {changed && <button className="text-[13px] text-sage-deep" onClick={() => setInp(null)}>초기화</button>}
      </div>
      <p className="text-[11px] text-faint mt-2">{fmtMonth(month)} 가상 시나리오입니다. 실제 기록은 변경되지 않아요.</p>

      <Panel className="mt-3 p-4 sticky top-2 z-10 shadow-sm">
        <div className="text-xs text-muted">월말 예상 잔액</div>
        <div className={`text-[28px] font-bold tabular-nums tracking-tight ${r.end < 0 ? 'text-minus' : ''}`}>{won(r.end)}</div>
        <div className="text-xs tabular-nums mt-0.5">
          {changed ? <span className={r.end - b.end >= 0 ? 'text-plus' : 'text-minus'}>기준 대비 {signedWon(r.end - b.end)}</span> : <span className="text-faint">현재 계획 기준</span>}
          <span className="text-muted"> · 이번 달 남는 돈 {signedWon(r.monthNet)}</span>
        </div>
      </Panel>

      <div className="flex flex-wrap gap-1.5 mt-3">
        {presets.map((p) => <button key={p.label} className="px-3 h-8 rounded-full border border-line text-[13px]" onClick={p.apply}>{p.label}</button>)}
      </div>

      <Section title="근무">
        <Panel className="p-4 space-y-4">
          {st.templates.length > 1 && (
            <select className="input" value={tid} onChange={(e) => setTid(e.target.value)}>
              {st.templates.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          )}
          <Slider label="근무일수" value={cur.days} onChange={(v) => set({ days: v })} max={31} unit="일" />
          <Slider label="연장근무 횟수" value={cur.overtimeCount} onChange={(v) => set({ overtimeCount: v })} max={cur.days} unit="회" />
          <div className="text-xs text-muted space-y-0.5 tabular-nums">
            <div className="flex justify-between"><span>일급 {cur.days}일</span><span>{won(r.base)}</span></div>
            <div className="flex justify-between"><span>연장수당 {r.ot}회</span><span>{won(r.overtime)}</span></div>
            <div className="flex justify-between"><span>주휴수당 {r.weeks}주 (주 {tpl.weeklyMinDays}일 기준 추정)</span><span>{won(r.weekly)}</span></div>
            <div className="flex justify-between"><span>펀치인 ({tpl.punchInDays}일 이상)</span><span>{won(r.punch)}</span></div>
            {r.allowance > 0 && <div className="flex justify-between"><span>교통비·식비</span><span>{won(r.allowance)}</span></div>}
            {r.insurance > 0 && <div className="flex justify-between"><span>보험료 ({tpl.insDays}일 이상 근무)</span><span>−{won(r.insurance)}</span></div>}
            {r.deduction - r.insurance > 0 && <div className="flex justify-between"><span>기타 공제</span><span>−{won(r.deduction - r.insurance)}</span></div>}
            <div className="flex justify-between text-ink font-semibold pt-1"><span>근무 예상 수입</span><span>{won(r.work)}</span></div>
          </div>
        </Panel>
      </Section>

      <Section title="수입 · 지출 · 저축">
        <Panel className="p-4 grid grid-cols-2 gap-3">
          <Field label="기타 수입"><MoneyInput value={cur.otherIncome} onChange={(v) => set({ otherIncome: v })} /></Field>
          <Field label="고정지출"><MoneyInput value={cur.fixedExpense} onChange={(v) => set({ fixedExpense: v })} /></Field>
          <Field label="생활비(변동)"><MoneyInput value={cur.livingExpense} onChange={(v) => set({ livingExpense: v })} /></Field>
          <Field label="저축 목표"><MoneyInput value={cur.savings} onChange={(v) => set({ savings: v })} /></Field>
          <Field label="큰 지출(구매)"><MoneyInput value={cur.purchase} onChange={(v) => set({ purchase: v })} /></Field>
          <Field label="월초 보유 현금"><MoneyInput value={cur.startCash} onChange={(v) => set({ startCash: v })} /></Field>
        </Panel>
        <p className="text-[11px] text-faint mt-1.5 px-1">고정지출·기타 수입은 등록된 고정 항목, 생활비는 최근 3개월 실제 변동 지출 평균에서 가져왔어요.</p>
      </Section>

      <Section title="결과">
        <Panel className="p-4 space-y-2 text-sm tabular-nums">
          <div className="flex justify-between"><span className="text-muted">총수입</span><span>{won(r.income)}</span></div>
          <div className="flex justify-between"><span className="text-muted">총지출</span><span>−{won(r.expense)}</span></div>
          <div className="flex justify-between"><span className="text-muted">저축</span><span>−{won(cur.savings)}</span></div>
          <div className="flex justify-between font-semibold pt-2 border-t border-line/70"><span>이번 달 남는 돈</span><span className={r.monthNet < 0 ? 'text-minus' : 'text-plus'}>{signedWon(r.monthNet)}</span></div>
          <div className="pt-3 mt-1 border-t border-line/70 space-y-1.5">
            <div className="flex justify-between"><span className="text-muted">생활비 충당 최소 근무일</span><b>{needLiving == null ? '31일 초과' : `${needLiving}일`}</b></div>
            <div className="flex justify-between"><span className="text-muted">저축까지 포함 최소 근무일</span><b>{needSave == null ? '31일 초과' : `${needSave}일`}</b></div>
          </div>
          {changed && (
            <div className="pt-3 mt-1 border-t border-line/70 text-xs text-muted space-y-1">
              <div className="flex justify-between"><span>기준 시나리오 수입</span><span>{won(b.income)} → {won(r.income)} ({signedWon(r.income - b.income)})</span></div>
              <div className="flex justify-between"><span>기준 시나리오 월말 잔액</span><span>{won(b.end)}</span></div>
            </div>
          )}
          <p className="text-[11px] text-faint pt-2">주휴수당·펀치인은 근무일수로 추정한 값이며 실제 지급 조건과 다를 수 있습니다.</p>
        </Panel>
      </Section>
      <div className="h-6" />
    </div>
  );
}
