/** 音なしで解ける4択クイズ（単語・熟語・会話定型・文法）。純粋関数のみ。 */
import type { Word, Idiom, Phrase, GrammarQ, Level } from '../data';
import type { Card } from './srs';

export type QuizKind = 'word' | 'idiom' | 'phrase' | 'grammar' | 'mix';
export type ItemKind = Exclude<QuizKind, 'mix'>;

export interface Question {
  key: string; // SRSのキー（例 word:w001）
  kind: ItemKind;
  type: 'choice' | 'spell';
  label: string; // 何を答えるか
  prompt: string; // 大きく出す問題文
  promptSub?: string; // 補足（日本語訳など）
  choices: string[];
  answer: number; // choices の正解位置
  answerText: string; // 正解の文字列（つづり問題で使う）
  hint?: string;
  explain: string; // 答えたあとに出す解説
  example?: string;
  exampleJa?: string;
}

export interface Pools { words: Word[]; idioms: Idiom[]; phrases: Phrase[]; grammar: GrammarQ[] }

export type Rand = () => number;

/** 再現できる乱数（テスト用） */
export function seeded(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleR<T>(arr: T[], rand: Rand): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 正解と重ならない誤答を n 個。似たもの（prefer）を優先する。 */
export function distractors(correct: string, pool: string[], n: number, rand: Rand, prefer: string[] = []): string[] {
  const out: string[] = [];
  const seen = new Set([correct.trim().toLowerCase()]);
  for (const list of [shuffleR(prefer, rand), shuffleR(pool, rand)]) {
    for (const x of list) {
      const k = x.trim().toLowerCase();
      if (!x || seen.has(k)) continue;
      seen.add(k);
      out.push(x);
      if (out.length >= n) return out;
    }
  }
  return out;
}

function choiceQ(base: Omit<Question, 'type' | 'choices' | 'answer'>, correct: string, wrong: string[], rand: Rand): Question {
  const choices = shuffleR([correct, ...wrong], rand);
  return { ...base, type: 'choice', choices, answer: choices.indexOf(correct) };
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const BLANK = '＿＿＿';

/** 文中の語句（単語の区切りで一致）を空欄にする。なければ null */
export function blankOut(sentence: string, target: string): string | null {
  const re = new RegExp(`(^|[^A-Za-z'])${esc(target)}(?![A-Za-z])`, 'i');
  return re.test(sentence) ? sentence.replace(re, (_m, pre) => pre + BLANK) : null;
}

// ---------- 問題の組み立て ----------

export function wordQuestion(w: Word, pool: Word[], rand: Rand, card?: Card): Question {
  const same = pool.filter((x) => x.pos === w.pos && x.id !== w.id);
  const others = pool.filter((x) => x.id !== w.id);
  const base = {
    key: 'word:' + w.id, kind: 'word' as const, answerText: w.word,
    explain: `${w.word}（${w.pos}）＝ ${w.meaning}`, example: w.chunk, exampleJa: w.chunkJa,
  };
  const r = rand();
  // 一度覚えた単語は、ときどきつづりを書く問題にする
  if (card && card.reps >= 1 && r < 0.25 && /^[a-z]+$/i.test(w.word)) {
    return {
      ...base, type: 'spell', label: 'つづりを書こう', prompt: w.meaning, promptSub: w.chunkJa,
      hint: `${w.word[0]}${'・'.repeat(w.word.length - 1)}（${w.word.length}文字）`, choices: [], answer: -1,
    };
  }
  const cloze = blankOut(w.chunk, w.word);
  if (cloze && r < 0.5) {
    return choiceQ({ ...base, label: '空欄に入る単語は？', prompt: cloze, promptSub: w.chunkJa },
      w.word, distractors(w.word, others.map((x) => x.word), 3, rand, same.map((x) => x.word)), rand);
  }
  if (r < 0.75) {
    return choiceQ({ ...base, label: 'この意味の英単語は？', prompt: w.meaning },
      w.word, distractors(w.word, others.map((x) => x.word), 3, rand, same.map((x) => x.word)), rand);
  }
  return choiceQ({ ...base, label: '意味はどれ？', prompt: w.word, promptSub: w.pos },
    w.meaning, distractors(w.meaning, others.map((x) => x.meaning), 3, rand, same.map((x) => x.meaning)), rand);
}

export function idiomQuestion(it: Idiom, pool: Idiom[], rand: Rand): Question {
  const others = pool.filter((x) => x.id !== it.id);
  const near = others.filter((x) => x.en.split(' ')[0] === it.en.split(' ')[0] || x.en.split(' ').slice(-1)[0] === it.en.split(' ').slice(-1)[0]);
  const base = {
    key: 'idiom:' + it.id, kind: 'idiom' as const, answerText: it.en,
    explain: `${it.en} ＝ ${it.ja}`, example: it.example, exampleJa: it.exampleJa,
  };
  const r = rand();
  const cloze = blankOut(it.example, it.en);
  if (cloze && r < 0.4) {
    return choiceQ({ ...base, label: '空欄に入る熟語は？', prompt: cloze, promptSub: it.exampleJa },
      it.en, distractors(it.en, others.map((x) => x.en), 3, rand, near.map((x) => x.en)), rand);
  }
  if (r < 0.7) {
    return choiceQ({ ...base, label: '意味はどれ？', prompt: it.en },
      it.ja, distractors(it.ja, others.map((x) => x.ja), 3, rand, near.map((x) => x.ja)), rand);
  }
  return choiceQ({ ...base, label: 'この意味の熟語は？', prompt: it.ja },
    it.en, distractors(it.en, others.map((x) => x.en), 3, rand, near.map((x) => x.en)), rand);
}

const STOP = new Set(['this', 'that', 'with', 'have', 'your', 'from', 'what', 'will', 'would', 'could', 'there', 'they', 'were', 'been', 'about', 'please']);
/** 会話文の中から空欄にする単語を選ぶ（4文字以上の内容語） */
export function keyWordOf(en: string, rand: Rand): string | null {
  const ws = (en.match(/[A-Za-z]+/g) ?? []).filter((w) => w.length >= 4 && !STOP.has(w.toLowerCase()));
  if (!ws.length) return null;
  return ws[Math.floor(rand() * ws.length)];
}

export function phraseQuestion(p: Phrase, pool: Phrase[], rand: Rand, wordPool: string[]): Question {
  const others = pool.filter((x) => x.id !== p.id);
  const same = others.filter((x) => x.scene === p.scene);
  const base = { key: 'phrase:' + p.id, kind: 'phrase' as const, answerText: p.en, explain: `${p.en} ＝ ${p.ja}` };
  const r = rand();
  const kw = keyWordOf(p.en, rand);
  if (kw && r < 0.35) {
    const cloze = blankOut(p.en, kw)!;
    const lower = kw[0] === kw[0].toLowerCase();
    const fix = (s: string) => (lower ? s.toLowerCase() : s[0].toUpperCase() + s.slice(1));
    const nearLen = wordPool.filter((w) => Math.abs(w.length - kw.length) <= 2);
    return choiceQ({ ...base, label: '空欄に入る単語は？', prompt: cloze, promptSub: p.ja },
      kw, distractors(kw, wordPool.map(fix), 3, rand, nearLen.map(fix)), rand);
  }
  if (r < 0.75) {
    return choiceQ({ ...base, label: '英語で言うと？', prompt: p.ja },
      p.en, distractors(p.en, others.map((x) => x.en), 3, rand, same.map((x) => x.en)), rand);
  }
  return choiceQ({ ...base, label: 'この英語の意味は？', prompt: p.en },
    p.ja, distractors(p.ja, others.map((x) => x.ja), 3, rand, same.map((x) => x.ja)), rand);
}

export function grammarQuestion(g: GrammarQ, rand: Rand): Question {
  return choiceQ({
    key: 'grammar:' + g.id, kind: 'grammar', answerText: g.choices[0],
    label: `文法：${g.topic}`, prompt: g.q.replace('___', BLANK), promptSub: g.ja,
    explain: g.explain, example: g.q.replace('___', g.choices[0]), exampleJa: g.ja,
  }, g.choices[0], g.choices.slice(1), rand);
}

// ---------- 出題する項目を選ぶ ----------

interface HasLevel { id: string; level: Level }

/** 期限が来た復習 → まだ出していない → それ以外 の順。レベルは自分のレベル以下（足りなければ全部）。 */
export function pickItems<T extends HasLevel>(items: T[], cards: Record<string, Card>, prefix: string, level: Level, n: number, now: number, rand: Rand): T[] {
  let cand = items.filter((x) => x.level <= level);
  if (cand.length < n * 2) cand = items;
  const due: T[] = [], fresh: T[] = [], rest: T[] = [];
  for (const x of cand) {
    const c = cards[prefix + x.id];
    if (!c) fresh.push(x);
    else if (c.due <= now) due.push(x);
    else rest.push(x);
  }
  due.sort((a, b) => cards[prefix + a.id].due - cards[prefix + b.id].due);
  // まだ出していないものは易しい順（データの並び）を基本に、少し混ぜる
  const freshPick = shuffleR(fresh.slice(0, Math.max(n * 2, 12)), rand);
  return [...due.slice(0, Math.ceil(n * 0.6)), ...freshPick, ...shuffleR(rest, rand), ...due.slice(Math.ceil(n * 0.6))].slice(0, n);
}

export const QUIZ_SIZE = 10;
const MIX: Record<ItemKind, number> = { word: 3, idiom: 2, phrase: 2, grammar: 3 };

export function buildQuiz(kind: QuizKind, pools: Pools, cards: Record<string, Card>, level: Level, now: number, rand: Rand, size = QUIZ_SIZE): Question[] {
  const plan: [ItemKind, number][] = kind === 'mix'
    ? (Object.entries(MIX) as [ItemKind, number][])
    : [[kind, size]];
  const wordPool = [...new Set(pools.words.map((w) => w.word).filter((w) => w.length >= 3))];
  const qs: Question[] = [];
  for (const [k, n] of plan) {
    if (k === 'word') for (const w of pickItems(pools.words, cards, 'word:', level, n, now, rand)) qs.push(wordQuestion(w, pools.words, rand, cards['word:' + w.id]));
    if (k === 'idiom') for (const it of pickItems(pools.idioms, cards, 'idiom:', level, n, now, rand)) qs.push(idiomQuestion(it, pools.idioms, rand));
    if (k === 'phrase') for (const p of pickItems(pools.phrases, cards, 'phrase:', level, n, now, rand)) qs.push(phraseQuestion(p, pools.phrases, rand, wordPool));
    if (k === 'grammar') for (const g of pickItems(pools.grammar, cards, 'grammar:', level, n, now, rand)) qs.push(grammarQuestion(g, rand));
  }
  return kind === 'mix' ? shuffleR(qs, rand) : qs;
}

/** つづりの採点：大文字小文字・前後の空白は無視 */
export function checkSpell(input: string, answer: string): boolean {
  return input.trim().toLowerCase() === answer.trim().toLowerCase();
}

export function scoreStars(correct: number, total: number): 0 | 1 | 2 | 3 {
  if (!total) return 0;
  const r = correct / total;
  return r >= 1 ? 3 : r >= 0.8 ? 2 : r >= 0.5 ? 1 : 0;
}

/** コンボのボーナスXP：3連続から1問ごとに +2（上限 +10） */
export function comboBonus(combo: number): number {
  return combo >= 3 ? Math.min(10, (combo - 2) * 2) : 0;
}
