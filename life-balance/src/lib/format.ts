const nf = new Intl.NumberFormat('ko-KR');
export const won = (n: number) => `${nf.format(Math.round(n))}원`;
export const num = (n: number) => nf.format(Math.round(n));
export const signedWon = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${nf.format(Math.abs(Math.round(n)))}원`;
/** 캘린더 셀용 축약: 123,840 → 12.4만 */
export const shortWon = (n: number) => {
  const a = Math.abs(n);
  if (a >= 100000000) return `${(n / 100000000).toFixed(1).replace(/\.0$/, '')}억`;
  if (a >= 10000) return `${(n / 10000).toFixed(a >= 1000000 ? 0 : 1).replace(/\.0$/, '')}만`;
  if (a >= 1000) return `${(n / 1000).toFixed(0)}천`;
  return nf.format(n);
};
export const pct = (n: number, digits = 0) => `${(Number.isFinite(n) ? n : 0).toFixed(digits)}%`;
export const hours = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m ? `${h}시간 ${m}분` : `${h}시간`;
};
export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
