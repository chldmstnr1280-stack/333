const TZ = 'Asia/Seoul';
const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const timeFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });

export function seoulDate(ts: number = Date.now()) {
  return dayFmt.format(new Date(ts));
}
export function timeLabel(ts: number) {
  return timeFmt.format(new Date(ts));
}
/** 'YYYY-MM-DD' 를 UTC 정오 기준 Date로 (요일 계산용) */
export function parseDay(d: string) {
  const [y, m, dd] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, dd, 12));
}
export function fmtDay(dt: Date) {
  return dt.toISOString().slice(0, 10);
}
export function addDays(d: string, n: number) {
  const dt = parseDay(d);
  dt.setUTCDate(dt.getUTCDate() + n);
  return fmtDay(dt);
}
export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
export function weekday(d: string) {
  return WEEKDAYS[parseDay(d).getUTCDay()];
}
export function weekStart(d: string) {
  const wd = parseDay(d).getUTCDay();
  return addDays(d, -((wd + 6) % 7));
}
export function monthStart(d: string) {
  return d.slice(0, 8) + '01';
}
export function addMonths(d: string, n: number) {
  const [y, m] = d.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + n, 1, 12));
  return fmtDay(dt);
}
export function daysInMonth(d: string) {
  const [y, m] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
export function md(d: string) {
  const [, m, dd] = d.split('-').map(Number);
  return `${m}월 ${dd}일`;
}
export function dateLabel(ts: number) {
  const d = seoulDate(ts);
  const today = seoulDate();
  const prefix = d === today ? '오늘' : d === addDays(today, -1) ? '어제' : `${md(d)}(${weekday(d)})`;
  return `${prefix} ${timeLabel(ts)}`;
}
