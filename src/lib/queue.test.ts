import { describe, it, expect } from 'vitest';
import { pickWords, questionType, adaptLevel } from './queue';
import { review } from './srs';
import type { Word } from '../data';

const now = new Date('2026-12-07T09:00:00');
const words: Word[] = Array.from({ length: 200 }, (_, i) => ({
  id: 'w' + i, word: 'x' + i, pos: '名詞', meaning: 'm', chunk: 'c', chunkJa: 'c', rank: i + 1, level: 0,
}));

describe('pickWords', () => {
  it('期限が来た復習を先に、そのあと新しい語を頻度順で', () => {
    const past = new Date(now.getTime() - 3 * 86400000);
    const cards = { 'word:w50': review(undefined, 2, past) };
    const q = pickWords(words, cards, 0, now, 6);
    expect(q[0]).toEqual({ word: words[50], isNew: false });
    expect(q.slice(1).map((x) => x.word.id)).toEqual(['w0', 'w1', 'w2', 'w3', 'w4']);
  });
  it('入門は1回の新出語を5語まで', () => {
    expect(pickWords(words, {}, 0, now, 20).filter((x) => x.isNew)).toHaveLength(5);
  });
  it('初中級は低頻度の基本語を飛ばして始める', () => {
    expect(pickWords(words, {}, 2, now, 3)[0].word.rank).toBe(121);
  });
  it('期限前のカードは出さない', () => {
    const cards = { 'word:w0': review(undefined, 2, now) };
    expect(pickWords(words, cards, 0, now, 3).map((x) => x.word.id)).not.toContain('w0');
  });
});

describe('questionType', () => {
  it('初めのうちは音声か英→日だけ', () => {
    for (let s = 0; s < 10; s++) expect(['audio', 'en2ja']).toContain(questionType(undefined, 0, s));
  });
  it('慣れたら日→英や穴埋めも出る', () => {
    const c = review(review(review(undefined, 2, now), 2, now), 2, now);
    const types = new Set(Array.from({ length: 12 }, (_, s) => questionType(c, 1, s)));
    expect(types.has('ja2en') || types.has('cloze')).toBe(true);
  });
});

describe('adaptLevel', () => {
  it('85%以上で上げ、60%未満で下げる（10問以上で判断）', () => {
    expect(adaptLevel(0, 9, 10)).toBe(1);
    expect(adaptLevel(1, 5, 10)).toBe(0);
    expect(adaptLevel(1, 7, 10)).toBe(1);
    expect(adaptLevel(2, 10, 10)).toBe(2);
    expect(adaptLevel(0, 2, 3)).toBe(0);
  });
});
