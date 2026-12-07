import { go } from '../router';

const MODES = [
  { href: '#/listen', icon: '🎧', name: '① 耳トレ', desc: 'シャドーイング7ステップ・音の変化・ディクテーション' },
  { href: '#/vocab', icon: '📇', name: '② 単語', desc: '間隔反復の単語帳（チャンクで覚える）' },
  { href: '#/phrase', icon: '💬', name: '③ 定型文', desc: '日本語を見て英語で言う（瞬間英作文）' },
  { href: '#/pattern', icon: '🧱', name: '④ 文章の型', desc: '基本文型と会話の型。並べ替えで組み立て' },
  { href: '#/video', icon: '📺', name: '⑤ 海外動画', desc: 'YouTube を区間リピート・1文ずつシャドーイング' },
  { href: '#/writing', icon: '✍️', name: '⑥ AI添削', desc: '英作文の添削・言い換え・英会話練習' },
];

export default function Learn() {
  return (
    <div className="screen">
      <h1>学ぶ</h1>
      <p className="sub small">好きなモードを自由に。毎日のメニューはホームから。</p>
      <div className="list">
        {MODES.map((m) => (
          <button key={m.href} className="list-item" onClick={() => go(m.href)}>
            <span style={{ fontSize: 28 }}>{m.icon}</span>
            <span className="grow"><b>{m.name}</b><br /><span className="sub small">{m.desc}</span></span>
          </button>
        ))}
      </div>
    </div>
  );
}
