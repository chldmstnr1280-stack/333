/** 날짜 문자열 'YYYY-MM-DD' (Asia/Seoul 기준) */
export type DateStr = string;
/** 월 문자열 'YYYY-MM' */
export type MonthStr = string;

export interface Base {
  id: string;
  updatedAt: number;
}

/** 캘린더 표시 카테고리 (사용자가 색상 변경 가능) */
export type CalKey =
  | 'work'
  | 'business'
  | 'education'
  | 'personal'
  | 'medical'
  | 'travel'
  | 'rest'
  | 'income'
  | 'expense'
  | 'condition'
  | 'period';

export type EventCategory = Exclude<CalKey, 'income' | 'expense' | 'condition' | 'period' | 'work'> | 'work';

export interface CalEvent extends Base {
  date: DateStr;
  title: string;
  category: EventCategory;
  allDay: boolean;
  start?: string; // HH:mm
  end?: string; // HH:mm
  memo?: string;
  important?: boolean;
  repeatGroupId?: string;
}

export type ShiftStatus = 'planned' | 'confirmed' | 'done' | 'canceled';

export interface WorkTemplate extends Base {
  name: string;
  start: string; // HH:mm
  end: string; // HH:mm (다음날일 수 있음)
  breakMinutes: number;
  baseDaily: number;
  overtimeMinutes: number; // 기본 연장근무 시간(분)
  overtimePay: number; // 기본 연장근무 시간 기준 연장수당
  overtimeDefault: boolean; // 새 근무 등록 시 연장근무 기본 선택 여부
  holidayBonus: number; // 공휴일 추가수당
  transport: number; // 교통비(1회)
  meal: number; // 식비(1회)
  deductionRate: number; // 보험료·세금 공제율 (%)
  weeklyHolidayPay: number; // 주휴수당 예상액
  weeklyMinDays: number; // 주휴 인정 최소 근무일(월~일)
  punchInDays: number; // 펀치인 기준 월 근무일
  punchInBonus: number; // 펀치인 예상액
  insDays: number; // 월 N번째 근무일에 보험료(국민연금·건강보험 등) 일괄 공제
  insLump: number; // N번째 근무일 일괄 공제액
  insPerDay: number; // N번째 이후 근무일마다 정액 공제
  insRate: number; // N번째 이후 근무일마다 일급 대비 공제율(%) — 국민연금+건강+장기요양
  color?: string;
}

export interface Shift extends Base {
  date: DateStr; // 근무 시작일
  templateId: string;
  status: ShiftStatus;
  overtime: boolean;
  overtimeMinutes?: number; // 미지정 시 템플릿 값
  holiday: boolean;
  incentive: number;
  transport?: number; // 미지정 시 템플릿 값
  meal?: number;
  extraDeduction: number; // 추가 공제(원)
  memo?: string;
}

export type TxType = 'income' | 'expense' | 'transfer';
export type TxStatus = 'planned' | 'actual';
export type Scope = 'personal' | 'business';

export interface Transaction extends Base {
  date: DateStr;
  type: TxType;
  status: TxStatus;
  amount: number;
  category: string; // 수입/지출 카테고리 key, 이체는 'transfer'
  title?: string;
  memo?: string;
  scope: Scope;
  recurringId?: string;
  /** 정산한 예상 근무수입 키 목록 (shift:<id>, weekly:<monday>:<templateId>, punch:<YYYY-MM>:<templateId>) */
  settles?: string[];
  /** 이체: 저축 목표 */
  goalId?: string;
  /** 이체 방향: in = 저축(현금→목표), out = 인출(목표→현금) */
  direction?: 'in' | 'out';
}

export interface RecurringRule extends Base {
  title: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  day: number; // 1~31 (말일 초과 시 말일)
  scope: Scope;
  active: boolean;
  startMonth: MonthStr;
  generated: MonthStr[];
}

export interface SavingsGoal extends Base {
  name: string;
  target: number;
  initial: number; // 시작 금액
  dueDate?: DateStr;
  color?: string;
  archived?: boolean;
  order: number;
}

export interface ConditionLog {
  date: DateStr; // key
  updatedAt: number;
  overall?: number;
  energy?: number;
  mood?: number;
  stress?: number;
  sleepHours?: number;
  sleepQuality?: number;
  weight?: number;
  meals?: number; // 0~3끼
  protein?: boolean;
  exercise?: boolean;
  pain?: string[];
  period?: boolean;
  pms?: string[];
  memo?: string;
}

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  colors: Record<CalKey, string>;
  monthlyWorkGoal: number;
  savingsMonthlyGoal: number;
  cashBase: number; // 보유현금 = cashBase + 누적 실제 현금흐름
  cashSet: boolean;
  defaultTemplateId?: string;
  hiddenCal: CalKey[];
  cycleLength: number; // 기본 생리주기(일)
  onboarded: boolean;
}

export interface DataSnapshot {
  version: number;
  exportedAt: string;
  events: CalEvent[];
  shifts: Shift[];
  templates: WorkTemplate[];
  transactions: Transaction[];
  recurring: RecurringRule[];
  goals: SavingsGoal[];
  conditions: ConditionLog[];
  settings: Settings;
}
