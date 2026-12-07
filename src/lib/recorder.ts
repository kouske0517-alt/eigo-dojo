/** 録音（MediaRecorder）。録音データは IndexedDB に日付つきで保存。 */
import { dbGet, dbSet, dbDel } from './storage';

export const hasRecorder =
  typeof window !== 'undefined' && 'MediaRecorder' in window && !!navigator.mediaDevices?.getUserMedia;

export interface RecordingMeta { id: string; itemId: string; date: string; createdAt: number; seconds: number }

export async function startRecording(): Promise<{ stop: () => Promise<{ blob: Blob; seconds: number }> }> {
  if (!hasRecorder) throw new Error('このブラウザは録音に対応していません。');
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    throw new Error('マイクの使用が許可されていません。ブラウザの設定で許可してください。');
  }
  const mime = ['audio/webm', 'audio/mp4', 'audio/ogg'].find((m) => MediaRecorder.isTypeSupported?.(m)) ?? '';
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks: Blob[] = [];
  const started = Date.now();
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.start();
  return {
    stop: () =>
      new Promise((resolve) => {
        rec.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          resolve({ blob: new Blob(chunks, { type: rec.mimeType || 'audio/webm' }), seconds: (Date.now() - started) / 1000 });
        };
        rec.stop();
      }),
  };
}

export async function listRecordings(itemId?: string): Promise<RecordingMeta[]> {
  const all = await dbGet<RecordingMeta[]>('recIndex', []);
  return (itemId ? all.filter((r) => r.itemId === itemId) : all).sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveRecording(itemId: string, blob: Blob, seconds: number, date: string): Promise<RecordingMeta> {
  const meta: RecordingMeta = { id: 'r' + Date.now(), itemId, date, createdAt: Date.now(), seconds };
  await dbSet('rec:' + meta.id, blob);
  const all = await dbGet<RecordingMeta[]>('recIndex', []);
  await dbSet('recIndex', [...all, meta]);
  return meta;
}

export async function loadRecording(id: string): Promise<Blob | null> {
  return dbGet<Blob | null>('rec:' + id, null);
}

export async function deleteRecording(id: string) {
  await dbDel('rec:' + id);
  const all = await dbGet<RecordingMeta[]>('recIndex', []);
  await dbSet('recIndex', all.filter((r) => r.id !== id));
}
