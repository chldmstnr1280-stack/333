import { useMemo, useState } from 'react';
import type { Scope, Transaction, TxStatus } from '../data/types';
import { EXPENSE_CATS, INCOME_CATS } from '../data/defaults';
import { ensureRecurring, getState, remove, upsert, useStore } from '../data/store';
import { workExpectations } from '../lib/calc';
import { addMonths, fmtDate, monthEnd, monthOf, thisMonth, today } from '../lib/date';
import { won } from '../lib/format';
import { uid } from '../lib/id';
import { Field, MoneyInput, PrimaryButton, Segmented, Toggle } from '../components/ui';
import { confirmSheet, toast } from '../components/sheet';

const WORK_CATS = ['salary', 'weekly', 'incentive'];

export interface TxPreset {
  type?: 'income' | 'expense';
  status?: TxStatus;
  category?: string;
  date?: string;
  amount?: number;
  title?: string;
  settles?: string[];
  scope?: Scope;
}

export function TxForm({ tx, preset = {}, onDone }: { tx?: Transaction; preset?: TxPreset; onDone: () => void }) {
  const st = useStore((s) => s);
  const [type, setType] = useState<'income' | 'expense'>((tx?.type as 'income' | 'expense') ?? preset.type ?? 'expense');
  const [status, setStatus] = useState<TxStatus>(tx?.status ?? preset.status ?? (preset.date && preset.date > today() ? 'planned' : 'actual'));
  const [amount, setAmount] = useState(tx?.amount ?? preset.amount ?? 0);
  const [date, setDate] = useState(tx?.date ?? preset.date ?? today());
  const [category, setCategory] = useState(tx?.category ?? preset.category ?? (type === 'income' ? 'salary' : 'food'));
  const [scope, setScope] = useState<Scope>(tx?.scope ?? preset.scope ?? 'personal');
  const [title, setTitle] = useState(tx?.title ?? preset.title ?? '');
  const [memo, setMemo] = useState(tx?.memo ?? '');
  const [settles, setSettles] = useState<string[]>(tx?.settles ?? preset.settles ?? []);
  const [recurring, setRecurring] = useState(false);
  const cats = type === 'income' ? INCOME_CATS : EXPENSE_CATS;

  const linkable = useMemo(() => {
    if (type !== 'income' || status !== 'actual' || !WORK_CATS.includes(category)) return [];
    const m = monthOf(date);
    const from = `${addMonths(m, -1)}-01`;
    const to = monthEnd(m);
    return workExpectations(st, from, to).filter((e) => !e.settled || settles.includes(e.key));
  }, [type, status, category, date, st, settles]);
  const selSum = linkable.filter((e) => settles.includes(e.key)).reduce((a, e) => a + e.amount, 0);

  const switchType = (t: 'income' | 'expense') => {
    setType(t);
    setCategory(t === 'income' ? 'salary' : 'food');
  };

  const save = () => {
    if (!amount) return toast('금액을 입력하세요');
    const finalSettles = type === 'income' && status === 'actual' ? settles.filter((k) => linkable.some((e) => e.key === k) || preset.settles?.includes(k)) : [];
    const item: Transaction = {
      id: tx?.id ?? uid(),
      updatedAt: Date.now(),
      date,
      type,
      status,
      amount,
      category,
      title: title.trim() || undefined,
      memo: memo.trim() || undefined,
      scope: type === 'expense' ? scope : 'personal',
      recurringId: tx?.recurringId,
      settles: finalSettles.length ? finalSettles : undefined,
    };
    if (!tx && recurring) {
      const rid = uid();
      item.recurringId = rid;
      upsert('recurring', {
        id: rid, updatedAt: Date.now(), title: item.title ?? cats.find((c) => c.key === category)?.label ?? '', type, amount, category, day: Number(date.slice(8)), scope: item.scope, active: true, startMonth: monthOf(date), generated: [monthOf(date)],
      });
    }
    upsert('transactions', item);
    if (item.recurringId && !tx) ensureRecurring([thisMonth(), addMonths(thisMonth(), 1)]);
    toast(tx ? '수정했어요' : '기록했어요');
    onDone();
  };

  const del = async () => {
    if (!tx) return;
    const msg = tx.settles?.length ? '이 입금 기록을 삭제하면 연결된 근무의 예상 수입이 다시 예정 수입으로 집계됩니다. 삭제할까요?' : '이 기록을 삭제할까요?';
    if (await confirmSheet(msg, { ok: '삭제', danger: true })) {
      remove('transactions', tx.id);
      toast('삭제했어요');
      onDone();
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <Segmented value={type} onChange={switchType} options={[{ value: 'expense', label: '지출' }, { value: 'income', label: '수입' }]} />
        <Segmented value={status} onChange={setStatus} options={[{ value: 'actual', label: '실제' }, { value: 'planned', label: '예정' }]} />
      </div>
      <Field label="금액"><MoneyInput value={amount} onChange={setAmount} autoFocus={!tx && !preset.amount} /></Field>
      <div className="flex flex-wrap gap-1.5">
        {cats.map((c) => (
          <button key={c.key} type="button" onClick={() => setCategory(c.key)} className={`px-3 h-8 rounded-full text-[13px] border ${category === c.key ? 'bg-sage-soft border-sage text-ink font-medium' : 'border-line text-muted'}`}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="날짜"><input type="date" className="input" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
        <Field label="내용"><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="선택" /></Field>
      </div>
      {type === 'expense' && (
        <Field label="구분" group><Segmented value={scope} onChange={setScope} size="sm" options={[{ value: 'personal', label: '개인 지출' }, { value: 'business', label: '사업 지출' }]} /></Field>
      )}

      {linkable.length > 0 && (
        <div className="rounded-xl border border-line">
          <div className="px-4 pt-3 pb-1">
            <div className="text-sm font-medium">예상 근무수입 정산</div>
            <p className="text-xs text-muted mt-0.5">이 입금으로 받은 항목을 선택하면 예정 수입에서 제외되어 중복 집계되지 않습니다.</p>
          </div>
          <div className="max-h-56 overflow-y-auto">
            {linkable.map((e) => {
              const on = settles.includes(e.key);
              return (
                <button key={e.key} type="button" onClick={() => setSettles(on ? settles.filter((k) => k !== e.key) : [...settles, e.key])} className="w-full flex items-center gap-3 px-4 py-2 text-left text-sm">
                  <span className={`w-5 h-5 rounded-md border grid place-items-center shrink-0 ${on ? 'bg-sage-deep border-sage-deep text-white' : 'border-line'}`}>{on && '✓'}</span>
                  <span className="flex-1 truncate">{fmtDate(e.date, false)} · {e.label}</span>
                  <span className="tabular-nums text-muted">{won(e.amount)}</span>
                </button>
              );
            })}
          </div>
          {settles.length > 0 && (
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-line/70 text-sm">
              <span>선택 합계 <b className="tabular-nums">{won(selSum)}</b>{amount && amount !== selSum ? <span className="text-xs text-muted"> (차액 {won(amount - selSum)})</span> : null}</span>
              <button type="button" className="text-sage-deep text-sm" onClick={() => setAmount(selSum)}>금액에 적용</button>
            </div>
          )}
        </div>
      )}

      <Field label="메모"><input className="input" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="선택" /></Field>
      {!tx && <Toggle checked={recurring} onChange={setRecurring} label={type === 'expense' ? '고정지출로 매월 자동 등록' : '매월 반복 수입으로 등록'} sub={`매월 ${Number(date.slice(8))}일에 예정 항목으로 추가됩니다`} />}
      {tx?.recurringId && <p className="text-xs text-faint">고정 항목에서 자동 등록된 기록입니다. 이 달의 기록만 수정됩니다.</p>}
      <PrimaryButton onClick={save}>{tx ? '저장' : '기록'}</PrimaryButton>
      {tx && (
        <div className="grid grid-cols-2 gap-2">
          {tx.status === 'planned' ? (
            <button className="btn-ghost h-11" onClick={() => { upsert('transactions', { ...tx, status: 'actual', date: tx.date > today() ? today() : tx.date }); toast('실제로 처리했어요'); onDone(); }}>실제로 처리</button>
          ) : (
            <button className="btn-ghost h-11" onClick={() => { upsert('transactions', { ...tx, id: uid(), date: today(), settles: undefined, recurringId: undefined }); toast('오늘 날짜로 복사했어요'); onDone(); }}>오늘로 복사</button>
          )}
          <button className="btn-ghost h-11 text-minus" onClick={del}>삭제</button>
        </div>
      )}
    </div>
  );
}

/** 저축 이체 (소비 지출로 집계되지 않음) */
export function TransferForm({ tx, goalId, onDone }: { tx?: Transaction; goalId?: string; onDone: () => void }) {
  const goals = useStore((s) => s.goals.filter((g) => !g.archived));
  const [gid, setGid] = useState(tx?.goalId ?? goalId ?? goals[0]?.id);
  const [direction, setDirection] = useState<'in' | 'out'>(tx?.direction ?? 'in');
  const [amount, setAmount] = useState(tx?.amount ?? 0);
  const [date, setDate] = useState(tx?.date ?? today());
  const [memo, setMemo] = useState(tx?.memo ?? '');
  if (!goals.length) return <p className="text-sm text-muted py-6 text-center">먼저 자산 탭에서 저축 목표를 추가하세요.</p>;
  const save = () => {
    if (!amount || !gid) return toast('금액을 입력하세요');
    upsert('transactions', { id: tx?.id ?? uid(), updatedAt: Date.now(), date, type: 'transfer', status: 'actual', amount, category: 'transfer', scope: 'personal', goalId: gid, direction, memo: memo.trim() || undefined });
    toast(direction === 'in' ? '저축했어요' : '인출을 기록했어요');
    onDone();
  };
  return (
    <div className="space-y-4">
      <Segmented value={direction} onChange={setDirection} options={[{ value: 'in', label: '저축하기' }, { value: 'out', label: '꺼내 쓰기' }]} />
      <Field label="저축 목표">
        <select className="input" value={gid} onChange={(e) => setGid(e.target.value)}>
          {goals.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </Field>
      <Field label="금액"><MoneyInput value={amount} onChange={setAmount} autoFocus={!tx} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="날짜"><input type="date" className="input" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
        <Field label="메모"><input className="input" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="선택" /></Field>
      </div>
      <p className="text-xs text-faint">저축 이체는 소비 지출로 계산되지 않으며, 보유 현금에서만 이동합니다.</p>
      <PrimaryButton onClick={save}>{tx ? '저장' : '기록'}</PrimaryButton>
      {tx && (
        <button className="btn-ghost h-11 w-full text-minus" onClick={async () => { if (await confirmSheet('이 이체 기록을 삭제할까요?', { ok: '삭제', danger: true })) { remove('transactions', tx.id); onDone(); } }}>삭제</button>
      )}
    </div>
  );
}

export const allTx = () => getState().transactions;
