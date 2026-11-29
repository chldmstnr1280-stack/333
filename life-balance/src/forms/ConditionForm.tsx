import { useState } from 'react';
import type { ConditionLog } from '../data/types';
import { PAIN_TAGS, PMS_TAGS } from '../data/defaults';
import { getState, remove, upsert } from '../data/store';
import { addDays, fmtDate, today } from '../lib/date';
import { Chips, Field, NumInput, PrimaryButton, Score, Toggle } from '../components/ui';
import { confirmSheet, toast } from '../components/sheet';

const SLEEP_PRESETS = [4, 5, 6, 7, 8, 9];

export function ConditionForm({ date: initial, onDone }: { date?: string; onDone: () => void }) {
  const [date, setDate] = useState(initial ?? today());
  const existing = getState().conditions.find((c) => c.date === date);
  const [c, setC] = useState<ConditionLog>(existing ?? { date, updatedAt: 0 });
  const [more, setMore] = useState(!!existing && !!(existing.weight || existing.pain?.length || existing.pms?.length || existing.period || existing.meals != null));
  const patch = (p: Partial<ConditionLog>) => setC((x) => ({ ...x, ...p }));

  const changeDate = (d: string) => {
    setDate(d);
    setC(getState().conditions.find((x) => x.date === d) ?? { date: d, updatedAt: 0 });
  };
  const save = () => {
    upsert('conditions', { ...c, date });
    toast('컨디션을 기록했어요');
    onDone();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button className="text-muted px-2 h-9" onClick={() => changeDate(addDays(date, -1))} aria-label="전날">‹</button>
        <label className="relative text-[15px] font-medium">
          {fmtDate(date)}{date === today() ? ' · 오늘' : ''}
          <input type="date" className="absolute inset-0 opacity-0" value={date} max={today()} onChange={(e) => e.target.value && changeDate(e.target.value)} />
        </label>
        <button className="text-muted px-2 h-9 disabled:opacity-30" disabled={date >= today()} onClick={() => changeDate(addDays(date, 1))} aria-label="다음날">›</button>
      </div>
      <Field label="전체 컨디션" group><Score value={c.overall} onChange={(v) => patch({ overall: v })} labels={['나쁨', '좋음']} /></Field>
      <div className="grid grid-cols-1 gap-4">
        <Field label="에너지" group><Score value={c.energy} onChange={(v) => patch({ energy: v })} labels={['지침', '활기']} /></Field>
        <Field label="기분" group><Score value={c.mood} onChange={(v) => patch({ mood: v })} labels={['가라앉음', '좋음']} /></Field>
        <Field label="스트레스" group><Score value={c.stress} onChange={(v) => patch({ stress: v })} labels={['낮음', '높음']} invert /></Field>
      </div>
      <Field label="수면시간" group>
        <div className="flex gap-1.5">
          {SLEEP_PRESETS.map((h) => (
            <button key={h} type="button" onClick={() => patch({ sleepHours: c.sleepHours === h ? undefined : h })} className={`flex-1 h-10 rounded-lg text-sm tabular-nums ${c.sleepHours === h ? 'bg-sage-deep text-white font-semibold' : 'bg-sunken text-muted'}`}>
              {h}h
            </button>
          ))}
          <div className="w-20 shrink-0"><NumInput value={SLEEP_PRESETS.includes(c.sleepHours ?? -1) ? undefined : c.sleepHours} onChange={(v) => patch({ sleepHours: v })} step={0.5} placeholder="직접" /></div>
        </div>
      </Field>
      <Field label="수면 만족도" group><Score value={c.sleepQuality} onChange={(v) => patch({ sleepQuality: v })} labels={['개운하지 않음', '개운함']} /></Field>
      <div className="rounded-xl bg-sunken/60 px-3 divide-y divide-line/70">
        <Toggle checked={!!c.exercise} onChange={(v) => patch({ exercise: v })} label="운동했어요" />
        <Toggle checked={!!c.protein} onChange={(v) => patch({ protein: v })} label="단백질 챙겨 먹었어요" />
      </div>
      <button type="button" className="text-sm text-sage-deep" onClick={() => setMore(!more)}>{more ? '추가 항목 접기' : '+ 식사·체중·통증·생리·메모'}</button>
      {more && (
        <div className="space-y-4">
          <Field label="식사 횟수" group>
            <div className="grid grid-cols-4 gap-1.5">
              {[0, 1, 2, 3].map((n) => (
                <button key={n} type="button" onClick={() => patch({ meals: c.meals === n ? undefined : n })} className={`h-10 rounded-lg text-sm ${c.meals === n ? 'bg-sage-deep text-white font-semibold' : 'bg-sunken text-muted'}`}>
                  {n === 0 ? '거름' : `${n}끼`}
                </button>
              ))}
            </div>
          </Field>
          <Field label="체중"><NumInput value={c.weight} onChange={(v) => patch({ weight: v })} step={0.1} suffix="kg" placeholder="선택" /></Field>
          <Field label="신체 통증" group><Chips options={PAIN_TAGS} value={c.pain ?? []} onChange={(v) => patch({ pain: v })} /></Field>
          <div className="rounded-xl bg-sunken/60 px-3"><Toggle checked={!!c.period} onChange={(v) => patch({ period: v })} label="생리 중" sub="생리주기 예측에 사용됩니다" /></div>
          <Field label="생리·PMS 증상" group><Chips options={PMS_TAGS} value={c.pms ?? []} onChange={(v) => patch({ pms: v })} /></Field>
          <Field label="메모"><textarea className="input min-h-[72px] py-2.5" value={c.memo ?? ''} onChange={(e) => patch({ memo: e.target.value || undefined })} placeholder="오늘 하루 한 줄" /></Field>
        </div>
      )}
      <p className="text-[11px] text-faint">모든 항목은 선택 사항입니다. 기록은 이 기기에만 저장됩니다.</p>
      <PrimaryButton onClick={save}>저장</PrimaryButton>
      {existing && (
        <button className="btn-ghost h-11 w-full text-minus" onClick={async () => { if (await confirmSheet('이 날짜의 컨디션 기록을 삭제할까요?', { ok: '삭제', danger: true })) { remove('conditions', date); onDone(); } }}>기록 삭제</button>
      )}
    </div>
  );
}
