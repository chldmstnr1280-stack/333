import { useSyncExternalStore } from 'react';
import type { Cat, Unit } from './values';

export interface Profile {
  onboarded: boolean;
  priorities: Cat[]; // 중요한 순서 (최대 3)
  lacking: Cat[];
  life: string[];
  lifeNote: string;
  reduce: string[];
  keep: string[];
  notify: boolean;
  notifyTime: string;
}

export interface ValueRecord {
  id: string;
  date: string;
  cats: Cat[];
  text: string;
  unit: Unit;
  value?: number; // 금액(원) 또는 시간(분)
  createdAt: number;
}

export type Answer = 'good' | 'mid' | 'care';
export interface Choice {
  id: string;
  createdAt: number;
  title: string;
  cost: number;
  monthly: number; // 매월 드는 비용
  values: Cat[];
  responsibilities: string;
  goalImpact: 'none' | 'little' | 'much';
  answers: Record<string, Answer>;
  alternative: string;
  decision?: 'do' | 'hold' | 'skip';
}

export interface State {
  profile: Profile;
  records: ValueRecord[];
  choices: Choice[];
}

const KEY = 'compounding-magic:v1';
const empty = (): State => ({
  profile: { onboarded: false, priorities: [], lacking: [], life: [], lifeNote: '', reduce: [], keep: [], notify: false, notifyTime: '21:00' },
  records: [],
  choices: [],
});

/**
 * 저장소 어댑터: 기본은 브라우저 localStorage.
 * 토스 미니앱(앱인토스) 배포 시 이 두 함수를 SDK의 Storage로 교체하면 된다.
 */
const storage = {
  load(): State | null {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as State) : null;
    } catch {
      return null;
    }
  },
  save(s: State) {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* 저장 불가 환경 */
    }
  },
};

const loaded = storage.load();
let state: State = loaded ? { ...empty(), ...loaded, profile: { ...empty().profile, ...loaded.profile } } : empty();
const ls = new Set<() => void>();
const set = (s: State) => { state = s; storage.save(s); ls.forEach((l) => l()); };

export const getState = () => state;
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((l) => { ls.add(l); return () => ls.delete(l); }, () => sel(state));
}

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const actions = {
  setProfile: (p: Partial<Profile>) => set({ ...state, profile: { ...state.profile, ...p } }),
  addRecord: (r: Omit<ValueRecord, 'id' | 'createdAt'>) => {
    const rec = { ...r, id: uid(), createdAt: Date.now() };
    set({ ...state, records: [...state.records, rec] });
    return rec;
  },
  updateRecord: (r: ValueRecord) => set({ ...state, records: state.records.map((x) => (x.id === r.id ? r : x)) }),
  removeRecord: (id: string) => set({ ...state, records: state.records.filter((x) => x.id !== id) }),
  saveChoice: (c: Choice) => set({ ...state, choices: state.choices.some((x) => x.id === c.id) ? state.choices.map((x) => (x.id === c.id ? c : x)) : [c, ...state.choices] }),
  removeChoice: (id: string) => set({ ...state, choices: state.choices.filter((x) => x.id !== id) }),
  replaceAll: (s: State) => set({ ...empty(), ...s, profile: { ...empty().profile, ...s.profile } }),
  reset: () => set(empty()),
};
