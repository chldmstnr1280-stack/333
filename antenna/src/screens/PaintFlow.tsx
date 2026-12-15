import { useMemo, useRef, useState } from 'react';
import BodyPainter, { type PainterHandle, type Tool } from '../components/BodyPainter';
import BodyThumb from '../components/BodyThumb';
import { confirmDialog, toast } from '../components/overlay';
import { Button, Chip, Header, Icon, Segmented, Slider, Swatch } from '../components/ui';
import { TEMPLATE_VERSION, type Side } from '../lib/body';
import { seoulDate } from '../lib/date';
import { go } from '../lib/nav';
import { coverage } from '../lib/render';
import { CONTEXTS, EMOTIONS, SENSATIONS, SENSATION_MAP, type SensationId } from '../lib/sensations';
import { getState, saveRecord, saveSession, setMeta, useStore } from '../lib/store';
import { uid, type BodyMapRecord, type Stroke } from '../lib/types';

interface Props { mode: 'new' | 'after'; sessionId?: string }

export default function PaintFlow({ mode, sessionId }: Props) {
  const session = useStore((s) => (sessionId ? s.sessions.find((x) => x.id === sessionId) : undefined));
  const before = useMemo(() => {
    if (mode !== 'after' || !session?.beforeId) return null;
    return getState().records.find((r) => r.id === session.beforeId) ?? null;
  }, [mode, session?.beforeId]);

  const [strokes, setStrokes] = useState<Stroke[]>(() => before?.strokes ?? []);
  const [past, setPast] = useState<Stroke[][]>([]);
  const [future, setFuture] = useState<Stroke[][]>([]);
  const [side, setSide] = useState<Side>('front');
  const [tool, setTool] = useState<Tool>('brush');
  const [sensation, setSensation] = useState<SensationId>('tension');
  const [size, setSize] = useState(16);
  const [intens, setIntens] = useState<Partial<Record<SensationId, number>>>(() => ({ ...(before?.intensities ?? {}) }));
  const [palette, setPalette] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [step, setStep] = useState<'paint' | 'detail'>('paint');
  const showMarks = useStore((s) => s.meta.showMarks);
  const painter = useRef<PainterHandle>(null);
  const intensity = intens[sensation] ?? 5;

  const commit = (next: Stroke[]) => {
    setPast((p) => [...p.slice(-80), strokes]);
    setFuture([]);
    setStrokes(next);
  };
  const undo = () => {
    if (!past.length) return;
    setFuture((f) => [strokes, ...f]);
    setStrokes(past[past.length - 1]);
    setPast((p) => p.slice(0, -1));
  };
  const redo = () => {
    if (!future.length) return;
    setPast((p) => [...p, strokes]);
    setStrokes(future[0]);
    setFuture((f) => f.slice(1));
  };
  const sideCount = (s: Side) => strokes.filter((x) => x.side === s && x.tool === 'brush').length;
  const hasPaint = strokes.some((s) => s.tool === 'brush');

  async function clearSide() {
    if (!strokes.some((s) => s.side === side)) return;
    const ok = await confirmDialog({ title: `${side === 'front' ? '앞면' : '뒷면'}을 모두 지울까요?`, message: '되돌리기로 다시 살릴 수 있어요.', ok: '모두 지우기', danger: true });
    if (ok) commit(strokes.filter((s) => s.side !== side));
  }
  async function close() {
    const dirty = mode === 'new' ? strokes.length > 0 : past.length > 0;
    if (dirty) {
      const ok = await confirmDialog({ title: '그리기를 그만둘까요?', message: '지금까지 칠한 내용은 저장되지 않아요.', ok: '그만두기', danger: true, cancel: '계속 그리기' });
      if (!ok) return;
    }
    go.pop();
  }
  function pickBrush() {
    if (tool === 'brush') setPalette(true);
    else setTool('brush');
  }

  if (step === 'detail') {
    return (
      <Detail
        mode={mode}
        strokes={strokes}
        intens={intens}
        before={before}
        onBack={() => setStep('paint')}
        onSave={async (data, then) => {
          const id = uid();
          const now = Date.now();
          const finalStrokes = strokes.map((s) => (s.tool === 'brush' && s.sensation ? { ...s, intensity: data.intensities[s.sensation] ?? s.intensity } : s));
          const rec: BodyMapRecord = {
            id, createdAt: now, date: seoulDate(now), templateVersion: TEMPLATE_VERSION,
            kind: mode === 'after' ? 'after' : 'record', strokes: finalStrokes,
            intensities: data.intensities, overall: data.overall, emotions: data.emotions, contexts: data.contexts, note: data.note.trim(),
            sessionId,
          };
          await saveRecord(rec);
          if (mode === 'after' && session) {
            const ib = session.intensityBefore;
            await saveSession({
              ...session, afterId: id, intensityAfter: data.overall,
              recoveryDelta: ib != null && data.overall != null ? ib - data.overall : null,
            });
            go.replace({ name: 'compare', sessionId: session.id });
            return;
          }
          if (then === 'care') go.replace({ name: 'care', beforeId: id });
          else {
            toast('감각 지도를 저장했어요');
            go.replace({ name: 'record', id });
          }
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-ivory paper-bg">
      <Header
        title={mode === 'after' ? '돌봄 후 다시 그리기' : '몸의 감각 그리기'}
        onBack={close}
        backIcon="close"
        right={
          <button
            className={`grid h-11 w-11 place-items-center rounded-full ${showMarks ? 'bg-sage-soft text-forest' : 'text-muted'}`}
            aria-pressed={showMarks}
            aria-label="감각 글자 표시"
            title="색 대신 글자로도 감각을 표시해요"
            onClick={() => setMeta({ showMarks: !showMarks })}
          >
            <Icon name="tag" />
          </button>
        }
      />
      <div className="flex justify-center pb-1">
        <Segmented
          label="몸의 면"
          value={side}
          onChange={setSide}
          options={[
            { value: 'front', label: `앞면${sideCount('front') ? ' ·' : ''}` },
            { value: 'back', label: `뒷면${sideCount('back') ? ' ·' : ''}` },
          ]}
        />
      </div>
      {mode === 'after' && (
        <p className="mx-auto mt-1 max-w-xs px-4 text-center text-[12.5px] leading-snug text-muted">
          돌봄 전 지도를 불러왔어요. 달라진 곳은 지우거나 덧칠해 보세요.
        </p>
      )}
      <div className="relative min-h-0 flex-1">
        <BodyPainter
          ref={painter}
          side={side}
          strokes={strokes}
          tool={tool}
          sensation={sensation}
          size={size}
          intensity={intensity}
          showMarks={showMarks}
          onStroke={(s) => commit([...strokes, s])}
          onZoom={setZoom}
        />
        <button
          className="absolute left-3 top-2 flex items-center gap-2 rounded-full border border-line bg-paper/95 py-1.5 pl-1.5 pr-3 shadow-sm"
          onClick={() => { setTool('brush'); setPalette(true); }}
          aria-label={`현재 감각: ${SENSATION_MAP[sensation].name}, 강도 ${intensity}. 눌러서 바꾸기`}
        >
          {tool === 'eraser' ? (
            <span className="grid h-8 w-8 place-items-center rounded-full bg-mist text-muted"><Icon name="eraser" size={18} /></span>
          ) : (
            <Swatch id={sensation} size={32} />
          )}
          <span className="text-left leading-tight">
            <span className="block text-[13px] font-semibold text-ink">{tool === 'eraser' ? '지우개' : SENSATION_MAP[sensation].name}</span>
            <span className="block text-[11px] text-muted">{tool === 'eraser' ? `크기 ${size}` : `강도 ${intensity} · 크기 ${size}`}</span>
          </span>
        </button>
        <div className="absolute right-3 top-2 flex flex-col gap-2">
          <ZoomBtn label="확대" icon="plus" onClick={() => painter.current?.zoomBy(1.4)} />
          <ZoomBtn label="축소" icon="minus" onClick={() => painter.current?.zoomBy(1 / 1.4)} />
          {zoom > 1.01 && (
            <>
              <ZoomBtn label="화면에 맞추기" icon="expand" onClick={() => { painter.current?.reset(); setTool((t) => (t === 'pan' ? 'brush' : t)); }} />
              <button
                className={`grid h-10 w-10 place-items-center rounded-full border text-[12px] font-semibold shadow-sm ${tool === 'pan' ? 'border-sage-deep bg-sage-deep text-white' : 'border-line bg-paper/95 text-ink'}`}
                aria-pressed={tool === 'pan'}
                onClick={() => setTool((t) => (t === 'pan' ? 'brush' : 'pan'))}
              >
                이동
              </button>
            </>
          )}
        </div>
        {!strokes.length && (
          <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[13px] text-muted">
            손가락으로 감각이 느껴지는 곳을 칠해 보세요
            <br />
            <span className="text-[11.5px] text-faint">두 손가락으로 확대·이동할 수 있어요</span>
          </p>
        )}
      </div>
      <div className="safe-b border-t border-line/60 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-1 px-3 py-2">
          <ToolBtn label="붓" icon="brush" active={tool === 'brush'} onClick={pickBrush} />
          <ToolBtn label="지우개" icon="eraser" active={tool === 'eraser'} onClick={() => setTool('eraser')} />
          <ToolBtn label="되돌리기" icon="undo" disabled={!past.length} onClick={undo} />
          <ToolBtn label="다시 하기" icon="redo" disabled={!future.length} onClick={redo} />
          <ToolBtn label="이 면 모두 지우기" icon="trash" disabled={!strokes.some((s) => s.side === side)} onClick={clearSide} />
          <Button className="ml-auto !h-12 !px-6" disabled={!hasPaint} onClick={() => setStep('detail')}>
            다음
          </Button>
        </div>
      </div>
      {palette && (
        <Palette
          sensation={sensation}
          size={size}
          intensity={intensity}
          onSensation={(id) => { setSensation(id); setTool('brush'); }}
          onSize={setSize}
          onIntensity={(v) => setIntens((m) => ({ ...m, [sensation]: v }))}
          onClose={() => setPalette(false)}
        />
      )}
    </div>
  );
}

function ZoomBtn({ label, icon, onClick }: { label: string; icon: 'plus' | 'minus' | 'expand'; onClick: () => void }) {
  return (
    <button className="grid h-10 w-10 place-items-center rounded-full border border-line bg-paper/95 text-ink shadow-sm" aria-label={label} onClick={onClick}>
      <Icon name={icon} size={18} />
    </button>
  );
}

function ToolBtn({ label, icon, active, disabled, onClick }: { label: string; icon: 'brush' | 'eraser' | 'undo' | 'redo' | 'trash'; active?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      className={`grid h-12 w-12 place-items-center rounded-2xl transition ${active ? 'bg-sage-soft text-forest' : 'text-ink'} disabled:opacity-30`}
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name={icon} />
    </button>
  );
}

function Palette(props: {
  sensation: SensationId; size: number; intensity: number;
  onSensation: (id: SensationId) => void; onSize: (v: number) => void; onIntensity: (v: number) => void; onClose: () => void;
}) {
  const sen = SENSATION_MAP[props.sensation];
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center fade-in" role="dialog" aria-modal="true" aria-label="감각 색상 선택">
      <div className="absolute inset-0 bg-[#27443A]/25" onClick={props.onClose} />
      <div className="relative max-h-[86vh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-paper px-5 pb-5 shadow-2xl sheet-up safe-b">
        <div className="sticky top-0 z-10 -mx-5 flex h-14 items-center justify-center bg-paper">
          <button className="absolute left-3 grid h-11 w-11 place-items-center rounded-full" aria-label="닫기" onClick={props.onClose}>
            <Icon name="close" />
          </button>
          <h2 className="text-[16px] font-semibold text-forest">감각 색상 선택</h2>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {SENSATIONS.map((s) => {
            const active = s.id === props.sensation;
            return (
              <button
                key={s.id}
                className={`flex flex-col items-center rounded-2xl px-1 pb-2.5 pt-3 transition ${active ? 'bg-sage-soft ring-1 ring-sage-deep/50' : 'bg-ivory/60'}`}
                aria-pressed={active}
                onClick={() => props.onSensation(s.id)}
              >
                <Swatch id={s.id} size={46} active={active} />
                <span className="mt-1.5 text-[13.5px] font-semibold text-ink">{s.name}</span>
                <span className="text-[11px] text-muted">{s.desc}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-center text-[11px] text-faint">색은 구분을 위한 것일 뿐, 의학적인 의미가 없어요.</p>
        <h3 className="mt-5 text-[14px] font-semibold text-forest">브러시 설정</h3>
        <div className="mt-2 flex items-center gap-3">
          <span className="w-10 text-[13px] text-muted">크기</span>
          <div className="flex-1"><Slider label="브러시 크기" value={props.size} min={6} max={40} onChange={props.onSize} /></div>
          <span className="grid h-11 w-11 place-items-center">
            <span className="rounded-full" style={{ width: props.size, height: props.size, background: sen.color, opacity: 0.6 }} />
          </span>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <span className="w-10 text-[13px] text-muted">농도</span>
          <div className="flex-1">
            <Slider label={`${sen.name} 강도`} value={props.intensity} min={1} max={10} color={sen.color} onChange={props.onIntensity} valueText={`${props.intensity} / 10`} />
          </div>
          <span className="w-11 text-right text-[14px] font-semibold text-ink">{props.intensity}</span>
        </div>
        <div
          className="mt-1 h-8 rounded-full"
          style={{ background: `linear-gradient(90deg, transparent, ${sen.color} 18%, ${sen.color} 82%, transparent)`, opacity: 0.2 + 0.055 * props.intensity, filter: 'blur(3px)' }}
          aria-hidden="true"
        />
        <p className="mt-2 text-[12px] leading-relaxed text-muted">
          농도는 내가 느끼는 <b className="text-ink">{sen.name}</b>의 세기예요(1~10). 같은 곳을 여러 번 덧칠해도 강도가 올라가지 않아요.
        </p>
        <Button className="mt-4 w-full" onClick={props.onClose}>선택 완료</Button>
      </div>
    </div>
  );
}

interface DetailData {
  intensities: Partial<Record<SensationId, number>>;
  overall: number | null;
  emotions: string[];
  contexts: string[];
  note: string;
}

function Detail({ mode, strokes, intens, before, onBack, onSave }: {
  mode: 'new' | 'after'; strokes: Stroke[]; intens: Partial<Record<SensationId, number>>; before: BodyMapRecord | null;
  onBack: () => void; onSave: (d: DetailData, then: 'care' | 'record') => Promise<void>;
}) {
  const cov = useMemo(() => coverage(strokes), [strokes]);
  const used = SENSATIONS.filter((s) => (cov[s.id] ?? 0) > 0.0005);
  const [values, setValues] = useState<Partial<Record<SensationId, number>>>(() => {
    const o: Partial<Record<SensationId, number>> = {};
    for (const s of used) o[s.id] = intens[s.id] ?? Math.round(strokes.filter((x) => x.sensation === s.id).reduce((m, x) => Math.max(m, x.intensity), 1));
    return o;
  });
  const defaultOverall = () => {
    const d = used.filter((s) => !s.comfort).map((s) => values[s.id] ?? 0);
    return d.length ? Math.max(...d) : 0;
  };
  const [overall, setOverall] = useState<number>(() => (mode === 'after' && before?.overall != null ? before.overall : defaultOverall()));
  const [emotions, setEmotions] = useState<string[]>([]);
  const [contexts, setContexts] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const hasBack = strokes.some((s) => s.side === 'back' && s.tool === 'brush');
  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const submit = async (then: 'care' | 'record') => {
    if (busy) return;
    setBusy(true);
    try {
      await onSave({ intensities: values, overall, emotions, contexts, note }, then);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto bg-ivory paper-bg">
      <Header title={mode === 'after' ? '돌봄 후 기록하기' : '기록하기'} onBack={onBack} />
      <div className="mx-auto max-w-md px-5 pb-10">
        <div className="flex items-center gap-4">
          <div className="flex shrink-0 gap-1 rounded-2xl border border-line bg-paper p-2">
            <BodyThumb strokes={strokes} side="front" width={hasBack ? 56 : 72} />
            {hasBack && <BodyThumb strokes={strokes} side="back" width={56} />}
          </div>
          <p className="font-serif text-[17px] leading-relaxed text-forest">
            {mode === 'after' ? <>돌봄 후, 지금의 감각은<br />어떻게 느껴지나요?</> : <>지금의 감각을<br />어떻게 느끼고 있나요?</>}
          </p>
        </div>

        <section className="mt-6">
          <h2 className="text-[14px] font-semibold text-forest">감각별 강도</h2>
          <p className="mt-0.5 text-[12px] text-muted">칠한 면적이나 덧칠 횟수와 상관없이, 내가 느끼는 세기를 골라요.</p>
          <div className="mt-2 space-y-1">
            {used.map((s) => (
              <div key={s.id} className="flex items-center gap-3">
                <Swatch id={s.id} size={30} />
                <span className="w-[82px] shrink-0 text-[13.5px] text-ink">{s.name}</span>
                <div className="flex-1">
                  <Slider label={`${s.name} 강도`} value={values[s.id] ?? 5} min={1} max={10} color={s.color} onChange={(v) => setValues((m) => ({ ...m, [s.id]: v }))} />
                </div>
                <span className="w-7 text-right text-[14px] font-semibold">{values[s.id]}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[14px] font-semibold text-forest">전반적인 불편감</h2>
            <span className="text-[14px] text-ink"><b className="text-[18px] text-forest">{overall}</b> / 10</span>
          </div>
          <Slider label="전반적인 불편감" value={overall} min={0} max={10} onChange={setOverall} valueText={`${overall} / 10`} />
          <div className="flex justify-between text-[11px] text-faint"><span>전혀 없음</span><span>매우 큼</span></div>
          {mode === 'after' && before?.overall != null && (
            <p className="mt-1 text-[12px] text-muted">돌봄 전에는 {before.overall}점으로 기록했어요.</p>
          )}
        </section>

        {mode === 'new' && (
          <>
            <section className="mt-6">
              <h2 className="text-[14px] font-semibold text-forest">함께 느껴지는 마음 <span className="font-normal text-faint">(선택)</span></h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {EMOTIONS.map((e) => <Chip key={e} active={emotions.includes(e)} onClick={() => setEmotions((a) => toggle(a, e))}>{e}</Chip>)}
              </div>
            </section>
            <section className="mt-6">
              <h2 className="text-[14px] font-semibold text-forest">지금의 상황 <span className="font-normal text-faint">(선택)</span></h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {CONTEXTS.map((e) => <Chip key={e} active={contexts.includes(e)} onClick={() => setContexts((a) => toggle(a, e))}>{e}</Chip>)}
              </div>
            </section>
          </>
        )}
        <section className="mt-6">
          <h2 className="text-[14px] font-semibold text-forest">메모 <span className="font-normal text-faint">(선택)</span></h2>
          <textarea
            className="mt-2 h-24 w-full resize-none rounded-2xl border border-line bg-paper p-3 text-[14px] outline-none focus:border-sage-deep"
            maxLength={500}
            placeholder="떠오르는 것을 자유롭게 적어요. 비워둬도 괜찮아요."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            aria-label="메모"
          />
        </section>
        <div className="mt-6 space-y-2">
          {mode === 'new' ? (
            <>
              <Button className="w-full" disabled={busy} onClick={() => submit('care')}>저장하고 자기돌봄으로</Button>
              <Button className="w-full" variant="outline" disabled={busy} onClick={() => submit('record')}>저장만 하기</Button>
            </>
          ) : (
            <Button className="w-full" disabled={busy} onClick={() => submit('record')}>저장하고 변화 보기</Button>
          )}
        </div>
      </div>
    </div>
  );
}
