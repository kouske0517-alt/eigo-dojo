/** レベル1添削：LanguageTool 公開API（キー不要）。ボタン押下時のみ呼ぶ。 */
export const LT_URL = 'https://api.languagetool.org/v2/check';
/** 公開APIは1分20回まで → 3.5秒以上空ける（最大約17回/分） */
export const MIN_INTERVAL_MS = 3500;
const MAX_CHARS = 2000;

export interface GrammarIssue {
  offset: number; length: number; wrong: string; message: string; suggestions: string[]; kind: string;
}

const KIND: Record<string, string> = {
  TYPOS: 'スペル', GRAMMAR: '文法', PUNCTUATION: '句読点', CASING: '大文字・小文字',
  STYLE: '表現', REDUNDANCY: '重複', CONFUSED_WORDS: '似た語の混同', TYPOGRAPHY: '記号', COLLOCATIONS: '語の組み合わせ',
};

export function createGrammarChecker(fetchFn: typeof fetch = (...a) => fetch(...a), now: () => number = Date.now) {
  let last = -Infinity;
  return async function check(text: string): Promise<GrammarIssue[]> {
    if (!text.trim()) throw new Error('英文を入力してください');
    if (text.length > MAX_CHARS) throw new Error(`長すぎます（${MAX_CHARS}文字まで）`);
    const wait = last + MIN_INTERVAL_MS - now();
    if (wait > 0) throw new Error(`送信が続いています。あと${Math.ceil(wait / 1000)}秒待ってからもう一度押してください`);
    last = now();
    let res: Response;
    try {
      res = await fetchFn(LT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ text, language: 'en-US' }).toString(),
      });
    } catch {
      throw new Error('インターネットに接続できません。通信を確認してください');
    }
    if (res.status === 429) throw new Error('添削サービスが混み合っています。1分ほど待ってからもう一度どうぞ');
    if (!res.ok) throw new Error(`添削サービスでエラーが起きました（${res.status}）。少し待ってからもう一度どうぞ`);
    const data = await res.json();
    return (data.matches ?? []).map((m: any) => ({
      offset: m.offset, length: m.length, wrong: text.slice(m.offset, m.offset + m.length),
      message: m.message, suggestions: (m.replacements ?? []).slice(0, 3).map((r: any) => r.value),
      kind: KIND[m.rule?.category?.id] ?? 'その他',
    }));
  };
}

export const checkGrammar = createGrammarChecker();
