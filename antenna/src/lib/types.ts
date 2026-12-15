import type { Side } from './body';
import type { SensationId } from './sensations';

/** 한 번의 붓질. 좌표는 0~1 정규화(x/200, y/450), size는 /200 정규화 */
export interface Stroke {
  id: string;
  side: Side;
  tool: 'brush' | 'eraser';
  sensation: SensationId | null;
  size: number;
  /** 사용자가 정한 감각 강도(1~10). 덧칠 횟수와는 무관 */
  intensity: number;
  points: number[];
  createdAt: number;
}

export interface BodyMapRecord {
  id: string;
  createdAt: number;
  date: string; // Asia/Seoul YYYY-MM-DD
  templateVersion: number;
  kind: 'record' | 'after';
  strokes: Stroke[];
  /** 감각별 강도(사용자 입력) */
  intensities: Partial<Record<SensationId, number>>;
  /** 전반적인 주관적 불편감 0~10 (선택) */
  overall: number | null;
  emotions: string[];
  contexts: string[];
  note: string;
  sessionId?: string;
}

export interface CareSession {
  id: string;
  createdAt: number;
  date: string;
  beforeId: string | null;
  afterId: string | null;
  activity: string;
  durationSec: number;
  elapsedSec: number;
  intensityBefore: number | null;
  intensityAfter: number | null;
  /** before - after (양수 = 불편감이 낮아짐) */
  recoveryDelta: number | null;
  completed: boolean;
}

export function uid() {
  try {
    if (crypto && 'randomUUID' in crypto) return crypto.randomUUID();
  } catch { /* ignore */ }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export function usedSensations(strokes: Stroke[]): SensationId[] {
  const set = new Set<SensationId>();
  for (const s of strokes) if (s.tool === 'brush' && s.sensation) set.add(s.sensation);
  return [...set];
}
