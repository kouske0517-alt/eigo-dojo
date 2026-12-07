/**
 * 端末内保存。localStorage（小さい設定）と IndexedDB（記録・録音）。
 * どちらも使えない環境（プライベートブラウズ等）ではメモリで動き続ける。
 */
import { get, set, del, keys } from 'idb-keyval';

const memory = new Map<string, unknown>();
let storageWarning = '';

export function getStorageWarning() {
  return storageWarning;
}

export function lsGet<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v == null ? fallback : (JSON.parse(v) as T);
  } catch {
    return (memory.get('ls:' + key) as T) ?? fallback;
  }
}

export function lsSet(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    storageWarning = 'この端末では保存ができません（プライベートモード等）。アプリを閉じると記録が消えます。';
    memory.set('ls:' + key, value);
  }
}

export async function dbGet<T>(key: string, fallback: T): Promise<T> {
  try {
    const v = await get(key);
    return v === undefined ? fallback : (v as T);
  } catch {
    return (memory.get(key) as T) ?? fallback;
  }
}

export async function dbSet(key: string, value: unknown) {
  try {
    await set(key, value);
  } catch {
    storageWarning = '記録の保存に失敗しました。空き容量やブラウザ設定を確認してください。';
    memory.set(key, value);
  }
}

export async function dbDel(key: string) {
  try {
    await del(key);
  } catch {
    memory.delete(key);
  }
}

export async function dbKeys(): Promise<string[]> {
  try {
    return (await keys()).map(String);
  } catch {
    return [...memory.keys()];
  }
}
