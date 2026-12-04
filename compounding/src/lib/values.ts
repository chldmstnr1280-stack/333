export type Cat = 'wealth' | 'mind' | 'body' | 'heart' | 'bond' | 'future';
export type Unit = 'amount' | 'minutes' | 'none';

export interface CatInfo {
  key: Cat;
  name: string; // 경제적 풍요
  short: string; // 경제
  plant: string; // 식물 이름
  color: string; // 대표 색
  bloom: string; // 꽃/열매 색
  unit: Unit; // 리포트 기본 집계 단위
  desc: string;
}

export const CATS: CatInfo[] = [
  { key: 'wealth', name: '경제적 풍요', short: '경제', plant: '금전수', color: '#B8923A', bloom: '#D9B25A', unit: 'amount', desc: '저축 · 절약 · 수입' },
  { key: 'mind', name: '지적 풍요', short: '지식', plant: '올리브', color: '#5D7FA3', bloom: '#8FB0D4', unit: 'minutes', desc: '독서 · 공부 · 탐구' },
  { key: 'body', name: '신체적 풍요', short: '건강', plant: '대나무', color: '#5F8F5A', bloom: '#9BC48C', unit: 'none', desc: '운동 · 수면 · 식사 · 휴식' },
  { key: 'heart', name: '정서적 풍요', short: '기쁨', plant: '코스모스', color: '#C77A8E', bloom: '#E9A6B8', unit: 'none', desc: '취미 · 산책 · 즐거움' },
  { key: 'bond', name: '관계적 풍요', short: '관계', plant: '해바라기', color: '#C9822F', bloom: '#F0B848', unit: 'none', desc: '만남 · 대화 · 돌봄' },
  { key: 'future', name: '미래의 가능성', short: '가능성', plant: '어린 나무', color: '#7A6BA8', bloom: '#A99BD6', unit: 'none', desc: '창업 · 창작 · 도전' },
];
export const CAT: Record<Cat, CatInfo> = Object.fromEntries(CATS.map((c) => [c.key, c])) as Record<Cat, CatInfo>;

export interface Preset {
  label: string;
  cats: Cat[];
  unit: Unit;
  value?: number;
}

/** 30초 기록용 빠른 선택 */
export const PRESETS: Preset[] = [
  { label: '불필요한 소비를 줄였어요', cats: ['wealth'], unit: 'amount', value: 5000 },
  { label: '저축했어요', cats: ['wealth'], unit: 'amount', value: 50000 },
  { label: '부수입이 생겼어요', cats: ['wealth', 'future'], unit: 'amount', value: 10000 },
  { label: '공부했어요', cats: ['mind'], unit: 'minutes', value: 30 },
  { label: '책을 읽었어요', cats: ['mind'], unit: 'minutes', value: 20 },
  { label: '새로운 걸 알게 됐어요', cats: ['mind'], unit: 'none' },
  { label: '운동했어요', cats: ['body'], unit: 'minutes', value: 30 },
  { label: '충분히 잤어요', cats: ['body'], unit: 'none' },
  { label: '잘 챙겨 먹었어요', cats: ['body'], unit: 'none' },
  { label: '산책했어요', cats: ['body', 'heart'], unit: 'minutes', value: 20 },
  { label: '마음 편히 쉬었어요', cats: ['body', 'heart'], unit: 'none' },
  { label: '취미를 즐겼어요', cats: ['heart'], unit: 'minutes', value: 60 },
  { label: '반려동물과 행복했어요', cats: ['heart', 'bond'], unit: 'none' },
  { label: '좋아하는 사람과 대화했어요', cats: ['bond', 'heart'], unit: 'none' },
  { label: '소중한 사람을 만났어요', cats: ['bond'], unit: 'none' },
  { label: '누군가를 돌봤어요', cats: ['bond'], unit: 'none' },
  { label: '새로운 아이디어를 발견했어요', cats: ['future', 'mind'], unit: 'none' },
  { label: '프로젝트를 진행했어요', cats: ['future'], unit: 'minutes', value: 60 },
  { label: '새로운 도전을 했어요', cats: ['future'], unit: 'none' },
];

/** 온보딩 선택지 */
export const REDUCE_OPTIONS = ['충동 소비', '배달 음식', '늦은 밤 휴대폰', '불필요한 구독', '과한 야근', '미루기', '비교하는 마음'];
export const KEEP_OPTIONS = ['좋아하는 커피 한 잔', '반려동물과의 시간', '주말 휴식', '가족·친구와 식사', '여행', '취미 생활', '충분한 잠'];
export const LIFE_OPTIONS = ['여유 있는 삶', '경제적으로 자유로운 삶', '건강한 삶', '사랑하는 사람과 함께하는 삶', '배우고 성장하는 삶', '내 일을 만드는 삶'];
