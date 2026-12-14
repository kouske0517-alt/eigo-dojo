import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { WORDS, IDIOMS, PHRASES, GRAMMAR } from '../data';
import { useStore, useStudyTime } from '../store';
import { buildQuiz, checkSpell, comboBonus, scoreStars, type Question, type QuizKind } from '../lib/quiz';
import { isLearned } from '../lib/srs';
import { go, useRoute } from '../router';
import { SilentSwitch, TopBar } from '../components/ui';
import { Coach, Mascot } from '../components/Mascot';
import { IcBlocks, IcBook, IcCards, IcChat, IcShuffle, StarShape } from '../components/Icons';

const POOLS = { words: WORDS, idioms: IDIOMS, phrases: PHRASES, grammar: GRAMMAR };

const KINDS: { k: QuizKind; name: string; desc: string; icon: ReactNode; bg: string; prefix: string; total: number }[] = [
  { k: 'word', name: '単語クイズ', desc: '意味・つづり・例文の穴埋め', icon: <IcCards />, bg: 'var(--coral)', prefix: 'word:', total: WORDS.length },
  { k: 'idiom', name: '熟語クイズ', desc: 'look for / get up などの決まった組み合わせ', icon: <IcBook />, bg: 'var(--sun)', prefix: 'idiom:', total: IDIOMS.length },
  { k: 'phrase', name: '会話クイズ', desc: '会話の定型文を、日本語↔英語で', icon: <IcChat />, bg: 'var(--mint)', prefix: 'phrase:', total: PHRASES.length },
  { k: 'grammar', name: '文法クイズ', desc: '空欄に入る形を選んで、解説で納得', icon: <IcBlocks />, bg: 'var(--sky)', prefix: 'grammar:', total: GRAMMAR.length },
  { k: 'mix', name: 'ミックス', desc: '4種類をまぜて10問', icon: <IcShuffle />, bg: 'var(--paper)', prefix: '', total: 0 },
];
const NAME = Object.fromEntries(KINDS.map((x) => [x.k, x.name])) as Record<QuizKind, string>;

function Stars({ n }: { n: number }) {
  return <div className="stars" aria-label={`星${n}つ`}>{[1, 2, 3].map((i) => <StarShape key={i} on={i <= n} />)}</div>;
}

export default function Quiz({ embedded = false }: { embedded?: boolean }) {
  const { params } = useRoute();
  const k = (embedded ? 'mix' : params.get('k')) as QuizKind | null;
  if (!k || !NAME[k]) return <QuizHub />;
  return <Round key={k} kind={k} embedded={embedded} />;
}

function QuizHub() {
  const { cards, playCounts } = useStore();
  return (
    <div className="screen">
      <div className="row"><h1 className="grow">クイズ</h1><SilentSwitch /></div>
      <Coach size={64}>音を出せない場所でもOK！見て、選んで、覚える4択クイズ。1回10問、間違えた問題はあとで復習に出てくるよ。</Coach>
      <div className="list">
        {KINDS.map((m) => {
          const learned = m.prefix ? Object.entries(cards).filter(([key, c]) => key.startsWith(m.prefix) && isLearned(c)).length : 0;
          const best = playCounts['best:quiz:' + m.k];
          return (
            <button key={m.k} className="list-item quiz-card" onClick={() => go('#/quiz?k=' + m.k)}>
              <span className="mode-ico" style={{ background: m.bg }}>{m.icon}</span>
              <span className="grow">
                <b style={{ fontSize: 17 }}>{m.name}</b><br />
                <span className="sub small">{m.desc}</span><br />
                <span className="best">
                  {best != null ? `ベスト ${best}/10` : 'まだ挑戦していません'}
                  {m.prefix && `・定着 ${learned}/${m.total}`}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Round({ kind, embedded }: { kind: QuizKind; embedded: boolean }) {
  useStudyTime('quiz');
  const { cards, profile, grade, log, addXP, setBest, setToast } = useStore();
  const [seed, setSeed] = useState(0);
  // ラウンド開始時の状態で問題を作る（解いている途中で並びが変わらないように）
  const cardsAtStart = useRef(cards);
  const qs = useMemo<Question[]>(
    () => buildQuiz(kind, POOLS, cardsAtStart.current, profile.level, Date.now(), Math.random),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kind, seed],
  );
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [spell, setSpell] = useState('');
  const [ok, setOk] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [xp, setXp] = useState(0);
  const [wrong, setWrong] = useState<Question[]>([]);
  const [newBest, setNewBest] = useState(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const q = qs[idx];
  const answered = picked !== null;
  const correct = answered && q && (q.type === 'spell' ? picked === 1 : picked === q.answer);

  const answer = (choice: number) => {
    if (answered || !q) return;
    const right = q.type === 'spell' ? checkSpell(spell, q.answerText) : choice === q.answer;
    setPicked(q.type === 'spell' ? (right ? 1 : 0) : choice);
    grade(q.key, right ? 2 : 0);
    log({ mode: 'quiz', correct: right ? 1 : 0, total: 1, learned: right ? [q.key] : [] });
    let gain = right ? 10 : 3;
    if (right) {
      const c = combo + 1;
      setCombo(c);
      setMaxCombo((m) => Math.max(m, c));
      const bonus = comboBonus(c);
      if (bonus) { addXP(bonus); gain += bonus; }
      setOk((n) => n + 1);
    } else {
      setCombo(0);
      setWrong((w) => [...w, q]);
    }
    setXp((x) => x + gain);
  };

  const next = () => {
    const last = idx + 1 >= qs.length;
    if (last) {
      const total = qs.length;
      if (setBest('quiz:' + kind, ok)) setNewBest(true);
      if (scoreStars(ok, total) === 3) { addXP(20); setXp((x) => x + 20); setToast('全問正解！ボーナス +20 XP'); }
    }
    setIdx(idx + 1); setPicked(null); setSpell('');
    window.scrollTo(0, 0);
  };

  const again = () => {
    cardsAtStart.current = cards;
    setSeed((s) => s + 1); setIdx(0); setPicked(null); setSpell(''); setOk(0); setCombo(0); setMaxCombo(0);
    setXp(0); setWrong([]); setNewBest(false);
  };

  // PC：1〜4キーで選ぶ、Enterで次へ
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!q) return;
      if (!answered && q.type === 'choice' && /^[1-4]$/.test(e.key)) answer(Number(e.key) - 1);
      else if (answered && e.key === 'Enter') { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  useEffect(() => { if (answered) nextRef.current?.focus({ preventScroll: true }); }, [answered]);

  const wrap = (children: ReactNode) => (
    <div className={'screen' + (embedded ? ' noTab' : '')}>
      {!embedded && <TopBar title={NAME[kind]} back="#/quiz" />}
      {children}
    </div>
  );

  if (!qs.length) return wrap(<p className="sub">問題を作れませんでした。</p>);

  // ---------- 結果 ----------
  if (!q) {
    const stars = scoreStars(ok, qs.length);
    return wrap(<>
      <div className="card hero center">
        <Mascot mood={stars >= 2 ? 'cheer' : stars === 1 ? 'happy' : 'oops'} size={120} className="pop" />
        <Stars n={stars} />
        <h2 style={{ margin: 0 }}>{ok} / {qs.length} 問正解</h2>
        <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
          <span className="chip-stat sun">+{xp} XP</span>
          {maxCombo >= 3 && <span className="chip-stat">最大 {maxCombo} コンボ</span>}
          {newBest && <span className="chip-stat" style={{ background: 'var(--mint-soft)' }}>自己ベスト更新！</span>}
        </div>
        <p className="sub small">{stars === 3 ? '完ぺき！この調子で毎日1ラウンド。' : stars >= 1 ? '間違えた問題は、数分後〜数日後にまた出てきます。' : '大丈夫、最初はみんなこう。解説を読んで、もう1回やってみよう。'}</p>
      </div>
      {wrong.length > 0 && (
        <div className="card">
          <h3 style={{ margin: 0 }}>間違えた問題の見直し</h3>
          {wrong.map((w, i) => (
            <div key={i} style={{ borderTop: i ? '2px dashed #D5D9EA' : 'none', paddingTop: i ? 10 : 0 }}>
              <div className="sub small">{w.prompt}{w.promptSub && w.prompt.includes('＿') ? `（${w.promptSub}）` : ''}</div>
              <div style={{ fontWeight: 700 }}>答え：{w.type === 'spell' ? w.answerText : w.choices[w.answer]}</div>
              <div className="small">{w.explain}</div>
              {w.example && w.example !== w.answerText && <div className="small sub">例：{w.example}{w.exampleJa && w.exampleJa !== w.promptSub ? `（${w.exampleJa}）` : ''}</div>}
            </div>
          ))}
        </div>
      )}
      <button className="btn primary big block" onClick={again}>{embedded ? '次のラウンド' : 'もう1ラウンド'}</button>
      {!embedded && <button className="btn block" onClick={() => go('#/quiz')}>ほかのクイズを選ぶ</button>}
    </>);
  }

  // ---------- 出題 ----------
  const long = q.prompt.length > 28;
  return wrap(<>
    <div className="quiz-top">
      <span className="small" style={{ fontWeight: 700 }}>{idx + 1} / {qs.length}</span>
      <div className="bar"><i style={{ width: `${((idx + (answered ? 1 : 0)) / qs.length) * 100}%` }} /></div>
      {combo >= 2 && <span className="combo">{combo} COMBO</span>}
    </div>

    <div className="card q-card">
      <div><span className="q-label">{kind === 'mix' ? `${NAME[q.kind].replace('クイズ', '')}｜` : ''}{q.label}</span></div>
      <div className={'q-prompt' + (long ? ' long' : '')} lang={/[a-z]{3}/i.test(q.prompt) ? 'en' : 'ja'}>{q.prompt}</div>
      {q.promptSub && <div className="q-sub">{q.promptSub}</div>}
    </div>

    {q.type === 'choice' ? (
      <div className="choices" role="group" aria-label="選択肢">
        {q.choices.map((c, i) => {
          let cls = 'choice';
          if (answered) cls += i === q.answer ? ' ok' : i === picked ? ' ng' : ' dim';
          return (
            <button key={i} className={cls} disabled={answered} onClick={() => answer(i)}>
              <span className="no">{i + 1}</span>{c}
            </button>
          );
        })}
      </div>
    ) : (
      <form className="card" onSubmit={(e) => { e.preventDefault(); if (!answered && spell.trim()) answer(0); }}>
        <p className="sub small" style={{ margin: 0 }}>ヒント：{q.hint}</p>
        <input className="spell-input" value={spell} onChange={(e) => setSpell(e.target.value)} disabled={answered}
          autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} lang="en" placeholder="ここに英語で入力" aria-label="つづり" />
        {!answered && <div className="grid2">
          <button type="button" className="btn" onClick={() => answer(0)}>わからない</button>
          <button type="submit" className="btn primary" disabled={!spell.trim()}>答える</button>
        </div>}
        {answered && <p style={{ margin: 0, fontWeight: 700, fontSize: 20, textAlign: 'center' }} lang="en">{q.answerText}</p>}
      </form>
    )}

    {answered && (
      <div className={'feedback ' + (correct ? 'ok' : 'ng')} aria-live="polite">
        <div className="head"><Mascot mood={correct ? 'happy' : 'oops'} size={48} />{correct ? 'せいかい！' : 'おしい！'}</div>
        <p style={{ margin: '6px 0 0', fontWeight: 700 }}>{q.explain}</p>
        {q.example && q.example !== q.prompt && q.example !== q.answerText && (
          <p className="small" style={{ margin: '4px 0 0' }}><span lang="en">{q.example}</span>{q.exampleJa && <span className="sub">　{q.exampleJa}</span>}</p>
        )}
      </div>
    )}
    {answered && <button ref={nextRef} className="btn primary big block" onClick={next}>{idx + 1 >= qs.length ? '結果を見る' : '次へ'}</button>}
  </>);
}
