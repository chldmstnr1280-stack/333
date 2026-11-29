import type { ConditionLog, DateStr, MonthStr, Shift, Transaction, WorkTemplate, CalEvent, SavingsGoal } from '../data/types';
import type { State } from '../data/store';
import { addDays, addMonths, daysInMonth, diffDays, monthDays, monthEnd, monthOf, mondayOf, spanMinutes, today } from './date';

/* ───────── 근무·급여 ───────── */

export interface ShiftPay {
  base: number;
  overtime: number;
  holiday: number;
  incentive: number;
  allowance: number; // 교통비+식비
  deduction: number;
  insurance: number; // 월 근무일수에 따른 보험료 공제
  insRank: number; // 이 근무가 이번 달 몇 번째 근무인지
  net: number;
  minutes: number; // 실 근무시간(분, 휴게 제외 + 연장)
  overtimeMinutes: number;
}

export const ZERO_PAY: ShiftPay = { base: 0, overtime: 0, holiday: 0, incentive: 0, allowance: 0, deduction: 0, insurance: 0, insRank: 0, net: 0, minutes: 0, overtimeMinutes: 0 };

/** 같은 달·같은 템플릿의 취소되지 않은 근무 중 몇 번째인지 (1부터) */
export function monthRank(shifts: Shift[], s: Shift) {
  const m = s.date.slice(0, 7);
  let n = 1;
  for (const x of shifts) {
    if (x.id === s.id || x.status === 'canceled' || x.templateId !== s.templateId || !x.date.startsWith(m)) continue;
    if (x.date < s.date || (x.date === s.date && x.id < s.id)) n++;
  }
  return n;
}

/** 월 근무일수 기준 보험료 공제: N번째 근무일에 일괄, 이후 근무일마다 */
export function insuranceFor(t: WorkTemplate, rank: number, taxable: number) {
  const d = t.insDays || 0;
  if (!d || rank < d) return 0;
  return rank === d ? t.insLump || 0 : (t.insPerDay || 0) + Math.round((taxable * (t.insRate || 0)) / 100);
}

/** rank를 주면 월 보험료 공제까지 반영 (shifts 전체를 넘기면 자동 계산) */
export function shiftPay(s: Shift, t: WorkTemplate | undefined, ctx?: Shift[] | number): ShiftPay {
  if (!t || s.status === 'canceled') return ZERO_PAY;
  const otMin = s.overtime ? (s.overtimeMinutes ?? t.overtimeMinutes) : 0;
  const overtime = s.overtime ? (t.overtimeMinutes > 0 ? Math.round((t.overtimePay * otMin) / t.overtimeMinutes) : t.overtimePay) : 0;
  const holiday = s.holiday ? t.holidayBonus : 0;
  const incentive = s.incentive || 0;
  const allowance = (s.transport ?? t.transport) + (s.meal ?? t.meal);
  const taxable = t.baseDaily + overtime + holiday + incentive;
  const deduction = Math.round((taxable * (t.deductionRate || 0)) / 100) + (s.extraDeduction || 0);
  const minutes = Math.max(0, spanMinutes(t.start, t.end) - t.breakMinutes) + otMin;
  const insRank = typeof ctx === 'number' ? ctx : ctx ? monthRank(ctx, s) : 0;
  const insurance = insRank ? insuranceFor(t, insRank, taxable) : 0;
  return { base: t.baseDaily, overtime, holiday, incentive, allowance, deduction, insurance, insRank, net: taxable + allowance - deduction - insurance, minutes, overtimeMinutes: otMin };
}

export type ExpectKind = 'shift' | 'weekly' | 'punch';
export interface Expectation {
  key: string;
  kind: ExpectKind;
  date: DateStr;
  amount: number;
  label: string;
  category: 'salary' | 'weekly' | 'incentive';
  settled: boolean;
  shift?: Shift;
}

export const settledKeys = (txs: Transaction[]) => {
  const s = new Set<string>();
  for (const t of txs) if (t.type === 'income' && t.settles) t.settles.forEach((k) => s.add(k));
  return s;
};

/** 기간 내 예상 근무수입 항목 (근무별 일급, 주휴수당, 펀치인) */
export function workExpectations(st: Pick<State, 'shifts' | 'templates' | 'transactions'>, from: DateStr, to: DateStr): Expectation[] {
  const settled = settledKeys(st.transactions);
  const tpl = new Map(st.templates.map((t) => [t.id, t]));
  const active = st.shifts.filter((s) => s.status !== 'canceled');
  const out: Expectation[] = [];
  for (const s of active) {
    if (s.date < from || s.date > to) continue;
    const t = tpl.get(s.templateId);
    const p = shiftPay(s, t, st.shifts);
    const key = `shift:${s.id}`;
    out.push({ key, kind: 'shift', date: s.date, amount: p.net, label: `${t?.name ?? '근무'} 일급${p.insurance ? ' (보험료 공제)' : ''}`, category: 'salary', settled: settled.has(key), shift: s });
  }
  // 주휴수당: 월~일 한 주 동안 템플릿별 근무일이 기준 이상일 때, 해당 주 일요일 기준
  const weeks = new Map<string, Set<string>>();
  for (const s of active) {
    const k = `${mondayOf(s.date)}|${s.templateId}`;
    if (!weeks.has(k)) weeks.set(k, new Set());
    weeks.get(k)!.add(s.date);
  }
  for (const [k, dates] of weeks) {
    const [mon, tid] = k.split('|');
    const t = tpl.get(tid);
    if (!t || !t.weeklyHolidayPay || dates.size < t.weeklyMinDays) continue;
    const date = addDays(mon, 6);
    if (date < from || date > to) continue;
    const key = `weekly:${mon}:${tid}`;
    out.push({ key, kind: 'weekly', date, amount: t.weeklyHolidayPay, label: `주휴수당 (${t.name})`, category: 'weekly', settled: settled.has(key) });
  }
  // 펀치인: 월 근무일 기준 달성 시 말일 기준
  const months = new Map<string, Set<string>>();
  for (const s of active) {
    const k = `${monthOf(s.date)}|${s.templateId}`;
    if (!months.has(k)) months.set(k, new Set());
    months.get(k)!.add(s.date);
  }
  for (const [k, dates] of months) {
    const [m, tid] = k.split('|');
    const t = tpl.get(tid);
    if (!t || !t.punchInBonus || dates.size < t.punchInDays) continue;
    const date = monthEnd(m);
    if (date < from || date > to) continue;
    const key = `punch:${m}:${tid}`;
    out.push({ key, kind: 'punch', date, amount: t.punchInBonus, label: `펀치인 (${t.name})`, category: 'incentive', settled: settled.has(key) });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/* ───────── 현금흐름 ───────── */

export interface MonthFinance {
  actualIncome: number;
  plannedIncomeTx: number;
  expectedWork: number; // 미정산 예상 근무수입
  plannedIncome: number; // plannedIncomeTx + expectedWork
  actualExpense: number;
  plannedExpense: number;
  personalExpense: number;
  businessExpense: number;
  net: number; // 실제 순수입
  expectedNet: number; // 예정 포함 월말 예상 순수입
  savedIn: number; // 이번 달 저축 이체(순)
  byExpenseCat: Record<string, number>;
  byIncomeCat: Record<string, number>;
}

export function monthFinance(st: Pick<State, 'shifts' | 'templates' | 'transactions'>, m: MonthStr): MonthFinance {
  const from = `${m}-01`;
  const to = monthEnd(m);
  const r: MonthFinance = {
    actualIncome: 0, plannedIncomeTx: 0, expectedWork: 0, plannedIncome: 0, actualExpense: 0, plannedExpense: 0,
    personalExpense: 0, businessExpense: 0, net: 0, expectedNet: 0, savedIn: 0, byExpenseCat: {}, byIncomeCat: {},
  };
  for (const t of st.transactions) {
    if (t.date < from || t.date > to) continue;
    if (t.type === 'income') {
      if (t.status === 'actual') {
        r.actualIncome += t.amount;
        r.byIncomeCat[t.category] = (r.byIncomeCat[t.category] ?? 0) + t.amount;
      } else r.plannedIncomeTx += t.amount;
    } else if (t.type === 'expense') {
      if (t.status === 'actual') {
        r.actualExpense += t.amount;
        r.byExpenseCat[t.category] = (r.byExpenseCat[t.category] ?? 0) + t.amount;
        if (t.scope === 'business') r.businessExpense += t.amount;
        else r.personalExpense += t.amount;
      } else r.plannedExpense += t.amount;
    } else if (t.type === 'transfer' && t.status === 'actual') {
      r.savedIn += t.direction === 'out' ? -t.amount : t.amount;
    }
  }
  r.expectedWork = workExpectations(st, from, to)
    .filter((e) => !e.settled)
    .reduce((a, e) => a + e.amount, 0);
  r.plannedIncome = r.plannedIncomeTx + r.expectedWork;
  r.net = r.actualIncome - r.actualExpense;
  r.expectedNet = r.actualIncome + r.plannedIncome - r.actualExpense - r.plannedExpense;
  return r;
}

/** 실제 현금흐름 누적 (수입 − 지출 − 저축이체 + 인출) */
export function cashFlowUntil(txs: Transaction[], until: DateStr) {
  let s = 0;
  for (const t of txs) {
    if (t.status !== 'actual' || t.date > until) continue;
    if (t.type === 'income') s += t.amount;
    else if (t.type === 'expense') s -= t.amount;
    else if (t.type === 'transfer') s += t.direction === 'out' ? t.amount : -t.amount;
  }
  return s;
}

export function goalBalance(g: SavingsGoal, txs: Transaction[]) {
  let s = g.initial;
  for (const t of txs) if (t.type === 'transfer' && t.goalId === g.id && t.status === 'actual') s += t.direction === 'out' ? -t.amount : t.amount;
  return s;
}

/* ───────── 근무일 집계 ───────── */

export const workDates = (shifts: Shift[]) => new Set(shifts.filter((s) => s.status !== 'canceled').map((s) => s.date));

export function monthWork(st: Pick<State, 'shifts' | 'templates'>, m: MonthStr) {
  const tpl = new Map(st.templates.map((t) => [t.id, t]));
  const list = st.shifts.filter((s) => monthOf(s.date) === m && s.status !== 'canceled');
  const dates = new Set(list.map((s) => s.date));
  let minutes = 0, overtimeIncome = 0, overtimeCount = 0;
  for (const s of list) {
    const p = shiftPay(s, tpl.get(s.templateId));
    minutes += p.minutes;
    overtimeIncome += p.overtime;
    if (s.overtime) overtimeCount++;
  }
  const count = (k: Shift['status']) => list.filter((s) => s.status === k).length;
  return { workDays: dates.size, restDays: daysInMonth(m) - dates.size, minutes, overtimeIncome, overtimeCount, done: count('done'), confirmed: count('confirmed'), planned: count('planned') };
}

/* ───────── 컨디션 ───────── */

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
export { avg };

export function monthCondition(conds: ConditionLog[], shifts: Shift[], m: MonthStr) {
  const logs = conds.filter((c) => monthOf(c.date) === m);
  const wd = workDates(shifts);
  const val = (xs: ConditionLog[], k: 'overall' | 'sleepHours') => avg(xs.map((c) => c[k]).filter((v): v is number => typeof v === 'number'));
  return {
    count: logs.length,
    avgOverall: val(logs, 'overall'),
    avgSleep: val(logs, 'sleepHours'),
    workOverall: val(logs.filter((c) => wd.has(c.date)), 'overall'),
    restOverall: val(logs.filter((c) => !wd.has(c.date)), 'overall'),
    workSleep: val(logs.filter((c) => wd.has(c.date)), 'sleepHours'),
    restSleep: val(logs.filter((c) => !wd.has(c.date)), 'sleepHours'),
  };
}

export interface StreakPoint {
  date: DateStr;
  streak: number; // 그날까지 연속 근무일 (휴무일 0)
  sleep?: number;
  overall?: number;
  energy?: number;
}

export function streakSeries(conds: ConditionLog[], shifts: Shift[], end: DateStr, days: number): StreakPoint[] {
  const wd = workDates(shifts);
  const cmap = new Map(conds.map((c) => [c.date, c]));
  const start = addDays(end, -(days - 1));
  // 시작 이전 연속 근무일 계산
  let streak = 0;
  let d = addDays(start, -1);
  while (wd.has(d) && streak < 60) {
    streak++;
    d = addDays(d, -1);
  }
  const out: StreakPoint[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(start, i);
    streak = wd.has(date) ? streak + 1 : 0;
    const c = cmap.get(date);
    out.push({ date, streak, sleep: c?.sleepHours, overall: c?.overall, energy: c?.energy });
  }
  return out;
}

export function streakBuckets(points: StreakPoint[]) {
  const buckets = [
    { label: '휴무일', test: (s: number) => s === 0 },
    { label: '1일째', test: (s: number) => s === 1 },
    { label: '2일째', test: (s: number) => s === 2 },
    { label: '3일+', test: (s: number) => s >= 3 },
  ];
  return buckets.map((b) => {
    const pts = points.filter((p) => b.test(p.streak));
    return {
      label: b.label,
      days: pts.length,
      overall: avg(pts.map((p) => p.overall).filter((v): v is number => v != null)),
      sleep: avg(pts.map((p) => p.sleep).filter((v): v is number => v != null)),
    };
  });
}

/* ───────── 생리주기 ───────── */

export function periodInfo(conds: ConditionLog[], fallbackCycle: number) {
  const days = conds.filter((c) => c.period).map((c) => c.date).sort();
  const set = new Set(days);
  const starts = days.filter((d) => !set.has(addDays(d, -1)));
  const lengths: number[] = [];
  for (const s of starts) {
    let n = 0;
    while (set.has(addDays(s, n))) n++;
    lengths.push(n);
  }
  const gaps: number[] = [];
  for (let i = 1; i < starts.length; i++) {
    const g = diffDays(starts[i], starts[i - 1]);
    if (g >= 18 && g <= 50) gaps.push(g);
  }
  const cycle = gaps.length ? Math.round(avg(gaps.slice(-6))) : fallbackCycle;
  const len = lengths.length ? Math.max(3, Math.min(8, Math.round(avg(lengths.slice(-6))))) : 5;
  const last = starts[starts.length - 1];
  const predicted = new Set<string>();
  let nextStart: DateStr | undefined;
  if (last) {
    let s = addDays(last, cycle);
    const t = today();
    while (addDays(s, len) < t) s = addDays(s, cycle);
    nextStart = s;
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < len; i++) predicted.add(addDays(s, i + k * cycle));
    }
  }
  return { set, starts, cycle, len, nextStart, predicted };
}

/* ───────── 일정 ───────── */

export function eventMinutes(e: CalEvent) {
  if (e.allDay || !e.start || !e.end) return 0;
  return spanMinutes(e.start, e.end);
}

export function businessMinutes(events: CalEvent[], m: MonthStr) {
  return events.filter((e) => e.category === 'business' && monthOf(e.date) === m).reduce((a, e) => a + eventMinutes(e), 0);
}

/* ───────── 월간 리포트 ───────── */

export function monthReport(st: State, m: MonthStr) {
  const fin = monthFinance(st, m);
  const work = monthWork(st, m);
  const cond = monthCondition(st.conditions, st.shifts, m);
  const biz = businessMinutes(st.events, m);
  const savingsRate = fin.actualIncome > 0 ? (fin.savedIn / fin.actualIncome) * 100 : NaN;
  return { m, fin, work, cond, biz, savingsRate };
}

export const recentMonths = (m: MonthStr, n: number) => Array.from({ length: n }, (_, i) => addMonths(m, i - n + 1));

/* ───────── 시뮬레이션 ───────── */

export interface SimInput {
  days: number;
  overtimeCount: number;
  otherIncome: number;
  fixedExpense: number;
  livingExpense: number;
  savings: number;
  purchase: number;
  startCash: number;
}

export function simulate(t: WorkTemplate, inp: SimInput) {
  const days = Math.max(0, Math.round(inp.days));
  const ot = Math.min(days, Math.max(0, Math.round(inp.overtimeCount)));
  const base = t.baseDaily * days;
  const overtime = t.overtimePay * ot;
  const weeks = t.weeklyMinDays > 0 ? Math.min(Math.floor(days / t.weeklyMinDays), 5) : 0;
  const weekly = t.weeklyHolidayPay * weeks;
  const punch = days >= t.punchInDays ? t.punchInBonus : 0;
  const allowance = (t.transport + t.meal) * days;
  const avgDaily = days ? (base + overtime) / days : 0;
  const insurance = t.insDays && days >= t.insDays ? (t.insLump || 0) + (days - t.insDays) * ((t.insPerDay || 0) + Math.round((avgDaily * (t.insRate || 0)) / 100)) : 0;
  const deduction = Math.round(((base + overtime) * (t.deductionRate || 0)) / 100) + insurance;
  const work = base + overtime + weekly + punch + allowance - deduction;
  const income = work + inp.otherIncome;
  const expense = inp.fixedExpense + inp.livingExpense + inp.purchase;
  const end = inp.startCash + income - expense - inp.savings;
  return { days, ot, base, overtime, weeks, weekly, punch, allowance, deduction, insurance, work, income, expense, end, monthNet: income - expense - inp.savings };
}

/** 지출+저축을 충당하는 최소 근무일 (연장근무 비율 유지) */
export function minDaysToCover(t: WorkTemplate, inp: SimInput, includeSavings: boolean, otRatio: number) {
  for (let d = 0; d <= 31; d++) {
    const r = simulate(t, { ...inp, days: d, overtimeCount: Math.round(d * otRatio), startCash: 0 });
    const need = r.expense + (includeSavings ? inp.savings : 0);
    if (r.income >= need) return d;
  }
  return null;
}

export const dateRange = monthDays;
