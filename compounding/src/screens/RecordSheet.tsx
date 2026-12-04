import { useState } from 'react';
import { actions, type ValueRecord } from '../lib/store';
import { CAT, CATS, PRESETS, type Cat, type Preset, type Unit } from '../lib/values';
import { aggregate, stageOf, STAGE_NAMES } from '../lib/stats';
import { getState } from '../lib/store';
import { today, fmtDate } from '../lib/date';
import { josa, num } from '../lib/format';
import { MoneyInput } from '../components/ui';
import { Garden } from '../components/Garden';
import { confirmSheet, openSheet, toast } from '../components/sheet';

/** 오늘의 가치 기록 — 고르고, (선택) 숫자 넣고, 저장. 30초 안에. */
export function RecordSheet({ onDone, edit }: { onDone: () => void; edit?: ValueRecord }) {
  const [cats, setCats] = useState<Cat[]>(edit?.cats ?? []);
  const [text, setText] = useState(edit?.text ?? '');
  const [unit, setUnit] = useState<Unit>(edit?.unit ?? 'none');
  const [value, setValue] = useState<number>(edit?.value ?? 0);
  const [date, setDate] = useState(edit?.date ?? today());
  const [filter, setFilter] = useState<Cat | 'all'>('all');

  const pick = (p: Preset) => { setText(p.label); setCats(p.cats); setUnit(p.unit); setValue(p.value ?? 0); };
  const toggleCat = (c: Cat) => setCats((v) => (v.includes(c) ? v.filter((x) => x !== c) : [...v, c]));
  const presets = PRESETS.filter((p) => filter === 'all' || p.cats.includes(filter));
  const canSave = cats.length > 0 && text.trim().length > 0;

  const save = () => {
    const rec = { date, cats, text: text.trim(), unit, value: unit === 'none' ? undefined : value || undefined };
    if (edit) {
      actions.updateRecord({ ...edit, ...rec });
      toast('기록을 고쳤어요');
      return onDone();
    }
    const before = aggregate(getState().records);
    actions.addRecord(rec);
    const after = aggregate(getState().records);
    onDone();
    setTimeout(() => openSheet((close) => <Grown cats={cats} before={before} after={after} onClose={close} />), 220);
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="flex gap-1.5 overflow-x-auto -mx-6 px-6 pb-2" style={{ scrollbarWidth: 'none' }}>
          {(['all', ...CATS.map((c) => c.key)] as const).map((k) => (
            <button key={k} onClick={() => setFilter(k)} className={`shrink-0 px-3 h-8 rounded-full text-[13px] font-medium ${filter === k ? 'bg-ink text-bg' : 'bg-sunken text-muted'}`}>{k === 'all' ? '전체' : CAT[k].short}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-1">
          {presets.map((p) => (
            <button key={p.label} onClick={() => pick(p)} className={`px-3.5 py-2 rounded-2xl text-[14px] border text-left ${text === p.label ? 'bg-sage-soft border-sage' : 'bg-surface border-line'}`}>{p.label}</button>
          ))}
        </div>
      </div>

      <input id="rec-text" className="input" placeholder="오늘 나에게 투자한 행동" value={text} onChange={(e) => setText(e.target.value)} maxLength={60} />

      <div>
        <div className="text-[13px] text-muted mb-2">어떤 가치가 쌓였나요? <span className="text-faint">(여러 개 가능)</span></div>
        <div className="flex flex-wrap gap-1.5">
          {CATS.map((c) => {
            const on = cats.includes(c.key);
            return <button key={c.key} onClick={() => toggleCat(c.key)} aria-pressed={on} className="px-3 h-9 rounded-full text-[14px] font-medium border transition-colors"
              style={on ? { background: c.color, borderColor: c.color, color: '#fff' } : { borderColor: 'rgb(var(--line))', color: c.color }}>{c.name}</button>;
          })}
        </div>
      </div>

      <div>
        <div className="text-[13px] text-muted mb-2">숫자로 남길까요? <span className="text-faint">(선택)</span></div>
        <div className="flex p-1 rounded-2xl bg-sunken">
          {([['none', '경험만'], ['minutes', '시간'], ['amount', '금액']] as [Unit, string][]).map(([u, l]) => (
            <button key={u} onClick={() => { setUnit(u); setValue(0); }} className={`flex-1 h-10 rounded-xl text-[14px] font-medium ${unit === u ? 'bg-surface shadow-sm' : 'text-muted'}`}>{l}</button>
          ))}
        </div>
        {unit === 'minutes' && (
          <div className="mt-3">
            <div className="text-center text-[28px] font-bold tabular-nums">{value ? (value >= 60 ? `${Math.floor(value / 60)}시간 ${value % 60 ? `${value % 60}분` : ''}` : `${value}분`) : '0분'}</div>
            <div className="grid grid-cols-5 gap-1.5 mt-2">
              {[10, 30, 60].map((m) => <button key={m} className="h-10 rounded-xl bg-sunken text-[14px]" onClick={() => setValue(value + m)}>+{m >= 60 ? '1시간' : `${m}분`}</button>)}
              <button className="h-10 rounded-xl bg-sunken text-[14px]" onClick={() => setValue(Math.max(0, value - 10))}>−10분</button>
              <button className="h-10 rounded-xl bg-sunken text-[14px] text-muted" onClick={() => setValue(0)}>지우기</button>
            </div>
          </div>
        )}
        {unit === 'amount' && (
          <div className="mt-3 space-y-2">
            <MoneyInput id="rec-amount" value={value} onChange={setValue} />
            <div className="grid grid-cols-4 gap-1.5">
              {[1000, 5000, 10000, 50000].map((a) => <button key={a} className="h-10 rounded-xl bg-sunken text-[14px]" onClick={() => setValue(value + a)}>+{a >= 10000 ? `${a / 10000}만` : `${a / 1000}천`}</button>)}
            </div>
            <p className="text-xs text-faint">아낀 돈, 저축한 돈, 새로 번 돈을 적어요.</p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">날짜</span>
        <label className="relative font-medium">
          {date === today() ? '오늘' : fmtDate(date)}
          <span className="text-sage-deep ml-2">변경</span>
          <input type="date" className="absolute inset-0 opacity-0" value={date} max={today()} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="날짜" />
        </label>
      </div>

      <button className="btn-main" disabled={!canSave} onClick={save}>{edit ? '저장' : canSave ? '정원에 심기' : '행동과 가치를 골라주세요'}</button>
      {edit && (
        <button className="btn-sub !text-[#C0634F]" onClick={async () => { if (await confirmSheet('이 기록을 지울까요?', '지우기', true)) { actions.removeRecord(edit.id); toast('지웠어요'); onDone(); } }}>기록 지우기</button>
      )}
    </div>
  );
}

function Grown({ cats, before, after, onClose }: { cats: Cat[]; before: ReturnType<typeof aggregate>; after: ReturnType<typeof aggregate>; onClose: () => void }) {
  const ups = cats.filter((c) => stageOf(after[c].count).stage > stageOf(before[c].count).stage);
  const main = cats[0];
  const st = stageOf(after[main].count);
  return (
    <div className="text-center">
      <div className="text-[13px] font-semibold text-gold-deep">정원에 심었어요</div>
      <h3 className="text-[22px] font-bold mt-1">{ups.length ? `${CAT[ups[0]].plant}에 ${josa(STAGE_NAMES[stageOf(after[ups[0]].count).stage], '이가')} ${stageOf(after[ups[0]].count).stage >= 4 ? '피었어요' : '생겼어요'}` : `${cats.map((c) => CAT[c].short).join('·')}의 가치가 쌓였어요`}</h3>
      <div className="mt-4"><Garden total={after} highlight={cats} compact /></div>
      <p className="text-sm text-muted mt-4">
        {st.next ? `${josa(CAT[main].plant, '은는')} ${num(st.toNext)}번 더 기록하면 ${STAGE_NAMES[st.stage + 1]} 단계가 돼요.` : `${CAT[main].plant}에 열매가 계속 열리고 있어요.`}
      </p>
      <div className="grid grid-cols-2 gap-2 mt-6">
        <button className="btn-sub" onClick={() => { onClose(); setTimeout(() => openSheet((c) => <RecordSheet onDone={c} />, '오늘의 가치 기록'), 220); }}>하나 더 기록</button>
        <button className="btn-main" onClick={onClose}>좋아요</button>
      </div>
    </div>
  );
}

export const openRecord = (edit?: ValueRecord) => openSheet((c) => <RecordSheet onDone={c} edit={edit} />, edit ? '기록 고치기' : '오늘의 가치 기록');
