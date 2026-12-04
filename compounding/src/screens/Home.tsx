import { useMemo } from 'react';
import { useStore } from '../lib/store';
import { aggregate, summaryLine } from '../lib/stats';
import { CAT, CATS } from '../lib/values';
import { fmtDate, monthEnd, today } from '../lib/date';
import { won, dur } from '../lib/format';
import { Card, CatTag, H } from '../components/ui';
import { Garden } from '../components/Garden';
import { openRecord } from './RecordSheet';
import type { Tab } from '../App';

export function Home({ go }: { go: (t: Tab) => void }) {
  const s = useStore((x) => x);
  const t = today();
  const m = t.slice(0, 7);
  const total = useMemo(() => aggregate(s.records), [s.records]);
  const month = useMemo(() => aggregate(s.records, `${m}-01`, monthEnd(m)), [s.records, m]);
  const todays = s.records.filter((r) => r.date === t).sort((a, b) => b.createdAt - a.createdAt);
  const monthCount = s.records.filter((r) => r.date.startsWith(m)).length;
  const keep = s.profile.keep;

  return (
    <div>
      <header className="pt-4">
        <div className="text-[14px] text-muted">{fmtDate(t)}</div>
        <h1 className="text-[24px] font-bold mt-1 leading-snug">
          {todays.length ? <>오늘 {todays.length}개의 가치를<br />쌓았어요</> : <>오늘은 나에게<br />무엇을 투자했나요?</>}
        </h1>
      </header>

      <button className="mt-5 w-full rounded-3xl bg-sage-deep text-white p-5 text-left active:opacity-95" onClick={() => openRecord()}>
        <div className="flex items-center justify-between">
          <span>
            <span className="block text-[18px] font-bold">오늘의 가치 기록</span>
            <span className="block text-[14px] opacity-85 mt-1">30초면 충분해요 · 안 써도 정원은 시들지 않아요</span>
          </span>
          <span className="w-11 h-11 rounded-full bg-white/20 grid place-items-center text-2xl leading-none">+</span>
        </div>
      </button>

      {todays.length > 0 && (
        <div className="mt-3 rounded-3xl bg-surface divide-y divide-line/70">
          {todays.map((r) => (
            <button key={r.id} className="w-full flex items-center gap-3 px-5 py-3.5 text-left" onClick={() => openRecord(r)}>
              <span className="flex-1 min-w-0 truncate text-[15px]">{r.text}</span>
              {r.value ? <span className="text-sm text-muted tabular-nums">{r.unit === 'amount' ? won(r.value) : dur(r.value)}</span> : null}
              <span className="flex gap-1">{r.cats.slice(0, 2).map((c) => <CatTag key={c} cat={c} />)}</span>
            </button>
          ))}
        </div>
      )}

      <H action={<button className="text-[14px] text-sage-deep" onClick={() => go('report')}>리포트</button>}>나의 복리 정원</H>
      <Garden total={total} />
      <p className="text-[12px] text-faint mt-2 px-1">정원은 기록을 상징적으로 보여줄 뿐, 건강이나 행복의 크기를 재는 지표가 아니에요.</p>

      <H>이번 달 쌓인 가치</H>
      <Card className="!p-0">
        {monthCount === 0 ? (
          <p className="p-5 text-[15px] text-muted">아직 이번 달 기록이 없어요. 오늘 한 가지부터 심어볼까요?</p>
        ) : (
          <ul className="divide-y divide-line/70">
            {CATS.filter((c) => month[c.key].count > 0).map((c) => (
              <li key={c.key} className="flex items-center gap-3 px-5 py-3.5">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: c.color }} />
                <span className="text-[15px] w-[92px] shrink-0">{c.name}</span>
                <span className="text-[15px] font-semibold flex-1 text-right">{summaryLine(c.key, month[c.key])}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <H action={<button className="text-[14px] text-sage-deep" onClick={() => go('my')}>수정</button>}>나의 우선순위</H>
      <Card>
        <ol className="flex gap-2 flex-wrap">
          {s.profile.priorities.map((c, i) => (
            <li key={c} className="flex items-center gap-1.5 px-3 h-9 rounded-full text-[14px] font-semibold" style={{ background: `${CAT[c].color}1F`, color: CAT[c].color }}>
              <span className="text-xs opacity-70">{i + 1}</span>{CAT[c].name}
            </li>
          ))}
        </ol>
        {keep.length > 0 && <p className="text-[14px] text-muted mt-3 leading-relaxed">지키고 싶은 행복 · <span className="text-ink">{keep.join(', ')}</span></p>}
      </Card>

      <button className="mt-4 w-full rounded-3xl bg-gold-soft p-5 text-left active:opacity-90" onClick={() => go('choice')}>
        <span className="block text-[13px] font-semibold text-gold-deep">가치 있는 선택</span>
        <span className="block text-[17px] font-bold mt-1">고민 중인 소비나 결정이 있나요?</span>
        <span className="block text-[14px] text-muted mt-1">얻는 가치와 드는 비용을 함께 정리해 드려요</span>
      </button>
      <div className="h-8" />
    </div>
  );
}
