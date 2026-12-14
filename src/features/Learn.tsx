import type { ReactNode } from 'react';
import { go } from '../router';
import { IcEar, IcCards, IcChat, IcBlocks, IcVideo, IcPen, IcQuiz } from '../components/Icons';
import { Coach } from '../components/Mascot';

const MODES: { href: string; icon: ReactNode; bg: string; name: string; desc: string }[] = [
  { href: '#/quiz', icon: <IcQuiz />, bg: 'var(--coral-soft)', name: '4択クイズ（音なしOK）', desc: '単語・熟語・会話・文法を見て選ぶ。電車の中でも' },
  { href: '#/listen', icon: <IcEar />, bg: 'var(--mint)', name: '耳トレ', desc: 'シャドーイング7ステップ・音の変化・書き取り' },
  { href: '#/vocab', icon: <IcCards />, bg: 'var(--coral)', name: '単語', desc: 'よく使う300語を、例文ごと思い出して覚える' },
  { href: '#/phrase', icon: <IcChat />, bg: 'var(--sun)', name: '定型文', desc: '日本語を見て、英語でパッと言う' },
  { href: '#/pattern', icon: <IcBlocks />, bg: 'var(--sky)', name: '文章の型', desc: '型をカードで組み立てて、自分の文を作る' },
  { href: '#/video', icon: <IcVideo />, bg: 'var(--paper)', name: '海外動画', desc: 'YouTube を区間リピート、1文ずつまねする' },
  { href: '#/writing', icon: <IcPen />, bg: 'var(--sky-soft)', name: 'AI添削', desc: '英作文の添削・言い換え・英会話の練習' },
];

export default function Learn() {
  return (
    <div className="screen">
      <h1>学ぶ</h1>
      <Coach size={64}>好きなモードを自由にどうぞ。迷ったらホームの「今日のメニュー」へ！</Coach>
      <div className="list">
        {MODES.map((m) => (
          <button key={m.href} className="list-item" onClick={() => go(m.href)}>
            <span className="mode-ico" style={{ background: m.bg }}>{m.icon}</span>
            <span className="grow"><b style={{ fontSize: 17 }}>{m.name}</b><br /><span className="sub small">{m.desc}</span></span>
          </button>
        ))}
      </div>
    </div>
  );
}
