export type SensationId =
  | 'pain' | 'tension' | 'pressure' | 'heat' | 'cold'
  | 'tingle' | 'heavy' | 'warm' | 'calm' | 'light';

export interface Sensation {
  id: SensationId;
  name: string;
  short: string;
  desc: string;
  colorName: string;
  color: string;
  /** 색을 구분하기 어려운 분을 위한 표시 글자 */
  mark: string;
  comfort: boolean;
}

export const SENSATIONS: Sensation[] = [
  { id: 'pain', name: '통증', short: '통증', desc: '아프고 거북함', colorName: '테라코타 레드', color: '#C8705A', mark: '통', comfort: false },
  { id: 'tension', name: '긴장·뭉침', short: '긴장', desc: '뭉치고 뻣뻣함', colorName: '뮤트 라벤더', color: '#A398CC', mark: '긴', comfort: false },
  { id: 'pressure', name: '압박·답답함', short: '압박', desc: '눌리는 느낌', colorName: '더스티 퍼플', color: '#9A7FA8', mark: '압', comfort: false },
  { id: 'heat', name: '열감·화끈거림', short: '열감', desc: '뜨겁고 화끈함', colorName: '앰버 오렌지', color: '#E0954A', mark: '열', comfort: false },
  { id: 'cold', name: '차가움', short: '차가움', desc: '시리고 냉함', colorName: '미스트 블루', color: '#86AECB', mark: '냉', comfort: false },
  { id: 'tingle', name: '저림·떨림', short: '저림', desc: '찌릿하고 떨림', colorName: '소프트 인디고', color: '#7A80C0', mark: '저', comfort: false },
  { id: 'heavy', name: '무거움·피로', short: '무거움', desc: '지치고 묵직함', colorName: '스톤 그레이', color: '#97958F', mark: '무', comfort: false },
  { id: 'warm', name: '따뜻함', short: '따뜻함', desc: '포근하고 온화함', colorName: '허니 골드', color: '#E2B85E', mark: '온', comfort: true },
  { id: 'calm', name: '편안함', short: '편안함', desc: '이완되고 안정됨', colorName: '세이지 그린', color: '#86B283', mark: '편', comfort: true },
  { id: 'light', name: '가벼움', short: '가벼움', desc: '산뜻하고 가뿐함', colorName: '페일 민트', color: '#8FCFBC', mark: '가', comfort: true },
];

export const SENSATION_MAP = Object.fromEntries(SENSATIONS.map((s) => [s.id, s])) as Record<SensationId, Sensation>;

export const EMOTIONS = ['평온', '기쁨', '안도', '설렘', '불안', '긴장', '분노', '슬픔', '외로움', '두려움', '복잡함', '잘 모르겠어요'];
export const CONTEXTS = ['업무', '인간관계', '수면', '식사', '운동', '휴식', '소음', '이동', '특별한 이유 없음'];

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgba(hex: string, a: number) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

/** 한국어 조사: 받침 여부에 따라 선택 */
export function josa(word: string, withBatchim: string, without: string) {
  const ch = word.charCodeAt(word.length - 1);
  if (ch < 0xac00 || ch > 0xd7a3) return word + without;
  return word + ((ch - 0xac00) % 28 ? withBatchim : without);
}

const NATIVE = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
export function countWord(n: number) {
  return n >= 1 && n <= 10 ? NATIVE[n] : String(n);
}
