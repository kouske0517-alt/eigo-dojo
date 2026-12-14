export interface Settings {
  rate: number; // 音声速度 0.6 / 0.8 / 1.0
  geminiKey: string;
  geminiModel?: string;
  silent?: boolean; // 音なしモード
}

export interface Profile {
  level: 0 | 1 | 2; // 入門 / 初級 / 初中級
  placed: boolean;
  xp: number;
  streak: number;
  bestStreak: number;
  lastStudyDate: string;
  totalMinutes: number;
  lastAdapt?: string;
  settings: Settings;
}

export const LEVEL_NAMES = ['入門', '初級', '初中級'] as const;

export function defaultProfile(): Profile {
  return {
    level: 0,
    placed: false,
    xp: 0,
    streak: 0,
    bestStreak: 0,
    lastStudyDate: '',
    totalMinutes: 0,
    settings: { rate: 0.8, geminiKey: '' },
  };
}

export function dateKey(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function dayDiff(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

/** 学習した日を記録。5分でも連続日数は続く。 */
export function recordStudy(p: Profile, minutes: number, today: string): Profile {
  let streak = p.streak;
  if (!p.lastStudyDate) streak = 1;
  else {
    const diff = dayDiff(p.lastStudyDate, today);
    if (diff === 1) streak = p.streak + 1;
    else if (diff > 1) streak = 1;
    else if (diff < 0) streak = Math.max(1, p.streak); // 時計が戻った場合は維持
  }
  return {
    ...p,
    streak,
    bestStreak: Math.max(p.bestStreak, streak),
    lastStudyDate: diff0(p.lastStudyDate, today) ? today : p.lastStudyDate || today,
    totalMinutes: Math.round((p.totalMinutes + Math.max(0, minutes)) * 100) / 100,
  };
}

function diff0(last: string, today: string) {
  return !last || dayDiff(last, today) >= 0;
}

/** 連続日数が途切れているか（表示用） */
export function currentStreak(p: Profile, today: string): number {
  if (!p.lastStudyDate) return 0;
  return dayDiff(p.lastStudyDate, today) <= 1 ? p.streak : 0;
}

export const RANKS = [
  { xp: 0, name: '入門（白帯）', color: '#e8e2d6' },
  { xp: 300, name: '十級（黄帯）', color: '#f1c40f' },
  { xp: 800, name: '八級（橙帯）', color: '#e67e22' },
  { xp: 1600, name: '六級（緑帯）', color: '#27ae60' },
  { xp: 3000, name: '四級（青帯）', color: '#2980b9' },
  { xp: 5000, name: '二級（紫帯）', color: '#8e44ad' },
  { xp: 8000, name: '一級（茶帯）', color: '#8d5524' },
  { xp: 12000, name: '初段（黒帯）', color: '#222' },
  { xp: 18000, name: '二段', color: '#222' },
  { xp: 26000, name: '三段', color: '#222' },
  { xp: 36000, name: '四段', color: '#222' },
  { xp: 50000, name: '五段', color: '#222' },
];

export function rankOf(xp: number) {
  let r = RANKS[0];
  for (const x of RANKS) if (xp >= x.xp) r = x;
  const next = RANKS.find((x) => x.xp > xp);
  return { ...r, next };
}

/** レベル：必要XPが徐々に増える（Lv n に必要な累計 = 50*n*(n-1)） */
export function levelOf(xp: number): number {
  let n = 1;
  while (50 * (n + 1) * n <= xp) n++;
  return n;
}

export const TITLES = [
  { streak: 3, name: '三日坊主卒業' },
  { streak: 7, name: '一週間の継続者' },
  { streak: 14, name: '習慣の芽' },
  { streak: 30, name: '月間皆勤' },
  { streak: 100, name: '百日修行' },
];

export function titlesOf(best: number) {
  return TITLES.filter((t) => best >= t.streak).map((t) => t.name);
}
