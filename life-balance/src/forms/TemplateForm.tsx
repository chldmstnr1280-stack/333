import { useState } from 'react';
import type { WorkTemplate } from '../data/types';
import { makeDefaultTemplate } from '../data/defaults';
import { getState, remove, upsert, updateSettings } from '../data/store';
import { uid } from '../lib/id';
import { Field, MoneyInput, NumInput, PrimaryButton, Toggle } from '../components/ui';
import { confirmSheet, toast } from '../components/sheet';

export function TemplateForm({ tpl, onDone }: { tpl?: WorkTemplate; onDone: () => void }) {
  const [t, setT] = useState<WorkTemplate>(tpl ?? { ...makeDefaultTemplate(), id: uid(), name: '' });
  const p = (x: Partial<WorkTemplate>) => setT((s) => ({ ...s, ...x }));
  const save = () => {
    if (!t.name.trim()) return toast('이름을 입력하세요');
    upsert('templates', { ...t, name: t.name.trim() });
    toast('템플릿을 저장했어요');
    onDone();
  };
  const n = (v: number | undefined) => v ?? 0;
  return (
    <div className="space-y-4">
      <Field label="이름"><input className="input" value={t.name} onChange={(e) => p({ name: e.target.value })} placeholder="예: 쿠팡 야간조" /></Field>
      <div className="grid grid-cols-3 gap-2">
        <Field label="시작"><input type="time" className="input" value={t.start} onChange={(e) => p({ start: e.target.value })} /></Field>
        <Field label="종료"><input type="time" className="input" value={t.end} onChange={(e) => p({ end: e.target.value })} /></Field>
        <Field label="휴게(분)"><NumInput value={t.breakMinutes} onChange={(v) => p({ breakMinutes: n(v) })} /></Field>
      </div>
      <Field label="기본 일급"><MoneyInput value={t.baseDaily} onChange={(v) => p({ baseDaily: v })} /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="연장근무 기본(분)"><NumInput value={t.overtimeMinutes} onChange={(v) => p({ overtimeMinutes: n(v) })} /></Field>
        <Field label="연장수당 예상액"><MoneyInput value={t.overtimePay} onChange={(v) => p({ overtimePay: v })} /></Field>
      </div>
      <Toggle checked={t.overtimeDefault} onChange={(v) => p({ overtimeDefault: v })} label="새 근무에 연장근무 기본 선택" />
      <div className="grid grid-cols-2 gap-2">
        <Field label="주휴수당 예상액"><MoneyInput value={t.weeklyHolidayPay} onChange={(v) => p({ weeklyHolidayPay: v })} /></Field>
        <Field label="주휴 인정 근무일(주)" hint="월~일 기준"><NumInput value={t.weeklyMinDays} onChange={(v) => p({ weeklyMinDays: n(v) })} suffix="일" /></Field>
        <Field label="펀치인 예상액"><MoneyInput value={t.punchInBonus} onChange={(v) => p({ punchInBonus: v })} /></Field>
        <Field label="펀치인 기준(월)"><NumInput value={t.punchInDays} onChange={(v) => p({ punchInDays: n(v) })} suffix="일" /></Field>
        <Field label="공휴일 추가수당"><MoneyInput value={t.holidayBonus} onChange={(v) => p({ holidayBonus: v })} /></Field>
        <Field label="공제율(보험·세금)"><NumInput value={t.deductionRate} onChange={(v) => p({ deductionRate: n(v) })} step={0.1} suffix="%" /></Field>
        <Field label="교통비(1회)"><MoneyInput value={t.transport} onChange={(v) => p({ transport: v })} /></Field>
        <Field label="식비(1회)"><MoneyInput value={t.meal} onChange={(v) => p({ meal: v })} /></Field>
      </div>
      <div className="rounded-xl bg-sunken/60 p-3 space-y-3">
        <div>
          <div className="text-sm font-medium">월 보험료 공제</div>
          <p className="text-xs text-muted mt-0.5">한 달에 정해진 일수 이상 일하면 그 근무일 급여에서 보험료가 빠지고, 이후 근무일에도 보험료가 빠지는 경우에 사용하세요.</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="몇 번째 근무일"><NumInput value={t.insDays} onChange={(v) => p({ insDays: n(v) })} suffix="일" /></Field>
          <Field label="그날 공제액"><MoneyInput value={t.insLump} onChange={(v) => p({ insLump: v })} /></Field>
          <Field label="이후 공제율" hint="국민연금 4.75 + 건강 3.595 + 장기요양 0.47"><NumInput value={t.insRate} onChange={(v) => p({ insRate: n(v) })} step={0.01} suffix="%" /></Field>
          <Field label="이후 1일 정액"><MoneyInput value={t.insPerDay} onChange={(v) => p({ insPerDay: v })} /></Field>
        </div>
        <p className="text-[11px] text-faint">고용보험 0.9%는 위 ‘공제율(보험·세금)’로 첫날부터 매일 빠져요. 근무일을 0으로 두면 월 보험료 공제를 쓰지 않아요.</p>
      </div>
      <p className="text-[11px] text-faint">모든 금액은 예상치이며 실제 지급 조건에 맞게 수정하세요.</p>
      <PrimaryButton onClick={save}>저장</PrimaryButton>
      {tpl && getState().templates.length > 1 && (
        <button
          className="btn-ghost h-11 w-full text-minus"
          onClick={async () => {
            const used = getState().shifts.filter((s) => s.templateId === tpl.id).length;
            if (used) return toast(`이 템플릿을 사용하는 근무가 ${used}건 있어 삭제할 수 없어요`);
            if (await confirmSheet('템플릿을 삭제할까요?', { ok: '삭제', danger: true })) {
              remove('templates', tpl.id);
              if (getState().settings.defaultTemplateId === tpl.id) updateSettings({ defaultTemplateId: getState().templates[0]?.id });
              onDone();
            }
          }}
        >
          삭제
        </button>
      )}
    </div>
  );
}
