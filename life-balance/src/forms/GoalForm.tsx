import { useState } from 'react';
import type { SavingsGoal } from '../data/types';
import { getState, remove, upsert } from '../data/store';
import { uid } from '../lib/id';
import { Field, MoneyInput, PrimaryButton } from '../components/ui';
import { confirmSheet, toast } from '../components/sheet';

const COLORS = ['#5F7D66', '#B08A4E', '#5E7FA0', '#C07A6B', '#8C79A8', '#4E9A9A'];

export function GoalForm({ goal, preset, onDone }: { goal?: SavingsGoal; preset?: { name: string; target: number }; onDone: () => void }) {
  const [name, setName] = useState(goal?.name ?? preset?.name ?? '');
  const [target, setTarget] = useState(goal?.target ?? preset?.target ?? 0);
  const [initial, setInitial] = useState(goal?.initial ?? 0);
  const [dueDate, setDueDate] = useState(goal?.dueDate ?? '');
  const [color, setColor] = useState(goal?.color ?? COLORS[getState().goals.length % COLORS.length]);
  const save = () => {
    if (!name.trim()) return toast('목표 이름을 입력하세요');
    upsert('goals', { id: goal?.id ?? uid(), updatedAt: Date.now(), name: name.trim(), target, initial, dueDate: dueDate || undefined, color, order: goal?.order ?? getState().goals.length, archived: goal?.archived });
    toast(goal ? '수정했어요' : '목표를 추가했어요');
    onDone();
  };
  return (
    <div className="space-y-4">
      <Field label="목표 이름"><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 비상금" autoFocus={!goal && !preset} /></Field>
      <Field label="목표 금액"><MoneyInput value={target} onChange={setTarget} /></Field>
      <Field label="시작 금액" hint="이미 모아둔 금액. 이후 저축/인출은 이체로 기록하세요."><MoneyInput value={initial} onChange={setInitial} /></Field>
      <Field label="목표 날짜"><input type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
      <Field label="색상" group>
        <div className="flex gap-2">
          {COLORS.map((c) => (
            <button key={c} type="button" onClick={() => setColor(c)} className={`w-8 h-8 rounded-full ${color === c ? 'ring-2 ring-offset-2 ring-ink/40 ring-offset-surface' : ''}`} style={{ background: c }} aria-label={c} />
          ))}
        </div>
      </Field>
      <PrimaryButton onClick={save}>{goal ? '저장' : '추가'}</PrimaryButton>
      {goal && (
        <button
          className="btn-ghost h-11 w-full text-minus"
          onClick={async () => {
            const n = getState().transactions.filter((t) => t.goalId === goal.id).length;
            if (await confirmSheet(`‘${goal.name}’ 목표를 삭제할까요?${n ? `\n연결된 이체 기록 ${n}건도 함께 삭제됩니다.` : ''}`, { ok: '삭제', danger: true })) {
              remove('transactions', getState().transactions.filter((t) => t.goalId === goal.id).map((t) => t.id));
              remove('goals', goal.id);
              onDone();
            }
          }}
        >
          목표 삭제
        </button>
      )}
    </div>
  );
}
