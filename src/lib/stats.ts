import type { StudyLog } from '../store';

const toDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const fmt = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (s: string, n: number) => { const d = toDate(s); d.setUTCDate(d.getUTCDate() + n); return fmt(d); };

export function weekStart(date: string): string {
  const d = toDate(date);
  const dow = (d.getUTCDay() + 6) % 7; // 月=0
  d.setUTCDate(d.getUTCDate() - dow);
  return fmt(d);
}

export interface WeekStat { week: string; minutes: number; words: number; phraseRate: number | null; matchRate: number | null }

export function weeklySeries(logs: StudyLog[], weeks: number, today: string): WeekStat[] {
  const last = weekStart(today);
  const list = Array.from({ length: weeks }, (_, i) => addDays(last, -7 * (weeks - 1 - i)));
  return list.map((week) => {
    const end = addDays(week, 7);
    const ls = logs.filter((l) => l.date >= week && l.date < end);
    const ph = ls.filter((l) => l.mode === 'phrase');
    const pc = ph.reduce((s, l) => s + l.correct, 0), pt = ph.reduce((s, l) => s + l.total, 0);
    const ms = ls.reduce((s, l) => s + l.matchSum, 0), mn = ls.reduce((s, l) => s + l.matchN, 0);
    const words = new Set(ls.flatMap((l) => l.learned.filter((k) => k.startsWith('word:'))));
    return {
      week,
      minutes: Math.round(ls.reduce((s, l) => s + l.seconds, 0) / 60),
      words: words.size,
      phraseRate: pt ? Math.round((pc / pt) * 100) : null,
      matchRate: mn ? Math.round(ms / mn) : null,
    };
  });
}

export function dailyMinutes(logs: StudyLog[], days: number, today: string) {
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - (days - 1));
    return { date, minutes: Math.round(logs.filter((l) => l.date === date).reduce((s, l) => s + l.seconds, 0) / 60) };
  });
}

const WEAK_WORDS = new Set(['to', 'for', 'of', 'and', 'or', 'but', 'a', 'an', 'the', 'at', 'in', 'on', 'can', 'him', 'her', 'them', 'you', 'your', 'is', 'are', 'was', 'have', 'has', 'do', 'does']);

export function soundTip(word: string): string {
  const w = word.toLowerCase();
  if (WEAK_WORDS.has(w)) return '機能語は弱く短く読まれます（例：to→タ、and→ン）。「音の変化：弱く読む語」をおさらい';
  if (/[td]$/.test(w)) return '語尾の t・d は飲み込まれて聞こえにくい音です。「音の変化：消える音」をおさらい';
  if (/[aeiou]t[aeiouy]/.test(w)) return '母音にはさまれた t はラ行っぽく変わります（water→ワーラー）';
  if (/^[aeiou]/.test(w)) return '母音で始まる語は前の語とつながります（check it→チェキッ）。「つながる音」をおさらい';
  return 'ゆっくり（0.6倍）で聞いてから、ふつうの速さで聞き比べましょう';
}

export function weeklyReview(logs: StudyLog[], today: string) {
  const start = weekStart(today);
  const ls = logs.filter((l) => l.date >= start && l.date <= today);
  const seen = new Map<string, number>();
  for (const l of ls) for (const k of l.learned) if (k.startsWith('phrase:') || k.startsWith('word:')) seen.set(k, (seen.get(k) ?? 0) + 1);
  const expressions = [...seen.entries()]
    .sort((a, b) => (a[0].startsWith('phrase:') ? 0 : 1) - (b[0].startsWith('phrase:') ? 0 : 1) || b[1] - a[1])
    .slice(0, 10).map(([key, count]) => ({ key, count }));
  const miss = new Map<string, number>();
  for (const l of ls) for (const w of l.missed) miss.set(w, (miss.get(w) ?? 0) + 1);
  const weak = [...miss.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([word, count]) => ({ word, count, tip: soundTip(word) }));
  return { start, minutes: Math.round(ls.reduce((s, l) => s + l.seconds, 0) / 60), days: new Set(ls.map((l) => l.date)).size, expressions, weak };
}
