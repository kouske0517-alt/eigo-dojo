import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { WORDS, PHRASES, type Level } from './data';
import { dbGet, dbSet, lsGet, lsSet } from './lib/storage';
import { review, type Card, type Grade } from './lib/srs';
import { dateKey, defaultProfile, LEVEL_NAMES, recordStudy, type Profile } from './lib/progress';
import { adaptLevel } from './lib/queue';
import { setSilent } from './lib/speech';
import type { Mode } from './lib/menu';

export interface StudyLog {
  date: string; mode: Mode; seconds: number; correct: number; total: number;
  matchSum: number; matchN: number; missed: string[]; learned: string[];
}
export interface UserWord {
  id: string; word: string; meaning: string; chunk: string; chunkJa: string; source: string; createdAt: number;
}
export interface LogInput {
  mode: Mode; seconds?: number; correct?: number; total?: number;
  match?: number; missed?: string[]; learned?: string[];
}

interface Store {
  loaded: boolean;
  profile: Profile;
  cards: Record<string, Card>;
  logs: StudyLog[];
  userWords: UserWord[];
  playCounts: Record<string, number>;
  toast: string;
  setToast: (s: string) => void;
  updateProfile: (fn: (p: Profile) => Profile) => void;
  grade: (key: string, g: Grade) => Card;
  log: (l: LogInput) => void;
  addXP: (n: number) => void;
  addWord: (word: string, context?: string, meaning?: string) => string;
  incPlay: (id: string) => number;
  setBest: (id: string, score: number) => boolean;
  exportData: () => string;
  importData: (json: string) => Promise<void>;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider がありません');
  return s;
};

export const BACKUP_KEYS = ['cards', 'logs', 'userWords', 'playCounts', 'videos'] as const;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [profile, setProfile] = useState<Profile>(() => ({ ...defaultProfile(), ...lsGet<Partial<Profile>>('profile', {}) }));
  const [cards, setCards] = useState<Record<string, Card>>({});
  const [logs, setLogs] = useState<StudyLog[]>([]);
  const [userWords, setUserWords] = useState<UserWord[]>([]);
  const [playCounts, setPlayCounts] = useState<Record<string, number>>({});
  const [toast, setToast] = useState('');
  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  useEffect(() => {
    (async () => {
      setCards(await dbGet('cards', {}));
      setLogs(await dbGet('logs', []));
      setUserWords(await dbGet('userWords', []));
      setPlayCounts(await dbGet('playCounts', {}));
      setLoaded(true);
    })();
  }, []);

  useEffect(() => { lsSet('profile', profile); }, [profile]);
  useEffect(() => { setSilent(!!profile.settings.silent); }, [profile.settings.silent]);
  useEffect(() => { if (loaded) dbSet('cards', cards); }, [cards, loaded]);
  useEffect(() => { if (loaded) dbSet('logs', logs); }, [logs, loaded]);
  useEffect(() => { if (loaded) dbSet('userWords', userWords); }, [userWords, loaded]);
  useEffect(() => { if (loaded) dbSet('playCounts', playCounts); }, [playCounts, loaded]);

  const updateProfile = useCallback((fn: (p: Profile) => Profile) => setProfile(fn), []);

  const grade = useCallback((key: string, g: Grade) => {
    const c = review(cardsRef.current[key], g, new Date());
    setCards((prev) => ({ ...prev, [key]: c }));
    return c;
  }, []);

  const addXP = useCallback((n: number) => setProfile((p) => ({ ...p, xp: p.xp + Math.max(0, Math.round(n)) })), []);

  const log = useCallback((l: LogInput) => {
    const today = dateKey();
    const seconds = l.seconds ?? 0, correct = l.correct ?? 0, total = l.total ?? 0;
    setLogs((prev) => {
      const i = prev.findIndex((x) => x.date === today && x.mode === l.mode);
      const base: StudyLog = i >= 0 ? prev[i] : { date: today, mode: l.mode, seconds: 0, correct: 0, total: 0, matchSum: 0, matchN: 0, missed: [], learned: [] };
      const next: StudyLog = {
        ...base,
        seconds: base.seconds + seconds,
        correct: base.correct + correct,
        total: base.total + total,
        matchSum: base.matchSum + (l.match ?? 0),
        matchN: base.matchN + (l.match != null ? 1 : 0),
        missed: [...base.missed, ...(l.missed ?? [])].slice(-200),
        learned: [...new Set([...base.learned, ...(l.learned ?? [])])],
      };
      const out = [...prev];
      if (i >= 0) out[i] = next; else out.push(next);
      return out;
    });
    setProfile((p) => {
      let np = p;
      if (seconds >= 20 || total > 0) np = recordStudy(np, seconds / 60, today);
      np = { ...np, xp: np.xp + correct * 10 + (total - correct) * 3 + Math.floor(seconds / 60) * 2 };
      return np;
    });
  }, []);

  // 正答率でレベルを自動調整（1日1回）
  useEffect(() => {
    if (!loaded) return;
    const today = dateKey();
    if (profile.lastAdapt === today || !profile.placed) return;
    const since = dateKey(new Date(Date.now() - 7 * 86400000));
    const recent = logs.filter((l) => l.date >= since && (l.mode === 'vocab' || l.mode === 'phrase' || l.mode === 'quiz'));
    const c = recent.reduce((s, l) => s + l.correct, 0);
    const t = recent.reduce((s, l) => s + l.total, 0);
    if (t < 30) return;
    const lv = adaptLevel(profile.level, c, t);
    setProfile((p) => ({ ...p, level: lv, lastAdapt: today }));
    if (lv !== profile.level) setToast(`正答率に合わせてレベルを「${LEVEL_NAMES[lv]}」にしました`);
  }, [loaded, logs, profile.lastAdapt, profile.level, profile.placed]);

  const addWord = useCallback((raw: string, context = '', meaning = '') => {
    const w = raw.toLowerCase().replace(/[^a-z'-]/g, '');
    if (!w) return '追加できる単語がありません';
    const known = WORDS.find((x) => x.word.toLowerCase() === w);
    if (known) {
      const key = 'word:' + known.id;
      if (cardsRef.current[key]) return `「${known.word}」はもう単語帳にあります`;
      setCards((prev) => ({ ...prev, [key]: { ease: 2.5, interval: 0, due: 0, reps: 0, lapses: 0, last: 0 } }));
      return `「${known.word}」を単語帳に追加しました`;
    }
    let msg = '';
    setUserWords((prev) => {
      if (prev.some((x) => x.word === w)) { msg = `「${w}」はもう単語帳にあります`; return prev; }
      msg = `「${w}」を単語帳に追加しました`;
      return [...prev, { id: 'u' + Date.now(), word: w, meaning, chunk: context, chunkJa: '', source: context, createdAt: Date.now() }];
    });
    return msg || `「${w}」を単語帳に追加しました`;
  }, []);

  const incPlay = useCallback((id: string) => {
    let n = 0;
    setPlayCounts((prev) => { n = (prev[id] ?? 0) + 1; return { ...prev, [id]: n }; });
    return n;
  }, []);

  /** 自己ベストを更新したら true（playCounts に best:… として保存） */
  const playRef = useRef(playCounts);
  playRef.current = playCounts;
  const setBest = useCallback((id: string, score: number) => {
    const k = 'best:' + id;
    if (score <= (playRef.current[k] ?? -1)) return false;
    setPlayCounts((prev) => ({ ...prev, [k]: Math.max(prev[k] ?? 0, score) }));
    return true;
  }, []);

  const exportData = useCallback(() => JSON.stringify({
    app: 'eigo-dojo', version: 1, exportedAt: new Date().toISOString(),
    profile: { ...profile, settings: { ...profile.settings, geminiKey: '' } },
    cards, logs, userWords, playCounts, videos: lsGet('videos', []),
  }, null, 1), [profile, cards, logs, userWords, playCounts]);

  const importData = useCallback(async (json: string) => {
    let d: any;
    try { d = JSON.parse(json); } catch { throw new Error('ファイルの形式が正しくありません（JSONではありません）'); }
    if (!d || d.app !== 'eigo-dojo' || typeof d.profile !== 'object' || typeof d.cards !== 'object' || !Array.isArray(d.logs))
      throw new Error('英語道場のバックアップファイルではないようです');
    setProfile((p) => ({ ...defaultProfile(), ...d.profile, settings: { ...defaultProfile().settings, ...d.profile.settings, geminiKey: p.settings.geminiKey } }));
    setCards(d.cards);
    setLogs(d.logs);
    setUserWords(Array.isArray(d.userWords) ? d.userWords : []);
    setPlayCounts(d.playCounts && typeof d.playCounts === 'object' ? d.playCounts : {});
    if (Array.isArray(d.videos)) lsSet('videos', d.videos);
  }, []);

  const value = useMemo<Store>(() => ({
    loaded, profile, cards, logs, userWords, playCounts, toast, setToast,
    updateProfile, grade, log, addXP, addWord, incPlay, setBest, exportData, importData,
  }), [loaded, profile, cards, logs, userWords, playCounts, toast, updateProfile, grade, log, addXP, addWord, incPlay, setBest, exportData, importData]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** 画面にいた時間を学習ログに記録する */
export function useStudyTime(mode: Mode) {
  const { log } = useStore();
  useEffect(() => {
    let start = Date.now();
    let acc = 0;
    const onVis = () => {
      if (document.hidden) { acc += Date.now() - start; } else { start = Date.now(); }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      if (!document.hidden) acc += Date.now() - start;
      const sec = Math.min(Math.round(acc / 1000), 60 * 60);
      if (sec >= 5) log({ mode, seconds: sec });
    };
  }, [mode, log]);
}

export const phraseById = (id: string) => PHRASES.find((p) => p.id === id);
export type { Level };
