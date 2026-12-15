import BodyThumb from '../components/BodyThumb';
import { AntennaMark, Button, Card, Dot, Icon, SectionTitle } from '../components/ui';
import { addDays, dateLabel, seoulDate, timeLabel } from '../lib/date';
import { go } from '../lib/nav';
import { SENSATIONS, type SensationId } from '../lib/sensations';
import { setMeta, useStore } from '../lib/store';
import type { BodyMapRecord } from '../lib/types';

export function ObservatoryArt({ className = '' }: { className?: string }) {
  const stars = [[40, 50], [70, 30], [150, 40], [190, 64], [120, 22], [96, 70], [210, 100], [28, 104]];
  return (
    <svg viewBox="0 0 240 260" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B9B2D6" />
          <stop offset=".55" stopColor="#DCD3E6" />
          <stop offset="1" stopColor="#F6E9D9" />
        </linearGradient>
        <radialGradient id="glow" cx=".5" cy=".62" r=".5">
          <stop offset="0" stopColor="#FFF4D6" stopOpacity=".95" />
          <stop offset=".5" stopColor="#F4DDAE" stopOpacity=".45" />
          <stop offset="1" stopColor="#F4DDAE" stopOpacity="0" />
        </radialGradient>
        <clipPath id="arch"><path d="M14 260V110C14 50 62 8 120 8s106 42 106 102v150Z" /></clipPath>
      </defs>
      <g clipPath="url(#arch)">
        <rect width="240" height="260" fill="url(#sky)" />
        {stars.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 ? 1.1 : 1.7} fill="#FFFCF0" className="twinkle" style={{ animationDelay: `${i * 0.4}s` }} />
        ))}
        <path d="M0 200c40-22 80-26 120-16s80 8 120-10v86H0Z" fill="#C9D2BE" opacity=".8" />
        <path d="M0 220c50-14 90-10 130 0s70 8 110-4v44H0Z" fill="#A8B8A5" opacity=".75" />
        <circle cx="120" cy="160" r="90" fill="url(#glow)" />
        {/* 유리 돔 관측소 */}
        <g className="floaty">
          <path d="M72 196v-46c0-28 22-50 48-50s48 22 48 50v46" fill="#FFF9EC" fillOpacity=".35" stroke="#C7A56C" strokeWidth="1.4" />
          <path d="M120 100v96M96 106c-6 26-6 60-4 90M144 106c6 26 6 60 4 90M74 140h92M72 170h96" fill="none" stroke="#C7A56C" strokeWidth=".9" opacity=".7" />
          <path d="M120 92v-10" stroke="#C7A56C" strokeWidth="1.4" />
          <path d="M120 70c.5 5 2 6.6 6 8-4 1.4-5.5 3-6 8-.5-5-2-6.6-6-8 4-1.4 5.5-3 6-8Z" fill="#E0BA80" />
          <rect x="66" y="194" width="108" height="8" rx="3" fill="#E9D8B8" />
          {/* 작은 망원경 */}
          <path d="M108 182l22-14 3 5-22 14Z" fill="#8C7A5B" />
          <path d="M118 186l-6 8M118 186l5 8" stroke="#8C7A5B" strokeWidth="1.4" />
        </g>
        {/* 꽃과 잎 */}
        {[[26, 232], [212, 226], [46, 246], [196, 246]].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <circle r="4" fill={i % 2 ? '#E8C7C8' : '#F1DDD5'} />
            <circle r="1.4" fill="#E0BA80" />
          </g>
        ))}
        <path d="M30 260c4-20 2-36-8-50M210 260c-2-18 2-32 12-44" stroke="#8FA488" strokeWidth="1.4" fill="none" />
      </g>
      <path d="M14 260V110C14 50 62 8 120 8s106 42 106 102v150" fill="none" stroke="#E2D9CB" strokeWidth="2" />
    </svg>
  );
}

export function Intro() {
  return (
    <div className="min-h-full bg-ivory paper-bg">
      <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col px-6 pb-8 pt-10 safe-t">
        <div className="text-center fade-up">
          <AntennaMark size={30} className="mx-auto" />
          <p className="mt-2 text-[11px] tracking-[0.3em] text-muted">MY SENSITIVE ANTENNA</p>
          <h1 className="mt-2 font-serif text-[30px] font-bold text-forest">나의 섬세한 안테나</h1>
          <p className="mt-2 text-[14px] text-muted">섬세함은 결함이 아니라, 나를 이해하는 안테나입니다.</p>
        </div>
        <ObservatoryArt className="mx-auto mt-6 w-56" />
        <p className="mt-6 text-center font-serif text-[19px] leading-relaxed text-forest">
          오늘, 나의 몸은<br />어떤 신호를 보내고 있나요?
        </p>
        <ul className="mt-6 space-y-3 text-[14px] text-ink">
          <li className="flex gap-3"><span className="mt-0.5 text-sage-deep"><Icon name="brush" size={20} /></span>몸에 손가락으로 색을 칠해 지금의 감각을 표현해요.</li>
          <li className="flex gap-3"><span className="mt-0.5 text-sage-deep"><Icon name="leaf" size={20} /></span>감각에 맞는 짧은 자기돌봄을 해보고, 전후를 비교해요.</li>
          <li className="flex gap-3"><span className="mt-0.5 text-sage-deep"><Icon name="map" size={20} /></span>쌓인 기록에서 나만의 감각 패턴을 발견해요.</li>
        </ul>
        <div className="mt-6 rounded-2xl bg-mist/70 p-4 text-[12.5px] leading-relaxed text-muted">
          이 앱은 진단이나 치료를 위한 의료 도구가 아닌, 스스로를 살피는 웰니스 기록 도구예요.
          갑작스러운 가슴 통증, 심한 호흡곤란, 의식 변화가 있다면 <b className="text-ink">119 또는 의료기관</b>에 먼저 도움을 요청하세요.
          기록은 이 기기에만 저장돼요.
        </div>
        <div className="flex-1" />
        <Button className="mt-6 w-full" onClick={() => setMeta({ onboarded: true })}>시작하기</Button>
      </div>
    </div>
  );
}

export function SensationDots({ rec, max = 5 }: { rec: BodyMapRecord; max?: number }) {
  const ids = SENSATIONS.filter((s) => rec.intensities[s.id] != null).map((s) => s.id as SensationId);
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {ids.slice(0, max).map((id) => {
        const s = SENSATIONS.find((x) => x.id === id)!;
        return (
          <span key={id} className="inline-flex items-center gap-1 text-[12px] text-muted">
            <Dot id={id} size={8} />{s.short} {rec.intensities[id]}
          </span>
        );
      })}
      {ids.length > max && <span className="text-[12px] text-faint">+{ids.length - max}</span>}
    </span>
  );
}

export function RecordRow({ rec, onClick, showDate }: { rec: BodyMapRecord; onClick: () => void; showDate?: boolean }) {
  return (
    <button className="flex w-full items-center gap-3 rounded-2xl p-2 text-left active:bg-mist" onClick={onClick}>
      <span className="shrink-0 rounded-xl bg-ivory p-1"><BodyThumb strokes={rec.strokes} side={rec.strokes.some((s) => s.side === 'front') || !rec.strokes.length ? 'front' : 'back'} width={34} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium text-ink">
          {showDate ? dateLabel(rec.createdAt) : timeLabel(rec.createdAt)}
          {rec.overall != null && <span className="ml-2 text-[12px] font-normal text-muted">불편감 {rec.overall}</span>}
        </span>
        <span className="mt-1 block"><SensationDots rec={rec} /></span>
      </span>
      <Icon name="chevron" size={18} className="text-faint" />
    </button>
  );
}

export default function Home() {
  const records = useStore((s) => s.records);
  const sessions = useStore((s) => s.sessions);
  const persistent = useStore((s) => s.persistent);
  const today = seoulDate();
  const mine = records.filter((r) => r.kind === 'record');
  const todays = mine.filter((r) => r.date === today).slice().reverse();
  const weekFrom = addDays(today, -6);
  const weekCount = mine.filter((r) => r.date >= weekFrom).length;
  const careCount = sessions.filter((s) => s.date >= weekFrom).length;
  const recent = mine.slice(-3).reverse();

  return (
    <div className="mx-auto max-w-md px-5 pb-6">
      <div className="safe-t flex h-14 items-center justify-between">
        <button className="grid h-11 w-11 place-items-center rounded-full text-ink active:bg-mist" aria-label="나의 공간과 설정" onClick={() => go.push({ name: 'me' })}>
          <Icon name="user" />
        </button>
        <AntennaMark size={24} />
        <span className="h-11 w-11" />
      </div>
      <div className="text-center">
        <h1 className="font-serif text-[24px] font-bold text-forest">나의 섬세한 안테나</h1>
        <p className="mt-0.5 text-[10px] tracking-[0.3em] text-faint">MY SENSITIVE ANTENNA</p>
      </div>
      <ObservatoryArt className="mx-auto mt-5 w-[min(64vw,240px)]" />
      <p className="mt-5 text-center font-serif text-[18px] leading-relaxed text-forest">
        오늘, 나의 몸은<br />어떤 신호를 보내고 있나요?
      </p>
      <Button className="mx-auto mt-5 flex w-full max-w-xs" onClick={() => go.push({ name: 'paint', mode: 'new' })}>
        <Icon name="brush" size={20} /> 몸의 감각 그리기
      </Button>
      {!persistent && (
        <p className="mt-3 rounded-xl bg-rose/30 p-3 text-center text-[12px] text-ink">
          이 환경에서는 기기 저장소를 쓸 수 없어, 화면을 닫으면 기록이 사라져요.
        </p>
      )}

      <Card className="mt-8">
        <SectionTitle right={todays.length ? <span className="text-[12px] text-muted">{todays.length}번</span> : undefined}>오늘의 기록</SectionTitle>
        {todays.length ? (
          <div className="-mx-2 space-y-1">
            {todays.map((r) => <RecordRow key={r.id} rec={r} onClick={() => go.push({ name: 'record', id: r.id })} />)}
          </div>
        ) : (
          <p className="text-[13.5px] leading-relaxed text-muted">아직 오늘의 기록이 없어요. 하루에 여러 번, 느껴질 때마다 기록해도 좋아요.</p>
        )}
      </Card>

      {mine.length > 0 && (
        <Card className="mt-4">
          <SectionTitle right={<button className="text-[12.5px] text-sage-deep" onClick={() => go.tab('map')}>감각 지도 보기</button>}>최근 7일</SectionTitle>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl bg-ivory py-3"><p className="text-[22px] font-semibold text-forest">{weekCount}</p><p className="text-[12px] text-muted">감각 기록</p></div>
            <div className="rounded-2xl bg-ivory py-3"><p className="text-[22px] font-semibold text-forest">{careCount}</p><p className="text-[12px] text-muted">자기돌봄</p></div>
          </div>
          {todays.length === 0 && recent.length > 0 && (
            <div className="-mx-2 mt-3 space-y-1">
              {recent.map((r) => <RecordRow key={r.id} rec={r} showDate onClick={() => go.push({ name: 'record', id: r.id })} />)}
            </div>
          )}
        </Card>
      )}
      <p className="mt-6 text-center text-[11.5px] leading-relaxed text-faint">
        웰니스 기록 도구이며 진단을 대신하지 않아요.<br />응급 증상이 있다면 119 또는 의료기관에 먼저 연락하세요.
      </p>
    </div>
  );
}
