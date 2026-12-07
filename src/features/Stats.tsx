import { useStore } from '../store';
import { isLearned } from '../lib/srs';

export default function Stats() {
  const { profile, cards } = useStore();
  const learned = Object.entries(cards).filter(([k, c]) => k.startsWith('word:') && isLearned(c)).length;
  return (
    <div className="screen">
      <h1>記録</h1>
      <div className="card">
        <div className="row">
          <div className="stat"><b>{learned}</b><small>覚えた語</small></div>
          <div className="stat"><b>{Math.round(profile.totalMinutes)}</b><small>合計（分）</small></div>
          <div className="stat"><b>{profile.bestStreak}</b><small>最長連続</small></div>
        </div>
      </div>
    </div>
  );
}
