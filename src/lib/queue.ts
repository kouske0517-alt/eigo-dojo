import type { Level, Word } from '../data';
import { isDue, type Card } from './srs';

const NEW_PER_SESSION: Record<Level, number> = { 0: 5, 1: 7, 2: 10 };
const START_RANK: Record<Level, number> = { 0: 1, 1: 61, 2: 121 };

export interface QueueItem { word: Word; isNew: boolean }

/** 復習（期限切れ）→ 新出語（頻度順）。レベルが高い人は基本語を後回しにする。 */
export function pickWords(
  words: Word[], cards: Record<string, Card>, level: Level, now: Date, limit: number,
  newCount: number = NEW_PER_SESSION[level], prefix = 'word:',
): QueueItem[] {
  const due = words
    .filter((w) => cards[prefix + w.id] && isDue(cards[prefix + w.id], now))
    .sort((a, b) => cards[prefix + a.id].due - cards[prefix + b.id].due)
    .map((word) => ({ word, isNew: false }));
  const fresh = words.filter((w) => !cards[prefix + w.id]);
  const start = START_RANK[level];
  // rank 0 以下＝自分で追加した語を最優先
  const ordered = [
    ...fresh.filter((w) => w.rank <= 0),
    ...fresh.filter((w) => w.rank >= start),
    ...fresh.filter((w) => w.rank > 0 && w.rank < start),
  ];
  const newOnes = ordered.slice(0, newCount).map((word) => ({ word, isNew: true }));
  return [...due, ...newOnes].slice(0, limit);
}

export type QType = 'audio' | 'en2ja' | 'ja2en' | 'cloze';

export function questionType(card: Card | undefined, level: Level, seed: number): QType {
  const reps = card?.reps ?? 0;
  const easy: QType[] = ['audio', 'en2ja'];
  if (reps < 2 || (level === 0 && reps < 3)) return easy[seed % 2];
  const all: QType[] = ['audio', 'en2ja', 'ja2en', 'cloze'];
  return all[seed % 4];
}

/** 正答率でレベルを自動調整（理解できる素材を保つ） */
export function adaptLevel(level: Level, correct: number, total: number): Level {
  if (total < 10) return level;
  const rate = correct / total;
  if (rate >= 0.85 && level < 2) return (level + 1) as Level;
  if (rate < 0.6 && level > 0) return (level - 1) as Level;
  return level;
}

export function shuffle<T>(arr: T[], rnd = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
