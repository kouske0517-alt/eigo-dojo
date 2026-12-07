import { describe, it, expect } from 'vitest';
import { matchWords, normalize } from './match';

describe('matchWords', () => {
  it('完全一致は 100%', () => {
    expect(matchWords('Nice to meet you.', 'nice to meet you').rate).toBe(100);
  });
  it('抜けた語を返す', () => {
    const r = matchWords('I would like a cup of coffee.', 'I like a cup coffee');
    expect(r.missed).toEqual(['would', 'of']);
    expect(r.rate).toBe(71);
  });
  it('短縮形と数字をそろえる', () => {
    expect(matchWords("I'm fine.", 'I am fine').rate).toBe(100);
    expect(normalize("Don't")).toEqual(['do', 'not']);
  });
  it('空の発話は 0%', () => {
    const r = matchWords('Hello.', '');
    expect(r.rate).toBe(0);
    expect(r.missed).toEqual(['hello']);
  });
  it('各語の一致フラグを返す', () => {
    expect(matchWords('See you later', 'see you').words).toEqual([
      { text: 'See', ok: true }, { text: 'you', ok: true }, { text: 'later', ok: false },
    ]);
  });
});
