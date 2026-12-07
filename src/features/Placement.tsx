import { useMemo, useState } from 'react';
import { WORDS, LISTENING, LEVEL_LABELS } from '../data';
import { useStore } from '../store';
import { shuffle } from '../lib/queue';
import { speak } from '../lib/speech';
import { SpeakButton, TopBar, Steps } from '../components/ui';
import { go } from '../router';
import { Coach, Mascot } from '../components/Mascot';

interface Q { kind: 'vocab' | 'listen'; prompt: string; answer: string; choices: string[]; band: number }

function buildQuestions(): Q[] {
  const qs: Q[] = [];
  const bands: [number, number][] = [[1, 120], [121, 220], [221, 300]];
  bands.forEach(([a, b], band) => {
    const pool = shuffle(WORDS.filter((w) => w.rank >= a && w.rank <= b)).slice(0, 4);
    for (const w of pool) {
      const others = shuffle(WORDS.filter((x) => x.meaning !== w.meaning && x.pos === w.pos)).slice(0, 3).map((x) => x.meaning);
      qs.push({ kind: 'vocab', prompt: w.word, answer: w.meaning, choices: shuffle([w.meaning, ...others]), band });
    }
  });
  [0, 1, 2].forEach((lv) => {
    const pool = shuffle(LISTENING.filter((l) => l.level === lv));
    for (const l of pool.slice(0, 2)) {
      const others = pool.slice(2, 4).map((x) => x.ja);
      qs.push({ kind: 'listen', prompt: l.en, answer: l.ja, choices: shuffle([l.ja, ...others]), band: lv });
    }
  });
  return qs;
}

/** 正答率（難しい問題ほど重く）でレベルを決める */
export function judgeLevel(results: { band: number; ok: boolean }[]): 0 | 1 | 2 {
  const w = [1, 1.5, 2];
  const max = results.reduce((s, r) => s + w[r.band], 0);
  const got = results.reduce((s, r) => s + (r.ok ? w[r.band] : 0), 0);
  const rate = max ? got / max : 0;
  return rate >= 0.75 ? 2 : rate >= 0.35 ? 1 : 0;
}

export default function Placement() {
  const { updateProfile } = useStore();
  const qs = useMemo(buildQuestions, []);
  const [i, setI] = useState(-1);
  const [results, setResults] = useState<{ band: number; ok: boolean }[]>([]);
  const [level, setLevel] = useState<0 | 1 | 2 | null>(null);

  if (i < 0) {
    return (
      <div className="screen noTab">
        <TopBar title="レベル診断" back="#/" />
        <Coach mood="cheer" size={96}>5分で、あなたにぴったりのスタート位置を決めるよ！</Coach>
        <div className="card">
          <p>単語12問＋リスニング6問。わからない問題は「わからない」を押してOK。当てずっぽうより正確な結果になります。</p>
          <p className="sub small">音が出ます。音量を確認してください。あとから何度でもやり直せます。</p>
        </div>
        <button className="btn primary big block" onClick={() => setI(0)}>診断を始める</button>
      </div>
    );
  }

  if (level !== null) {
    return (
      <div className="screen noTab">
        <div className="card hero center">
          <Mascot mood="cheer" size={120} className="pop" />
          <h2>あなたのレベル</h2>
          <p style={{ fontSize: 40, fontWeight: 800, color: 'var(--ink)' }}>{LEVEL_LABELS[level]}</p>
          <p className="sub">正解 {results.filter((r) => r.ok).length} / {results.length}</p>
          <p>{['短く・ゆっくりの素材と、いちばんよく使う単語から始めます。', '基本語を少し飛ばして、日常・仕事でよく使う表現を中心に進めます。', '基本はできています。少し長めの文と、仕事の表現を多めに出します。'][level]}</p>
          <p className="sub small">学習中の正答率に合わせて、レベルは自動で調整されます。</p>
        </div>
        <button className="btn primary big block" onClick={() => go('#/')}>ホームへ</button>
      </div>
    );
  }

  const q = qs[i];
  const answer = (c: string | null) => {
    const r = [...results, { band: q.band, ok: c === q.answer }];
    setResults(r);
    if (i + 1 < qs.length) setI(i + 1);
    else {
      const lv = judgeLevel(r);
      setLevel(lv);
      updateProfile((p) => ({ ...p, level: lv, placed: true }));
    }
  };

  return (
    <div className="screen noTab">
      <TopBar title="レベル診断" back="#/" />
      <Steps total={qs.length} cur={i} />
      <div className="card center" style={{ minHeight: 150, justifyContent: 'center' }}>
        {q.kind === 'vocab' ? (
          <><p className="sub">この単語の意味は？</p><p className="big-en">{q.prompt}</p><SpeakButton text={q.prompt} label="▶ 発音" className="btn sm" /></>
        ) : (
          <><p className="sub">聞こえた英文の意味は？（何度聞いてもOK）</p>
            <button className="btn blue" onClick={() => speak(q.prompt, 0.9)}>▶ 聞く</button></>
        )}
      </div>
      <div className="list">
        {q.choices.map((c) => <button key={c} className="list-item" onClick={() => answer(c)}>{c}</button>)}
        <button className="list-item sub" onClick={() => answer(null)}>わからない</button>
      </div>
    </div>
  );
}
