import { useEffect, useMemo, useState } from 'react';
import { PHRASES, SCENE_LABEL, type Phrase, type Scene } from '../data';
import { useStore, useStudyTime } from '../store';
import { isDue } from '../lib/srs';
import { shuffle } from '../lib/queue';
import { autoSpeak } from '../lib/speech';
import { SpeakButton, TopBar, TappableSentence } from '../components/ui';
import { SpeakCheck } from '../components/SpeakCheck';
import { go, useRoute } from '../router';
import { Mascot } from '../components/Mascot';

type Stage = 'choice' | 'hint' | 'free';
const STAGE_LABEL: Record<Stage, string> = { choice: '① 選択肢', hint: '② ヒント', free: '③ 自力' };

export function pickPhrases(cards: Record<string, { due: number; reps: number }>, level: number, scene: Scene | 'auto', now: Date, limit = 10): Phrase[] {
  const pool = PHRASES.filter((p) => scene === 'auto' || p.scene === scene);
  const due = pool.filter((p) => cards['phrase:' + p.id] && isDue(cards['phrase:' + p.id] as never, now))
    .sort((a, b) => cards['phrase:' + a.id].due - cards['phrase:' + b.id].due);
  const fresh = pool.filter((p) => !cards['phrase:' + p.id] && p.level <= level);
  const freshAll = fresh.length ? fresh : pool.filter((p) => !cards['phrase:' + p.id]);
  return [...due, ...freshAll.slice(0, 5)].slice(0, limit);
}

export default function Phrases({ embedded = false }: { embedded?: boolean }) {
  const { params } = useRoute();
  const scene = (embedded ? 'auto' : params.get('scene')) as Scene | 'auto' | null;
  if (!scene) return <SceneSelect />;
  return <Drill scene={scene} embedded={embedded} />;
}

function SceneSelect() {
  const { cards } = useStore();
  const now = new Date();
  return (
    <div className="screen">
      <TopBar title="定型文（瞬間英作文）" back="#/learn" />
      <p className="sub">日本語を見て、英語で言う練習です。最初は選択肢から、慣れたらヒント、最後は自力で。</p>
      <div className="list">
        {(['auto', ...Object.keys(SCENE_LABEL)] as (Scene | 'auto')[]).map((s) => {
          const pool = PHRASES.filter((p) => s === 'auto' || p.scene === s);
          const due = pool.filter((p) => cards['phrase:' + p.id] && isDue(cards['phrase:' + p.id], now)).length;
          const learned = pool.filter((p) => cards['phrase:' + p.id]).length;
          return (
            <button key={s} className="list-item" onClick={() => go('#/phrase?scene=' + s)}>
              <span className="grow"><b>{s === 'auto' ? 'おまかせ（復習＋新しい文）' : SCENE_LABEL[s]}</b><br />
                <span className="sub small">{learned} / {pool.length} 文</span></span>
              {due > 0 && <span className="pill">復習 {due}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Drill({ scene, embedded }: { scene: Scene | 'auto'; embedded: boolean }) {
  useStudyTime('phrase');
  const { cards, profile, grade, log, loaded } = useStore();
  const [queue, setQueue] = useState<Phrase[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [stage, setStage] = useState<Stage>('choice');
  const [result, setResult] = useState<null | boolean>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [drill, setDrill] = useState(false);
  const [score, setScore] = useState({ n: 0, ok: 0 });
  const [retried] = useState(() => new Set<string>());

  useEffect(() => {
    if (loaded && !queue) setQueue(pickPhrases(cards, profile.level, scene, new Date()));
  }, [loaded, queue, cards, profile.level, scene]);

  const p = queue?.[idx];
  useEffect(() => {
    if (!p) return;
    const reps = cards['phrase:' + p.id]?.reps ?? 0;
    setStage(reps === 0 ? 'choice' : reps === 1 ? 'hint' : 'free');
    setResult(null); setPicked(null); setRevealed(false); setDrill(false);
  }, [p?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const choices = useMemo(() => {
    if (!p) return [];
    const others = shuffle(PHRASES.filter((x) => x.id !== p.id && x.scene === p.scene && x.en.split(' ').length > 1)).slice(0, 2).map((x) => x.en);
    return shuffle([p.en, ...others]);
  }, [p]);

  if (!queue) return <div className="screen"><p>読み込み中…</p></div>;
  const title = scene === 'auto' ? '定型文' : SCENE_LABEL[scene];

  if (!p) {
    return (
      <div className={'screen' + (embedded ? ' noTab' : '')}>
        {!embedded && <TopBar title={title} back="#/phrase" />}
        <div className="card hero center">
          <Mascot mood={score.n ? 'cheer' : 'happy'} size={120} className="pop" />
          <h2>{score.n ? `${score.n}文 おつかれさま！` : 'このシーンの復習は終わっています'}</h2>
          {score.n > 0 && <p className="sub">言えた：{score.ok} / {score.n}</p>}
          <p className="sub small">言えなかった文は、間隔を空けてまた出てきます。</p>
          <button className="btn primary block" onClick={() => { setQueue(pickPhrases(cards, 2, scene, new Date())); setIdx(0); }}>もう少しやる</button>
        </div>
      </div>
    );
  }

  const finish = (ok: boolean, match?: number, missed?: string[]) => {
    if (result !== null) return;
    setResult(ok);
    grade('phrase:' + p.id, ok ? 2 : 0);
    log({ mode: 'phrase', correct: ok ? 1 : 0, total: 1, match, missed, learned: ok ? ['phrase:' + p.id] : [] });
    setScore((s) => ({ n: s.n + 1, ok: s.ok + (ok ? 1 : 0) }));
    autoSpeak(p.en, profile.settings.rate);
  };
  const next = () => {
    if (result === false && !retried.has(p.id)) { retried.add(p.id); setQueue([...queue, p]); }
    setIdx(idx + 1);
  };
  const words = p.en.split(' ');

  return (
    <div className={'screen' + (embedded ? ' noTab' : '')}>
      {!embedded && <TopBar title={title} back="#/phrase" />}
      <div className="row">
        {(['choice', 'hint', 'free'] as Stage[]).map((s) => (
          <button key={s} className={'btn sm' + (stage === s ? ' on' : '')} disabled={result !== null} onClick={() => setStage(s)}>{STAGE_LABEL[s]}</button>
        ))}
        <span className="spacer" /><span className="sub small">{idx + 1}/{queue.length}</span>
      </div>
      <div className="card">
        <span className="pill gray">{SCENE_LABEL[p.scene]}</span>
        <p style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.5 }}>{p.ja}</p>
        {stage === 'hint' && result === null && (
          <p className="mid-en">{words[0]} {words.slice(1).map((w) => '＿'.repeat(Math.min(4, Math.max(2, Math.ceil(w.length / 2))))).join(' ')}</p>
        )}
      </div>

      {result === null && stage === 'choice' && (
        <div className="list">
          {choices.map((c) => (
            <button key={c} className="list-item" style={{ fontSize: 18 }} onClick={() => { setPicked(c); finish(c === p.en); }}>{c}</button>
          ))}
        </div>
      )}

      {result === null && stage !== 'choice' && (
        <>
          <SpeakCheck target={p.en} onResult={(r) => finish(r.rate >= 80, r.rate, r.missed)} />
          {!revealed ? (
            <button className="btn block" onClick={() => setRevealed(true)}>答えを見る</button>
          ) : (
            <div className="card">
              <p className="mid-en">{p.en}</p>
              <div className="grid2">
                <button className="btn" onClick={() => finish(false)}>言えなかった</button>
                <button className="btn green" onClick={() => finish(true)}>言えた</button>
              </div>
            </div>
          )}
        </>
      )}

      {result !== null && (
        <>
          <div className={'result pop ' + (result ? 'ok' : 'ng')} role="status">
            <Mascot mood={result ? 'happy' : 'oops'} size={56} />
            <span>{result ? '正解！いいね！' : picked ? <>おしい！<br /><span className="small">選んだ答え：{picked}</span></> : <>次はきっと言える！<br /><span className="small">あとでもう一度出すね</span></>}</span>
          </div>
          <div className="card">
            <TappableSentence text={p.en} />
            <p className="ja">{p.ja}</p>
            <div className="row"><SpeakButton text={p.en} label="▶ もう一度" /><span className="sub small">単語をタップで単語帳に追加</span></div>
          </div>
          {stage === 'choice' && <SpeakCheck target={p.en} label="声に出して言ってみる" />}
          {p.slot && (drill ? <SlotDrill p={p} /> : <button className="btn block" onClick={() => setDrill(true)}>単語を入れ替えて練習</button>)}
          <button className="btn primary big block" onClick={next}>次へ →</button>
        </>
      )}
    </div>
  );
}

function SlotDrill({ p }: { p: Phrase }) {
  const [i, setI] = useState(0);
  const [show, setShow] = useState(false);
  const opts = p.slot!.options;
  const o = opts[i % opts.length];
  const en = p.en.replace(p.slot!.en, o.en);
  const ja = p.ja.replace(p.slot!.ja, o.ja);
  return (
    <div className="card">
      <h3>入れ替えドリル（{(i % opts.length) + 1}/{opts.length}）</h3>
      <p style={{ fontSize: 19, fontWeight: 700 }}>{ja}</p>
      {show ? <><p className="mid-en">{en}</p><SpeakButton text={en} /></> : <button className="btn" onClick={() => setShow(true)}>答えを見る</button>}
      <SpeakCheck target={en} />
      <button className="btn" onClick={() => { setI(i + 1); setShow(false); }}>次の入れ替え</button>
    </div>
  );
}
