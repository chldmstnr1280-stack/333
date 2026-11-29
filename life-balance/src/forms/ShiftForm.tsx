import { useMemo, useState } from 'react';
import type { Shift, ShiftStatus } from '../data/types';
import { SHIFT_STATUS_LABEL } from '../data/defaults';
import { getState, remove, upsert, useStore } from '../data/store';
import { shiftPay, settledKeys } from '../lib/calc';
import { fmtDate } from '../lib/date';
import { holidayName } from '../lib/holidays';
import { hours, won } from '../lib/format';
import { uid } from '../lib/id';
import { Field, MoneyInput, NumInput, PrimaryButton, Segmented, Toggle } from '../components/ui';
import { confirmSheet, openSheet, toast } from '../components/sheet';
import { TxForm } from './TxForm';

export function ShiftForm({ shift, dates, onDone }: { shift?: Shift; dates: string[]; onDone: () => void }) {
  const templates = useStore((s) => s.templates);
  const defaultTpl = useStore((s) => s.settings.defaultTemplateId);
  const txs = useStore((s) => s.transactions);
  const [tid, setTid] = useState(shift?.templateId ?? (templates.find((t) => t.id === defaultTpl) ?? templates[0])?.id);
  const tpl = templates.find((t) => t.id === tid);
  const [status, setStatus] = useState<ShiftStatus>(shift?.status ?? 'planned');
  const [overtime, setOvertime] = useState(shift?.overtime ?? tpl?.overtimeDefault ?? true);
  const [otMin, setOtMin] = useState<number | undefined>(shift?.overtimeMinutes);
  const autoHoliday = dates.some((d) => holidayName(d));
  const [holiday, setHoliday] = useState(shift?.holiday ?? autoHoliday);
  const [incentive, setIncentive] = useState(shift?.incentive ?? 0);
  const [transport, setTransport] = useState<number | undefined>(shift?.transport);
  const [meal, setMeal] = useState<number | undefined>(shift?.meal);
  const [extraDeduction, setExtraDeduction] = useState(shift?.extraDeduction ?? 0);
  const [memo, setMemo] = useState(shift?.memo ?? '');
  const [more, setMore] = useState(!!(shift && (shift.incentive || shift.extraDeduction || shift.transport != null || shift.meal != null)));

  const draft: Shift = {
    id: shift?.id ?? 'draft',
    updatedAt: 0,
    date: shift?.date ?? dates[0],
    templateId: tid ?? '',
    status,
    overtime,
    overtimeMinutes: otMin,
    holiday,
    incentive,
    transport,
    meal,
    extraDeduction,
    memo: memo.trim() || undefined,
  };
  const allShifts = useStore((s) => s.shifts);
  const pay = useMemo(() => shiftPay({ ...draft, status: status === 'canceled' ? 'planned' : status }, tpl, allShifts), [JSON.stringify(draft), tpl, allShifts]); // eslint-disable-line react-hooks/exhaustive-deps
  const settled = shift ? settledKeys(txs).has(`shift:${shift.id}`) : false;
  const settleTx = shift ? txs.find((t) => t.settles?.includes(`shift:${shift.id}`)) : undefined;

  if (!tpl) return <p className="text-sm text-muted py-6 text-center">근무 템플릿이 없습니다. 설정에서 템플릿을 추가하세요.</p>;

  const save = () => {
    if (shift) {
      upsert('shifts', { ...draft, id: shift.id });
      toast('근무를 수정했어요');
    } else {
      const items = dates.map((d) => ({ ...draft, id: uid(), date: d, holiday: holiday && (dates.length === 1 || !!holidayName(d)) }));
      upsert('shifts', items);
      toast(dates.length > 1 ? `${dates.length}일 근무를 등록했어요` : '근무를 등록했어요');
    }
    onDone();
  };
  const del = async () => {
    if (!shift) return;
    if (await confirmSheet(settled ? '이 근무는 실제 입금 기록과 연결되어 있습니다.\n근무를 삭제해도 입금 기록은 유지됩니다. 삭제할까요?' : '이 근무를 삭제할까요?', { ok: '삭제', danger: true })) {
      remove('shifts', shift.id);
      toast('삭제했어요');
      onDone();
    }
  };
  const recordPaid = () => {
    if (!shift) return;
    upsert('shifts', { ...draft, id: shift.id, status: status === 'canceled' ? status : 'done' });
    openSheet((close) => (
      <TxForm
        preset={{ type: 'income', status: 'actual', category: 'salary', date: shift.date, amount: pay.net, title: `${tpl.name} 급여`, settles: [`shift:${shift.id}`] }}
        onDone={() => { close(); onDone(); }}
      />
    ), '실제 입금 기록');
  };

  return (
    <div className="space-y-4">
      <div className="text-sm text-muted">{dates.length > 1 && !shift ? `${dates.length}일 선택: ${dates.slice(0, 4).map((d) => fmtDate(d, false)).join(', ')}${dates.length > 4 ? ' …' : ''}` : fmtDate(shift?.date ?? dates[0])}{holidayName(shift?.date ?? dates[0]) && dates.length <= 1 ? ` · ${holidayName(shift?.date ?? dates[0])}` : ''}</div>
      {templates.length > 1 && (
        <Field label="근무 템플릿">
          <select className="input" value={tid} onChange={(e) => setTid(e.target.value)}>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </Field>
      )}
      <div className="rounded-xl bg-sunken/60 px-3 py-2.5 flex items-center justify-between">
        <div>
          <div className="font-medium">{tpl.name}</div>
          <div className="text-xs text-muted">{tpl.start}~{tpl.end}{tpl.end <= tpl.start ? ' (다음 날)' : ''} · 휴게 {tpl.breakMinutes}분</div>
        </div>
        <div className="text-right text-xs text-muted">기본 일급<div className="text-[15px] text-ink font-semibold tabular-nums">{won(tpl.baseDaily)}</div></div>
      </div>
      <Field label="상태" group>
        <Segmented value={status} onChange={setStatus} size="sm" options={(['planned', 'confirmed', 'done', 'canceled'] as ShiftStatus[]).map((v) => ({ value: v, label: SHIFT_STATUS_LABEL[v] }))} />
      </Field>
      <div className="rounded-xl bg-sunken/60 px-3 divide-y divide-line/70">
        <Toggle checked={overtime} onChange={setOvertime} label="연장근무" sub={`기본 ${tpl.overtimeMinutes}분 · ${won(tpl.overtimePay)}`} />
        {overtime && (
          <div className="py-2.5">
            <Field label="연장 시간(분)" hint="시간에 비례해 연장수당을 계산합니다"><NumInput value={otMin} onChange={setOtMin} placeholder={String(tpl.overtimeMinutes)} suffix="분" /></Field>
          </div>
        )}
        <Toggle checked={holiday} onChange={setHoliday} label="공휴일 근무" sub={tpl.holidayBonus ? `추가수당 ${won(tpl.holidayBonus)}` : '템플릿에서 공휴일 추가수당을 설정하세요'} />
      </div>
      <button type="button" className="text-sm text-sage-deep" onClick={() => setMore(!more)}>{more ? '추가 항목 접기' : '+ 인센티브·교통비·식비·공제'}</button>
      {more && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="추가 인센티브"><MoneyInput value={incentive} onChange={setIncentive} /></Field>
          <Field label="추가 공제"><MoneyInput value={extraDeduction} onChange={setExtraDeduction} /></Field>
          <Field label="교통비"><MoneyInput value={transport ?? tpl.transport} onChange={setTransport} /></Field>
          <Field label="식비"><MoneyInput value={meal ?? tpl.meal} onChange={setMeal} /></Field>
        </div>
      )}
      <Field label="메모"><input className="input" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="선택" /></Field>

      <div className="rounded-xl border border-line px-4 py-3 text-sm space-y-1">
        <div className="flex justify-between"><span className="text-muted">기본 일급</span><span className="tabular-nums">{won(pay.base)}</span></div>
        {pay.overtime > 0 && <div className="flex justify-between"><span className="text-muted">연장수당 ({pay.overtimeMinutes}분)</span><span className="tabular-nums">{won(pay.overtime)}</span></div>}
        {pay.holiday > 0 && <div className="flex justify-between"><span className="text-muted">공휴일 수당</span><span className="tabular-nums">{won(pay.holiday)}</span></div>}
        {pay.incentive > 0 && <div className="flex justify-between"><span className="text-muted">인센티브</span><span className="tabular-nums">{won(pay.incentive)}</span></div>}
        {pay.allowance > 0 && <div className="flex justify-between"><span className="text-muted">교통비·식비</span><span className="tabular-nums">{won(pay.allowance)}</span></div>}
        {pay.deduction > 0 && <div className="flex justify-between"><span className="text-muted">공제</span><span className="tabular-nums text-minus">−{won(pay.deduction)}</span></div>}
        {pay.insurance > 0 && <div className="flex justify-between"><span className="text-muted">보험료 (이번 달 {pay.insRank}번째 근무)</span><span className="tabular-nums text-minus">−{won(pay.insurance)}</span></div>}
        {pay.insRank > 0 && pay.insRank < tpl.insDays && tpl.insLump > 0 && <div className="text-[11px] text-faint">이번 달 {pay.insRank}번째 근무 · {tpl.insDays}번째 근무일에 보험료 {won(tpl.insLump)} 공제 예정</div>}
        <div className="flex justify-between pt-1.5 mt-1 border-t border-line/70 font-semibold"><span>예상 수령액{dates.length > 1 && !shift ? ' (1일)' : ''}</span><span className="tabular-nums">{status === 'canceled' ? '0원' : won(pay.net)}</span></div>
        <div className="flex justify-between text-xs text-muted"><span>실 근무시간</span><span>{hours(pay.minutes)}</span></div>
        <p className="text-[11px] text-faint pt-1">예상 금액이며 실제 급여와 다를 수 있습니다. 주휴수당·펀치인은 주/월 단위로 별도 집계됩니다.</p>
      </div>

      {shift && (
        settled ? (
          <div className="rounded-xl bg-sage-soft/60 px-4 py-3 text-sm">실제 입금 {settleTx ? won(settleTx.amount) : ''} 기록됨 — 예상 수입에서 제외되어 중복 집계되지 않습니다.</div>
        ) : status !== 'canceled' ? (
          <button className="btn-ghost h-11 w-full" onClick={recordPaid}>실제 입금액 기록</button>
        ) : null
      )}
      <PrimaryButton onClick={save}>{shift ? '저장' : dates.length > 1 ? `${dates.length}일 근무 등록` : '근무 등록'}</PrimaryButton>
      {shift && <button className="btn-ghost h-11 w-full text-minus" onClick={del}>삭제</button>}
    </div>
  );
}

/** 지난 예정/확정 근무 일괄 완료 처리 */
export function markPastDone(beforeOrOn: string) {
  const list = getState().shifts.filter((s) => (s.status === 'planned' || s.status === 'confirmed') && s.date < beforeOrOn);
  upsert('shifts', list.map((s) => ({ ...s, status: 'done' as const })));
  return list.length;
}
