import { useStore } from '../store';
import { currentStreak, dateKey, levelOf, LEVEL_NAMES, rankOf, titlesOf } from '../lib/progress';
import { buildMenu, type Course } from '../lib/menu';
import { loadRun, hasVideos } from '../lib/run';
import { getStorageWarning } from '../lib/storage';
import { hasSTT } from '../lib/speech';
import { go } from '../router';

export default function Home() {
  const { profile, logs } = useStore();
  const today = dateKey();
  const streak = currentStreak(profile, today);
  const rank = rankOf(profile.xp);
  const lv = levelOf(profile.xp);
  const todayMin = Math.round(logs.filter((l) => l.date === today).reduce((s, l) => s + l.seconds, 0) / 60);
  const studiedToday = profile.lastStudyDate === today;
  const run = loadRun();
  const warn = getStorageWarning();
  const titles = titlesOf(profile.bestStreak);

  const course = (c: Course) => go('#/run?c=' + c);

  return (
    <div className="screen">
      <div className="row">
        <h1 className="grow">英語道場</h1>
        <span className="pill gray">{LEVEL_NAMES[profile.level]}</span>
      </div>

      <div className="card">
        <div className="row">
          <div className="stat"><b>🔥 {streak}</b><small>連続日数</small></div>
          <div className="stat"><b>Lv.{lv}</b><small>{profile.xp} XP</small></div>
          <div className="stat"><b>{todayMin}分</b><small>今日の学習</small></div>
        </div>
        <div className="row"><span className="belt" style={{ background: rank.color }} /><b>{rank.name}</b>
          <span className="spacer" />{rank.next && <span className="sub small">次の段位まで {rank.next.xp - profile.xp} XP</span>}</div>
        {rank.next && <div className="bar"><i style={{ width: `${Math.min(100, ((profile.xp - (rank.xp)) / (rank.next.xp - rank.xp)) * 100)}%` }} /></div>}
        {titles.length > 0 && <p className="small">🏅 {titles[titles.length - 1]}</p>}
        <p className="small" style={{ color: studiedToday ? 'var(--green)' : 'var(--red)' }}>
          {studiedToday ? '✅ 今日の記録はキープ済み！' : streak > 0 ? '⚠ 今日まだ学習していません。5分だけでも記録が続きます' : '今日から始めましょう！'}
        </p>
      </div>

      {warn && <p className="notice red">{warn}</p>}
      {!profile.placed && (
        <div className="card">
          <h2>👋 はじめに、5分のレベル診断</h2>
          <p className="sub small">あなたに合ったところから始めるために、単語とリスニングの簡単なテストをします。</p>
          <button className="btn primary block" onClick={() => go('#/placement')}>レベル診断を受ける</button>
        </div>
      )}

      {run && !run.done && (
        <button className="btn green big block" onClick={() => go('#/run?c=' + run.course)}>
          ▶ 今日の続き（{run.course}分コース {run.idx + 1}/{buildMenu(run.course, hasVideos()).length}）
        </button>
      )}

      <h2>今日のメニュー</h2>
      <div className="grid2">
        {([30, 60, 90] as Course[]).map((c) => (
          <button key={c} className={'btn big' + (c === 30 ? ' primary' : '')} style={c === 90 ? { gridColumn: 'span 1' } : undefined} onClick={() => course(c)}>
            {c}分
          </button>
        ))}
        <button className="btn big" onClick={() => course(5)}>⚡ 5分だけ</button>
      </div>
      <p className="sub small">
        30分：単語10 → 定型文10 → 耳トレ10 ／ 60分：＋文章の型15・動画15 ／ 90分：＋精聴20・英作文10
      </p>
      {!hasSTT && <p className="notice">この端末は音声認識に対応していません。発音判定は自己判定になります（Android・PC の Chrome 推奨）。</p>}
    </div>
  );
}
