import { describe, it, expect, vi } from 'vitest';
import { geminiGenerate, QuotaError, parseJsonLoose } from './gemini';

const res = (status: number, body: unknown) => ({ ok: status < 300, status, json: async () => body }) as Response;

describe('Gemini', () => {
  it('キーはヘッダーで送り、URLに含めない', async () => {
    const f = vi.fn(async () => res(200, { candidates: [{ content: { parts: [{ text: 'hi' }] } }] }));
    expect(await geminiGenerate('KEY123', 'hello', { fetchFn: f as unknown as typeof fetch })).toBe('hi');
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).not.toContain('KEY123');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('KEY123');
  });
  it('429 は QuotaError（無料枠を使い切った）', async () => {
    const f = async () => res(429, { error: { message: 'quota' } });
    await expect(geminiGenerate('k', 'x', { fetchFn: f as unknown as typeof fetch })).rejects.toBeInstanceOf(QuotaError);
    await expect(geminiGenerate('k', 'x', { fetchFn: f as unknown as typeof fetch })).rejects.toThrow('今日の無料枠を使い切りました');
  });
  it('キーが無効なら日本語で案内', async () => {
    const f = async () => res(400, { error: { message: 'API key not valid. Please pass a valid API key.' } });
    await expect(geminiGenerate('k', 'x', { fetchFn: f as unknown as typeof fetch })).rejects.toThrow(/APIキー/);
  });
  it('キーが空なら送らない', async () => {
    const f = vi.fn();
    await expect(geminiGenerate('', 'x', { fetchFn: f as unknown as typeof fetch })).rejects.toThrow(/APIキー/);
    expect(f).not.toHaveBeenCalled();
  });
  it('```json で囲まれたJSONも読める', () => {
    expect(parseJsonLoose('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });
});
