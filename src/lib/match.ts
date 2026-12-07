/** お手本と発話の一致率（語単位の最長共通部分列） */
const CONTRACTIONS: Record<string, string> = {
  "i'm": 'i am', "you're": 'you are', "we're": 'we are', "they're": 'they are',
  "it's": 'it is', "that's": 'that is', "what's": 'what is', "there's": 'there is',
  "he's": 'he is', "she's": 'she is', "let's": 'let us', "here's": 'here is',
  "can't": 'can not', "cannot": 'can not', "won't": 'will not', "don't": 'do not',
  "doesn't": 'does not', "didn't": 'did not', "isn't": 'is not', "aren't": 'are not',
  "wasn't": 'was not', "weren't": 'were not', "haven't": 'have not', "hasn't": 'has not',
  "wouldn't": 'would not', "couldn't": 'could not', "shouldn't": 'should not',
  "i'll": 'i will', "you'll": 'you will', "we'll": 'we will', "it'll": 'it will',
  "i've": 'i have', "you've": 'you have', "we've": 'we have',
  "i'd": 'i would', "you'd": 'you would', "we'd": 'we would',
  gonna: 'going to', wanna: 'want to', ok: 'okay',
};

export function normalize(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.toLowerCase().replace(/[’‘]/g, "'").split(/\s+/)) {
    const w = raw.replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '');
    if (!w) continue;
    out.push(...(CONTRACTIONS[w] ?? w.replace(/'/g, '')).split(' ').filter(Boolean));
  }
  return out;
}

export interface MatchResult {
  rate: number;
  missed: string[];
  words: { text: string; ok: boolean }[];
}

export function matchWords(target: string, spoken: string): MatchResult {
  const tokens = target.split(/\s+/).filter(Boolean);
  const parts = tokens.map((t) => normalize(t));
  const flat = parts.flat();
  const s = normalize(spoken);
  // LCS
  const n = flat.length, m = s.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = flat[i] === s[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ok = new Array(n).fill(false);
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (flat[i] === s[j]) { ok[i] = true; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  const matched = ok.filter(Boolean).length;
  let k = 0;
  const words = tokens.map((text, ti) => {
    const len = parts[ti].length;
    const good = ok.slice(k, k + len).every(Boolean);
    k += len;
    return { text, ok: good };
  });
  return {
    rate: n ? Math.round((matched / n) * 100) : 0,
    missed: flat.filter((_, i) => !ok[i]),
    words,
  };
}
