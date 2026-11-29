import { useMemo, useState } from 'react';
import { catLabel, EXPENSE_COLORS, EXPENSE_CATS } from '../data/defaults';
import { useStore } from '../data/store';
import { monthReport, recentMonths } from '../lib/calc';
import { addMonths, fmtMonth, fmtMonthShort, thisMonth } from '../lib/date';
import { hours, pct, signedWon, won } from '../lib/format';
import { exportCSV } from '../lib/backup';
import { CompareBars, Donut, MonthBars } from '../components/charts';
import { Divided, Empty, Icon, Panel, Section, Segmented, Stat } from '../components/ui';
import { Simulation } from './Simulation';

export function ReportScreen() {
  const [mode, setMode] = useState<'report' | 'sim'>('report');
  return (
    <div>
      <header className="pt-2 pb-3">
        <h1 className="text-[22px] font-bold tracking-tight mb-3">월간 리포트</h1>
        <Segmented value={mode} onChange={setMode} options={[{ value: 'report', label: '리포트' }, { value: 'sim', label: '시뮬레이션' }]} />
      </header>
      {mode === 'report' ? <Report /> : <Simulation />}
    </div>
  );
}

function Delta({ cur, prev, fmt, invert }: { cur: number; prev: number; fmt: (n: number) => string; invert?: boolean }) {
  if (!Number.isFinite(cur) || !Number.isFinite(prev)) return <span className="text-faint">-</span>;
  const d = cur - prev;
  if (Math.abs(d) < 1e-9) return <span className="text-faint">변화 없음</span>;
  const good = invert ? d < 0 : d > 0;
  return <span className={good ? 'text-plus' : 'text-minus'}>{d > 0 ? '▲' : '▼'} {fmt(Math.abs(d))}</span>;
}

function Report() {
  const st = useStore((s) => s);
  const [m, setM] = useState(thisMonth());
  const r = useMemo(() => monthReport(st, m), [st, m]);
  const p = useMemo(() => monthReport(st, addMonths(m, -1)), [st, m]);
  const trend = useMemo(() => recentMonths(m, 6).map((x) => monthReport(st, x)), [st, m]);
  const { fin, work, cond } = r;
  const cats = Object.entries(fin.byExpenseCat)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => ({ label: catLabel(k), value: v, color: EXPENSE_COLORS[EXPENSE_CATS.findIndex((c) => c.key === k) % EXPENSE_COLORS.length] }));
  const f1 = (n: number) => (Number.isFinite(n) ? n.toFixed(1) : '-');

  return (
    <div>
      <div className="flex items-center justify-between">
        <button className="w-9 h-9 grid place-items-center text-muted" onClick={() => setM(addMonths(m, -1))} aria-label="이전 달"><Icon.chevL /></button>
        <span className="text-[17px] font-semibold">{fmtMonth(m)}</span>
        <button className="w-9 h-9 grid place-items-center text-muted" onClick={() => setM(addMonths(m, 1))} aria-label="다음 달"><Icon.chevR /></button>
      </div>

      <Section title="돈" className="!mt-3">
        <Panel className="p-4">
          <div className="grid grid-cols-2 gap-x-4 gap-y-4">
            <Stat label="총수입 (실제)" value={won(fin.actualIncome)} sub={<Delta cur={fin.actualIncome} prev={p.fin.actualIncome} fmt={won} />} />
            <Stat label="총지출 (실제)" value={won(fin.actualExpense)} sub={<Delta cur={fin.actualExpense} prev={p.fin.actualExpense} fmt={won} invert />} />
            <Stat label="실제 순수입" value={won(fin.net)} tone={fin.net >= 0 ? 'plus' : 'minus'} sub={<Delta cur={fin.net} prev={p.fin.net} fmt={won} />} />
            <Stat label="저축액 · 저축률" value={won(fin.savedIn)} sub={Number.isFinite(r.savingsRate) ? `수입 대비 ${pct(r.savingsRate)}` : '수입 기록 없음'} />
          </div>
          {(fin.plannedIncome > 0 || fin.plannedExpense > 0) && (
            <p className="text-[11px] text-faint mt-3">아직 반영되지 않은 예정 수입 {won(fin.plannedIncome)} · 예정 지출 {won(fin.plannedExpense)}</p>
          )}
        </Panel>
      </Section>

      <Section title="카테고리별 소비 비중">
        <Panel className="p-4">
          {cats.length ? (
            <>
              <Donut data={cats} center={won(fin.actualExpense).replace('원', '')} />
              {fin.businessExpense > 0 && <div className="mt-3 pt-3 border-t border-line/70 flex justify-between text-sm"><span className="text-muted">개인 / 사업</span><span className="tabular-nums">{won(fin.personalExpense)} / {won(fin.businessExpense)}</span></div>}
            </>
          ) : (
            <Empty>이 달의 실제 지출 기록이 없어요</Empty>
          )}
        </Panel>
      </Section>

      <Section title="시간">
        <Panel>
          <Divided>
            <RowKV k="근무일 · 휴식일" v={`${work.workDays}일 · ${work.restDays}일`} d={<Delta cur={work.workDays} prev={p.work.workDays} fmt={(n) => `${n}일`} />} />
            <RowKV k="총 근무시간" v={hours(work.minutes)} d={<Delta cur={work.minutes / 60} prev={p.work.minutes / 60} fmt={(n) => `${n.toFixed(1)}시간`} />} />
            <RowKV k={`연장근무 추가 수입 (${work.overtimeCount}회)`} v={won(work.overtimeIncome)} d={<Delta cur={work.overtimeIncome} prev={p.work.overtimeIncome} fmt={won} />} />
            <RowKV k="사업에 사용한 시간" v={r.biz ? hours(r.biz) : '0시간'} d={<Delta cur={r.biz / 60} prev={p.biz / 60} fmt={(n) => `${n.toFixed(1)}시간`} />} />
          </Divided>
          <p className="px-4 pb-3 text-[11px] text-faint">취소 제외 모든 근무 기준(예정 포함). 사업 시간은 시간이 입력된 ‘사업’ 일정의 합계입니다.</p>
        </Panel>
      </Section>

      <Section title="컨디션">
        <Panel className="p-4">
          {cond.count ? (
            <>
              <div className="grid grid-cols-3 gap-2">
                <Stat label="평균 컨디션" value={f1(cond.avgOverall)} sub={<Delta cur={cond.avgOverall} prev={p.cond.avgOverall} fmt={(n) => n.toFixed(1)} />} />
                <Stat label="평균 수면" value={`${f1(cond.avgSleep)}h`} sub={<Delta cur={cond.avgSleep} prev={p.cond.avgSleep} fmt={(n) => `${n.toFixed(1)}h`} />} />
                <Stat label="기록일" value={`${cond.count}일`} />
              </div>
              <div className="mt-4 space-y-4">
                <CompareBars rows={[{ label: '근무일 컨디션', value: cond.workOverall, color: 'rgb(var(--beige))' }, { label: '휴식일 컨디션', value: cond.restOverall }]} max={5} fmt={f1} />
                <CompareBars rows={[{ label: '근무일 수면', value: cond.workSleep, color: 'rgb(var(--beige))' }, { label: '휴식일 수면', value: cond.restSleep, color: '#5E7FA0' }]} max={10} fmt={(n) => `${n.toFixed(1)}h`} />
              </div>
              <p className="text-[11px] text-faint mt-3">기록 비교일 뿐 인과관계를 뜻하지 않습니다.</p>
            </>
          ) : (
            <Empty>이 달의 컨디션 기록이 없어요</Empty>
          )}
        </Panel>
      </Section>

      <Section title="최근 6개월">
        <Panel className="p-4">
          <MonthBars key={m} items={trend.map((x) => ({ label: fmtMonthShort(x.m), values: [x.fin.actualIncome, x.fin.actualExpense, Math.max(0, x.fin.savedIn)] }))} series={[{ name: '수입', color: 'rgb(var(--sage-deep))' }, { name: '지출', color: 'rgb(var(--beige))' }, { name: '저축', color: '#5E7FA0' }]} />
        </Panel>
        <Panel className="mt-2 overflow-x-auto">
          <table className="w-full text-[12px] tabular-nums">
            <thead>
              <tr className="text-muted">
                <th className="text-left font-normal px-3 py-2">월</th>
                <th className="text-right font-normal px-2">순수입</th>
                <th className="text-right font-normal px-2">근무</th>
                <th className="text-right font-normal px-2">컨디션</th>
                <th className="text-right font-normal px-3">수면</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {[...trend].reverse().map((x) => (
                <tr key={x.m} className={x.m === m ? 'font-semibold' : ''}>
                  <td className="px-3 py-2">{fmtMonthShort(x.m)}</td>
                  <td className={`text-right px-2 ${x.fin.net < 0 ? 'text-minus' : ''}`}>{signedWon(x.fin.net).replace('원', '')}</td>
                  <td className="text-right px-2">{x.work.workDays}일</td>
                  <td className="text-right px-2">{f1(x.cond.avgOverall)}</td>
                  <td className="text-right px-3">{f1(x.cond.avgSleep)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </Section>

      <Section title="이 달 내보내기 (CSV)">
        <div className="grid grid-cols-4 gap-1.5">
          {([['transactions', '수입·지출'], ['shifts', '근무'], ['conditions', '컨디션'], ['events', '일정']] as const).map(([k, l]) => (
            <button key={k} className="h-10 rounded-xl bg-sunken text-[13px]" onClick={() => exportCSV(k, m)}>{l}</button>
          ))}
        </div>
      </Section>
      <div className="h-6" />
    </div>
  );
}

function RowKV({ k, v, d }: { k: string; v: string; d?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <span className="text-[14px]">{k}</span>
      <span className="text-right">
        <span className="block text-[15px] font-semibold tabular-nums">{v}</span>
        {d && <span className="block text-[11px] tabular-nums">{d}</span>}
      </span>
    </div>
  );
}
