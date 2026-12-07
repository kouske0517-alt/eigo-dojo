/** レベル2添削：Google Gemini API（ユーザー自身のキー・無料枠）。キーは端末内のみ。 */
export const DEFAULT_MODEL = 'gemini-flash-latest';

export class QuotaError extends Error {
  constructor() { super('今日の無料枠を使い切りました。今日はキー不要の添削（LanguageTool）に切り替えます。'); }
}

export interface GenOptions { model?: string; json?: boolean; fetchFn?: typeof fetch; history?: { role: 'user' | 'model'; text: string }[] }

export async function geminiGenerate(key: string, prompt: string, opt: GenOptions = {}): Promise<string> {
  if (!key.trim()) throw new Error('Gemini の APIキーが設定されていません（設定画面で入力）');
  const fetchFn = opt.fetchFn ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
  const model = (opt.model || DEFAULT_MODEL).trim();
  const contents = [
    ...(opt.history ?? []).map((h) => ({ role: h.role, parts: [{ text: h.text }] })),
    { role: 'user', parts: [{ text: prompt }] },
  ];
  let res: Response;
  try {
    res = await fetchFn(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key.trim() },
      body: JSON.stringify({
        contents,
        generationConfig: { temperature: 0.4, ...(opt.json ? { responseMimeType: 'application/json' } : {}) },
      }),
    });
  } catch {
    throw new Error('インターネットに接続できません。通信を確認してください');
  }
  if (res.status === 429) throw new QuotaError();
  let data: any = null;
  try { data = await res.json(); } catch { /* noop */ }
  if (!res.ok) {
    const msg: string = data?.error?.message ?? '';
    if (/API key|API_KEY|permission/i.test(msg) || res.status === 403) throw new Error('APIキーが正しくないようです。設定画面でキーを確認してください');
    if (res.status === 404) throw new Error(`モデル「${model}」が見つかりません。設定画面でモデル名を確認してください`);
    throw new Error(`Gemini でエラーが起きました（${res.status}）。少し待ってからもう一度どうぞ`);
  }
  const text = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? '').join('') ?? '';
  if (!text) throw new Error('Gemini から返事がありませんでした。文を変えてもう一度どうぞ');
  return text;
}

export function parseJsonLoose<T>(s: string): T {
  const m = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  return JSON.parse((m ? m[1] : s).trim()) as T;
}

export interface Correction {
  corrected: string;
  points: { wrong: string; right: string; reason: string }[];
  natural: string;
  comment: string;
}

export const correctionPrompt = (text: string, hint = '') => `あなたは日本人の英語初心者（社会人）を教える、やさしい英語の先生です。
次の英作文を添削してください。${hint ? `（学習中の型：${hint}）` : ''}
- 間違いを直した文（corrected）：元の意図をできるだけ残し、最小限の修正にする
- 直した点（points）：wrong（元の部分）、right（直した形）、reason（中学生にもわかる、やさしい日本語で1〜2文）
- より自然な言い方（natural）：ネイティブがよく使う言い方を1つ
- comment：良かった点をほめる短い日本語のひとこと
間違いがなければ points は空配列にしてください。
JSON だけを返してください：{"corrected":"","points":[{"wrong":"","right":"","reason":""}],"natural":"","comment":""}

英作文：
${text}`;

export interface Paraphrase { options: { en: string; nuance: string }[] }

export const paraphrasePrompt = (en: string, ja: string) => `日本人の英語初心者のために、次の英語表現の言い換えを3つ提案してください。
それぞれに、使う場面やニュアンスの違いをやさしい日本語で1文で説明してください。カジュアル〜丁寧の順に並べてください。
JSON だけを返してください：{"options":[{"en":"","nuance":""}]}

表現：${en}（意味：${ja}）`;

export const chatSystem = (theme: string) => `あなたは英会話の練習相手です。相手は日本人の英語初心者（社会人）です。
テーマ：「${theme}」
ルール：
- 英語で、1回の返事は短く（1〜2文、中学英語レベルの語彙）。最後に必ず相手への簡単な質問をつける。
- 相手の英語に間違いがあれば、返事のあとに改行して「💡」で始まる行で、正しい言い方をやさしい日本語で1つだけ教える。
- 相手が日本語で書いたら、それを英語でどう言うかを教えてから会話を続ける。
最初のあいさつと質問から始めてください。`;
