import { useSyncExternalStore } from 'react';
import { COLLECTIONS, loadAll, putItems, putSettings, removeItems, replaceAll, type Collection } from './db';
import { makeDefaultSettings, makeDefaultTemplate } from './defaults';
import type { CalEvent, ConditionLog, DataSnapshot, RecurringRule, SavingsGoal, Settings, Shift, Transaction, WorkTemplate } from './types';
import { uid } from '../lib/id';
import { addMonths, dayOfMonth, thisMonth } from '../lib/date';

export interface State {
  ready: boolean;
  events: CalEvent[];
  shifts: Shift[];
  templates: WorkTemplate[];
  transactions: Transaction[];
  recurring: RecurringRule[];
  goals: SavingsGoal[];
  conditions: ConditionLog[];
  settings: Settings;
}

type ItemOf<C extends Collection> = State[C][number];

let state: State = {
  ready: false,
  events: [],
  shifts: [],
  templates: [],
  transactions: [],
  recurring: [],
  goals: [],
  conditions: [],
  settings: makeDefaultSettings(),
};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  emit();
};

export const getState = () => state;
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => sel(state),
  );
}

const keyOf = (c: Collection, it: { id?: string; date?: string }) => (c === 'conditions' ? it.date! : it.id!);

/** 추가 또는 수정 (id/date 기준 upsert) */
export function upsert<C extends Collection>(c: C, items: ItemOf<C> | ItemOf<C>[]) {
  const arr = (Array.isArray(items) ? items : [items]).map((it) => ({ ...it, updatedAt: Date.now() }));
  const map = new Map((state[c] as ItemOf<C>[]).map((it) => [keyOf(c, it as never), it]));
  for (const it of arr) map.set(keyOf(c, it as never), it as ItemOf<C>);
  set({ [c]: [...map.values()] } as Partial<State>);
  void putItems(c, arr);
}

export function remove(c: Collection, keys: string | string[]) {
  const ks = new Set(Array.isArray(keys) ? keys : [keys]);
  set({ [c]: (state[c] as { id?: string; date?: string }[]).filter((it) => !ks.has(keyOf(c, it))) } as Partial<State>);
  void removeItems(c, [...ks]);
}

export function updateSettings(patch: Partial<Settings>) {
  const s = { ...state.settings, ...patch };
  set({ settings: s });
  void putSettings(s);
}

export function snapshot(): DataSnapshot {
  const { events, shifts, templates, transactions, recurring, goals, conditions, settings } = state;
  return { version: 1, exportedAt: new Date().toISOString(), events, shifts, templates, transactions, recurring, goals, conditions, settings };
}

export async function restore(snap: DataSnapshot) {
  const clean: DataSnapshot = {
    ...snap,
    settings: { ...makeDefaultSettings(), ...snap.settings, colors: { ...makeDefaultSettings().colors, ...(snap.settings?.colors ?? {}) } },
  };
  for (const c of COLLECTIONS) if (!Array.isArray(clean[c])) (clean as unknown as Record<string, unknown[]>)[c] = [];
  if (!clean.templates.length) clean.templates = [makeDefaultTemplate()];
  const def = makeDefaultTemplate();
  clean.templates = clean.templates.map((t) => ({ ...t, insDays: t.insDays ?? def.insDays, insLump: t.insLump ?? def.insLump, insPerDay: t.insPerDay ?? def.insPerDay, insRate: t.insRate ?? def.insRate, deductionRate: t.insRate == null && !t.deductionRate ? 0.9 : t.deductionRate }));
  await replaceAll(clean);
  set({ ...clean, ready: true });
}

export async function resetAll() {
  await restore({
    version: 1,
    exportedAt: '',
    events: [],
    shifts: [],
    templates: [makeDefaultTemplate()],
    transactions: [],
    recurring: [],
    goals: [],
    conditions: [],
    settings: { ...makeDefaultSettings(), onboarded: true },
  });
}

/** 고정 수입·지출 규칙을 해당 월에 예정 거래로 자동 등록 */
export function ensureRecurring(months: string[]) {
  const newTx: Transaction[] = [];
  const updatedRules: RecurringRule[] = [];
  for (const r of state.recurring) {
    if (!r.active) continue;
    const missing = months.filter((m) => m >= r.startMonth && !r.generated.includes(m));
    if (!missing.length) continue;
    for (const m of missing) {
      newTx.push({
        id: uid(),
        updatedAt: Date.now(),
        date: dayOfMonth(m, r.day),
        type: r.type,
        status: 'planned',
        amount: r.amount,
        category: r.category,
        title: r.title,
        scope: r.scope,
        recurringId: r.id,
      });
    }
    updatedRules.push({ ...r, generated: [...r.generated, ...missing] });
  }
  if (newTx.length) upsert('transactions', newTx);
  if (updatedRules.length) upsert('recurring', updatedRules);
}

export async function init() {
  try {
    const data = await loadAll();
    const settings = { ...makeDefaultSettings(), ...(data.settings ?? {}) };
    settings.colors = { ...makeDefaultSettings().colors, ...(data.settings?.colors ?? {}) };
    const def = makeDefaultTemplate();
    const templates = (data.templates?.length ? data.templates : [def]).map((t) => ({ ...t, insDays: t.insDays ?? def.insDays, insLump: t.insLump ?? def.insLump, insPerDay: t.insPerDay ?? def.insPerDay, insRate: t.insRate ?? def.insRate, deductionRate: t.insRate == null && !t.deductionRate ? 0.9 : t.deductionRate }));
    set({
      ready: true,
      events: data.events ?? [],
      shifts: data.shifts ?? [],
      templates,
      transactions: data.transactions ?? [],
      recurring: data.recurring ?? [],
      goals: data.goals ?? [],
      conditions: data.conditions ?? [],
      settings,
    });
    void putItems('templates', templates);
    if (!data.settings) void putSettings(settings);
  } catch (e) {
    console.error(e);
    set({ ready: true, templates: [makeDefaultTemplate()] });
  }
  const m = thisMonth();
  ensureRecurring([m, addMonths(m, 1)]);
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* ignore */
  }
}
