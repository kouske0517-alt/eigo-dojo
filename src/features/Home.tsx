import { useStore } from '../store';
import { currentStreak, dateKey, LEVEL_NAMES, rankOf, titlesOf } from '../lib/progress';
import { SilentSwitch } from '../components/ui';
import { buildMenu, type Course } from '../lib/menu';
import { loadRun, hasVideos } from '../lib/run';
import { getStorageWarning } from '../lib/storage';
import { hasSTT } from '../lib/speech';
import { Coach, type Mood } from '../components/Mascot';
import { IcFlame, IcStar, IcPlay, IcBolt } from '../components/Icons';
import { go } from '../router';

const BLOCK_COLOR: Record<string, string> = {
  vocab: 'var(--coral)', phrase: 'var(--sun)', listen: 'var(--mint)', pattern: 'var(--sky)',
  video: 'var(--paper)', shadow: 'var(--mint)', writing: 'var(--sky)', quiz: 'var(--coral-soft)',
};

export default function Home() {
  const { profile, logs } = useStore();
  const today = dateKey();
  const streak = currentStreak(profile, today);
  const rank = rankOf(profile.xp);
  const todayMin = Math.round(logs.filter((l) => l.date === today).reduce((s, l) => s + l.seconds, 0) / 60);
  const studiedToday = profile.lastStudyDate === today;
  const run = loadRun();
  const warn = getStorageWarning();
  const titles = titlesOf(profile.bestStreak);
  const toNext = rank.next ? Math.min(100, ((profile.xp - rank.xp) / (rank.next.xp - rank.xp)) * 100) : 100;

  let mood: Mood = 'normal';
  let msg: string;
  if (!profile.placed) { mood = 'cheer'; msg = 'はじめまして、だるま先生です！まずは5分のレベル診断からいこう。'; }
  else if (studiedToday) { mood = 'happy'; msg = `今日は${todayMin}分！記録キープ、その調子。`; }
  else if (streak > 0) { msg = `連続${streak}日目に挑戦！5分だけでも記録はつながるよ。`; }
  else if (profile.lastStudyDate) { mood = 'sleepy'; msg = 'おかえり！今日からまた、ゆるっと再開しよう。'; }
  else { mood = 'cheer'; msg = '準備OK！まずは30分コースをやってみよう。'; }

  const course = (c: Course) => go('#/run?c=' + c);
  const silent = !!profile.settings.silent;
  const m30 = buildMenu(30, hasVideos(), silent);

  return (
    <div className="screen">
      <div className="row">
        <h1 className="grow">英語道場</h1>
        <span className="chip-stat" aria-label={`連続${streak}日`}><IcFlame />{streak}</span>
        <span className="chip-stat sun" aria-label={`${profile.xp} XP`}><IcStar />{profile.xp.toLocaleString()}</span>
      </div>

      <div className="card hero">
        <Coach mood={mood} size={92}>{msg}</Coach>
        <div className="beltbar" aria-label={`${rank.name}、次の段位まで${rank.next ? rank.next.xp - profile.xp : 0}XP`}>
          <span className="small" style={{ fontWeight: 700 }}>{rank.name.replace(/（.*）/, '')}</span>
          <div className="track"><i style={{ width: `${toNext}%`, background: rank.color === '#e8e2d6' ? '#F0EDE6' : rank.color }} /></div>
          <div className="knot" style={{ background: rank.color === '#e8e2d6' ? '#F0EDE6' : rank.color }} />
        </div>
        <div className="row small" style={{ fontWeight: 700, color: 'var(--ink-2)' }}>
          <span className="grow">{rank.next ? `${rank.next.name.replace(/（.*）/, '')}まであと ${(rank.next.xp - profile.xp).toLocaleString()} XP` : '最高段位！'}</span>
          <span>レベル：{LEVEL_NAMES[profile.level]}</span>
        </div>
        {titles.length > 0 && <span className="pill" style={{ alignSelf: 'flex-start' }}>称号：{titles[titles.length - 1]}</span>}
      </div>

      {warn && <p className="notice red">{warn}</p>}
      {!profile.placed && (
        <button className="btn primary big block" onClick={() => go('#/placement')}>レベル診断を受ける（5分）</button>
      )}

      <div className="row">
        <h2 className="grow">今日のメニューを選ぶ</h2>
        <SilentSwitch />
      </div>
      <div className="grid2">
        {run && !run.done && (
          <button className="course resume" onClick={() => go('#/run?c=' + run.course)}>
            <div><div className="t">今日の続きから</div><div className="s">{run.course === 5 ? '5分だけ' : run.course + '分コース'}・{run.idx + 1} / {buildMenu(run.course, hasVideos(), silent).length} ブロック目</div></div>
            <span className="go"><IcPlay /></span>
          </button>
        )}
        <button className="course main" onClick={() => course(30)}>
          <div>
            <div className="t">30<small>分</small></div>
            <div className="s">{silent ? '単語 → 定型文 → クイズ' : '単語 → 定型文 → 耳トレ'}</div>
            <div className="blocks">{m30.map((b, i) => <i key={i} style={{ background: BLOCK_COLOR[b.mode] }} />)}</div>
          </div>
          <span className="go"><IcPlay /></span>
        </button>
        <button className="course" onClick={() => course(60)}><div className="t">60<small>分</small></div><div className="s">{silent ? '＋文章の型・クイズ' : '＋文章の型・動画'}</div></button>
        <button className="course" onClick={() => course(90)}><div className="t">90<small>分</small></div><div className="s">{silent ? '＋総復習クイズ・英作文' : '＋精聴・英作文'}</div></button>
        <button className="course quick" onClick={() => course(5)}>
          <span style={{ width: 26, height: 26, display: 'inline-flex' }}><IcBolt /></span>
          <span className="t">5分だけ</span><span className="s">忙しい日の記録キープ</span>
        </button>
      </div>
      {silent && <p className="notice small">音なしモード中：自動の読み上げを止め、耳トレ・動画のかわりに4択クイズを出します。発音は「心の中で言えた」で自己判定できます。</p>}
      {!hasSTT && !silent && <p className="notice small">この端末は音声認識に対応していません。発音チェックは自分で判定する形になります（Android・PC の Chrome 推奨）。</p>}
    </div>
  );
}
