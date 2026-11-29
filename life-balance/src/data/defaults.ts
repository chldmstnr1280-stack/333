import type { CalKey, Settings, WorkTemplate } from './types';

export const CAL_LABELS: Record<CalKey, string> = {
  work: '근무',
  business: '사업',
  education: '교육·강의',
  personal: '개인 약속',
  medical: '병원·자기관리',
  travel: '여행',
  rest: '휴식',
  income: '수입',
  expense: '지출',
  condition: '컨디션',
  period: '생리주기',
};

export const CAL_ORDER: CalKey[] = ['work', 'business', 'education', 'personal', 'medical', 'travel', 'rest', 'income', 'expense', 'condition', 'period'];

export const EVENT_CATS = ['business', 'education', 'personal', 'medical', 'travel', 'rest', 'work'] as const;

export const DEFAULT_COLORS: Record<CalKey, string> = {
  work: '#5F7D66',
  business: '#B08A4E',
  education: '#5E7FA0',
  personal: '#C07A6B',
  medical: '#8C79A8',
  travel: '#4E9A9A',
  rest: '#A3B18A',
  income: '#3F8F5F',
  expense: '#B5654F',
  condition: '#C9A227',
  period: '#C97A93',
};

export const INCOME_CATS: { key: string; label: string }[] = [
  { key: 'salary', label: '근로소득' },
  { key: 'weekly', label: '주휴수당' },
  { key: 'incentive', label: '인센티브' },
  { key: 'eitc', label: '근로장려금' },
  { key: 'housing', label: '주거급여' },
  { key: 'blog', label: '블로그 수익' },
  { key: 'bizincome', label: '사업 수익' },
  { key: 'dividend', label: '배당금' },
  { key: 'etcin', label: '기타 수입' },
];

export const EXPENSE_CATS: { key: string; label: string }[] = [
  { key: 'rent', label: '월세' },
  { key: 'phone', label: '통신비' },
  { key: 'food', label: '식비' },
  { key: 'transport', label: '교통비' },
  { key: 'ai', label: 'AI 구독료' },
  { key: 'living', label: '생활용품' },
  { key: 'selfcare', label: '자기관리' },
  { key: 'medical', label: '의료비' },
  { key: 'edu', label: '교육비' },
  { key: 'bizcost', label: '사업비' },
  { key: 'debt', label: '채무 상환' },
  { key: 'travel', label: '여행' },
  { key: 'etcout', label: '기타 지출' },
];

const ALL = [...INCOME_CATS, ...EXPENSE_CATS, { key: 'transfer', label: '저축 이체' }];
export const catLabel = (key: string) => ALL.find((c) => c.key === key)?.label ?? key;

export const EXPENSE_COLORS = ['#5F7D66', '#B08A4E', '#5E7FA0', '#C07A6B', '#8C79A8', '#4E9A9A', '#A3B18A', '#C9A227', '#7A6F5D', '#B5654F', '#6C8EA4', '#9C8B6E', '#A7A39A'];

export const PAIN_TAGS = ['두통', '허리', '어깨·목', '다리·발', '손목', '복통', '피로감'];
export const PMS_TAGS = ['복통', '두통', '부종', '예민함', '우울감', '식욕 증가', '피로'];

export const GOAL_EXAMPLES = [
  { name: '비상금', target: 3000000 },
  { name: '창업 자금', target: 10000000 },
  { name: '이사 및 보증금', target: 5000000 },
  { name: '노트북 구매', target: 2000000 },
  { name: '여행 자금', target: 1000000 },
];

export const DEFAULT_TEMPLATE_ID = 'tpl-coupang-night';

export const makeDefaultTemplate = (): WorkTemplate => ({
  id: DEFAULT_TEMPLATE_ID,
  updatedAt: Date.now(),
  name: '쿠팡 야간조',
  start: '18:00',
  end: '04:00',
  breakMinutes: 60,
  baseDaily: 123840,
  overtimeMinutes: 50,
  overtimePay: 17200,
  overtimeDefault: true,
  holidayBonus: 0,
  transport: 0,
  meal: 0,
  deductionRate: 0.9,
  weeklyHolidayPay: 80000,
  weeklyMinDays: 5,
  punchInDays: 15,
  punchInBonus: 70000,
  insDays: 8,
  insLump: 60000,
  insPerDay: 0,
  insRate: 8.82,
  color: '#5F7D66',
});

export const makeDefaultSettings = (): Settings => ({
  theme: 'system',
  colors: { ...DEFAULT_COLORS },
  monthlyWorkGoal: 15,
  savingsMonthlyGoal: 500000,
  cashBase: 0,
  cashSet: false,
  defaultTemplateId: DEFAULT_TEMPLATE_ID,
  hiddenCal: [],
  cycleLength: 28,
  onboarded: false,
});

export const SHIFT_STATUS_LABEL = { planned: '예정', confirmed: '확정', done: '완료', canceled: '취소' } as const;
