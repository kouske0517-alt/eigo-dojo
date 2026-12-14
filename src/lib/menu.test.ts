import { describe, it, expect } from 'vitest';
import { buildMenu } from './menu';

describe('buildMenu', () => {
  it('30分', () => {
    expect(buildMenu(30, false).map((b) => [b.mode, b.minutes])).toEqual([
      ['vocab', 10], ['phrase', 10], ['listen', 10],
    ]);
  });
  it('60分（動画あり）', () => {
    expect(buildMenu(60, true).map((b) => b.mode)).toEqual(['vocab', 'phrase', 'listen', 'pattern', 'video']);
  });
  it('動画がなければ動画ブロックは耳トレで代替', () => {
    const m = buildMenu(60, false);
    expect(m[4].mode).toBe('listen');
    expect(m[4].minutes).toBe(15);
  });
  it('90分は合計90分で精聴と英作文を含む', () => {
    const m = buildMenu(90, true);
    expect(m.reduce((s, b) => s + b.minutes, 0)).toBe(90);
    expect(m.map((b) => b.mode)).toContain('writing');
    expect(m.map((b) => b.mode)).toContain('shadow');
  });
  it('5分だけ', () => {
    expect(buildMenu(5, false)).toEqual([expect.objectContaining({ mode: 'vocab', minutes: 5 })]);
  });
});

describe('音なしモード', () => {
  it.each([30, 60, 90] as const)('%i分：耳・動画ブロックがなく、合計時間は同じ', (c) => {
    const m = buildMenu(c, true, true);
    expect(m.some((x) => ['listen', 'video', 'shadow'].includes(x.mode))).toBe(false);
    expect(m.map((x) => x.mode)).toContain('quiz');
    expect(m.reduce((s, x) => s + x.minutes, 0)).toBe(buildMenu(c, true).reduce((s, x) => s + x.minutes, 0));
  });
});
