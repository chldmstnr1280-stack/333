import { useMemo, useState } from 'react';
import { useStore } from '../data/store';
import { avg, periodInfo, streakBuckets, streakSeries, workDates } from '../lib/calc';
import { diffDays, fmtDate, today } from '../lib/date';
import { CompareBars, StreakChart } from '../components/charts';
import { Divided, Empty, Panel, Section, Segmented } from '../components/ui';
import { openCondition } from '../components/open';
import { QuickScore } from './Home';

export function ConditionScreen() {
  const st = useStore((s) => s);
  const [range, setRange] = useState<'14' | '30' | '60'>('30');
  const t = today();
  const todayCond = st.conditions.find((c) => c.date === t);
  const points = useMemo(() => streakSeries(st.conditions, st.shifts, t, Number(range)), [st.conditions, st.shifts, t, range]);
  const buckets = useMemo(() => streakBuckets(points), [points]);
  const period = useMemo(() => periodInfo(st.conditions, st.settings.cycleLength), [st.conditions, st.settings.cycleLength]);
  const wd = useMemo(() => workDates(st.shifts), [st.shifts]);
  const recent = st.conditions.filter((c) => c.date <= t).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14);
  const logged = points.filter((p) => p.overall != null || p.sleep != null).length;
  const nums = (k: 'overall' | 'sleep' | 'energy') => points.map((p) => p[k]).filter((v): v is number => v != null);
  const hasData = logged >= 3;

  return (
    <div>
      <header className="pt-2 pb-1">
        <h1 className="text-[22px] font-bold tracking-tight">컨디션</h1>
      </header>

      <Section title={`오늘 · ${fmtDate(t)}`} className="!mt-3">
        <Panel className="p-4">
          {todayCond ? (
            <button className="w-full text-left" onClick={() => openCondition(t)}>
              <div className="flex gap-5 items-end">
                <div><div className="text-xs text-muted">컨디션</div><div className="text-[26px] font-bold tabular-nums leading-tight">{todayCond.overall ?? '-'}</div></div>
                <div><div className="text-xs text-muted">에너지</div><div className="text-lg font-semibold tabular-nums">{todayCond.energy ?? '-'}</div></div>
                <div><div className="text-xs text-muted">기분</div><div className="text-lg font-semibold tabular-nums">{todayCond.mood ?? '-'}</div></div>
                <div><div className="text-xs text-muted">스트레스</div><div className="text-lg font-semibold tabular-nums">{todayCond.stress ?? '-'}</div></div>
                <div><div className="text-xs text-muted">수면</div><div className="text-lg font-semibold tabular-nums">{todayCond.sleepHours != null ? `${todayCond.sleepHours}h` : '-'}</div></div>
              </div>
              <div className="text-xs text-sage-deep mt-2">눌러서 수정 · 세부 항목 추가</div>
            </button>
          ) : (
            <QuickScore />
          )}
        </Panel>
      </Section>

      <Section title="연속 근무 · 수면 · 컨디션" action={<div className="w-40"><Segmented size="sm" value={range} onChange={setRange} options={[{ value: '14', label: '2주' }, { value: '30', label: '30일' }, { value: '60', label: '60일' }]} /></div>}>
        <Panel className="p-4">
          {hasData ? <StreakChart points={points} /> : <Empty>컨디션과 수면을 3일 이상 기록하면 근무 흐름과 함께 보여드려요</Empty>}
        </Panel>
      </Section>

      {hasData && (
        <Section title="연속 근무일차별 평균">
          <Panel className="p-4 space-y-5">
            <div>
              <div className="text-[13px] text-muted mb-2">평균 컨디션 (1~5)</div>
              <CompareBars rows={buckets.map((b) => ({ label: b.label, value: b.overall, note: `${b.days}일` }))} max={5} fmt={(n) => n.toFixed(1)} />
            </div>
            <div>
              <div className="text-[13px] text-muted mb-2">평균 수면시간</div>
              <CompareBars rows={buckets.map((b) => ({ label: b.label, value: b.sleep, color: '#5E7FA0' }))} max={10} fmt={(n) => `${n.toFixed(1)}시간`} />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div><div className="text-[11px] text-muted">평균 컨디션</div><div className="font-semibold tabular-nums">{fmt1(avg(nums('overall')))}</div></div>
              <div><div className="text-[11px] text-muted">평균 수면</div><div className="font-semibold tabular-nums">{fmt1(avg(nums('sleep')))}h</div></div>
              <div><div className="text-[11px] text-muted">기록일</div><div className="font-semibold tabular-nums">{logged}/{range}일</div></div>
            </div>
            <p className="text-[11px] text-faint leading-relaxed">기록을 나란히 보여주는 참고 자료예요. 의학적 진단이 아니며, 근무와 컨디션 사이의 인과관계를 의미하지 않습니다. 건강이 걱정된다면 전문가와 상담하세요.</p>
          </Panel>
        </Section>
      )}

      <Section title="생리주기">
        <Panel className="p-4">
          {period.starts.length ? (
            <div className="grid grid-cols-3 gap-2">
              <div><div className="text-[11px] text-muted">최근 시작일</div><div className="font-semibold">{fmtDate(period.starts[period.starts.length - 1], false)}</div></div>
              <div><div className="text-[11px] text-muted">평균 주기</div><div className="font-semibold tabular-nums">{period.cycle}일</div></div>
              <div>
                <div className="text-[11px] text-muted">다음 예상</div>
                <div className="font-semibold">{period.nextStart ? `${fmtDate(period.nextStart, false)}` : '-'}</div>
                {period.nextStart && <div className="text-[11px] text-faint">{diffDays(period.nextStart, t) > 0 ? `${diffDays(period.nextStart, t)}일 후` : '진행 예상 기간'}</div>}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted">컨디션 기록의 ‘생리 중’을 체크하면 주기와 다음 예상일을 캘린더에 표시해요.</p>
          )}
          <p className="text-[11px] text-faint mt-3">예상일은 기록 평균으로 계산한 추정치입니다.</p>
        </Panel>
      </Section>

      <Section title="최근 기록">
        <Panel>
          <Divided>
            {recent.map((c) => (
              <button key={c.date} className="w-full flex items-center gap-3 px-4 py-2.5 text-left active:bg-sunken" onClick={() => openCondition(c.date)}>
                <span className="w-[72px] shrink-0 text-sm">{fmtDate(c.date, true).replace(/^\d+월 /, '')}</span>
                <span className={`text-[11px] px-1.5 py-0.5 rounded shrink-0 ${wd.has(c.date) ? 'bg-beige-soft' : 'bg-sage-soft'}`}>{wd.has(c.date) ? '근무' : '휴무'}</span>
                <span className="flex-1 text-xs text-muted truncate">
                  {[c.sleepHours != null && `수면 ${c.sleepHours}h`, c.energy && `에너지 ${c.energy}`, c.stress && `스트레스 ${c.stress}`, c.exercise && '운동', c.period && '생리', c.pain?.length && c.pain.join('·')].filter(Boolean).join(' · ')}
                </span>
                <span className="w-8 text-right font-semibold tabular-nums">{c.overall ?? '-'}</span>
              </button>
            ))}
            {!recent.length && <Empty>아직 기록이 없어요</Empty>}
          </Divided>
        </Panel>
      </Section>
      <div className="h-6" />
    </div>
  );
}

const fmt1 = (n: number) => (Number.isFinite(n) ? n.toFixed(1) : '-');
