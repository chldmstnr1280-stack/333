import type { ValueRecord, Profile } from './store';
import { CATS, type Cat } from './values';

export interface CatStat { count: number; amount: number; minutes: number }
export type Stats = Record<Cat, CatStat>;

export function aggregate(records: ValueRecord[], from = '0000-00-00', to = '9999-99-99'): Stats {
  const s = Object.fromEntries(CATS.map((c) => [c.key, { count: 0, amount: 0, minutes: 0 }])) as Stats;
  for (const r of records) {
    if (r.date < from || r.date > to) continue;
    for (const c of r.cats) {
      s[c].count++;
      if (r.unit === 'amount' && r.value) s[c].amount += r.value;
      if (r.unit === 'minutes' && r.value) s[c].minutes += r.value;
    }
  }
  return s;
}

/** 정원 성장 단계: 기록이 쌓일수록 자라고, 기록하지 않아도 줄어들지 않는다 */
const STEPS = [0, 1, 3, 7, 15, 30];
export const STAGE_NAMES = ['씨앗', '새싹', '잎', '꽃봉오리', '꽃', '열매'];
export function stageOf(count: number) {
  let st = 0;
  STEPS.forEach((t, i) => { if (count >= t) st = i; });
  const extra = count >= 30 ? Math.min(6, Math.floor((count - 30) / 10)) : 0;
  const next = STEPS[st + 1];
  return { stage: st, extra, next, toNext: next ? next - count : 0 };
}

/** 영역별 한 줄 요약 (리포트) */
export function summaryLine(cat: Cat, st: CatStat) {
  switch (cat) {
    case 'wealth': return st.amount ? `${new Intl.NumberFormat('ko-KR').format(st.amount)}원 저축·절약` : `${st.count}번의 현명한 선택`;
    case 'mind': return st.minutes ? `${fmtH(st.minutes)} 배움${st.count ? ` · ${st.count}번` : ''}` : `${st.count}번의 배움`;
    case 'body': return `${st.count}번의 건강 관리`;
    case 'heart': return `${st.count}개의 행복한 순간`;
    case 'bond': return `${st.count}번의 의미 있는 만남`;
    case 'future': return `${st.count}번의 새로운 도전`;
  }
}
const fmtH = (m: number) => (m >= 60 ? `${Math.round((m / 60) * 10) / 10}시간` : `${m}분`);

/** 우선순위와 실제 기록 비교: 순위대로 정렬된 실제 활동 */
export function priorityGap(profile: Profile, st: Stats) {
  const rank = (k: Cat) => 1 + CATS.filter((c) => st[c.key].count > st[k].count).length; // 동점은 같은 순위
  return profile.priorities.map((p, i) => ({ cat: p, wanted: i + 1, actualRank: st[p].count ? rank(p) : null, count: st[p].count }));
}
