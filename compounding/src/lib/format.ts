const nf = new Intl.NumberFormat('ko-KR');
export const won = (n: number) => `${nf.format(Math.round(n))}원`;
export const num = (n: number) => nf.format(Math.round(n));
export const dur = (min: number) => {
  if (min < 60) return `${Math.round(min)}분`;
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return m ? `${h}시간 ${m}분` : `${h}시간`;
};
export const hoursDec = (min: number) => `${num(Math.round((min / 60) * 10) / 10)}시간`;

/** 받침에 맞는 조사: josa('올리브', '은는') → '올리브는' */
export function josa(word: string, pair: '은는' | '이가' | '을를' | '와과' | '이예') {
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0) - 0xac00;
  const has = code >= 0 && code <= 11171 ? code % 28 !== 0 : /[0-9LMNRlmnr]$/.test(ch) && !/[2459]$/.test(ch) ? true : false;
  const [a, b] = pair === '은는' ? ['은', '는'] : pair === '이가' ? ['이', '가'] : pair === '을를' ? ['을', '를'] : pair === '와과' ? ['과', '와'] : ['이에요', '예요'];
  return word + (has ? a : b);
}
