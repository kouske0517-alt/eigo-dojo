import { useStore } from '../store';
import { isLearned } from '../lib/srs';
import { dateKey, rankOf, levelOf, titlesOf, TITLES, RANKS } from '../lib/progress';
import { weeklySeries, dailyMinutes, weeklyReview } from '../lib/stats';
import { BarChart, LineChart } from '../components/Chart';
import { SpeakButton } from '../components/ui';
import { WORDS, PHRASES } from '../data';
import { go } from '../router';

const md = (s: string) => `${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))}`;
const WD = ['日', '月', '火', '水', '木', '金', '土'];

export default function Stats() {
  const { profile, cards, logs, userWords } = useStore();
  const today = dateKey();
  const learnedWords = Object.entries(cards).filter(([k, c]) => k.startsWith('word:') && isLearned(c)).length;
  const learnedPhrases = Object.entries(cards).filter(([k, c]) => k.startsWith('phrase:') && isLearned(c)).length;
  const weeks = weeklySeries(logs, 6, today);
  const days = dailyMinutes(logs, 7, today);
  const review = weeklyReview(logs, today);
  const rank = rankOf(profile.xp);
  const titles = titlesOf(profile.bestStreak);

  const exprOf = (key: string) => {
    const [kind, id] = key.split(':');
    if (kind === 'phrase') { const p = PHRASES.find((x) => x.id === id); return p && { en: p.en, ja: p.ja }; }
    const w = WORDS.find((x) => x.id === id) ?? userWords.find((x) => x.id === id);
    return w && { en: w.word, ja: w.meaning };
  };

  return (
    <div className="screen">
      <h1>記録</h1>
      <div className="card">
        <div className="row">
          <div className="stat"><b>{learnedWords}</b><small>覚えた語</small></div>
          <div className="stat"><b>{learnedPhrases}</b><small>覚えた定型文</small></div>
          <div className="stat"><b>{Math.round(profile.totalMinutes)}</b><small>合計（分）</small></div>
        </div>
        <p className="sub small">「覚えた」＝復習の間隔が7日以上になったもの</p>
      </div>

      <div className="card">
        <h3>📅 この7日間の学習時間（分）</h3>
        <BarChart data={days.map((d) => ({ label: `${md(d.date)}${WD[new Date(d.date + 'T00:00').getDay()]}`, value: d.minutes }))} />
        <p className="sub small">{days.filter((d) => d.minutes > 0).length === 7 ? '🔥 7日連続！ゼロの日がありません' : '5分だけでも、ゼロの日を作らないのがコツです'}</p>
      </div>

      <div className="card">
        <h3>📈 週ごとの成長</h3>
        <p className="small">学習時間（分）</p>
        <BarChart data={weeks.map((w) => ({ label: md(w.week) + '〜', value: w.minutes }))} />
        <p className="small">その週に「OK」以上だった単語の数</p>
        <BarChart data={weeks.map((w) => ({ label: md(w.week) + '〜', value: w.words }))} color="var(--green)" />
        <p className="small">定型文の正答率</p>
        <LineChart data={weeks.map((w) => ({ label: md(w.week) + '〜', value: w.phraseRate }))} />
        <p className="small">シャドーイング・発話の一致率</p>
        <LineChart data={weeks.map((w) => ({ label: md(w.week) + '〜', value: w.matchRate }))} color="var(--red)" />
      </div>

      <div className="card">
        <h3>📝 今週の振り返り（{md(review.start)}〜）</h3>
        <p>{review.days}日・{review.minutes}分 学習しました。</p>
        <h3>今週覚えた表現 トップ10</h3>
        {review.expressions.length === 0 ? <p className="sub small">まだありません。今週も1つずつ増やしましょう。</p> : (
          <div className="list">
            {review.expressions.map(({ key }) => {
              const e = exprOf(key);
              return e && (
                <div key={key} className="row">
                  <span className="grow"><b>{e.en}</b><br /><span className="sub small">{e.ja}</span></span>
                  <SpeakButton text={e.en} label="▶" className="btn sm" />
                </div>
              );
            })}
          </div>
        )}
        <h3>苦手な音（聞き取れなかった・言えなかった語）</h3>
        {review.weak.length === 0 ? <p className="sub small">音声認識やディクテーションをすると、ここに出てきます。</p> : (
          <div className="list">
            {review.weak.map((w) => (
              <div key={w.word} className="row" style={{ alignItems: 'flex-start' }}>
                <b style={{ minWidth: 80 }}>{w.word}<span className="sub small"> ×{w.count}</span></b>
                <span className="small grow">{w.tip}</span>
              </div>
            ))}
            <button className="btn sm" onClick={() => go('#/listen?tab=sound')}>音の変化レッスンへ</button>
          </div>
        )}
      </div>

      <div className="card">
        <h3>🥋 段位と称号</h3>
        <div className="row"><span className="belt" style={{ background: rank.color }} /><b>{rank.name}</b><span className="spacer" /><span className="sub small">Lv.{levelOf(profile.xp)}・{profile.xp} XP</span></div>
        <div className="chips">
          {RANKS.map((r) => <span key={r.name} className={'pill ' + (profile.xp >= r.xp ? '' : 'gray')} title={`${r.xp} XP`}>{r.name}</span>)}
        </div>
        <p className="small">称号（最長 {profile.bestStreak}日連続）</p>
        <div className="chips">
          {TITLES.map((t) => <span key={t.name} className={'pill ' + (titles.includes(t.name) ? 'green' : 'gray')}>{titles.includes(t.name) ? '🏅' : '🔒'} {t.name}（{t.streak}日）</span>)}
        </div>
      </div>
    </div>
  );
}
