import { openDB, type IDBPDatabase } from 'idb';
import { useSyncExternalStore } from 'react';
import type { BodyMapRecord, CareSession } from './types';

export interface Meta {
  onboarded: boolean;
  showMarks: boolean;
}

export interface State {
  ready: boolean;
  persistent: boolean;
  records: BodyMapRecord[];
  sessions: CareSession[];
  meta: Meta;
}

let state: State = {
  ready: false,
  persistent: true,
  records: [],
  sessions: [],
  meta: { onboarded: false, showMarks: false },
};
const listeners = new Set<() => void>();
function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
export function getState() {
  return state;
}
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => sel(state),
  );
}

let dbp: Promise<IDBPDatabase> | null = null;
function db() {
  if (!dbp) {
    dbp = openDB('my-sensitive-antenna', 1, {
      upgrade(d) {
        d.createObjectStore('records', { keyPath: 'id' });
        d.createObjectStore('sessions', { keyPath: 'id' });
        d.createObjectStore('meta');
      },
    });
  }
  return dbp;
}

async function safe(fn: (d: IDBPDatabase) => Promise<unknown>) {
  if (!state.persistent) return;
  try {
    await fn(await db());
  } catch (e) {
    console.warn('저장소 오류', e);
    set({ persistent: false });
  }
}

const byTime = <T extends { createdAt: number }>(a: T, b: T) => a.createdAt - b.createdAt;

export async function loadStore() {
  try {
    const d = await db();
    const [records, sessions, meta] = await Promise.all([
      d.getAll('records') as Promise<BodyMapRecord[]>,
      d.getAll('sessions') as Promise<CareSession[]>,
      d.get('meta', 'meta') as Promise<Meta | undefined>,
    ]);
    set({
      ready: true,
      records: records.sort(byTime),
      sessions: sessions.sort(byTime),
      meta: { ...state.meta, ...(meta ?? {}) },
    });
  } catch (e) {
    console.warn('IndexedDB를 사용할 수 없어 이 화면에서만 기록이 유지돼요.', e);
    set({ ready: true, persistent: false });
  }
}

export async function setMeta(patch: Partial<Meta>) {
  const meta = { ...state.meta, ...patch };
  set({ meta });
  await safe((d) => d.put('meta', meta, 'meta'));
}

export async function saveRecord(r: BodyMapRecord) {
  const records = state.records.filter((x) => x.id !== r.id).concat(r).sort(byTime);
  set({ records });
  await safe((d) => d.put('records', r));
}

export async function saveSession(s: CareSession) {
  const sessions = state.sessions.filter((x) => x.id !== s.id).concat(s).sort(byTime);
  set({ sessions });
  await safe((d) => d.put('sessions', s));
}

/** 기록 삭제. 이 기록을 시작점으로 한 돌봄 세션과 그 '돌봄 후' 지도도 함께 지운다. */
export async function deleteRecord(id: string) {
  const delRecords = new Set([id]);
  const delSessions = new Set<string>();
  const changed: CareSession[] = [];
  for (const s of state.sessions) {
    if (s.beforeId === id) {
      delSessions.add(s.id);
      if (s.afterId) delRecords.add(s.afterId);
    } else if (s.afterId === id) {
      changed.push({ ...s, afterId: null });
    }
  }
  set({
    records: state.records.filter((r) => !delRecords.has(r.id)),
    sessions: state.sessions
      .filter((s) => !delSessions.has(s.id))
      .map((s) => changed.find((c) => c.id === s.id) ?? s),
  });
  await safe(async (d) => {
    const tx = d.transaction(['records', 'sessions'], 'readwrite');
    for (const r of delRecords) await tx.objectStore('records').delete(r);
    for (const s of delSessions) await tx.objectStore('sessions').delete(s);
    for (const c of changed) await tx.objectStore('sessions').put(c);
    await tx.done;
  });
}

export async function deleteSession(id: string) {
  set({ sessions: state.sessions.filter((s) => s.id !== id) });
  await safe((d) => d.delete('sessions', id));
}

export async function deleteAll() {
  set({ records: [], sessions: [] });
  await safe(async (d) => {
    await d.clear('records');
    await d.clear('sessions');
  });
}

export function exportJson() {
  return JSON.stringify(
    {
      app: 'my-sensitive-antenna',
      version: 1,
      exportedAt: new Date().toISOString(),
      records: state.records,
      sessions: state.sessions,
    },
    null,
    1,
  );
}

export async function importJson(text: string) {
  const data = JSON.parse(text);
  if (data?.app !== 'my-sensitive-antenna' || !Array.isArray(data.records) || !Array.isArray(data.sessions)) {
    throw new Error('나의 섬세한 안테나 백업 파일이 아니에요.');
  }
  const records = data.records as BodyMapRecord[];
  const sessions = data.sessions as CareSession[];
  for (const r of records) if (!r.id || !Array.isArray(r.strokes)) throw new Error('기록 형식이 올바르지 않아요.');
  const rmap = new Map(state.records.map((r) => [r.id, r]));
  records.forEach((r) => rmap.set(r.id, r));
  const smap = new Map(state.sessions.map((s) => [s.id, s]));
  sessions.forEach((s) => smap.set(s.id, s));
  set({ records: [...rmap.values()].sort(byTime), sessions: [...smap.values()].sort(byTime) });
  await safe(async (d) => {
    const tx = d.transaction(['records', 'sessions'], 'readwrite');
    for (const r of records) await tx.objectStore('records').put(r);
    for (const s of sessions) await tx.objectStore('sessions').put(s);
    await tx.done;
  });
  return { records: records.length, sessions: sessions.length };
}
