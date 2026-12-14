import { useEffect, useMemo, useState } from 'react';
import { WORDS, type Word } from '../data';
import { useStore, useStudyTime } from '../store';
import { pickWords, questionType, type QType, type QueueItem } from '../lib/queue';
import type { Grade } from '../lib/srs';
import { SpeakButton, TopBar } from '../components/ui';
import { autoSpeak } from '../lib/speech';
import { Mascot } from '../components/Mascot';

const GRADES: { g: Grade; label: string; sub: string; cls: string }[] = [
  { g: 0, label: 'もう一回', sub: '10分後', cls: 'btn red' },
  { g: 1, label: '難しい', sub: '少し後', cls: 'btn' },
  { g: 2, label: 'OK', sub: '数日後', cls: 'btn green' },
  { g: 3, label: '簡単', sub: 'ずっと後', cls: 'btn blue' },
];

const Q_LABEL: Record<QType, string> = {
  audio: '音を聞いて意味を思い出す', en2ja: '英語 → 意味', ja2en: '意味 → 英語', cloze: '例文の穴埋め',
};

function clozeOf(w: Word): string | null {
  const re = new RegExp(`\\b${w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
  return re.test(w.chunk) ? w.chunk.replace(re, '＿＿＿') : null;
}

export default function Vocab({ embedded = false }: { embedded?: boolean }) {
  useStudyTime('vocab');
  const { cards, profile, userWords, grade, log, loaded } = useStore();
  const allWords = useMemo<Word[]>(() => [
    ...userWords.map((u) => ({ id: u.id, word: u.word, pos: '追加', meaning: u.meaning || '（意味は未登録）', chunk: u.chunk || u.word, chunkJa: u.chunkJa, rank: 0, level: 0 as const })),
    ...WORDS,
  ], [userWords]);
  const [queue, setQueue] = useState<QueueItem[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [shown, setShown] = useState(false);
  const [retried] = useState(() => new Set<string>());
  const [done, setDone] = useState({ n: 0, ok: 0 });

  useEffect(() => {
    if (loaded && !queue) setQueue(pickWords(allWords, cards, profile.level, new Date(), 20));
  }, [loaded, queue, allWords, cards, profile.level]);

  if (!queue) return <div className="screen"><p>読み込み中…</p></div>;
  const q = queue;
  const item = q[idx];

  const more = () => {
    setQueue(pickWords(allWords, cards, profile.level, new Date(), 10, 5));
    setIdx(0); setShown(false);
  };

  if (!item) {
    return (
      <div className={'screen' + (embedded ? ' noTab' : '')}>
        {!embedded && <TopBar title="単語" />}
        <div className="card hero center">
          <Mascot mood={done.n ? 'cheer' : 'happy'} size={120} className="pop" />
          <h2>{done.n ? `${done.n}語 おつかれさま！` : '今日の復習は終わっています'}</h2>
          {done.n > 0 && <p className="sub">OK以上：{done.ok} / {done.n}</p>}
          <p className="sub small">完璧じゃなくて大丈夫。間隔を空けて、また思い出すことで定着します。</p>
          <button className="btn primary block" onClick={more}>新しい語をあと5語</button>
        </div>
      </div>
    );
  }

  const w = item.word;
  const key = 'word:' + w.id;
  let type = questionType(cards[key], profile.level, w.rank + (cards[key]?.reps ?? 0));
  const cloze = clozeOf(w);
  if (type === 'cloze' && !cloze) type = 'en2ja';
  if (type === 'audio' && profile.settings.silent) type = 'en2ja'; // 音なしモード

  const answer = (g: Grade) => {
    grade(key, g);
    log({ mode: 'vocab', correct: g >= 2 ? 1 : 0, total: 1, learned: g >= 2 ? [key] : [] });
    setDone((d) => ({ n: d.n + 1, ok: d.ok + (g >= 2 ? 1 : 0) }));
    if (g === 0 && !retried.has(key)) { retried.add(key); setQueue([...q, item]); }
    setShown(false);
    setIdx(idx + 1);
  };

  return (
    <div className={'screen' + (embedded ? ' noTab' : '')}>
      {!embedded && <TopBar title="単語" />}
      <div className="row">
        <span className={'pill ' + (item.isNew ? '' : 'green')}>{item.isNew ? '新しい語' : '復習'}</span>
        <span className="pill gray">{Q_LABEL[type]}</span>
        <span className="spacer" /><span className="sub small">{idx + 1} / {q.length}</span>
      </div>
      <div className="bar"><i style={{ width: `${(idx / q.length) * 100}%` }} /></div>

      <div className="card center" style={{ minHeight: 210, justifyContent: 'center', boxShadow: 'var(--lift)' }}>
        {type === 'audio' && <><p className="sub">聞こえた語の意味は？</p><SpeakButton key={w.id} text={w.word} label="▶ もう一度聞く" /><AutoPlay text={w.word} id={w.id + idx} /></>}
        {type === 'en2ja' && <><p className="big-en">{w.word}</p><SpeakButton text={w.word} label="▶ 発音" className="btn sm" /></>}
        {type === 'ja2en' && <><p className="sub">この意味の英語は？</p><p className="big-en" style={{ fontSize: 22 }}>{w.meaning}</p></>}
        {type === 'cloze' && <><p className="sub">＿＿＿に入る語は？</p><p className="mid-en">{cloze}</p><p className="ja">{w.chunkJa}</p></>}
      </div>

      {shown ? (
        <>
          <div className="card">
            <div className="row"><span className="big-en grow">{w.word}</span><span className="pill gray">{w.pos}</span></div>
            <p style={{ fontSize: 18 }}>{w.meaning}</p>
            <div className="row"><p className="mid-en grow">{w.chunk}</p><SpeakButton text={w.chunk} label="▶" className="btn sm blue" /></div>
            {w.chunkJa && <p className="ja">{w.chunkJa}</p>}
          </div>
          <p className="sub small center">思い出せた？ 自分で判定してください</p>
          <div className="grid4">
            {GRADES.map((x) => <button key={x.g} className={x.cls} onClick={() => answer(x.g)}>{x.label}<small>{x.sub}</small></button>)}
          </div>
        </>
      ) : (
        <button className="btn primary big block" onClick={() => { setShown(true); autoSpeak(w.chunk, profile.settings.rate); }}>答えを見る</button>
      )}
    </div>
  );
}

export function AutoPlay({ text, id }: { text: string; id: string }) {
  const { profile } = useStore();
  useEffect(() => {
    const t = setTimeout(() => autoSpeak(text, profile.settings.rate), 250);
    return () => clearTimeout(t);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
