import { describe, it, expect } from 'vitest';
import { WORDS, PHRASES, PATTERNS, LISTENING, SOUND_LESSONS } from './index';

const unique = (ids: string[]) => new Set(ids).size === ids.length;

describe('教材データ', () => {
  it('件数', () => {
    expect(WORDS).toHaveLength(300);
    expect(PHRASES).toHaveLength(150);
    expect(PATTERNS).toHaveLength(30);
    expect(LISTENING).toHaveLength(40);
    expect(SOUND_LESSONS).toHaveLength(10);
  });
  it('id は重複しない', () => {
    for (const list of [WORDS, PHRASES, PATTERNS, LISTENING, SOUND_LESSONS])
      expect(unique(list.map((x) => x.id))).toBe(true);
  });
  it('単語は頻度順で、全てにチャンク例文がある', () => {
    WORDS.forEach((w, i) => {
      expect(w.rank).toBe(i + 1);
      expect(w.chunk.length).toBeGreaterThan(0);
      expect(w.chunkJa.length).toBeGreaterThan(0);
    });
  });
  it('定型文は全シーンにあり、仕事が最多', () => {
    const count = (s: string) => PHRASES.filter((p) => p.scene === s).length;
    for (const s of ['greeting', 'daily', 'work', 'travel', 'smalltalk']) expect(count(s)).toBeGreaterThan(10);
    expect(count('work')).toBeGreaterThanOrEqual(40);
  });
  it('入れ替えドリルの語は文中に含まれる', () => {
    for (const p of PHRASES.filter((p) => p.slot)) {
      expect(p.en).toContain(p.slot!.en);
      expect(p.ja).toContain(p.slot!.ja);
    }
  });
  it('各レベルの耳トレ素材がある', () => {
    for (const lv of [0, 1, 2]) expect(LISTENING.filter((l) => l.level === lv).length).toBeGreaterThanOrEqual(10);
  });
});

import { IDIOMS, GRAMMAR } from './index';
describe('熟語・文法データ', () => {
  it('件数と id', () => {
    expect(IDIOMS.length).toBeGreaterThanOrEqual(100);
    expect(GRAMMAR.length).toBeGreaterThanOrEqual(100);
    expect(unique(IDIOMS.map((x) => x.id))).toBe(true);
    expect(unique(GRAMMAR.map((x) => x.id))).toBe(true);
    expect(unique(IDIOMS.map((x) => x.en))).toBe(true);
  });
  it('文法問題は空欄1つ・選択肢4つ・重複なし・各レベルに20問以上', () => {
    for (const g of GRAMMAR) {
      expect(g.q.split('___')).toHaveLength(2);
      expect(new Set(g.choices).size).toBe(4);
      expect(g.explain.length).toBeGreaterThan(5);
    }
    for (const lv of [0, 1, 2]) expect(GRAMMAR.filter((g) => g.level === lv).length).toBeGreaterThanOrEqual(20);
  });
  it('熟語は全て例文と訳がある', () => {
    for (const i of IDIOMS) expect(i.example && i.exampleJa && i.ja).toBeTruthy();
  });
});
