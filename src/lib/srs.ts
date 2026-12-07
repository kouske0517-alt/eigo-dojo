/** 間隔反復（SM-2 簡易版）。interval は日数、due は epoch ms。 */
export type Grade = 0 | 1 | 2 | 3; // もう一回 / 難しい / OK / 簡単

export interface Card {
  ease: number;
  interval: number;
  due: number;
  reps: number;
  lapses: number;
  last: number;
}

const DAY = 86400000;
const MIN_EASE = 1.3;

export function newCard(): Card {
  return { ease: 2.5, interval: 0, due: 0, reps: 0, lapses: 0, last: 0 };
}

export function review(card: Card | undefined, grade: Grade, now: Date): Card {
  const c = card ?? newCard();
  const t = now.getTime();
  if (grade === 0) {
    return {
      ease: Math.max(MIN_EASE, round2(c.ease - 0.2)),
      interval: 0,
      due: t + 10 * 60000,
      reps: 0,
      lapses: c.lapses + 1,
      last: t,
    };
  }
  const ease = Math.max(MIN_EASE, round2(c.ease + (grade === 1 ? -0.15 : grade === 3 ? 0.15 : 0)));
  let interval: number;
  if (c.reps === 0) interval = grade === 3 ? 3 : 1;
  else if (c.reps === 1) interval = grade === 1 ? 2 : grade === 3 ? 5 : 3;
  else {
    const base = Math.max(1, c.interval);
    interval =
      grade === 1 ? Math.max(base + 1, Math.round(base * 1.2))
      : grade === 3 ? Math.round(base * c.ease * 1.3)
      : Math.round(base * c.ease);
  }
  return { ease, interval, due: t + interval * DAY, reps: c.reps + 1, lapses: c.lapses, last: t };
}

export function isDue(card: Card | undefined, now: Date): boolean {
  return !card || card.due <= now.getTime();
}

/** 学習済みと見なす（間隔が7日以上） */
export function isLearned(card: Card | undefined): boolean {
  return !!card && card.interval >= 7;
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
