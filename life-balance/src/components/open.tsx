import type { CalEvent, RecurringRule, SavingsGoal, Shift, Transaction, WorkTemplate } from '../data/types';
import { openSheet } from './sheet';
import { EventForm } from '../forms/EventForm';
import { ShiftForm } from '../forms/ShiftForm';
import { TransferForm, TxForm, type TxPreset } from '../forms/TxForm';
import { ConditionForm } from '../forms/ConditionForm';
import { GoalForm } from '../forms/GoalForm';
import { RecurringForm } from '../forms/RecurringForm';
import { TemplateForm } from '../forms/TemplateForm';
import { fmtDate, today } from '../lib/date';

export const openEvent = (dates: string[], event?: CalEvent) =>
  openSheet((c) => <EventForm event={event} dates={event ? [event.date] : dates} onDone={c} />, event ? '일정 수정' : '일정 추가');
export const openShift = (dates: string[], shift?: Shift) =>
  openSheet((c) => <ShiftForm shift={shift} dates={shift ? [shift.date] : dates} onDone={c} />, shift ? '근무 수정' : '근무 등록');
export const openTx = (preset: TxPreset = {}, tx?: Transaction) =>
  openSheet((c) => <TxForm tx={tx} preset={preset} onDone={c} />, tx ? (tx.type === 'income' ? '수입 수정' : '지출 수정') : preset.type === 'income' ? '수입 기록' : '지출 기록');
export const openTransfer = (goalId?: string, tx?: Transaction) => openSheet((c) => <TransferForm tx={tx} goalId={goalId} onDone={c} />, '저축 이체');
export const openCondition = (date?: string) => openSheet((c) => <ConditionForm date={date} onDone={c} />, '컨디션 기록');
export const openGoal = (goal?: SavingsGoal, preset?: { name: string; target: number }) => openSheet((c) => <GoalForm goal={goal} preset={preset} onDone={c} />, goal ? '저축 목표 수정' : '저축 목표 추가');
export const openRecurring = (rule?: RecurringRule) => openSheet((c) => <RecurringForm rule={rule} onDone={c} />, rule ? '고정 항목 수정' : '고정 항목 추가');
export const openTemplate = (tpl?: WorkTemplate) => openSheet((c) => <TemplateForm tpl={tpl} onDone={c} />, tpl ? '근무 템플릿 수정' : '근무 템플릿 추가');

export function openTxEdit(tx: Transaction) {
  if (tx.type === 'transfer') openTransfer(tx.goalId, tx);
  else openTx({}, tx);
}

const QUICK = [
  { key: 'shift', label: '근무', sub: '템플릿으로 예상 급여 계산', icon: '⏱' },
  { key: 'expense', label: '지출', sub: '실제·예정 지출', icon: '−' },
  { key: 'income', label: '수입', sub: '입금·예정 수입', icon: '+' },
  { key: 'event', label: '일정', sub: '약속·병원·교육·여행', icon: '◷' },
  { key: 'condition', label: '컨디션', sub: '10초 기록', icon: '◑' },
  { key: 'transfer', label: '저축', sub: '목표로 이체', icon: '◎' },
] as const;

export function openQuickAdd(date?: string) {
  const d = date ?? today();
  openSheet((close) => (
    <div>
      <p className="text-sm text-muted -mt-1 mb-3">{fmtDate(d)}{d === today() ? ' · 오늘' : ''}</p>
      <div className="grid grid-cols-2 gap-2">
        {QUICK.map((q) => (
          <button
            key={q.key}
            className="flex items-start gap-3 rounded-xl bg-sunken/70 px-3.5 py-3.5 text-left active:bg-sunken"
            onClick={() => {
              close();
              setTimeout(() => {
                if (q.key === 'shift') openShift([d]);
                else if (q.key === 'expense') openTx({ type: 'expense', date: d });
                else if (q.key === 'income') openTx({ type: 'income', date: d });
                else if (q.key === 'event') openEvent([d]);
                else if (q.key === 'condition') openCondition(d > today() ? today() : d);
                else openTransfer();
              }, 120);
            }}
          >
            <span className="w-8 h-8 rounded-full bg-surface grid place-items-center text-sage-deep font-semibold shrink-0">{q.icon}</span>
            <span>
              <span className="block font-semibold text-[15px]">{q.label}</span>
              <span className="block text-[11px] text-muted mt-0.5 leading-tight">{q.sub}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  ), '빠른 기록');
}
