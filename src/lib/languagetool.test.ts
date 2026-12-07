import { describe, it, expect, vi } from 'vitest';
import { createGrammarChecker, MIN_INTERVAL_MS } from './languagetool';

const okRes = (matches: unknown[]) => ({ ok: true, status: 200, json: async () => ({ matches }) }) as Response;

describe('LanguageTool', () => {
  it('結果を日本語の種類つきで返す', async () => {
    const fetchFn = vi.fn(async () => okRes([{ message: 'Possible spelling mistake', offset: 2, length: 4, replacements: [{ value: 'have' }], rule: { issueType: 'misspelling', category: { id: 'TYPOS' } } }]));
    const check = createGrammarChecker(fetchFn as unknown as typeof fetch, () => 0);
    const r = await check('I hav a pen.');
    expect(r).toEqual([{ offset: 2, length: 4, wrong: 'hav ', message: 'Possible spelling mistake', suggestions: ['have'], kind: 'スペル' }].map((x) => ({ ...x, wrong: 'hav ' })));
    const body = (fetchFn.mock.calls[0] as unknown[])[1] as RequestInit;
    expect(String(body.body)).toContain('language=en-US');
  });
  it('3.5秒以内の連続送信は送らずに待ち時間を伝える', async () => {
    let t = 0;
    const fetchFn = vi.fn(async () => okRes([]));
    const check = createGrammarChecker(fetchFn as unknown as typeof fetch, () => t);
    await check('Hello.');
    t = 1000;
    await expect(check('Hello again.')).rejects.toThrow(/秒/);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    t = MIN_INTERVAL_MS + 1;
    await check('Hello again.');
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });
  it('429 は日本語メッセージ', async () => {
    const check = createGrammarChecker((async () => ({ ok: false, status: 429 })) as unknown as typeof fetch, () => 0);
    await expect(check('Hi.')).rejects.toThrow(/混み合って/);
  });
  it('通信エラーは日本語メッセージ', async () => {
    const check = createGrammarChecker((async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch, () => 0);
    await expect(check('Hi.')).rejects.toThrow(/インターネット/);
  });
  it('空文字・長すぎる文は送らない', async () => {
    const fetchFn = vi.fn();
    const check = createGrammarChecker(fetchFn as unknown as typeof fetch, () => 0);
    await expect(check('  ')).rejects.toThrow(/英文を入力/);
    await expect(check('a'.repeat(2001))).rejects.toThrow(/長すぎ/);
    expect(fetchFn).not.toHaveBeenCalled();
  });
});
