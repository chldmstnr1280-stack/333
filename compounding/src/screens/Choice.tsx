import { useState } from 'react';
import { actions, getState, uid, useStore, type Answer, type Choice } from '../lib/store';
import { CAT } from '../lib/values';
import { today } from '../lib/date';
import { josa, won } from '../lib/format';
import { Card, CatChips, CatTag, H, MoneyInput } from '../components/ui';
import { confirmSheet, toast } from '../components/sheet';

const QUESTIONS: { id: string; q: string; opts: [string, string, string]; care: string }[] = [
  { id: 'expect', q: '이 선택 이후의 일상이 기대되나요?', opts: ['기대돼요', '잘 모르겠어요', '별로예요'], care: '선택 이후의 일상이 아직 선명하게 그려지지 않아요.' },
  { id: 'lasting', q: '일시적인 만족과 지속적인 행복 중 어디에 가까운가요?', opts: ['오래갈 것 같아요', '반반이에요', '잠깐일 것 같아요'], care: '만족이 오래가지 않을 수도 있어요.' },
  { id: 'afford', q: '추가 비용과 책임을 감당할 수 있나요?', opts: ['충분해요', '조금 빠듯해요', '어려울 것 같아요'], care: '이어지는 비용과 책임이 부담이 될 수 있어요.' },
  { id: 'fit', q: '지금 나의 우선순위와 맞닿아 있나요?', opts: ['맞아요', '일부만요', '아니요'], care: '지금의 우선순위와는 조금 떨어져 있어요.' },
  { id: 'alt', q: '같은 가치를 얻을 다른 방법이 있나요?', opts: ['없는 것 같아요', '있을 수도 있어요', '있어요'], care: '같은 가치를 다른 방법으로 얻을 수도 있어요.' },
];
const ANS: Answer[] = ['good', 'mid', 'care'];
const IMPACT = { none: '영향 없음', little: '조금 늦어져요', much: '많이 늦어져요' } as const;
const DECISION = { do: '해보기로 했어요', hold: '조금 더 생각 중', skip: '이번엔 하지 않기로' } as const;

const blank = (): Choice => ({ id: uid(), createdAt: Date.now(), title: '', cost: 0, monthly: 0, values: [], responsibilities: '', goalImpact: 'none', answers: {}, alternative: '' });

export function ChoiceScreen() {
  const choices = useStore((s) => s.choices);
  const [mode, setMode] = useState<{ k: 'list' } | { k: 'edit'; c: Choice } | { k: 'view'; id: string }>({ k: 'list' });

  if (mode.k === 'edit') return <ChoiceFlow initial={mode.c} onCancel={() => setMode({ k: 'list' })} onDone={(id) => setMode({ k: 'view', id })} />;
  if (mode.k === 'view') {
    const c = choices.find((x) => x.id === mode.id);
    if (c) return <ChoiceResult c={c} onBack={() => setMode({ k: 'list' })} onEdit={() => setMode({ k: 'edit', c })} />;
  }
  return (
    <div>
      <header className="pt-4">
        <div className="text-[13px] font-semibold text-gold-deep">가치 있는 선택</div>
        <h1 className="text-[24px] font-bold mt-1 leading-snug">이 선택은 나에게<br />어떤 가치를 줄까요?</h1>
        <p className="text-[15px] text-muted mt-2">사라고, 사지 말라고 말하지 않아요.<br />얻는 것과 드는 것을 나란히 놓아 볼게요.</p>
      </header>
      <button className="btn-main mt-6" onClick={() => setMode({ k: 'edit', c: blank() })}>새로운 고민 정리하기</button>
      <H>지난 선택</H>
      {choices.length === 0 ? (
        <Card><p className="text-[15px] text-muted">예: 반려동물 한 마리 더 데려오기, 새 노트북, 운동 등록…</p></Card>
      ) : (
        <div className="rounded-3xl bg-surface divide-y divide-line/70">
          {choices.map((c) => (
            <button key={c.id} className="w-full text-left px-5 py-4" onClick={() => setMode({ k: 'view', id: c.id })}>
              <div className="flex justify-between gap-3">
                <span className="text-[16px] font-semibold truncate">{c.title}</span>
                <span className="text-[14px] text-muted tabular-nums shrink-0">{won(c.cost)}</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                {c.values.slice(0, 3).map((v) => <CatTag key={v} cat={v} />)}
                <span className="text-[12px] text-faint ml-auto">{c.decision ? DECISION[c.decision] : '결정 전'}</span>
              </div>
            </button>
          ))}
        </div>
      )}
      <div className="h-8" />
    </div>
  );
}

function ChoiceFlow({ initial, onCancel, onDone }: { initial: Choice; onCancel: () => void; onDone: (id: string) => void }) {
  const [c, setC] = useState<Choice>(initial);
  const [step, setStep] = useState(1);
  const p = (x: Partial<Choice>) => setC((s) => ({ ...s, ...x }));
  const priorities = getState().profile.priorities;
  const steps = 4;
  const ok = step === 1 ? c.title.trim().length > 0 : step === 2 ? c.values.length > 0 : step === 4 ? QUESTIONS.every((q) => c.answers[q.id]) : true;

  const next = () => {
    if (step < steps) return setStep(step + 1);
    actions.saveChoice({ ...c, title: c.title.trim() });
    onDone(c.id);
  };

  return (
    <div className="pb-4">
      <div className="flex items-center gap-3 h-10 pt-4">
        <button className="w-8 h-8 -ml-2 grid place-items-center text-muted" onClick={() => (step === 1 ? onCancel() : setStep(step - 1))} aria-label="뒤로">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <div className="flex-1 h-1 rounded-full bg-sunken overflow-hidden"><div className="h-full bg-gold transition-all" style={{ width: `${(step / steps) * 100}%` }} /></div>
        <span className="text-xs text-muted tabular-nums">{step}/{steps}</span>
      </div>

      {step === 1 && (
        <div className="mt-8 space-y-5">
          <h1 className="text-[22px] font-bold">무엇을 고민하고 있나요?</h1>
          <input id="ch-title" className="input" placeholder="예: 반려동물 한 마리 더 데려오기" value={c.title} onChange={(e) => p({ title: e.target.value })} maxLength={50} autoFocus />
          <label className="block"><span className="block text-[14px] text-muted mb-2">처음 드는 비용</span><MoneyInput id="ch-cost" value={c.cost} onChange={(v) => p({ cost: v })} /></label>
          <label className="block"><span className="block text-[14px] text-muted mb-2">매달 이어지는 비용 <span className="text-faint">(없으면 0)</span></span><MoneyInput id="ch-monthly" value={c.monthly} onChange={(v) => p({ monthly: v })} /></label>
        </div>
      )}
      {step === 2 && (
        <div className="mt-8 space-y-5">
          <div>
            <h1 className="text-[22px] font-bold">어떤 가치를 기대하나요?</h1>
            <p className="text-muted mt-1">여러 개를 골라도 돼요</p>
          </div>
          <CatChips value={c.values} onChange={(v) => p({ values: v })} />
          <label className="block"><span className="block text-[14px] text-muted mb-2">함께 따라오는 책임이나 고려할 점 <span className="text-faint">(선택)</span></span>
            <textarea id="ch-resp" className="input !h-24 py-3" placeholder="예: 추가 공간, 병원비, 장기적인 돌봄" value={c.responsibilities} onChange={(e) => p({ responsibilities: e.target.value })} />
          </label>
        </div>
      )}
      {step === 3 && (
        <div className="mt-8 space-y-5">
          <h1 className="text-[22px] font-bold">지금의 목표에는<br />어떤 영향이 있을까요?</h1>
          <p className="text-muted -mt-2">예: 저축 목표, 이사 자금, 창업 준비</p>
          <div className="grid gap-2">
            {(Object.keys(IMPACT) as (keyof typeof IMPACT)[]).map((k) => (
              <button key={k} onClick={() => p({ goalImpact: k })} className={`h-14 rounded-2xl text-[16px] font-medium border ${c.goalImpact === k ? 'bg-gold-soft border-gold' : 'bg-surface border-line'}`}>{IMPACT[k]}</button>
            ))}
          </div>
        </div>
      )}
      {step === 4 && (
        <div className="mt-8 space-y-6">
          <h1 className="text-[22px] font-bold">스스로에게 물어볼게요</h1>
          {QUESTIONS.map((q) => (
            <div key={q.id}>
              <div className="text-[16px] font-semibold mb-2">{q.q}</div>
              {q.id === 'fit' && priorities.length > 0 && (
                <p className="text-[13px] text-muted mb-2">나의 우선순위: {priorities.map((x) => CAT[x].short).join(' · ')}{c.values.some((v) => priorities.includes(v)) ? ` — 겹치는 가치: ${c.values.filter((v) => priorities.includes(v)).map((v) => CAT[v].short).join('·')}` : ''}</p>
              )}
              <div className="grid grid-cols-3 gap-1.5">
                {q.opts.map((o, i) => (
                  <button key={o} onClick={() => p({ answers: { ...c.answers, [q.id]: ANS[i] } })} className={`min-h-12 px-2 rounded-xl text-[14px] border ${c.answers[q.id] === ANS[i] ? 'bg-sage-deep border-sage-deep text-white font-semibold' : 'bg-surface border-line'}`}>{o}</button>
                ))}
              </div>
              {q.id === 'alt' && (c.answers.alt === 'mid' || c.answers.alt === 'care') && (
                <input id="ch-alt" className="input mt-2" placeholder="떠오르는 다른 방법 (선택)" value={c.alternative} onChange={(e) => p({ alternative: e.target.value })} />
              )}
            </div>
          ))}
        </div>
      )}
      <button className="btn-main mt-10" disabled={!ok} onClick={next}>{step < steps ? '다음' : '정리해서 보기'}</button>
    </div>
  );
}

function ChoiceResult({ c, onBack, onEdit }: { c: Choice; onBack: () => void; onEdit: () => void }) {
  const profile = useStore((s) => s.profile);
  const yearCost = c.cost + c.monthly * 12;
  const cares = QUESTIONS.filter((q) => c.answers[q.id] === 'care');
  const goods = QUESTIONS.filter((q) => c.answers[q.id] === 'good');
  const match = c.values.filter((v) => profile.priorities.includes(v));
  const lackHit = c.values.filter((v) => profile.lacking.includes(v));
  const headline = cares.length >= 2 ? '결정 전에 몇 가지를 더 살펴보면 좋아요' : cares.length === 0 && match.length ? '나의 우선순위와 맞닿은 선택이에요' : '얻는 가치와 드는 비용이 함께 있는 선택이에요';
  const balance = c.goalImpact !== 'none' && c.values.some((v) => v !== 'wealth');

  const decide = (d: NonNullable<Choice['decision']>) => {
    actions.saveChoice({ ...c, decision: d });
    toast(DECISION[d]);
  };

  return (
    <div className="pb-6">
      <div className="flex items-center justify-between h-10 pt-4">
        <button className="w-8 h-8 -ml-2 grid place-items-center text-muted" onClick={onBack} aria-label="목록으로">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <button className="text-[14px] text-muted" onClick={onEdit}>다시 정리</button>
      </div>
      <div className="mt-4 text-[14px] text-muted">{c.title}</div>
      <h1 className="text-[22px] font-bold mt-1 leading-snug">{headline}</h1>

      <Card className="mt-5 space-y-4">
        <div>
          <div className="text-[13px] text-muted mb-2">기대하는 가치</div>
          <div className="flex flex-wrap gap-1.5">{c.values.map((v) => <span key={v} className="px-3 h-8 inline-flex items-center rounded-full text-[14px] font-semibold" style={{ background: `${CAT[v].color}1F`, color: CAT[v].color }}>{CAT[v].name}</span>)}</div>
          {match.length > 0 && <p className="text-[14px] mt-2">나의 우선순위인 <b>{match.map((v) => CAT[v].name).join(', ')}</b>{josa(CAT[match[match.length - 1]].name, '와과').slice(-1)} 이어져 있어요.</p>}
          {lackHit.length > 0 && <p className="text-[14px] mt-1">요즘 부족하다고 느낀 <b>{lackHit.map((v) => CAT[v].name).join(', ')}</b>{josa(CAT[lackHit[lackHit.length - 1]].name, '을를').slice(-1)} 채워줄 수 있어요.</p>}
        </div>
        <div className="border-t border-line/70 pt-4">
          <div className="text-[13px] text-muted mb-2">드는 비용</div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div><div className="text-[12px] text-muted">처음</div><div className="text-[16px] font-bold tabular-nums">{won(c.cost)}</div></div>
            <div><div className="text-[12px] text-muted">매달</div><div className="text-[16px] font-bold tabular-nums">{won(c.monthly)}</div></div>
            <div><div className="text-[12px] text-muted">1년 합계</div><div className="text-[16px] font-bold tabular-nums text-gold-deep">{won(yearCost)}</div></div>
          </div>
          <p className="text-[14px] text-muted mt-3">목표에 미치는 영향 · <span className="text-ink">{IMPACT[c.goalImpact]}</span></p>
        </div>
      </Card>

      <H>함께 생각해볼 점</H>
      <Card className="space-y-2.5 text-[15px] leading-relaxed">
        {goods.length > 0 && <p>✓ {goods.length}개의 질문에 긍정적으로 답했어요.</p>}
        {cares.map((q) => <p key={q.id}>· {q.care}</p>)}
        {c.responsibilities && <p>· 따라오는 책임: {c.responsibilities}</p>}
        {c.monthly > 0 && <p>· 매달 {won(c.monthly)}이 계속 들어요. 1년이면 {won(c.monthly * 12)}이에요.</p>}
        {c.alternative && <p>· 다른 방법: {c.alternative}</p>}
        {balance && <p>· 경제적 안정과 {c.values.filter((v) => v !== 'wealth').map((v) => CAT[v].name).join('·')} 사이의 균형을 함께 고려해 보세요.</p>}
        {!cares.length && !c.responsibilities && !c.monthly && !balance && <p>특별히 걸리는 점이 없어 보여요.</p>}
      </Card>
      <p className="text-[13px] text-faint mt-3 px-1">행복과 휴식도 삶에 대한 투자예요. 결정은 언제나 당신의 몫이에요.</p>

      <H>나의 결정</H>
      <div className="grid gap-2">
        {(Object.keys(DECISION) as (keyof typeof DECISION)[]).map((d) => (
          <button key={d} onClick={() => decide(d)} className={`h-14 rounded-2xl text-[16px] font-medium border ${c.decision === d ? 'bg-sage-soft border-sage-deep' : 'bg-surface border-line'}`}>{DECISION[d]}</button>
        ))}
      </div>
      {c.decision === 'skip' && c.cost > 0 && (
        <button className="btn-sub mt-3" onClick={() => { actions.addRecord({ date: today(), cats: ['wealth'], text: `‘${c.title}’ 대신 아낀 돈`, unit: 'amount', value: c.cost }); toast('경제적 풍요로 기록했어요'); }}>
          아낀 {won(c.cost)}을 경제적 풍요로 기록하기
        </button>
      )}
      <button className="w-full h-12 mt-6 text-[14px] text-faint" onClick={async () => { if (await confirmSheet('이 선택 기록을 지울까요?', '지우기', true)) { actions.removeChoice(c.id); onBack(); } }}>이 기록 지우기</button>
    </div>
  );
}
