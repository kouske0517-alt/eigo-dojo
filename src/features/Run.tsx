import { useEffect, useMemo, useRef, useState } from 'react';
import { buildMenu, type Course, type Mode } from '../lib/menu';
import { hasVideos, saveRun, startRun, type RunState } from '../lib/run';
import { useStore } from '../store';
import { useInterval } from '../components/ui';
import { go, useRoute } from '../router';
import Vocab from './Vocab';
import Phrases from './Phrases';
import Listening from './Listening';
import { modeScreens } from './modeScreens';
import { Mascot } from '../components/Mascot';

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function ModeView({ mode }: { mode: Mode }) {
  if (mode === 'vocab') return <Vocab embedded />;
  if (mode === 'phrase') return <Phrases embedded />;
  if (mode === 'listen') return <Listening embedded />;
  const C = modeScreens[mode];
  return <C embedded />;
}

export default function Run() {
  const { params } = useRoute();
  const course = Number(params.get('c') ?? 30) as Course;
  const { addXP, profile } = useStore();
  const [run, setRun] = useState<RunState>(() => startRun(course));
  const menu = useMemo(() => buildMenu(run.course, hasVideos(), !!profile.settings.silent), [run.course, profile.settings.silent]);
  const block = menu[run.idx];
  const runRef = useRef(run);
  runRef.current = run;

  useInterval(() => {
    if (document.hidden || run.done) return;
    setRun((r) => { const e = [...r.elapsed]; e[r.idx] = (e[r.idx] ?? 0) + 1; return { ...r, elapsed: e }; });
  }, 1000);
  useEffect(() => { if (run.elapsed[run.idx] % 5 === 0) saveRun(run); }, [run]);
  useEffect(() => () => saveRun(runRef.current), []);

  const nextBlock = () => {
    addXP(30);
    const done = run.idx + 1 >= menu.length;
    const r = { ...run, idx: done ? run.idx : run.idx + 1, done };
    if (done && !r.rewarded) { addXP(100); r.rewarded = true; }
    setRun(r); saveRun(r); window.scrollTo(0, 0);
  };

  if (run.done || !block) {
    const total = Math.round(run.elapsed.reduce((s, x) => s + x, 0) / 60);
    return (
      <div className="screen noTab">
        <div className="card hero center" style={{ paddingTop: 24 }}>
          <Mascot mood="cheer" size={150} className="pop" />
          <h1>今日のメニュー完了！</h1>
          <p style={{ fontSize: 18, fontWeight: 700 }}>{run.course === 5 ? '5分だけ' : run.course + '分コース'}・実際 {total}分</p>
          <span className="chip-stat sun">+100 XP ボーナス</span>
          <p className="sub">毎日の回転数が力になります。明日は5分だけでもOK。</p>
        </div>
        <button className="btn primary big block" onClick={() => go('#/')}>ホームへ</button>
      </div>
    );
  }

  const limit = block.minutes * 60;
  const el = run.elapsed[run.idx] ?? 0;
  const over = el >= limit;

  return (
    <>
      <div className="timer">
        <div className="row">
          <button className="btn sm" style={{ width: 42, padding: 0 }} onClick={() => { saveRun(run); go('#/'); }} aria-label="中断してホームへ">✕</button>
          <div className="grow"><div className="sub small" style={{ fontWeight: 700 }}>ブロック {run.idx + 1} / {menu.length}</div><b>{block.label}</b></div>
          <span className="clock" style={{ color: over ? '#138265' : undefined }}>{over ? '時間です' : fmt(limit - el)}</span>
        </div>
        <div className="bar"><i style={{ width: `${Math.min(100, (el / limit) * 100)}%`, background: over ? 'var(--mint)' : undefined }} /></div>
        {over && <button className="btn green block" onClick={nextBlock}>{run.idx + 1 < menu.length ? `次へ：${menu[run.idx + 1].label}` : 'メニューを完了する'}</button>}
      </div>
      <ModeView key={run.idx} mode={block.mode} />
      {!over && (
        <div style={{ padding: '0 16px 32px' }}>
          <button className="btn block" onClick={nextBlock}>{run.idx + 1 < menu.length ? 'このブロックを終えて次へ' : 'メニューを完了する'}</button>
        </div>
      )}
    </>
  );
}
