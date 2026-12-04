import { useState } from 'react';
import { actions, type Profile } from '../lib/store';
import { CAT, KEEP_OPTIONS, LIFE_OPTIONS, REDUCE_OPTIONS, type Cat } from '../lib/values';
import { CatChips, Pills } from '../components/ui';
import { josa } from '../lib/format';
import { Plant } from '../components/Plant';

export function Onboarding({ initial, onDone, editing }: { initial: Profile; onDone: () => void; editing?: boolean }) {
  const [step, setStep] = useState(editing ? 1 : 0);
  const [p, setP] = useState<Profile>(initial);
  const patch = (x: Partial<Profile>) => setP((s) => ({ ...s, ...x }));
  const total = 5;

  const finish = () => { actions.setProfile({ ...p, onboarded: true }); onDone(); };

  if (step === 0) {
    return (
      <div className="min-h-dvh flex flex-col px-6 pt-[calc(48px+env(safe-area-inset-top))] pb-[calc(24px+env(safe-area-inset-bottom))]">
        <div className="text-[13px] font-semibold text-gold-deep tracking-wide">복리의 마법</div>
        <h1 className="text-[28px] font-bold leading-snug mt-3">오늘의 작은 선택이<br />내일의 풍요가 됩니다</h1>
        <p className="text-[16px] text-muted mt-4 leading-relaxed">돈만 쌓이는 게 아니에요.<br />지식도, 건강도, 사랑도, 기쁨도 쌓여요.</p>
        <div className="grid grid-cols-3 gap-1 mt-10 max-w-[320px]">
          {(['wealth', 'mind', 'heart'] as Cat[]).map((c, i) => <div key={c} className="aspect-[5/6]"><Plant cat={c} stage={[2, 4, 5][i]} /></div>)}
        </div>
        <div className="flex-1" />
        <p className="text-sm text-muted mb-4">몇 가지 질문으로 지금 나에게 중요한 것을 찾아볼게요. 1분이면 충분해요.</p>
        <button className="btn-main" onClick={() => setStep(1)}>시작하기</button>
      </div>
    );
  }

  const Q = [
    { t: '지금 가장 중요하게\n생각하는 것은 무엇인가요?', s: '중요한 순서대로 최대 3개를 골라주세요', ok: p.priorities.length > 0,
      body: <CatChips value={p.priorities} onChange={(v) => patch({ priorities: v })} max={3} /> },
    { t: '최근 가장 부족하다고\n느끼는 것은 무엇인가요?', s: '없다면 건너뛰어도 괜찮아요', ok: true,
      body: <CatChips value={p.lacking} onChange={(v) => patch({ lacking: v })} /> },
    { t: '앞으로 어떤 삶을\n살고 싶나요?', s: '마음에 닿는 것을 모두 골라주세요', ok: true,
      body: <div className="space-y-4"><Pills options={LIFE_OPTIONS} value={p.life} onChange={(v) => patch({ life: v })} /><input id="life-note" className="input" placeholder="나만의 한 문장 (선택)" value={p.lifeNote} onChange={(e) => patch({ lifeNote: e.target.value })} /></div> },
    { t: '줄이고 싶은 소비나\n행동이 있나요?', s: '평가하려는 게 아니에요. 나를 위한 메모예요', ok: true,
      body: <Pills options={REDUCE_OPTIONS} value={p.reduce} onChange={(v) => patch({ reduce: v })} /> },
    { t: '꼭 지키고 싶은\n일상의 행복은 무엇인가요?', s: '이건 아끼지 않아도 되는 소중한 투자예요', ok: true,
      body: <Pills options={KEEP_OPTIONS} value={p.keep} onChange={(v) => patch({ keep: v })} /> },
  ];
  if (step > total) {
    return (
      <div className="min-h-dvh flex flex-col px-6 pt-[calc(48px+env(safe-area-inset-top))] pb-[calc(24px+env(safe-area-inset-bottom))]">
        <h1 className="text-[26px] font-bold leading-snug">나의 가치 우선순위예요</h1>
        <p className="text-muted mt-2">언제든 마이페이지에서 바꿀 수 있어요.</p>
        <ol className="mt-8 space-y-3">
          {p.priorities.map((c, i) => (
            <li key={c} className="flex items-center gap-4 rounded-3xl bg-surface p-4">
              <span className="w-14 h-16 shrink-0"><Plant cat={c} stage={1} /></span>
              <span><span className="block text-xs text-muted">{i + 1}순위 · {CAT[c].plant}</span><span className="block text-[17px] font-bold">{CAT[c].name}</span></span>
            </li>
          ))}
        </ol>
        {p.keep.length > 0 && <p className="mt-6 text-[15px] leading-relaxed"><b className="text-sage-deep">{p.keep.join(', ')}</b>{josa(p.keep[p.keep.length - 1], '은는').slice(-1)} 아끼지 않아도 되는 나를 위한 투자로 기억할게요.</p>}
        <div className="flex-1" />
        <button className="btn-main mt-8" onClick={finish}>{editing ? '저장하기' : '나의 정원 만들기'}</button>
      </div>
    );
  }
  const q = Q[step - 1];
  return (
    <div className="min-h-dvh flex flex-col px-6 pt-[calc(20px+env(safe-area-inset-top))] pb-[calc(24px+env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3 h-10">
        <button className="w-8 h-8 -ml-2 grid place-items-center text-muted" onClick={() => (editing && step === 1 ? onDone() : setStep(step - 1))} aria-label="뒤로">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <div className="flex-1 h-1 rounded-full bg-sunken overflow-hidden"><div className="h-full bg-sage-deep transition-all" style={{ width: `${(step / total) * 100}%` }} /></div>
        <span className="text-xs text-muted tabular-nums">{step}/{total}</span>
      </div>
      <h1 className="text-[24px] font-bold leading-snug mt-8 whitespace-pre-line">{q.t}</h1>
      <p className="text-muted mt-2 mb-7">{q.s}</p>
      {q.body}
      <div className="flex-1 min-h-8" />
      <div className="grid gap-2 mt-8">
        <button className="btn-main" disabled={!q.ok} onClick={() => setStep(step + 1)}>다음</button>
        {step > 1 && <button className="h-11 text-muted text-[15px]" onClick={() => setStep(step + 1)}>건너뛰기</button>}
      </div>
    </div>
  );
}
