/**
 * IndexedDB 저장소 어댑터.
 * 모든 데이터는 이 기기에만 저장됩니다. 향후 Supabase 동기화 시
 * 이 모듈과 동일한 인터페이스(load/put/remove/replaceAll)를 구현하는 원격 어댑터를 추가하면 됩니다.
 * 각 레코드는 id + updatedAt을 갖고 있어 last-write-wins 병합이 가능합니다.
 */
import { openDB, type IDBPDatabase } from 'idb';
import type { DataSnapshot } from './types';

export const COLLECTIONS = ['events', 'shifts', 'templates', 'transactions', 'recurring', 'goals', 'conditions'] as const;
export type Collection = (typeof COLLECTIONS)[number];

const DB_NAME = 'life-balance';
const DB_VERSION = 1;

let dbp: Promise<IDBPDatabase> | null = null;
const db = () => {
  if (!dbp) {
    dbp = openDB(DB_NAME, DB_VERSION, {
      upgrade(d) {
        for (const c of COLLECTIONS) {
          if (!d.objectStoreNames.contains(c)) d.createObjectStore(c, { keyPath: c === 'conditions' ? 'date' : 'id' });
        }
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
      },
    });
  }
  return dbp;
};

export async function loadAll(): Promise<Partial<DataSnapshot>> {
  const d = await db();
  const out: Record<string, unknown> = {};
  for (const c of COLLECTIONS) out[c] = await d.getAll(c);
  out.settings = await d.get('meta', 'settings');
  return out as Partial<DataSnapshot>;
}

export async function putItems(c: Collection, items: object[]) {
  if (!items.length) return;
  const d = await db();
  const tx = d.transaction(c, 'readwrite');
  for (const it of items) tx.store.put(it);
  await tx.done;
}

export async function removeItems(c: Collection, keys: string[]) {
  if (!keys.length) return;
  const d = await db();
  const tx = d.transaction(c, 'readwrite');
  for (const k of keys) tx.store.delete(k);
  await tx.done;
}

export async function putSettings(s: object) {
  const d = await db();
  await d.put('meta', s, 'settings');
}

export async function replaceAll(snap: DataSnapshot) {
  const d = await db();
  const tx = d.transaction([...COLLECTIONS, 'meta'], 'readwrite');
  for (const c of COLLECTIONS) {
    const st = tx.objectStore(c);
    await st.clear();
    for (const it of snap[c] as object[]) await st.put(it);
  }
  await tx.objectStore('meta').put(snap.settings, 'settings');
  await tx.done;
}
