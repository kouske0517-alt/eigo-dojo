import { describe, it, expect } from 'vitest';
import { WORDS, IDIOMS, PHRASES, GRAMMAR } from '../data';
import { blankOut, buildQuiz, checkSpell, comboBonus, distractors, pickItems, scoreStars, seeded, BLANK, type Pools } from './quiz';
import type { Card } from './srs';

const pools: Pools = { words: WORDS, idioms: IDIOMS, phrases: PHRASES, grammar: GRAMMAR };
const card = (due: number, reps = 1): Card => ({ ease: 2.5, interval: 1, due, reps, lapses: 0, last: 0 });

describe('quiz', () => {
  it('blankOut は単語の区切りでだけ空欄にする', () => {
    expect(blankOut('I have a cat.', 'cat')).toBe(`I have a ${BLANK}.`);
    expect(blankOut('Look at this.', 'at')).toBe(`Look ${BLANK} this.`);
    expect(blankOut('That is fine.', 'at')).toBeNull();
    expect(blankOut('Get up early.', 'get up')).toBe(`${BLANK} early.`);
  });

  it('誤答は正解と重複しない', () => {
    const d = distractors('cat', ['cat', 'Cat', 'dog', 'dog', 'bird', 'fish'], 3, seeded(1));
    expect(d).toHaveLength(3);
    expect(new Set(d.map((x) => x.toLowerCase())).size).toBe(3);
    expect(d.map((x) => x.toLowerCase())).not.toContain('cat');
  });

  it.each(['word', 'idiom', 'phrase', 'grammar', 'mix'] as const)('%s：10問、4択の正解位置が正しい', (kind) => {
    for (let seed = 1; seed <= 30; seed++) {
      const qs = buildQuiz(kind, pools, {}, 1, Date.now(), seeded(seed));
      expect(qs).toHaveLength(10);
      expect(new Set(qs.map((q) => q.key)).size).toBe(10);
      for (const q of qs) {
        expect(q.type).toBe('choice'); // カードがないのでつづり問題は出ない
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices[q.answer]).toBeTruthy();
        if (q.prompt.includes(BLANK)) expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.explain).toBeTruthy();
      }
    }
  });

  it('mix は4種類が混ざる', () => {
    const qs = buildQuiz('mix', pools, {}, 2, Date.now(), seeded(7));
    expect(new Set(qs.map((q) => q.kind))).toEqual(new Set(['word', 'idiom', 'phrase', 'grammar']));
  });

  it('文法問題の正解はデータの choices[0]', () => {
    const qs = buildQuiz('grammar', pools, {}, 2, Date.now(), seeded(3));
    for (const q of qs) {
      const g = GRAMMAR.find((x) => 'grammar:' + x.id === q.key)!;
      expect(q.choices[q.answer]).toBe(g.choices[0]);
    }
  });

  it('覚えた単語はつづり問題が出ることがある', () => {
    const now = Date.now();
    const cards = Object.fromEntries(WORDS.map((w) => ['word:' + w.id, card(now - 1000)]));
    let spell = 0;
    for (let s = 1; s <= 10; s++) for (const q of buildQuiz('word', pools, cards, 2, now, seeded(s))) if (q.type === 'spell') {
      spell++;
      expect(q.hint?.startsWith(q.answerText[0])).toBe(true);
    }
    expect(spell).toBeGreaterThan(0);
  });

  it('pickItems は期限切れの復習を優先し、レベルを超えない', () => {
    const now = 1_000_000;
    const due = GRAMMAR.filter((g) => g.level === 0).slice(0, 3);
    const cards: Record<string, Card> = {};
    for (const g of due) cards['grammar:' + g.id] = card(now - 10);
    const picked = pickItems(GRAMMAR, cards, 'grammar:', 0, 10, now, seeded(2));
    expect(picked.slice(0, 3).map((x) => x.id).sort()).toEqual(due.map((x) => x.id).sort());
    expect(picked.every((x) => x.level === 0)).toBe(true);
  });

  it('つづり採点・星・コンボ', () => {
    expect(checkSpell('  Apple ', 'apple')).toBe(true);
    expect(checkSpell('aple', 'apple')).toBe(false);
    expect(scoreStars(10, 10)).toBe(3);
    expect(scoreStars(8, 10)).toBe(2);
    expect(scoreStars(5, 10)).toBe(1);
    expect(scoreStars(4, 10)).toBe(0);
    expect(comboBonus(2)).toBe(0);
    expect(comboBonus(3)).toBe(2);
    expect(comboBonus(20)).toBe(10);
  });
});
