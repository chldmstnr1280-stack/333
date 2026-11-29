import { useState } from 'react';
import type { CalEvent, EventCategory } from '../data/types';
import { CAL_LABELS, EVENT_CATS } from '../data/defaults';
import { getState, remove, upsert, useStore } from '../data/store';
import { addDays, addMonths, dayOfMonth, fmtDate, monthOf } from '../lib/date';
import { uid } from '../lib/id';
import { Field, PrimaryButton, Segmented, Toggle } from '../components/ui';
import { confirmSheet, openSheet, toast } from '../components/sheet';
import { MultiDatePicker } from '../components/DatePicker';

type Repeat = 'none' | 'daily' | 'weekly' | 'monthly';

export function EventForm({ event, dates, onDone }: { event?: CalEvent; dates: string[]; onDone: () => void }) {
  const colors = useStore((s) => s.settings.colors);
  const [title, setTitle] = useState(event?.title ?? '');
  const [category, setCategory] = useState<EventCategory>(event?.category ?? 'personal');
  const [date, setDate] = useState(event?.date ?? dates[0]);
  const [allDay, setAllDay] = useState(event?.allDay ?? false);
  const [start, setStart] = useState(event?.start ?? '10:00');
  const [end, setEnd] = useState(event?.end ?? '11:00');
  const [memo, setMemo] = useState(event?.memo ?? '');
  const [important, setImportant] = useState(event?.important ?? false);
  const [repeat, setRepeat] = useState<Repeat>('none');
  const [until, setUntil] = useState(addMonths(monthOf(dates[0]), 1) + dates[0].slice(7));
  const [applyAll, setApplyAll] = useState(false);
  const multi = !event && dates.length > 1;

  const base = { title: title.trim() || CAL_LABELS[category], category, allDay, start: allDay ? undefined : start, end: allDay ? undefined : end, memo: memo.trim() || undefined, important };

  const save = () => {
    if (event) {
      if (applyAll && event.repeatGroupId) {
        const series = getState().events.filter((e) => e.repeatGroupId === event.repeatGroupId && e.date >= event.date);
        upsert('events', series.map((e) => ({ ...e, ...base })));
      } else upsert('events', { ...event, ...base, date });
      toast('일정을 수정했어요');
      return onDone();
    }
    let targets = multi ? dates : [date];
    if (!multi && repeat !== 'none') {
      targets = [];
      let d = date;
      let i = 0;
      const day = Number(date.slice(8));
      while (d <= until && i < 366) {
        targets.push(d);
        i++;
        d = repeat === 'daily' ? addDays(date, i) : repeat === 'weekly' ? addDays(date, i * 7) : dayOfMonth(addMonths(monthOf(date), i), day);
      }
    }
    const gid = targets.length > 1 ? uid() : undefined;
    upsert('events', targets.map((d) => ({ id: uid(), updatedAt: Date.now(), date: d, repeatGroupId: gid, ...base })));
    toast(targets.length > 1 ? `${targets.length}개 일정을 추가했어요` : '일정을 추가했어요');
    onDone();
  };

  const del = async () => {
    if (!event) return;
    if (event.repeatGroupId) {
      const series = getState().events.filter((e) => e.repeatGroupId === event.repeatGroupId && e.date >= event.date);
      if (series.length > 1) {
        const all = await confirmSheet(`반복 일정입니다.\n이 일정 이후의 반복 일정 ${series.length}개를 모두 삭제할까요?\n(취소를 누르면 이 일정만 삭제할지 다시 묻습니다)`, { ok: '이후 모두 삭제', danger: true });
        if (all) {
          remove('events', series.map((e) => e.id));
          toast('반복 일정을 삭제했어요');
          return onDone();
        }
      }
    }
    if (await confirmSheet('이 일정을 삭제할까요?', { ok: '삭제', danger: true })) {
      remove('events', event.id);
      toast('삭제했어요');
      onDone();
    }
  };

  const copy = () => {
    if (!event) return;
    openSheet((close) => <CopyDates source={event} onDone={() => { close(); onDone(); }} />, '다른 날짜로 복사');
  };

  return (
    <div className="space-y-4">
      <input className="input text-[17px] font-medium" placeholder="일정 제목" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus={!event} />
      <div className="flex flex-wrap gap-1.5">
        {EVENT_CATS.map((c) => (
          <button key={c} type="button" onClick={() => setCategory(c)} className={`flex items-center gap-1.5 px-3 h-8 rounded-full text-[13px] border ${category === c ? 'border-ink/40 bg-sunken text-ink font-medium' : 'border-line text-muted'}`}>
            <span className="w-2 h-2 rounded-full" style={{ background: colors[c] }} />
            {CAL_LABELS[c]}
          </button>
        ))}
      </div>
      {multi ? (
        <p className="text-sm text-muted">선택한 {dates.length}일에 동일한 일정을 추가합니다.</p>
      ) : (
        <Field label="날짜"><input type="date" className="input" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
      )}
      <div className="rounded-xl bg-sunken/60 px-3">
        <Toggle checked={allDay} onChange={setAllDay} label="하루 종일" />
        {!allDay && (
          <div className="grid grid-cols-2 gap-2 pb-3">
            <Field label="시작"><input type="time" className="input" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
            <Field label="종료"><input type="time" className="input" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
          </div>
        )}
        <div className="border-t border-line/70"><Toggle checked={important} onChange={setImportant} label="주요 일정" sub="홈의 다가오는 주요 일정에 표시" /></div>
      </div>
      {!event && !multi && (
        <Field label="반복" group>
          <Segmented value={repeat} onChange={setRepeat} size="sm" options={[{ value: 'none', label: '안 함' }, { value: 'daily', label: '매일' }, { value: 'weekly', label: '매주' }, { value: 'monthly', label: '매월' }]} />
          {repeat !== 'none' && (
            <div className="mt-2 flex items-center gap-2 text-sm">
              <input type="date" className="input flex-1" value={until} min={date} onChange={(e) => e.target.value && setUntil(e.target.value)} />
              <span className="text-muted shrink-0">까지</span>
            </div>
          )}
        </Field>
      )}
      {event?.repeatGroupId && <Toggle checked={applyAll} onChange={setApplyAll} label="이후 반복 일정에도 적용" sub="날짜를 제외한 내용이 함께 변경됩니다" />}
      <Field label="메모"><textarea className="input min-h-[72px] py-2.5" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="장소, 준비물 등" /></Field>
      <PrimaryButton onClick={save}>{event ? '저장' : '추가'}</PrimaryButton>
      {event && (
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-ghost h-11" onClick={copy}>복사</button>
          <button className="btn-ghost h-11 text-minus" onClick={del}>삭제</button>
        </div>
      )}
    </div>
  );
}

function CopyDates({ source, onDone }: { source: CalEvent; onDone: () => void }) {
  const [dates, setDates] = useState<string[]>([]);
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">‘{source.title}’ ({fmtDate(source.date)}) 일정을 복사할 날짜를 선택하세요.</p>
      <MultiDatePicker value={dates} onChange={setDates} initialMonth={monthOf(source.date)} />
      <PrimaryButton
        disabled={!dates.length}
        onClick={() => {
          upsert('events', dates.map((d) => ({ ...source, id: uid(), date: d, repeatGroupId: undefined, updatedAt: Date.now() })));
          toast(`${dates.length}일에 복사했어요`);
          onDone();
        }}
      >
        {dates.length ? `${dates.length}일에 복사` : '날짜를 선택하세요'}
      </PrimaryButton>
    </div>
  );
}
