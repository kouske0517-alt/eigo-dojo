/** 海外動画：YouTube URL の解析と、ユーザーが貼った字幕テキストの分割。動画・字幕は同梱しない。 */
import { lsGet, lsSet } from './storage';

export interface Sentence { text: string; start?: number }
export interface Video {
  id: string; ytId: string; title: string; transcript: string; sentences: Sentence[]; views: number; createdAt: number;
}

export function parseYouTubeId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  let u: URL;
  try { u = new URL(s); } catch { return null; }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  if (host === 'youtu.be') return valid(u.pathname.slice(1, 12));
  if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return null;
  const v = u.searchParams.get('v');
  if (v) return valid(v);
  const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]{11})/);
  return m ? m[1] : null;
}
const valid = (id: string) => (/^[\w-]{11}$/.test(id) ? id : null);

const TIME_LINE = /^(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d+))?$/;
const SRT_LINE = /^(\d{2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->/;

function toSec(h: string | undefined, m: string, s: string, frac?: string) {
  return (Number(h ?? 0) * 3600) + Number(m) * 60 + Number(s) + (frac ? Number('0.' + frac) : 0);
}

/** 字幕テキストを1文ずつに。時刻（YouTube の文字起こし／SRT）があれば開始時刻を付ける。 */
export function splitTranscript(raw: string): Sentence[] {
  // 1) 時刻つきの断片に分ける
  const frags: { text: string; start?: number }[] = [];
  let cur: number | undefined;
  for (let line of raw.replace(/\r/g, '').split('\n')) {
    line = line.trim();
    if (!line || /^\d+$/.test(line)) continue;
    const srt = line.match(SRT_LINE);
    if (srt) { cur = toSec(srt[1], srt[2], srt[3], srt[4]); continue; }
    const tm = line.match(TIME_LINE);
    if (tm) { cur = toSec(tm[1], tm[2], tm[3], tm[4]); continue; }
    const inline = line.match(/^((?:\d+:)?\d{1,2}:\d{2})\s+(.*)$/);
    if (inline) {
      const t = inline[1].match(TIME_LINE)!;
      cur = toSec(t[1], t[2], t[3]);
      line = inline[2];
    }
    line = line.replace(/\[[^\]]*\]|\([^)]*(music|applause|laughter)[^)]*\)/gi, '').replace(/\s+/g, ' ').trim();
    if (line) { frags.push({ text: line, start: cur }); cur = undefined; }
  }
  // 2) 文末記号で1文にまとめる（文の開始時刻は最初の断片の時刻）
  const out: Sentence[] = [];
  let buf = '';
  let bufStart: number | undefined;
  const flush = () => {
    const t = buf.trim();
    if (t) out.push(bufStart != null ? { text: t, start: bufStart } : { text: t });
    buf = ''; bufStart = undefined;
  };
  for (const f of frags) {
    const pieces = f.text.split(/(?<=[.!?])\s+/);
    pieces.forEach((piece) => {
      if (!buf && f.start != null) bufStart = f.start; // 行の途中から始まる文は、その行の時刻で近似
      buf += (buf ? ' ' : '') + piece;
      if (/[.!?]["')]?$/.test(piece)) flush();
    });
  }
  flush();
  // 3) 句読点のない長い文（自動字幕）は12語ずつ
  return out.flatMap((s) => {
    const w = s.text.split(' ');
    if (w.length <= 20) return [s];
    const res: Sentence[] = [];
    for (let i = 0; i < w.length; i += 12) res.push(i === 0 && s.start != null ? { text: w.slice(i, i + 12).join(' '), start: s.start } : { text: w.slice(i, i + 12).join(' ') });
    return res;
  });
}

export const loadVideos = () => lsGet<Video[]>('videos', []);
export const saveVideos = (v: Video[]) => lsSet('videos', v);
