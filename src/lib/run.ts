import { lsGet, lsSet } from './storage';
import { buildMenu, type Course } from './menu';
import { dateKey } from './progress';

export interface RunState { date: string; course: Course; idx: number; elapsed: number[]; done: boolean; rewarded: boolean }

export const hasVideos = () => lsGet<unknown[]>('videos', []).length > 0;

export function loadRun(): RunState | null {
  const r = lsGet<RunState | null>('run', null);
  return r && r.date === dateKey() ? r : null;
}

export function startRun(course: Course): RunState {
  const prev = loadRun();
  if (prev && prev.course === course && !prev.done) return prev; // 今日の続き
  const r: RunState = { date: dateKey(), course, idx: 0, elapsed: buildMenu(course, hasVideos()).map(() => 0), done: false, rewarded: false };
  lsSet('run', r);
  return r;
}

export function saveRun(r: RunState) { lsSet('run', r); }
