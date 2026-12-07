import { useEffect, useState } from 'react';
import { LISTENING, SOUND_LESSONS, LEVEL_LABELS, type ListeningItem } from '../data';
import { useStore, useStudyTime } from '../store';
import { matchWords, type MatchResult } from '../lib/match';
import { SpeakButton, TopBar, RateSwitch, Steps, TappableSentence, MatchView } from '../components/ui';
import { SpeakCheck } from '../components/SpeakCheck';
import { RecordPanel } from '../components/RecordPanel';
import { go, useRoute } from '../router';
import { Mascot } from '../components/Mascot';

export const SHADOW_STEPS = [
  { name: 'リスニング', how: '文字を見ずに、まずは3回聞くだけ。どんな場面か想像してみましょう。わからなくても大丈夫。', text: 'hide', rec: false },
  { name: 'マンブリング', how: '声は出さずに、口の中でモゴモゴと音に合わせます。リズムと音の高さに集中。', text: 'hide', rec: false },
  { name: 'パラレルリーディング', how: '英文を見ながら、音声と同時に声に出して読みます。音の変化（下のヒント）に注意。', text: 'show', rec: false },
  { name: 'プロソディ・シャドーイング', how: '文字を見ずに、音声のすぐ後を追いかけて言います。意味より「音・リズム・抑揚」をまねる。', text: 'hide', rec: true },
  { name: 'コンテンツ・シャドーイング', how: '今度は意味を思い浮かべながらシャドーイング。日本語訳をヒントにどうぞ。', text: 'ja', rec: true },
  { name: 'なりきり音読', how: '話し手になりきって、気持ちを込めて音読します。表情や身ぶりもつけてOK。', text: 'show', rec: true },
  { name: 'リテリング', how: '英文を見ずに、内容を自分の言葉で言ってみます。完璧じゃなくて大丈夫。', text: 'ja', rec: false },
] as const;

export function pickListening(level: number, counts: Record<string, number>): ListeningItem {
  const n = (l: ListeningItem) => counts['listen:' + l.id] ?? 0;
  const pool = LISTENING.filter((l) => l.level <= level);
  const atLevel = pool.filter((l) => l.level === level);
  const base = atLevel.some((l) => n(l) < 5) ? atLevel : pool;
  // 練習途中（1〜4回）の素材を優先してくり返し、次に回数の少ないもの
  const inProgress = (l: ListeningItem) => (n(l) > 0 && n(l) < 5 ? 0 : 1);
  return [...base].sort((a, b) => inProgress(a) - inProgress(b) || n(a) - n(b) || a.id.localeCompare(b.id))[0];
}

export default function Listening({ embedded = false }: { embedded?: boolean }) {
  const { params } = useRoute();
  const { profile, playCounts, loaded } = useStore();
  if (!loaded) return <div className="screen"><p>読み込み中…</p></div>;
  if (embedded) return <Shadow item={pickListening(profile.level, playCounts)} embedded />;
  const id = params.get('id');
  const tab = params.get('tab');
  if (id) {
    const item = LISTENING.find((l) => l.id === id);
    if (item) return <Shadow item={item} />;
  }
  if (tab === 'sound') return <SoundLessons />;
  if (tab === 'dict') return <Dictation />;
  return <ListenHub />;
}

function ListenHub() {
  const { profile, playCounts } = useStore();
  const [lv, setLv] = useState<number>(profile.level);
  return (
    <div className="screen">
      <TopBar title="耳トレ（シャドーイング）" back="#/learn" />
      <div className="grid2">
        <button className="btn" onClick={() => go('#/listen?tab=sound')}>音の変化レッスン</button>
        <button className="btn" onClick={() => go('#/listen?tab=dict')}>ディクテーション</button>
      </div>
      <p className="sub small">同じ素材を5〜10回くり返すのが上達の近道。数字は練習した回数です。</p>
      <div className="row">{[0, 1, 2].map((l) => <button key={l} className={'btn sm' + (lv === l ? ' on' : '')} onClick={() => setLv(l)}>{LEVEL_LABELS[l]}</button>)}</div>
      <div className="list">
        {LISTENING.filter((l) => l.level === lv).map((l) => {
          const n = playCounts['listen:' + l.id] ?? 0;
          return (
            <button key={l.id} className="list-item" onClick={() => go('#/listen?id=' + l.id)}>
              <span className="grow">{l.en}<br /><span className="sub small">{l.ja}</span></span>
              <span className={'pill ' + (n >= 5 ? 'green' : n ? '' : 'gray')}>{n}回</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Shadow({ item, embedded = false }: { item: ListeningItem; embedded?: boolean }) {
  useStudyTime('listen');
  const { profile, playCounts, incPlay, addXP, log } = useStore();
  const [step, setStep] = useState(0);
  const [reveal, setReveal] = useState(false);
  const [finished, setFinished] = useState(false);
  const [plays, setPlays] = useState(0);
  useEffect(() => { setStep(0); setReveal(false); setFinished(false); setPlays(0); }, [item.id]);
  const s = SHADOW_STEPS[step];
  const count = playCounts['listen:' + item.id] ?? 0;
  const beginner = profile.level === 0;

  const complete = () => {
    incPlay('listen:' + item.id);
    addXP(20);
    setFinished(true);
  };
  const nextStep = () => { addXP(5); setReveal(false); setPlays(0); if (step < 6) setStep(step + 1); else complete(); };

  if (finished) {
    return (
      <div className={'screen' + (embedded ? ' noTab' : '')}>
        {!embedded && <TopBar title="耳トレ" back="#/listen" />}
        <div className="card hero center">
          <Mascot mood="cheer" size={120} className="pop" />
          <h2>この素材 {count}回目 クリア！</h2>
          <p className="sub">目安は5〜10回。同じ素材をくり返すと、音が「勝手に聞こえる」ようになります。</p>
          <button className="btn primary block" onClick={() => { setFinished(false); setStep(beginner ? 0 : 3); }}>同じ素材をもう一回</button>
          {!embedded && <button className="btn block" onClick={() => go('#/listen')}>ほかの素材を選ぶ</button>}
        </div>
      </div>
    );
  }

  return (
    <div className={'screen' + (embedded ? ' noTab' : '')}>
      {!embedded && <TopBar title="耳トレ" back="#/listen" />}
      <div className="row"><span className="pill">{LEVEL_LABELS[item.level]}</span><span className="pill gray">練習 {count}回目</span><span className="spacer" /><span className="sub small">ステップ {step + 1}/7</span></div>
      <Steps total={7} cur={step} />
      <div className="card">
        <h2>{['①', '②', '③', '④', '⑤', '⑥', '⑦'][step]} {s.name}{beginner && step >= 3 ? <span className="pill gray" style={{ marginLeft: 8 }}>慣れてきたら</span> : null}</h2>
        <p>{s.how}</p>
      </div>
      <RateSwitch />
      <SpeakButton text={item.en} label={`▶ 再生（${plays}回）`} className="btn blue big block" onPlay={() => setPlays(plays + 1)} />

      <div className="card">
        {s.text === 'show' || reveal ? <TappableSentence text={item.en} /> : <p className="sub">（英文はかくしています）</p>}
        {(s.text !== 'hide' || reveal) && <p className="ja">{item.ja}</p>}
        {s.text !== 'show' && !reveal && <button className="btn sm" onClick={() => setReveal(true)}>英文と訳を見る</button>}
        {(step >= 2 || reveal) && <p className="small">音のヒント：<span className="hl">{item.focus}</span></p>}
      </div>

      {s.rec && <RecordPanel itemId={'listen:' + item.id} text={item.en} />}
      {step >= 2 && <SpeakCheck target={item.en} pass={step === 6 ? 60 : 80} label={step === 6 ? '自分の言葉で言ってみる' : '言ってみる（一致率チェック）'}
        onResult={(r) => log({ mode: 'listen', match: r.rate, missed: r.missed })} />}

      {beginner && step === 2 && (
        <div className="notice green">入門レベルは③まででOK！「この素材を完了」で次へ進めます。慣れてきたら④以降にも挑戦しましょう。</div>
      )}
      <div className="grid2">
        {beginner && step === 2 ? <button className="btn green" onClick={complete}>この素材を完了</button>
          : <button className="btn" disabled={step === 0} onClick={() => setStep(step - 1)}>← 前へ</button>}
        <button className="btn primary" onClick={nextStep}>{step < 6 ? '次のステップ →' : '完了！'}</button>
      </div>
    </div>
  );
}

function SoundLessons() {
  useStudyTime('listen');
  const [open, setOpen] = useState<string | null>(SOUND_LESSONS[0].id);
  return (
    <div className="screen">
      <TopBar title="音の変化ミニレッスン" back="#/listen" />
      <p className="sub small">英語は単語をつなげて・飲み込んで・弱く読みます。仕組みを知ると聞き取りがぐっと楽になります。ゆっくり（0.6倍）とふつう（1.0倍）で聞き比べましょう。</p>
      {SOUND_LESSONS.map((l) => (
        <div key={l.id} className="card">
          <button className="row btn ghost" style={{ justifyContent: 'flex-start', padding: 0 }} onClick={() => setOpen(open === l.id ? null : l.id)}>
            <span className="pill">{l.type}</span><b className="grow" style={{ textAlign: 'left' }}>{l.title}</b><span>{open === l.id ? '▲' : '▼'}</span>
          </button>
          {open === l.id && (
            <>
              <p>{l.explain}</p>
              {l.examples.map((e) => (
                <div key={e.en} className="row wrap" style={{ borderTop: '2px dashed #C9C8DE', paddingTop: 8 }}>
                  <span className="grow"><b className="mid-en">{e.en}</b><br /><span className="hl">{e.note}</span></span>
                  <SpeakButton text={e.en} rate={0.6} label="▶ 0.6" className="btn sm" />
                  <SpeakButton text={e.en} rate={1.0} label="▶ 1.0" className="btn sm blue" />
                </div>
              ))}
            </>
          )}
        </div>
      ))}
    </div>
  );
}

function Dictation() {
  useStudyTime('listen');
  const { profile, log } = useStore();
  const pool = LISTENING.filter((l) => l.level <= profile.level + 1);
  const [item, setItem] = useState(() => pool[Math.floor(Math.random() * pool.length)]);
  const [text, setText] = useState('');
  const [res, setRes] = useState<MatchResult | null>(null);
  const nextItem = () => { setItem(pool[Math.floor(Math.random() * pool.length)]); setText(''); setRes(null); };
  return (
    <div className="screen">
      <TopBar title="ディクテーション" back="#/listen" />
      <p className="sub small">聞こえた英語をそのまま書き取ります。何度聞いてもOK。スペルは多少違っても大丈夫。聞こえた音を書いてみましょう。</p>
      <RateSwitch />
      <SpeakButton text={item.en} label="▶ 聞く" className="btn blue big block" />
      <textarea placeholder="聞こえた英文を書く" value={text} onChange={(e) => setText(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      {!res ? (
        <button className="btn primary block" disabled={!text.trim()} onClick={() => {
          const r = matchWords(item.en, text);
          setRes(r);
          log({ mode: 'listen', correct: r.rate >= 80 ? 1 : 0, total: 1, match: r.rate, missed: r.missed });
        }}>答え合わせ</button>
      ) : (
        <div className="card">
          <b style={{ fontSize: 26 }}>{res.rate}%</b>
          <MatchView words={res.words} />
          <p className="ja">{item.ja}</p>
          <p className="small"><span className="hl">{item.focus}</span></p>
          {res.missed.length > 0 && <p className="sub small">聞き取れなかった語：{res.missed.join(', ')}</p>}
          <button className="btn primary block" onClick={nextItem}>次の文へ</button>
        </div>
      )}
    </div>
  );
}
