import type { DateStr, MonthStr } from '../data/types';

const TZ = 'Asia/Seoul';
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });

/** Asia/Seoul 기준 오늘 날짜 */
export const today = (): DateStr => fmt.format(new Date());
export const thisMonth = (): MonthStr => today().slice(0, 7);

const toUTC = (d: DateStr) => {
  const [y, m, dd] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, dd));
};
const fromUTC = (dt: Date): DateStr => dt.toISOString().slice(0, 10);

export const addDays = (d: DateStr, n: number): DateStr => {
  const dt = toUTC(d);
  dt.setUTCDate(dt.getUTCDate() + n);
  return fromUTC(dt);
};
export const diffDays = (a: DateStr, b: DateStr) => Math.round((toUTC(a).getTime() - toUTC(b).getTime()) / 86400000);
/** 0=일 ~ 6=토 */
export const weekday = (d: DateStr) => toUTC(d).getUTCDay();
export const monthOf = (d: DateStr): MonthStr => d.slice(0, 7);
export const daysInMonth = (m: MonthStr) => {
  const [y, mm] = m.split('-').map(Number);
  return new Date(Date.UTC(y, mm, 0)).getUTCDate();
};
export const monthStart = (m: MonthStr): DateStr => `${m}-01`;
export const monthEnd = (m: MonthStr): DateStr => `${m}-${String(daysInMonth(m)).padStart(2, '0')}`;
export const addMonths = (m: MonthStr, n: number): MonthStr => {
  const [y, mm] = m.split('-').map(Number);
  const dt = new Date(Date.UTC(y, mm - 1 + n, 1));
  return dt.toISOString().slice(0, 7);
};
export const monthDays = (m: MonthStr): DateStr[] => {
  const n = daysInMonth(m);
  return Array.from({ length: n }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`);
};
/** 해당 날짜가 속한 주의 월요일 */
export const mondayOf = (d: DateStr): DateStr => addDays(d, -((weekday(d) + 6) % 7));
export const dayOfMonth = (m: MonthStr, day: number): DateStr => `${m}-${String(Math.min(day, daysInMonth(m))).padStart(2, '0')}`;

const WD = ['일', '월', '화', '수', '목', '금', '토'];
export const wdLabel = (d: DateStr) => WD[weekday(d)];
export const WEEKDAYS = WD;

export const fmtDate = (d: DateStr, withWd = true) => {
  const [, m, dd] = d.split('-').map(Number);
  return `${m}월 ${dd}일${withWd ? ` (${wdLabel(d)})` : ''}`;
};
export const fmtDateFull = (d: DateStr) => {
  const [y, m, dd] = d.split('-').map(Number);
  return `${y}년 ${m}월 ${dd}일 ${wdLabel(d)}요일`;
};
export const fmtMonth = (m: MonthStr) => {
  const [y, mm] = m.split('-').map(Number);
  return `${y}년 ${mm}월`;
};
export const fmtMonthShort = (m: MonthStr) => `${Number(m.slice(5))}월`;

/** HH:mm → 분 */
export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
};
/** 시작~종료 길이(분), 종료가 더 이르면 다음날로 간주 */
export const spanMinutes = (start: string, end: string) => {
  let d = toMin(end) - toMin(start);
  if (d <= 0) d += 1440;
  return d;
};
