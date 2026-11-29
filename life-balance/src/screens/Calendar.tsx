import { useMemo, useRef, useState } from 'react';
import type { CalKey } from '../data/types';
import { CAL_LABELS, CAL_ORDER } from '../data/defaults';
import { getState, remove, updateSettings, useStore } from '../data/store';
import { monthFinance, monthWork, periodInfo, workExpectations } from '../lib/calc';
import { addMonths, fmtMonth, monthDays, monthEnd, monthOf, today, weekday, WEEKDAYS } from '../lib/date';
import { holidayName } from '../lib/holidays';
import { shortWon } from '../lib/format';
import { Icon } from '../components/ui';
import { confirmSheet, openSheet, toast } from '../components/sheet';
import { openEvent, openShift } from '../components/open';
import { DaySheet } from './DaySheet';

interface CellItem { key: string; label: string; color: string; cat: CalKey; faded?: boolean }

export function CalendarScreen({ selected, setSelected }: { selected: string; setSelected: (d: string) => void }) {
  const st = useStore((s) => s);
  const [m, setM] = useState(monthOf(selected));
  const [multi, setMulti] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [legend, setLegend] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const colors = st.settings.colors;
  const hidden = new Set(st.settings.hiddenCal);
  const t = today();
  const days = monthDays(m);
  const pad = weekday(days[0]);

  const data = useMemo(() => {
    const from = `${m}-01`, to = monthEnd(m);
    const tpl = new Map(st.templates.map((x) => [x.id, x]));
    const cell = new Map<string, { items: CellItem[]; inc: number; incPlan: number; exp: number; cond?: number; hasCond: boolean }>();
    const get = (d: string) => {
      if (!cell.has(d)) cell.set(d, { items: [], inc: 0, incPlan: 0, exp: 0, hasCond: false });
      return cell.get(d)!;
    };
    for (const s of st.shifts) {
      if (s.date < from || s.date > to) continue;
      get(s.date).items.push({ key: s.id, label: `${(tpl.get(s.templateId)?.name ?? '근무').split(/\s+/)[0]}${s.overtime ? '+' : ''}`, color: colors.work, cat: 'work', faded: s.status === 'canceled' });
    }
    for (const e of st.events) {
      if (e.date < from || e.date > to) continue;
      get(e.date).items.push({ key: e.id, label: e.title, color: colors[e.category], cat: e.category });
    }
    for (const x of st.transactions) {
      if (x.date < from || x.date > to || x.type === 'transfer') continue;
      const c = get(x.date);
      if (x.type === 'income') { if (x.status === 'actual') c.inc += x.amount; else c.incPlan += x.amount; }
      else if (x.status === 'actual') c.exp += x.amount;
    }
    for (const e of workExpectations(st, from, to)) if (!e.settled) get(e.date).incPlan += e.amount;
    for (const c of st.conditions) {
      if (c.date < from || c.date > to) continue;
      const k = get(c.date);
      k.hasCond = true;
      k.cond = c.overall;
    }
    return cell;
  }, [st, m, colors]);
  const period = useMemo(() => periodInfo(st.conditions, st.settings.cycleLength), [st.conditions, st.settings.cycleLength]);
  const fin = useMemo(() => monthFinance(st, m), [st, m]);
  const work = useMemo(() => monthWork(st, m), [st, m]);

  const move = (n: number) => setM(addMonths(m, n));
  const tap = (d: string) => {
    if (multi) {
      setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d].sort()));
      return;
    }
    setSelected(d);
    openSheet(() => <DaySheet date={d} />);
  };
  const toggleHidden = (k: CalKey) => {
    const h = st.settings.hiddenCal;
    updateSettings({ hiddenCal: h.includes(k) ? h.filter((x) => x !== k) : [...h, k] });
  };
  const exitMulti = () => { setMulti(false); setPicked([]); };

  return (
    <div
      onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
      onTouchEnd={(e) => {
        if (!touch.current) return;
        const dx = e.changedTouches[0].clientX - touch.current.x;
        const dy = e.changedTouches[0].clientY - touch.current.y;
        if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      <header className="flex items-center justify-between pt-2 pb-3">
        <div className="flex items-center gap-1">
          <h1 className="text-[22px] font-bold tracking-tight">{fmtMonth(m)}</h1>
          <button className="w-9 h-9 grid place-items-center text-muted" onClick={() => move(-1)} aria-label="이전 달"><Icon.chevL /></button>
          <button className="w-9 h-9 -ml-2 grid place-items-center text-muted" onClick={() => move(1)} aria-label="다음 달"><Icon.chevR /></button>
        </div>
        <div className="flex items-center gap-1.5">
          {m !== monthOf(t) && <button className="px-3 h-8 rounded-full bg-sunken text-[13px]" onClick={() => { setM(monthOf(t)); setSelected(t); }}>오늘</button>}
          <button className={`px-3 h-8 rounded-full text-[13px] ${multi ? 'bg-sage-deep text-white' : 'bg-sunken'}`} onClick={() => (multi ? exitMulti() : setMulti(true))}>{multi ? '완료' : '여러 날'}</button>
        </div>
      </header>

      <div className="grid grid-cols-7 text-center text-[11px] text-faint pb-1.5">
        {WEEKDAYS.map((w, i) => <span key={w} className={i === 0 ? 'text-minus/80' : i === 6 ? 'text-[#5E7FA0]' : ''}>{w}</span>)}
      </div>
      <div className="grid grid-cols-7 border-t border-line/70">
        {Array.from({ length: pad }, (_, i) => <div key={`p${i}`} className="border-b border-line/50" />)}
        {days.map((d) => {
          const c = data.get(d);
          const wd = weekday(d);
          const hol = holidayName(d);
          const isSel = multi ? picked.includes(d) : d === selected;
          const items = (c?.items ?? []).filter((it) => !hidden.has(it.cat));
          const isPeriod = !hidden.has('period') && period.set.has(d);
          const isPred = !hidden.has('period') && !isPeriod && d >= t && period.predicted.has(d);
          return (
            <button key={d} onClick={() => tap(d)} className={`relative min-h-[84px] border-b border-line/50 px-[2px] pt-1 pb-1 text-left flex flex-col ${isSel ? 'bg-sage-soft/50' : ''}`}>
              {(isPeriod || isPred) && <span className={`absolute top-0 inset-x-1 h-[3px] rounded-b ${isPred ? 'opacity-40' : ''}`} style={{ background: colors.period }} />}
              <div className="flex items-center justify-between px-0.5">
                <span className={`w-6 h-6 grid place-items-center rounded-full text-[13px] tabular-nums ${d === t ? 'bg-ink text-bg font-bold' : wd === 0 || hol ? 'text-minus' : wd === 6 ? 'text-[#5E7FA0]' : ''} ${multi && picked.includes(d) ? '!bg-sage-deep !text-white' : ''}`}>{Number(d.slice(8))}</span>
                {c?.hasCond && !hidden.has('condition') && <span className="w-1.5 h-1.5 rounded-full" style={{ background: colors.condition, opacity: c.cond ? 0.35 + c.cond * 0.13 : 0.5 }} title={`컨디션 ${c.cond ?? ''}`} />}
              </div>
              <div className="mt-0.5 space-y-[2px] w-full">
                {items.slice(0, 3).map((it) => (
                  <div key={it.key} className={`truncate text-[10px] leading-[14px] px-1 rounded-[3px] ${it.faded ? 'line-through opacity-50' : ''}`} style={{ background: `${it.color}22`, color: it.color, boxShadow: `inset 2px 0 0 ${it.color}` }}>
                    {it.label}
                  </div>
                ))}
                {items.length > 3 && <div className="text-[9.5px] text-faint px-1">+{items.length - 3}</div>}
              </div>
              <div className="mt-auto text-[9.5px] leading-[12px] tabular-nums px-0.5 w-full">
                {!hidden.has('income') && c && c.inc > 0 && <div className="truncate" style={{ color: colors.income }}>+{shortWon(c.inc)}</div>}
                {!hidden.has('income') && c && c.incPlan > 0 && <div className="truncate opacity-60" style={{ color: colors.income }}>({shortWon(c.incPlan)})</div>}
                {!hidden.has('expense') && c && c.exp > 0 && <div className="truncate" style={{ color: colors.expense }}>−{shortWon(c.exp)}</div>}
              </div>
              {hol && <span className="sr-only">{hol}</span>}
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2 text-center">
        <div><div className="text-[11px] text-muted">근무</div><div className="text-sm font-semibold tabular-nums">{work.workDays}일</div></div>
        <div><div className="text-[11px] text-muted">실제 수입</div><div className="text-sm font-semibold tabular-nums text-plus">{shortWon(fin.actualIncome)}</div></div>
        <div><div className="text-[11px] text-muted">예정 수입</div><div className="text-sm font-semibold tabular-nums text-muted">{shortWon(fin.plannedIncome)}</div></div>
        <div><div className="text-[11px] text-muted">지출</div><div className="text-sm font-semibold tabular-nums text-minus">{shortWon(fin.actualExpense)}</div></div>
      </div>
      <p className="text-[11px] text-faint text-center mt-1">괄호 금액은 예정 수입 · 좌우로 밀어 월 이동</p>

      <div className="mt-4">
        <button className="text-[13px] text-muted" onClick={() => setLegend(!legend)}>{legend ? '범례 접기' : '범례 · 표시 항목 선택'}</button>
        {legend && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {CAL_ORDER.map((k) => {
              const off = hidden.has(k);
              return (
                <button key={k} onClick={() => toggleHidden(k)} className={`flex items-center gap-1.5 px-2.5 h-7 rounded-full text-xs border border-line ${off ? 'opacity-40 line-through' : ''}`}>
                  <span className="w-2 h-2 rounded-full" style={{ background: colors[k] }} />{CAL_LABELS[k]}
                </button>
              );
            })}
            <p className="w-full text-[11px] text-faint mt-1">색상은 설정 &gt; 카테고리 색상에서 변경할 수 있어요.</p>
          </div>
        )}
      </div>

      {multi && (
        <div className="fixed z-40 inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-[560px] px-3 pb-2">
            <div className="rounded-2xl bg-surface border border-line shadow-lg p-3">
              <div className="text-sm mb-2">{picked.length ? `${picked.length}일 선택됨` : '날짜를 눌러 선택하세요'}</div>
              <div className="grid grid-cols-3 gap-2">
                <button disabled={!picked.length} className="h-10 rounded-xl bg-sage-deep text-white text-sm font-medium disabled:opacity-40" onClick={() => { openShift(picked); exitMulti(); }}>근무 등록</button>
                <button disabled={!picked.length} className="h-10 rounded-xl bg-sunken text-sm disabled:opacity-40" onClick={() => { openEvent(picked); exitMulti(); }}>일정 추가</button>
                <button
                  disabled={!picked.length}
                  className="h-10 rounded-xl bg-sunken text-sm text-minus disabled:opacity-40"
                  onClick={async () => {
                    const s = getState();
                    const sh = s.shifts.filter((x) => picked.includes(x.date));
                    const ev = s.events.filter((x) => picked.includes(x.date));
                    if (!sh.length && !ev.length) return toast('선택한 날짜에 삭제할 근무·일정이 없어요');
                    if (await confirmSheet(`선택한 ${picked.length}일의 근무 ${sh.length}건, 일정 ${ev.length}건을 삭제할까요?\n(수입·지출 기록은 유지됩니다)`, { ok: '삭제', danger: true })) {
                      remove('shifts', sh.map((x) => x.id));
                      remove('events', ev.map((x) => x.id));
                      toast('삭제했어요');
                      exitMulti();
                    }
                  }}
                >
                  일괄 삭제
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="h-2" aria-hidden />
    </div>
  );
}
