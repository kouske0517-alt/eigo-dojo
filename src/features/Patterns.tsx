import { useEffect, useMemo, useState } from 'react';
import { PATTERNS, LEVEL_LABELS, type Pattern } from '../data';
import { useStore, useStudyTime } from '../store';
import { shuffle } from '../lib/queue';
import { autoSpeak } from '../lib/speech';
import { SpeakButton, TopBar, Steps } from '../components/ui';
import { SpeakCheck } from '../components/SpeakCheck';
import { Corrector } from '../components/Corrector';
import { go, useRoute } from '../router';
import { Mascot } from '../components/Mascot';

export function pickPattern(level: number, counts: Record<string, number>): Pattern {
  const n = (p: Pattern) => counts['pattern:' + p.id] ?? 0;
  const pool = PATTERNS.filter((p) => p.level <= level);
  return [...pool].sort((a, b) => n(a) - n(b) || a.level - b.level)[0] ?? PATTERNS[0];
}

/** 並べ替え用のカード（句読点は最後の語にくっつけたまま） */
export function toCards(en: string): string[] {
  return en.split(' ').filter(Boolean);
}

export default function Patterns({ embedded = false }: { embedded?: boolean }) {
  const { params } = useRoute();
  const { profile, playCounts } = useStore();
  if (embedded) return <Lesson p={pickPattern(profile.level, playCounts)} embedded />;
  const p = PATTERNS.find((x) => x.id === params.get('id'));
  if (p) return <Lesson p={p} />;
  const groups = [...new Set(PATTERNS.map((x) => x.group))];
  return (
    <div className="screen">
      <TopBar title="文章の型" back="#/learn" />
      <p className="sub small">英語の「型」を覚えると、単語を入れ替えるだけで言えることが一気に増えます。</p>
      {groups.map((g) => (
        <div key={g} className="list">
          <h3>{g}</h3>
          {PATTERNS.filter((x) => x.group === g).map((x) => {
            const n = playCounts['pattern:' + x.id] ?? 0;
            return (
              <button key={x.id} className="list-item" onClick={() => go('#/pattern?id=' + x.id)}>
                <span className="grow"><b>{x.name}</b><br /><span className="sub small">{x.form}</span></span>
                <span className="pill gray">{LEVEL_LABELS[x.level]}</span>{n > 0 && <span className="pill green">{n}回</span>}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Lesson({ p, embedded = false }: { p: Pattern; embedded?: boolean }) {
  useStudyTime('pattern');
  const { incPlay, log, addXP } = useStore();
  const [step, setStep] = useState(0); // 0:解説 1..n:並べ替え n+1:自分の文
  useEffect(() => setStep(0), [p.id]);
  const n = p.examples.length;

  return (
    <div className={'screen' + (embedded ? ' noTab' : '')}>
      {!embedded && <TopBar title="文章の型" back="#/pattern" />}
      <Steps total={n + 2} cur={step} />
      <div className="card">
        <span className="pill">{p.group}</span>
        <h2>{p.name}</h2>
        <p className="mid-en" style={{ color: 'var(--ink-2)' }}>{p.form}</p>
        {step === 0 && <p>{p.explain}</p>}
      </div>
      {step === 0 && (
        <>
          {p.examples.map((e) => (
            <div key={e.en} className="card" style={{ padding: 12 }}>
              <div className="row"><p className="mid-en grow">{e.en}</p><SpeakButton text={e.en} label="▶" className="btn sm blue" /></div>
              <p className="ja">{e.ja}</p>
            </div>
          ))}
          <button className="btn primary big block" onClick={() => setStep(1)}>並べ替えで組み立てる →</button>
        </>
      )}
      {step >= 1 && step <= n && (
        <Build key={p.id + step} ex={p.examples[step - 1]} onDone={(ok) => { log({ mode: 'pattern', total: 1, correct: ok ? 1 : 0 }); setStep(step + 1); }} />
      )}
      {step === n + 1 && (
        <>
          <div className="card">
            <h3>仕上げ：この型で自分のことを1文</h3>
            <p className="sub small">例：{p.examples[0].en}　→ 単語を入れ替えて、自分のことにしてみよう。</p>
          </div>
          <Corrector hint={`${p.name}（${p.form}）`} placeholder={p.examples[0].en} />
          <button className="btn primary big block" onClick={() => { incPlay('pattern:' + p.id); addXP(20); setStep(n + 2); }}>この型を完了</button>
        </>
      )}
      {step === n + 2 && (
        <div className="card hero center">
          <Mascot mood="cheer" size={120} className="pop" />
          <h2>「{p.name}」完了！</h2>
          <p className="sub small">型は何度もくり返すほど口から自然に出ます。数日後にまた練習しましょう。</p>
          {!embedded && <button className="btn primary block" onClick={() => go('#/pattern')}>ほかの型へ</button>}
          <button className="btn block" onClick={() => setStep(1)}>もう一度組み立てる</button>
        </div>
      )}
    </div>
  );
}

function Build({ ex, onDone }: { ex: { en: string; ja: string }; onDone: (ok: boolean) => void }) {
  const { profile } = useStore();
  const answer = useMemo(() => toCards(ex.en), [ex.en]);
  const cards = useMemo(() => {
    let s = shuffle(answer.map((t, i) => ({ t, i })));
    if (s.every((c, k) => c.i === k) && s.length > 1) s = [...s.slice(1), s[0]];
    return s;
  }, [answer]);
  const [picked, setPicked] = useState<number[]>([]);
  const [result, setResult] = useState<null | boolean>(null);
  const built = picked.map((k) => cards[k].t);
  const complete = picked.length === cards.length;

  useEffect(() => {
    if (!complete || result !== null) return;
    const ok = built.join(' ') === answer.join(' ');
    setResult(ok);
    if (ok) autoSpeak(ex.en, profile.settings.rate);
  }, [complete]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="card">
        <p className="sub small">日本語に合うように、カードをタップして並べよう</p>
        <p style={{ fontSize: 20, fontWeight: 700 }}>{ex.ja}</p>
        <div className="answer-line">
          {built.map((t, i) => <button key={i} className="chip" onClick={() => { if (result === null) setPicked(picked.slice(0, i)); }}>{t}</button>)}
        </div>
        <div className="chips">
          {cards.map((c, k) => (
            <button key={k} className={'chip' + (picked.includes(k) ? ' used' : '')} disabled={picked.includes(k) || result !== null} onClick={() => setPicked([...picked, k])}>{c.t}</button>
          ))}
        </div>
        {picked.length > 0 && result === null && <button className="btn sm" onClick={() => setPicked([])}>やり直す</button>}
      </div>
      {result !== null && (
        <>
          <div className={'result pop ' + (result ? 'ok' : 'ng')} role="status"><Mascot mood={result ? 'happy' : 'oops'} size={56} /><span>{result ? '正解！いいね！' : 'おしい！正しい順番はこちら'}</span></div>
          <div className="card">
            <div className="row"><p className="mid-en grow">{ex.en}</p><SpeakButton text={ex.en} label="▶" className="btn sm blue" /></div>
          </div>
          <SpeakCheck target={ex.en} label="声に出して言ってみる" />
          <div className="grid2">
            <button className="btn" onClick={() => { setPicked([]); setResult(null); }}>もう一度</button>
            <button className="btn primary" onClick={() => onDone(result)}>次へ →</button>
          </div>
        </>
      )}
    </>
  );
}
