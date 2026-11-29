import { useState } from 'react';
import type { RecurringRule, Scope } from '../data/types';
import { EXPENSE_CATS, INCOME_CATS } from '../data/defaults';
import { ensureRecurring, getState, remove, upsert } from '../data/store';
import { addMonths, dayOfMonth, monthOf, thisMonth, today } from '../lib/date';
import { uid } from '../lib/id';
import { Field, MoneyInput, NumInput, PrimaryButton, Segmented, Toggle } from '../components/ui';
import { confirmSheet, toast } from '../components/sheet';

export function RecurringForm({ rule, onDone }: { rule?: RecurringRule; onDone: () => void }) {
  const [type, setType] = useState<'income' | 'expense'>(rule?.type ?? 'expense');
  const [title, setTitle] = useState(rule?.title ?? '');
  const [amount, setAmount] = useState(rule?.amount ?? 0);
  const [category, setCategory] = useState(rule?.category ?? 'rent');
  const [day, setDay] = useState<number | undefined>(rule?.day ?? 1);
  const [scope, setScope] = useState<Scope>(rule?.scope ?? 'personal');
  const [active, setActive] = useState(rule?.active ?? true);
  const cats = type === 'income' ? INCOME_CATS : EXPENSE_CATS;

  const save = () => {
    if (!amount) return toast('금액을 입력하세요');
    const d = Math.min(31, Math.max(1, day ?? 1));
    const label = title.trim() || cats.find((c) => c.key === category)?.label || '';
    const r: RecurringRule = { id: rule?.id ?? uid(), updatedAt: Date.now(), title: label, type, amount, category, day: d, scope: type === 'expense' ? scope : 'personal', active, startMonth: rule?.startMonth ?? thisMonth(), generated: rule?.generated ?? [] };
    upsert('recurring', r);
    if (rule) {
      // 오늘 이후의 예정 항목에 변경 반영
      const t = today();
      const future = getState().transactions.filter((x) => x.recurringId === rule.id && x.status === 'planned' && x.date >= t.slice(0, 7));
      upsert('transactions', future.map((x) => ({ ...x, title: label, amount, category, type, scope: r.scope, date: dayOfMonth(monthOf(x.date), d) })));
    }
    ensureRecurring([thisMonth(), addMonths(thisMonth(), 1)]);
    toast('고정 항목을 저장했어요');
    onDone();
  };
  const del = async () => {
    if (!rule) return;
    const future = getState().transactions.filter((x) => x.recurringId === rule.id && x.status === 'planned');
    if (await confirmSheet(`‘${rule.title}’ 고정 항목을 삭제할까요?${future.length ? `\n아직 처리되지 않은 예정 기록 ${future.length}건도 삭제됩니다.` : ''}`, { ok: '삭제', danger: true })) {
      remove('transactions', future.map((x) => x.id));
      remove('recurring', rule.id);
      onDone();
    }
  };
  return (
    <div className="space-y-4">
      <Segmented value={type} onChange={(t) => { setType(t); setCategory(t === 'income' ? 'housing' : 'rent'); }} options={[{ value: 'expense', label: '고정지출' }, { value: 'income', label: '고정수입' }]} />
      <Field label="이름"><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 월세" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="금액"><MoneyInput value={amount} onChange={setAmount} /></Field>
        <Field label="매월"><NumInput value={day} onChange={setDay} suffix="일" /></Field>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {cats.map((c) => (
          <button key={c.key} type="button" onClick={() => setCategory(c.key)} className={`px-3 h-8 rounded-full text-[13px] border ${category === c.key ? 'bg-sage-soft border-sage text-ink font-medium' : 'border-line text-muted'}`}>{c.label}</button>
        ))}
      </div>
      {type === 'expense' && <Segmented value={scope} onChange={setScope} size="sm" options={[{ value: 'personal', label: '개인' }, { value: 'business', label: '사업' }]} />}
      <Toggle checked={active} onChange={setActive} label="자동 등록 사용" sub="매월 예정 항목으로 자동 추가 (이번 달·다음 달)" />
      <PrimaryButton onClick={save}>저장</PrimaryButton>
      {rule && <button className="btn-ghost h-11 w-full text-minus" onClick={del}>삭제</button>}
    </div>
  );
}
