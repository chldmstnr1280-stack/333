import { useMemo, useState } from 'react';
import BodyThumb from '../components/BodyThumb';
import { confirmDialog, toast } from '../components/overlay';
import { Button, Card, Dot, Header, Icon, Segmented, SectionTitle } from '../components/ui';
import { ACTIVITY_MAP, sensationRegions } from '../lib/care';
import { dateLabel, timeLabel } from '../lib/date';
import { go } from '../lib/nav';
import { coverage } from '../lib/render';
import { SENSATIONS, SENSATION_MAP, josa, type SensationId } from '../lib/sensations';
import { deleteRecord, deleteSession, setMeta, useStore } from '../lib/store';
import type { Side } from '../lib/body';
import { SessionRow, deltaText } from './Care';

function MarksToggle() {
  const on = useStore((s) => s.meta.showMarks);
  return (
    <button className={`grid h-11 w-11 place-items-center rounded-full ${on ? 'bg-sage-soft text-forest' : 'text-muted'}`} aria-pressed={on} aria-label="감각 글자 표시" onClick={() => setMeta({ showMarks: !on })}>
      <Icon name="tag" />
    </button>
  );
}

export function RecordView({ id }: { id: string }) {
  const rec = useStore((s) => s.records.find((r) => r.id === id));
  const sessions = useStore((s) => s.sessions.filter((x) => x.beforeId === id || x.afterId === id));
  const marks = useStore((s) => s.meta.showMarks);
  const [side, setSide] = useState<Side>('front');
  const pairs = useMemo(() => (rec ? sensationRegions(rec) : []), [rec]);
  if (!rec) {
    return (
      <div className="fixed inset-0 z-30 bg-ivory">
        <Header title="기록 보기" onBack={() => go.pop()} />
        <p className="p-10 text-center text-muted">기록을 찾을 수 없어요.</p>
      </div>
    );
  }
  const ids = SENSATIONS.filter((s) => rec.intensities[s.id] != null);
  const remove = async () => {
    const linked = sessions.some((s) => s.beforeId === id);
    const ok = await confirmDialog({
      title: '이 기록을 삭제할까요?',
      message: linked ? '이 기록에서 시작한 자기돌봄과 돌봄 후 지도도 함께 삭제돼요.\n삭제한 기록은 되돌릴 수 없어요.' : '삭제한 기록은 되돌릴 수 없어요.',
      ok: '삭제', danger: true,
    });
    if (!ok) return;
    await deleteRecord(id);
    toast('기록을 삭제했어요');
    go.pop();
  };
  return (
    <div className="fixed inset-0 z-30 overflow-y-auto bg-ivory paper-bg">
      <Header
        title={rec.kind === 'after' ? '돌봄 후 기록' : '기록 보기'}
        onBack={() => go.pop()}
        right={<><MarksToggle /><button className="grid h-11 w-11 place-items-center rounded-full text-muted" aria-label="기록 삭제" onClick={remove}><Icon name="trash" /></button></>}
      />
      <div className="mx-auto max-w-md px-5 pb-10">
        <p className="text-center text-[13px] text-muted">{dateLabel(rec.createdAt)}</p>
        <div className="mt-3 flex justify-center">
          <Segmented label="몸의 면" value={side} onChange={setSide} options={[{ value: 'front', label: '앞면' }, { value: 'back', label: '뒷면' }]} />
        </div>
        <div className="mt-3 flex justify-center">
          <BodyThumb strokes={rec.strokes} side={side} width={190} marks={marks} />
        </div>
        <Card className="mt-4">
          <SectionTitle right={rec.overall != null ? <span className="text-[13px] text-muted">전반적 불편감 <b className="text-[16px] text-forest">{rec.overall}</b>/10</span> : undefined}>기록한 감각</SectionTitle>
          <ul className="space-y-2.5">
            {ids.map((s) => {
              const where = [...new Set(pairs.filter((p) => p.sensation === s.id).map((p) => p.label))];
              return (
                <li key={s.id} className="flex items-center gap-3">
                  <Dot id={s.id} size={12} />
                  <span className="flex-1 text-[14px] text-ink">
                    {s.name}
                    {where.length > 0 && <span className="ml-1.5 text-[12px] text-muted">{where.join(', ')}</span>}
                  </span>
                  <span className="text-[13px] text-muted">강도 <b className="text-ink">{rec.intensities[s.id]}</b></span>
                </li>
              );
            })}
          </ul>
        </Card>
        {(rec.emotions.length > 0 || rec.contexts.length > 0 || rec.note) && (
          <Card className="mt-3 space-y-3">
            {rec.emotions.length > 0 && (
              <div><p className="text-[12px] text-muted">마음</p><p className="mt-1 flex flex-wrap gap-1.5">{rec.emotions.map((e) => <span key={e} className="rounded-full bg-lavender/40 px-3 py-1 text-[13px]">{e}</span>)}</p></div>
            )}
            {rec.contexts.length > 0 && (
              <div><p className="text-[12px] text-muted">상황</p><p className="mt-1 flex flex-wrap gap-1.5">{rec.contexts.map((e) => <span key={e} className="rounded-full bg-sage-soft px-3 py-1 text-[13px]">{e}</span>)}</p></div>
            )}
            {rec.note && <div><p className="text-[12px] text-muted">메모</p><p className="mt-1 whitespace-pre-wrap text-[14px] leading-relaxed">{rec.note}</p></div>}
          </Card>
        )}
        {sessions.length > 0 && (
          <Card className="mt-3">
            <SectionTitle>연결된 자기돌봄</SectionTitle>
            <div className="-mx-2">{sessions.map((s) => <SessionRow key={s.id} s={s} />)}</div>
          </Card>
        )}
        {rec.kind === 'record' && (
          <Button className="mt-5 w-full" onClick={() => go.push({ name: 'care', beforeId: rec.id })}>
            <Icon name="leaf" size={20} /> 이 기록으로 자기돌봄 하기
          </Button>
        )}
      </div>
    </div>
  );
}

export function Compare({ sessionId }: { sessionId: string }) {
  const session = useStore((s) => s.sessions.find((x) => x.id === sessionId));
  const before = useStore((s) => (session?.beforeId ? s.records.find((r) => r.id === session.beforeId) : undefined));
  const after = useStore((s) => (session?.afterId ? s.records.find((r) => r.id === session.afterId) : undefined));
  const marks = useStore((s) => s.meta.showMarks);
  const [side, setSide] = useState<Side>(() => (before && !before.strokes.some((s) => s.side === 'front' && s.tool === 'brush') ? 'back' : 'front'));
  const area = useMemo(() => {
    if (!before || !after) return [];
    const a = coverage(before.strokes);
    const b = coverage(after.strokes);
    const ids = SENSATIONS.map((s) => s.id).filter((id) => (a[id] ?? 0) > 0.0005 || (b[id] ?? 0) > 0.0005) as SensationId[];
    return ids.map((id) => ({ id, before: a[id] ?? 0, after: b[id] ?? 0 }));
  }, [before, after]);

  if (!session) {
    return (
      <div className="fixed inset-0 z-30 bg-ivory">
        <Header title="나의 변화" onBack={() => go.pop()} />
        <p className="p-10 text-center text-muted">기록을 찾을 수 없어요.</p>
      </div>
    );
  }
  const act = ACTIVITY_MAP[session.activity];
  const d = session.recoveryDelta;
  const message =
    d == null
      ? '돌봄 후의 느낌을 남기면 변화를 함께 볼 수 있어요.'
      : d > 0
        ? `${act?.title ?? '자기돌봄'} 후, 스스로 느낀 불편감이 조금 가벼워졌어요.`
        : d === 0
          ? '큰 변화가 없어도 괜찮아요. 나를 살핀 시간 자체가 의미 있어요.'
          : '오히려 불편함이 커졌다면, 이 활동이 지금 나에게 맞지 않았을 수 있어요. 무리하지 말고 쉬어가거나 다른 방법을 찾아봐요. 불편이 이어지면 전문가의 도움을 받아보세요.';

  // 면적이 줄어든 감각과 부위(관찰 사실만)
  const lighter = area.filter((x) => x.before > 0.002 && x.after < x.before * 0.8);
  const lighterText = (() => {
    if (!before || !lighter.length) return null;
    const pairs = sensationRegions(before);
    const parts = lighter.slice(0, 2).map((x) => {
      const where = [...new Set(pairs.filter((p) => p.sensation === x.id).map((p) => p.label))].slice(0, 2).join('·');
      return `${where ? where + '의 ' : ''}${SENSATION_MAP[x.id].short}`;
    });
    return `${josa(parts.join(', '), '을', '를')} 칠한 면적이 줄었어요.`;
  })();

  const pct = (v: number) => `${Math.round(v * 1000) / 10}%`;

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto bg-ivory paper-bg">
      <Header title="나의 변화" onBack={() => go.pop()} right={<MarksToggle />} />
      <div className="mx-auto max-w-md px-5 pb-10">
        <p className="text-center text-[13px] text-muted">{act?.title ?? session.activity} · {dateLabel(session.createdAt)}</p>
        {before && after && (
          <div className="mt-3 flex justify-center">
            <Segmented label="몸의 면" value={side} onChange={setSide} options={[{ value: 'front', label: '앞면' }, { value: 'back', label: '뒷면' }]} />
          </div>
        )}
        <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-1 rounded-3xl border border-line bg-paper p-3">
          <div className="text-center">
            <p className="text-[14px] font-semibold text-ink">돌봄 전</p>
            <p className="text-[11.5px] text-muted">{before ? timeLabel(before.createdAt) : '-'}</p>
            <div className="mt-2 flex justify-center">
              {before ? <BodyThumb strokes={before.strokes} side={side} width={120} marks={marks} /> : <Placeholder text="돌봄 전 지도가 없어요" />}
            </div>
          </div>
          <Icon name="arrow" size={20} className="text-muted" />
          <div className="text-center">
            <p className="text-[14px] font-semibold text-ink">돌봄 후</p>
            <p className="text-[11.5px] text-muted">{after ? timeLabel(after.createdAt) : '-'}</p>
            <div className="mt-2 flex justify-center">
              {after ? <BodyThumb strokes={after.strokes} side={side} width={120} marks={marks} /> : <Placeholder text="다시 그리지 않았어요" />}
            </div>
          </div>
        </div>

        <Card className="mt-4 text-center">
          <div className="flex items-center justify-center gap-3">
            <span className="text-[14px] text-muted">회복 변화</span>
            <span className={`rounded-full px-4 py-1.5 text-[15px] font-semibold ${d != null && d > 0 ? 'bg-sage-soft text-forest' : 'bg-mist text-ink'}`}>
              {deltaText(d)}
            </span>
          </div>
          {session.intensityBefore != null && session.intensityAfter != null && (
            <p className="mt-2 text-[13px] text-muted">전반적 불편감 {session.intensityBefore} → {session.intensityAfter}</p>
          )}
          <p className="mt-3 font-serif text-[15.5px] leading-relaxed text-forest">{message}</p>
          {lighterText && <p className="mt-2 text-[13px] text-muted">{lighterText}</p>}
        </Card>

        {area.length > 0 && (
          <Card className="mt-3">
            <SectionTitle>칠한 면적의 변화</SectionTitle>
            <ul className="space-y-3">
              {area.map((x) => {
                const max = Math.max(x.before, x.after, 0.0001);
                return (
                  <li key={x.id}>
                    <div className="flex items-center gap-2 text-[13px]">
                      <Dot id={x.id} />
                      <span className="flex-1 text-ink">{SENSATION_MAP[x.id].name}</span>
                      <span className="tabular-nums text-muted">{pct(x.before)} → <b className="text-ink">{pct(x.after)}</b></span>
                    </div>
                    <div className="mt-1.5 space-y-1" aria-hidden="true">
                      <div className="h-1.5 rounded-full bg-mist"><div className="h-full rounded-full opacity-40" style={{ width: `${(x.before / max) * 100}%`, background: SENSATION_MAP[x.id].color }} /></div>
                      <div className="h-1.5 rounded-full bg-mist"><div className="h-full rounded-full" style={{ width: `${(x.after / max) * 100}%`, background: SENSATION_MAP[x.id].color }} /></div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-[11.5px] text-faint">흐린 막대는 돌봄 전, 진한 막대는 돌봄 후예요. 면적은 몸 전체(앞+뒤) 대비 비율이에요.</p>
          </Card>
        )}
        <p className="mt-4 text-center text-[11.5px] leading-relaxed text-faint">
          스스로 기록한 짧은 시간의 주관적인 변화이며, 의학적 효과를 의미하지 않아요.
        </p>
        <div className="mt-5 flex gap-2">
          {before && <Button variant="outline" className="flex-1" onClick={() => go.replace({ name: 'record', id: before.id })}>돌봄 전 기록</Button>}
          <Button className="flex-1" onClick={() => go.reset('home')}>홈으로</Button>
        </div>
        <button
          className="mx-auto mt-4 block text-[12.5px] text-faint underline"
          onClick={async () => {
            const ok = await confirmDialog({ title: '이 자기돌봄 기록을 삭제할까요?', message: '돌봄 전 기록은 남아요.', ok: '삭제', danger: true });
            if (!ok) return;
            if (after) await deleteRecord(after.id);
            await deleteSession(session.id);
            toast('자기돌봄 기록을 삭제했어요');
            go.pop();
          }}
        >
          이 자기돌봄 기록 삭제
        </button>
      </div>
    </div>
  );
}

function Placeholder({ text }: { text: string }) {
  return <div className="grid h-[270px] w-[120px] place-items-center rounded-2xl bg-mist/60 px-3 text-[12px] text-muted">{text}</div>;
}
