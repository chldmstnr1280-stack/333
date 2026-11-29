import type { CalEvent, ConditionLog, DataSnapshot, RecurringRule, SavingsGoal, Shift, Transaction } from '../data/types';
import { DEFAULT_TEMPLATE_ID, makeDefaultSettings, makeDefaultTemplate } from '../data/defaults';
import { addDays, addMonths, dayOfMonth, monthDays, mondayOf, thisMonth, today, weekday } from './date';
import { holidayName } from './holidays';
import { uid } from './id';

/** 오늘 기준 지난 2개월 + 이번 달 + 다음 달 예시 데이터 */
export function buildSample(): DataSnapshot {
  const t = today();
  const m0 = thisMonth();
  const months = [addMonths(m0, -2), addMonths(m0, -1), m0];
  const now = Date.now();
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const shifts: Shift[] = [];
  const conditions: ConditionLog[] = [];
  const transactions: Transaction[] = [];
  const events: CalEvent[] = [];

  // 근무: 화·수·목·금·토 위주, 가끔 휴무
  const workPattern = (d: string) => [2, 3, 4, 5, 6].includes(weekday(d)) && rnd() > 0.22;
  for (const d of [...months.flatMap(monthDays), ...monthDays(addMonths(m0, 1)).slice(0, 14)]) {
    if (!workPattern(d)) continue;
    const past = d < t;
    shifts.push({
      id: uid(), updatedAt: now, date: d, templateId: DEFAULT_TEMPLATE_ID,
      status: past ? 'done' : d <= addDays(t, 6) ? 'confirmed' : 'planned',
      overtime: rnd() > 0.3, holiday: !!holidayName(d), incentive: 0, extraDeduction: 0,
    });
  }
  const workSet = new Set(shifts.map((s) => s.date));

  // 컨디션: 지난 60일
  let streak = 0;
  for (let i = 60; i >= 1; i--) {
    const d = addDays(t, -i);
    streak = workSet.has(d) ? streak + 1 : 0;
    if (rnd() < 0.15) continue;
    const base = 4 - Math.min(streak, 4) * 0.45 + (rnd() - 0.5);
    const sleep = workSet.has(d) ? 5 + Math.round(rnd() * 4) / 2 : 7 + Math.round(rnd() * 4) / 2;
    const sc = (x: number) => Math.max(1, Math.min(5, Math.round(x)));
    conditions.push({
      date: d, updatedAt: now, overall: sc(base), energy: sc(base - 0.3 + rnd() * 0.6), mood: sc(base + rnd() - 0.4), stress: sc(5 - base + rnd() - 0.5),
      sleepHours: sleep, sleepQuality: sc(sleep - 3), meals: 1 + Math.floor(rnd() * 3), protein: rnd() > 0.5, exercise: !workSet.has(d) && rnd() > 0.5,
    });
  }
  // 생리 기록 (약 29일 주기)
  for (const start of [addDays(t, -52), addDays(t, -23)]) {
    for (let i = 0; i < 5; i++) {
      const d = addDays(start, i);
      const c = conditions.find((x) => x.date === d);
      if (c) { c.period = true; if (i < 2) c.pms = ['복통']; } else conditions.push({ date: d, updatedAt: now, period: true });
    }
  }

  // 고정 지출/수입
  const recurring: RecurringRule[] = [
    { id: uid(), updatedAt: now, title: '월세', type: 'expense', amount: 450000, category: 'rent', day: 25, scope: 'personal', active: true, startMonth: months[0], generated: [] },
    { id: uid(), updatedAt: now, title: '휴대폰 요금', type: 'expense', amount: 55000, category: 'phone', day: 15, scope: 'personal', active: true, startMonth: months[0], generated: [] },
    { id: uid(), updatedAt: now, title: 'AI 구독', type: 'expense', amount: 29000, category: 'ai', day: 5, scope: 'business', active: true, startMonth: months[0], generated: [] },
    { id: uid(), updatedAt: now, title: '주거급여', type: 'income', amount: 180000, category: 'housing', day: 20, scope: 'personal', active: true, startMonth: months[0], generated: [] },
  ];
  for (const r of recurring) {
    for (const m of [...months, addMonths(m0, 1)]) {
      const d = dayOfMonth(m, r.day);
      transactions.push({ id: uid(), updatedAt: now, date: d, type: r.type, status: d < t ? 'actual' : 'planned', amount: r.amount, category: r.category, title: r.title, scope: r.scope, recurringId: r.id });
      r.generated.push(m);
    }
  }

  // 지난 근무 정산: 주 단위로 다음 주 수요일에 입금
  const tpl = makeDefaultTemplate();
  const weeks = new Map<string, Shift[]>();
  for (const s of shifts.filter((x) => x.date < addDays(t, -7))) {
    const k = mondayOf(s.date);
    weeks.set(k, [...(weeks.get(k) ?? []), s]);
  }
  for (const [mon, list] of weeks) {
    const pay = list.reduce((a, s) => a + tpl.baseDaily + (s.overtime ? tpl.overtimePay : 0), 0);
    const payDate = addDays(mon, 9);
    if (payDate >= t) continue;
    const settles = list.map((s) => `shift:${s.id}`);
    transactions.push({ id: uid(), updatedAt: now, date: payDate, type: 'income', status: 'actual', amount: Math.round(pay * 0.991), category: 'salary', title: '쿠팡 급여', scope: 'personal', settles });
    if (list.length >= tpl.weeklyMinDays) transactions.push({ id: uid(), updatedAt: now, date: payDate, type: 'income', status: 'actual', amount: 80000, category: 'weekly', title: '주휴수당', scope: 'personal', settles: [`weekly:${mon}:${DEFAULT_TEMPLATE_ID}`] });
  }

  // 변동 지출
  const spend: [string, number, number, string, 'personal' | 'business'][] = [
    ['food', 9000, 0.7, '식사', 'personal'], ['food', 32000, 0.15, '장보기', 'personal'], ['transport', 2800, 0.3, '교통', 'personal'],
    ['living', 18000, 0.06, '생활용품', 'personal'], ['selfcare', 45000, 0.03, '헤어·자기관리', 'personal'], ['bizcost', 25000, 0.05, '블로그 운영', 'business'],
  ];
  for (const d of months.flatMap(monthDays).filter((d) => d < t)) {
    for (const [cat, amt, p, title, scope] of spend) {
      if (rnd() < p) transactions.push({ id: uid(), updatedAt: now, date: d, type: 'expense', status: 'actual', amount: Math.round((amt * (0.6 + rnd() * 0.8)) / 100) * 100, category: cat, title, scope });
    }
  }
  for (const m of months) {
    const d = dayOfMonth(m, 10);
    if (d < t) transactions.push({ id: uid(), updatedAt: now, date: d, type: 'income', status: 'actual', amount: 30000 + Math.round(rnd() * 40000 / 1000) * 1000, category: 'blog', title: '애드센스', scope: 'personal' });
  }

  // 저축 목표 + 이체
  const goals: SavingsGoal[] = [
    { id: uid(), updatedAt: now, name: '비상금', target: 3000000, initial: 1200000, order: 0, color: '#5F7D66' },
    { id: uid(), updatedAt: now, name: '창업 자금', target: 10000000, initial: 800000, dueDate: `${Number(t.slice(0, 4)) + 1}-12-31`, order: 1, color: '#B08A4E' },
    { id: uid(), updatedAt: now, name: '노트북 구매', target: 2000000, initial: 300000, dueDate: dayOfMonth(addMonths(m0, 4), 30), order: 2, color: '#5E7FA0' },
  ];
  for (const m of months) {
    const d = dayOfMonth(m, 26);
    if (d >= t) continue;
    transactions.push({ id: uid(), updatedAt: now, date: d, type: 'transfer', status: 'actual', amount: 300000, category: 'transfer', scope: 'personal', goalId: goals[0].id, direction: 'in' });
    transactions.push({ id: uid(), updatedAt: now, date: d, type: 'transfer', status: 'actual', amount: 200000, category: 'transfer', scope: 'personal', goalId: goals[2].id, direction: 'in' });
  }

  // 일정
  const ev = (date: string, title: string, category: CalEvent['category'], start?: string, end?: string, important = false): CalEvent => ({ id: uid(), updatedAt: now, date, title, category, allDay: !start, start, end, important });
  events.push(
    ev(addDays(t, 3), '치과 정기검진', 'medical', '11:00', '12:00', true),
    ev(addDays(t, 8), '온라인 마케팅 강의', 'education', '14:00', '16:00', true),
    ev(addDays(t, 12), '친구 생일 저녁', 'personal', '19:00', '21:00'),
    ev(addDays(t, 19), '제주 여행', 'travel', undefined, undefined, true),
    ev(addDays(t, 20), '제주 여행', 'travel'),
    ev(addDays(t, -4), '필라테스', 'medical', '10:00', '11:00'),
    ev(t, '푹 쉬기', 'rest'),
  );
  for (let i = -40; i <= 20; i += 1) {
    const d = addDays(t, i);
    if (weekday(d) === 1) events.push(ev(d, '블로그 글쓰기', 'business', '13:00', '16:00'));
  }

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    events, shifts, templates: [tpl], transactions, recurring, goals, conditions,
    settings: { ...makeDefaultSettings(), cashBase: 650000, cashSet: true, onboarded: true },
  };
}
