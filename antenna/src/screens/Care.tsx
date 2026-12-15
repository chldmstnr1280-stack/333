import { useEffect, useMemo, useRef, useState } from 'react';
import BodyThumb from '../components/BodyThumb';
import { confirmDialog, openSheet, toast } from '../components/overlay';
import { Button, Card, Chip, Header, Icon, SectionTitle, Slider } from '../components/ui';
import { ACTIVITIES, ACTIVITY_MAP, DURATIONS, durationLabel, suggest, type Activity } from '../lib/care';
import { dateLabel, seoulDate, timeLabel } from '../lib/date';
import { go } from '../lib/nav';
import { getState, saveSession, useStore } from '../lib/store';
import { uid, type CareSession } from '../lib/types';

const TONES: Record<Activity['tone'], [string, string]> = {
  lavender: ['#C9C2DE', '#EFEBF6'],
  sage: ['#A8B8A5', '#E8EEE5'],
  amber: ['#E0BA80', '#F7ECDA'],
  blue: ['#A9C5D5', '#E7F0F5'],
  rose: ['#D9B6B8', '#F5E8E8'],
};

export function deltaText(d: number | null) {
  if (d == null) return '기록 없음';
  if (d > 0) return `${d}점 낮아졌어요`;
  if (d < 0) return `${-d}점 높아졌어요`;
  return '변화 없음';
}

export function SessionRow({ s }: { s: CareSession }) {
  const a = ACTIVITY_MAP[s.activity];
  return (
    <button className="flex w-full items-center gap-3 rounded-2xl p-2 text-left active:bg-mist" onClick={() => go.push({ name: 'compare', sessionId: s.id })}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full" style={{ background: TONES[a?.tone ?? 'sage'][1], color: '#27443A' }}>
        <Icon name="leaf" size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium text-ink">{a?.title ?? s.activity} · {durationLabel(s.durationSec)}</span>
        <span className="block text-[12px] text-muted">
          {dateLabel(s.createdAt)}
          {s.intensityBefore != null && s.intensityAfter != null && ` · 불편감 ${s.intensityBefore} → ${s.intensityAfter}`}
        </span>
      </span>
      <Icon name="chevron" size={18} className="text-faint" />
    </button>
  );
}

/** 자기돌봄 탭 / 기록 직후 제안 화면 */
export default function Care({ beforeId, pushed }: { beforeId: string | null; pushed?: boolean }) {
  const records = useStore((s) => s.records);
  const sessions = useStore((s) => s.sessions);
  const before = useMemo(() => {
    if (beforeId) return records.find((r) => r.id === beforeId) ?? null;
    // 3시간 이내의 최근 기록이 있으면 돌봄 전 지도로 사용
    const last = [...records].reverse().find((r) => r.kind === 'record');
    return last && Date.now() - last.createdAt < 3 * 3600 * 1000 ? last : null;
  }, [beforeId, records]);
  const sug = useMemo(() => suggest(before), [before]);
  const [activity, setActivity] = useState<Activity>(sug.activity);
  const [dur, setDur] = useState(sug.activity.defaultSec);
  const topRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setActivity(sug.activity);
    setDur(sug.activity.defaultSec);
  }, [sug.activity]);

  const tone = TONES[activity.tone];
  const recentSessions = sessions.slice(-5).reverse();

  return (
    <div className={pushed ? 'fixed inset-0 z-30 overflow-y-auto bg-ivory paper-bg' : ''}>
      <Header title="자기돌봄" onBack={pushed ? () => go.pop() : undefined} />
      <div className="mx-auto max-w-md px-5 pb-8" ref={topRef}>
        {before ? (
          <div className="flex items-center gap-3 rounded-2xl bg-paper/80 p-3">
            <span className="rounded-xl bg-ivory p-1"><BodyThumb strokes={before.strokes} side={before.strokes.some((s) => s.side === 'front' && s.tool === 'brush') ? 'front' : 'back'} width={30} /></span>
            <p className="flex-1 text-[12.5px] leading-snug text-muted">
              <b className="font-semibold text-ink">돌봄 전 기록 · {timeLabel(before.createdAt)}</b>
              <br />{sug.reason}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-paper/80 p-4 text-[13px] leading-relaxed text-muted">
            먼저 몸의 감각을 그리면, 돌봄 전후의 변화를 비교할 수 있어요.
            <button className="ml-1 font-semibold text-sage-deep" onClick={() => go.push({ name: 'paint', mode: 'new' })}>지금 그리기</button>
          </div>
        )}

        <section className="mt-4 overflow-hidden rounded-[28px] p-6 text-center" style={{ background: `radial-gradient(120% 90% at 50% 0%, ${tone[1]}, #FFFCF6 75%)` }}>
          <p className="text-[12px] tracking-widest text-muted">{before ? '추천 활동' : '오늘의 활동'}</p>
          <h2 className="mt-2 font-serif text-[21px] font-bold text-forest">{activity.invite}</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{activity.summary}</p>
          <div className="mt-5 flex justify-center gap-2" role="radiogroup" aria-label="시간">
            {DURATIONS.map((d) => (
              <Chip key={d} active={dur === d} onClick={() => setDur(d)}>{durationLabel(d)}</Chip>
            ))}
          </div>
          <Button className="mt-5 w-full" onClick={() => go.push({ name: 'session', activityId: activity.id, durationSec: dur, beforeId: before?.id ?? null })}>
            <Icon name="play" size={18} fill strokeWidth={0} /> {durationLabel(dur)} 시작하기
          </Button>
          <p className="mt-3 text-[11.5px] text-faint">불편감이 커지면 언제든 멈추세요.</p>
        </section>

        <Card className="mt-5">
          <SectionTitle>다른 활동</SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            {ACTIVITIES.map((a) => (
              <button
                key={a.id}
                className={`rounded-2xl border p-3 text-left transition ${a.id === activity.id ? 'border-sage-deep bg-sage-soft' : 'border-line bg-ivory/50'}`}
                aria-pressed={a.id === activity.id}
                onClick={() => {
                  setActivity(a);
                  setDur(a.defaultSec);
                  topRef.current?.closest('.overflow-y-auto')?.scrollTo({ top: 0, behavior: 'smooth' });
                  if (!pushed) window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <span className="mb-1 block h-1.5 w-6 rounded-full" style={{ background: TONES[a.tone][0] }} />
                <span className="block text-[14px] font-semibold text-ink">{a.title}</span>
                <span className="mt-0.5 line-clamp-2 block text-[11.5px] leading-snug text-muted">{a.summary}</span>
              </button>
            ))}
          </div>
        </Card>

        {recentSessions.length > 0 && (
          <Card className="mt-4">
            <SectionTitle>최근 자기돌봄</SectionTitle>
            <div className="-mx-2 space-y-1">{recentSessions.map((s) => <SessionRow key={s.id} s={s} />)}</div>
          </Card>
        )}
        <p className="mt-5 text-center text-[11.5px] leading-relaxed text-faint">
          자기돌봄 활동은 치료가 아니에요. 숨을 참거나 억지로 깊게 쉬지 않아도 돼요.
        </p>
      </div>
    </div>
  );
}

// ── 진행 화면 ─────────────────────────────────────
function Orb({ running, tone }: { running: boolean; tone: [string, string] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const runRef = useRef(running);
  runRef.current = running;
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const S = 260;
    c.width = S * dpr;
    c.height = S * dpr;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const parts = Array.from({ length: 34 }, () => ({ a: Math.random() * Math.PI * 2, r: 40 + Math.random() * 80, s: 0.1 + Math.random() * 0.35, z: 0.6 + Math.random() * 1.6, o: Math.random() }));
    let t = 0;
    let last = performance.now();
    let raf = 0;
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (runRef.current && !reduce) t += dt;
      // 10초 주기의 아주 느린 확장/수축(호흡을 강요하지 않는 참고용 리듬)
      const phase = (1 - Math.cos((t / 10) * Math.PI * 2)) / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, S, S);
      const cx = S / 2, cy = S / 2;
      for (let i = 3; i >= 1; i--) {
        const r = 60 + phase * 26 + i * 18;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,255,255,${0.18 + 0.1 * (3 - i)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      const R = 58 + phase * 26;
      const g = ctx.createRadialGradient(cx, cy - 10, 4, cx, cy, R + 30);
      g.addColorStop(0, 'rgba(255,253,245,0.95)');
      g.addColorStop(0.45, tone[0]);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 30, 0, Math.PI * 2);
      ctx.fill();
      for (const p of parts) {
        if (runRef.current && !reduce) p.a += p.s * dt * 0.4;
        const rr = p.r + phase * 18;
        const x = cx + Math.cos(p.a) * rr;
        const y = cy + Math.sin(p.a) * rr;
        ctx.beginPath();
        ctx.arc(x, y, p.z, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,252,236,${0.35 + 0.5 * Math.abs(Math.sin(t * 0.8 + p.o * 6))})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [tone]);
  return <canvas ref={ref} style={{ width: 260, height: 260 }} aria-hidden="true" />;
}

export function Session({ activityId, durationSec, beforeId }: { activityId: string; durationSec: number; beforeId: string | null }) {
  const a = ACTIVITY_MAP[activityId] ?? ACTIVITIES[0];
  const tone = TONES[a.tone];
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(true);
  const [done, setDone] = useState<null | CareSession>(null);
  const startRef = useRef<number>(Date.now());

  useEffect(() => {
    if (!running || done) return;
    const id = window.setInterval(() => {
      setElapsed((e) => Math.min(durationSec, e + 0.25));
    }, 250);
    return () => clearInterval(id);
  }, [running, done, durationSec]);

  useEffect(() => {
    if (elapsed >= durationSec && !done) finish(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed]);

  async function finish(completed: boolean) {
    setRunning(false);
    const before = beforeId ? getState().records.find((r) => r.id === beforeId) : null;
    const s: CareSession = {
      id: uid(), createdAt: startRef.current, date: seoulDate(startRef.current),
      beforeId, afterId: null, activity: a.id, durationSec, elapsedSec: Math.round(elapsed),
      intensityBefore: before?.overall ?? null, intensityAfter: null, recoveryDelta: null, completed,
    };
    await saveSession(s);
    setDone(s);
  }

  async function stop() {
    setRunning(false);
    const ok = await confirmDialog({ title: '여기서 마칠까요?', message: '불편감이 커졌다면 멈추는 것이 좋아요.', ok: '마치기', cancel: '계속하기' });
    if (ok) finish(false);
    else setRunning(true);
  }

  const remain = Math.max(0, Math.ceil(durationSec - elapsed));
  const stepIdx = Math.min(a.steps.length - 1, Math.floor((elapsed / durationSec) * a.steps.length));

  return (
    <div className="fixed inset-0 z-30 flex flex-col overflow-y-auto" style={{ background: `radial-gradient(130% 80% at 50% 20%, ${tone[1]}, #F8F4EB 70%)` }}>
      <Header title={a.title} onBack={done ? () => go.pop() : stop} backIcon="close" />
      {!done ? (
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center px-6 pb-8 text-center">
          <h2 className="mt-2 font-serif text-[21px] font-bold text-forest">{a.invite}</h2>
          <p className="mt-3 min-h-[48px] text-[14.5px] leading-relaxed text-ink fade-up" key={stepIdx} aria-live="polite">{a.steps[stepIdx]}</p>
          <div className="my-4"><Orb running={running} tone={tone} /></div>
          <p className="font-serif text-[40px] tabular-nums text-forest" aria-label={`남은 시간 ${remain}초`}>
            {String(Math.floor(remain / 60)).padStart(2, '0')}:{String(remain % 60).padStart(2, '0')}
          </p>
          <div className="mt-5 flex items-center gap-8">
            <button className="grid h-12 w-12 place-items-center rounded-full bg-paper text-ink shadow-sm" aria-label="처음부터" onClick={() => { setElapsed(0); setRunning(true); }}>
              <Icon name="restart" size={20} />
            </button>
            <button className="grid h-20 w-20 place-items-center rounded-full bg-sage-deep text-white shadow-[0_8px_24px_rgba(111,132,98,.4)]" aria-label={running ? '일시정지' : '이어하기'} onClick={() => setRunning((r) => !r)}>
              <Icon name={running ? 'pause' : 'play'} size={30} strokeWidth={running ? 2.4 : 0} fill={!running} />
            </button>
            <button className="grid h-12 w-12 place-items-center rounded-full bg-paper text-ink shadow-sm" aria-label="마치기" onClick={stop}>
              <Icon name="stop" size={18} />
            </button>
          </div>
          <p className="mt-6 text-[12px] leading-relaxed text-muted">원의 움직임은 참고만 하세요. 숨은 내 속도대로 두어도 괜찮아요.<br />불편감이 커지면 언제든 멈추세요.</p>
        </div>
      ) : (
        <Finish session={done} activity={a} />
      )}
    </div>
  );
}

function Finish({ session, activity }: { session: CareSession; activity: Activity }) {
  const hasBefore = !!session.beforeId;
  const scoreOnly = () =>
    openSheet((close) => <ScoreSheet session={session} onDone={(id) => { close(); go.replace({ name: 'compare', sessionId: id }); }} />);
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center px-6 pb-10 text-center fade-up">
      <div className="mt-10 grid h-20 w-20 place-items-center rounded-full bg-paper text-sage-deep shadow"><Icon name="leaf" size={34} /></div>
      <h2 className="mt-5 font-serif text-[22px] font-bold text-forest">{session.completed ? '잘 머물렀어요' : '멈춘 것도 좋은 선택이에요'}</h2>
      <p className="mt-2 text-[14px] leading-relaxed text-muted">
        {activity.title}에 {session.elapsedSec >= 60 ? `${Math.round(session.elapsedSec / 60)}분` : `${session.elapsedSec}초`} 동안 머물렀어요.
        {hasBefore ? <><br />돌봄 후 몸의 감각을 다시 그려볼까요?</> : <><br />지금 몸의 느낌을 잠시 살펴봐요.</>}
      </p>
      <div className="mt-8 w-full space-y-2">
        {hasBefore ? (
          <>
            <Button className="w-full" onClick={() => go.replace({ name: 'paint', mode: 'after', sessionId: session.id })}>다시 그리고 비교하기</Button>
            <Button className="w-full" variant="outline" onClick={scoreOnly}>점수만 남기기</Button>
            <Button className="w-full" variant="ghost" onClick={() => { toast('자기돌봄을 기록했어요'); go.pop(); }}>나중에 할게요</Button>
          </>
        ) : (
          <>
            <Button className="w-full" variant="outline" onClick={scoreOnly}>지금의 불편감 남기기</Button>
            <Button className="w-full" onClick={() => { toast('자기돌봄을 기록했어요'); go.pop(); }}>완료</Button>
          </>
        )}
      </div>
    </div>
  );
}

function ScoreSheet({ session, onDone }: { session: CareSession; onDone: (id: string) => void }) {
  const [v, setV] = useState(session.intensityBefore ?? 0);
  return (
    <div className="px-6 pb-6">
      <h3 className="text-center text-[17px] font-semibold text-forest">지금의 전반적인 불편감</h3>
      {session.intensityBefore != null && <p className="mt-1 text-center text-[12.5px] text-muted">돌봄 전: {session.intensityBefore}점</p>}
      <p className="mt-4 text-center text-[32px] font-semibold text-forest">{v}<span className="text-[16px] text-muted"> / 10</span></p>
      <Slider label="돌봄 후 불편감" value={v} min={0} max={10} onChange={setV} />
      <div className="flex justify-between text-[11px] text-faint"><span>전혀 없음</span><span>매우 큼</span></div>
      <Button
        className="mt-5 w-full"
        onClick={async () => {
          const s = getState().sessions.find((x) => x.id === session.id) ?? session;
          await saveSession({ ...s, intensityAfter: v, recoveryDelta: s.intensityBefore != null ? s.intensityBefore - v : null });
          onDone(session.id);
        }}
      >
        저장하기
      </Button>
    </div>
  );
}
