import { useEffect, useRef, useState } from 'react';
import { useStore, useStudyTime } from '../store';
import { loadVideos, saveVideos, parseYouTubeId, splitTranscript, type Video as V, type Sentence } from '../lib/video';
import { loadYouTubeApi } from '../lib/youtube';
import { SpeakButton, TopBar, TappableSentence, useInterval } from '../components/ui';
import { SpeakCheck } from '../components/SpeakCheck';
import { RecordPanel } from '../components/RecordPanel';
import { go, useRoute } from '../router';

const STEPS = [
  { title: '1回目：字幕なしで雰囲気をつかむ', how: 'わからなくてOK。話している場面・気持ち・知っている単語を拾うつもりで、最後まで見ます。' },
  { title: '2回目：英語字幕で見る', how: '動画の「CC（字幕）」ボタンで英語字幕をオンに。下に貼った字幕テキストを見ながらでもOK。' },
  { title: '3回目：知らない語を単語帳へ', how: '下の字幕の単語をタップすると単語帳に追加できます。全部ではなく、よく出てくる語・使いたい語だけで十分。' },
  { title: '4回目以降：1文ずつシャドーイング', how: '1文ずつ再生して、すぐあとを追いかけて言います。区間リピートと0.75倍速を使いましょう。' },
];

export default function Video({ embedded = false }: { embedded?: boolean }) {
  const { params } = useRoute();
  const [videos, setVideos] = useState<V[]>(loadVideos);
  const update = (v: V[]) => { setVideos(v); saveVideos(v); };
  if (embedded) {
    const pick = [...videos].sort((a, b) => (a.views >= 10 ? 1 : 0) - (b.views >= 10 ? 1 : 0) || b.createdAt - a.createdAt)[0];
    if (!pick) return <div className="screen noTab"><VideoGuide /><AddVideo onAdd={(v) => update([v, ...videos])} /></div>;
    return <Detail v={pick} onChange={(nv) => update(videos.map((x) => (x.id === nv.id ? nv : x)))} embedded />;
  }
  const v = videos.find((x) => x.id === params.get('id'));
  if (v) return <Detail v={v} onChange={(nv) => update(videos.map((x) => (x.id === nv.id ? nv : x)))} onDelete={() => { update(videos.filter((x) => x.id !== v.id)); go('#/video'); }} />;
  return (
    <div className="screen">
      <TopBar title="海外動画" back="#/learn" />
      {videos.length > 0 && (
        <div className="list">
          {videos.map((x) => (
            <button key={x.id} className="list-item" onClick={() => go('#/video?id=' + x.id)}>
              <img src={`https://i.ytimg.com/vi/${x.ytId}/default.jpg`} alt="" width={64} height={48} style={{ borderRadius: 8, objectFit: 'cover' }} />
              <span className="grow"><b>{x.title}</b><br /><span className="sub small">{x.sentences.length ? `字幕 ${x.sentences.length}文` : '字幕なし'}</span></span>
              <span className={'pill ' + (x.views >= 5 ? 'green' : 'gray')}>{x.views}回</span>
            </button>
          ))}
        </div>
      )}
      <AddVideo onAdd={(nv) => { update([nv, ...videos]); go('#/video?id=' + nv.id); }} />
      <VideoGuide />
    </div>
  );
}

function VideoGuide() {
  return (
    <details className="card" open={false}>
      <summary><b>📖 初心者向け：動画の選び方</b></summary>
      <ul style={{ lineHeight: 1.8, paddingLeft: 20, margin: 0 }}>
        <li><b>短い動画</b>（3〜5分）から。長い動画は好きな1〜2分だけ切り取ってもOK（区間リピート）。</li>
        <li><b>学習者向けにゆっくり話すチャンネル</b>を選ぶ。YouTube で「English listening for beginners」「slow English conversation」「easy English」などで検索。</li>
        <li><b>字幕（CC）つき</b>の動画を選ぶ。自動生成ではない字幕だとより正確です。</li>
        <li>自分の<b>好きな話題・仕事に関係する話題</b>を。興味があるほど続きます。</li>
        <li>6割わかれば十分。1本を<b>5〜10回</b>くり返す方が、たくさん見るより効果的です。</li>
        <li>字幕テキストは、YouTube の「…」→「文字起こしを表示」からコピーして貼れます（動画や字幕はアプリに保存されず、貼ったテキストだけがこの端末に保存されます）。</li>
      </ul>
    </details>
  );
}

function AddVideo({ onAdd }: { onAdd: (v: V) => void }) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [tr, setTr] = useState('');
  const [err, setErr] = useState('');
  return (
    <div className="card">
      <h3>＋ 動画を追加</h3>
      <input type="url" placeholder="YouTube の URL を貼る" value={url} onChange={(e) => setUrl(e.target.value)} />
      <input type="text" placeholder="タイトル（自分用のメモ）" value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea placeholder="（任意）英語の字幕テキストを貼る。時刻つきでもOK" value={tr} onChange={(e) => setTr(e.target.value)} />
      {err && <p className="notice red">{err}</p>}
      <button className="btn primary block" onClick={() => {
        const id = parseYouTubeId(url);
        if (!id) return setErr('YouTube の URL を確認してください（例：https://www.youtube.com/watch?v=…）');
        onAdd({ id: 'v' + Date.now(), ytId: id, title: title.trim() || 'YouTube ' + id, transcript: tr, sentences: splitTranscript(tr), views: 0, createdAt: Date.now() });
        setUrl(''); setTitle(''); setTr(''); setErr('');
      }}>追加する</button>
    </div>
  );
}

function Detail({ v, onChange, onDelete, embedded = false }: { v: V; onChange: (v: V) => void; onDelete?: () => void; embedded?: boolean }) {
  useStudyTime('video');
  const { addXP } = useStore();
  const holder = useRef<HTMLDivElement>(null);
  const player = useRef<any>(null);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');
  const [rate, setRate] = useState(1);
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const [loop, setLoop] = useState(false);
  const [stopAt, setStopAt] = useState<number | null>(null);
  const [cur, setCur] = useState(0);
  const [editing, setEditing] = useState(false);
  const [tr, setTr] = useState(v.transcript);
  const [stepView, setStepView] = useState(Math.min(v.views, 3));
  const [sel, setSel] = useState<number | null>(null);

  useEffect(() => { setStepView(Math.min(v.views, 3)); }, [v.views]);

  useEffect(() => {
    let alive = true;
    setReady(false); setErr('');
    loadYouTubeApi().then((YT) => {
      if (!alive || !holder.current) return;
      const el = document.createElement('div');
      holder.current.innerHTML = '';
      holder.current.appendChild(el);
      player.current = new YT.Player(el, {
        videoId: v.ytId, width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1, cc_load_policy: stepView === 1 ? 1 : 0, cc_lang_pref: 'en', hl: 'ja' },
        events: { onReady: () => alive && setReady(true), onError: () => alive && setErr('この動画は埋め込み再生できません。別の動画を試してください') },
      });
    }).catch((e) => alive && setErr(e.message));
    return () => { alive = false; try { player.current?.destroy(); } catch { /* noop */ } player.current = null; };
  }, [v.ytId, stepView === 1]); // eslint-disable-line react-hooks/exhaustive-deps

  useInterval(() => {
    const p = player.current;
    if (!ready || !p?.getCurrentTime) return;
    const t = p.getCurrentTime();
    setCur(t);
    if (stopAt != null && t >= stopAt) {
      if (loop && sel != null) p.seekTo(v.sentences[sel].start ?? 0, true);
      else { p.pauseVideo(); setStopAt(null); }
    } else if (loop && a != null && b != null && b > a && t >= b) p.seekTo(a, true);
  }, ready ? 250 : null);

  const p = () => player.current;
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const sentences = v.sentences;
  const hasTimes = sentences.some((s) => s.start != null);
  const endOf = (i: number) => sentences.slice(i + 1).find((s) => s.start != null)?.start ?? (sentences[i].start ?? 0) + 6;
  const playSentence = (i: number) => {
    setSel(i);
    const s = sentences[i];
    if (s.start == null || !ready) return;
    p().setPlaybackRate(rate);
    p().seekTo(Math.max(0, s.start - 0.2), true);
    p().playVideo();
    setStopAt(endOf(i));
  };
  const st = STEPS[stepView];

  return (
    <div className={'screen' + (embedded ? ' noTab' : '')}>
      {!embedded && <TopBar title={v.title} back="#/video" />}
      {embedded && <h2>📺 {v.title}</h2>}
      <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', background: '#000', borderRadius: 12, overflow: 'hidden' }}>
        <div ref={holder} style={{ position: 'absolute', inset: 0 }} />
        {!ready && !err && <p style={{ color: '#fff', position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>読み込み中…</p>}
      </div>
      {err && <p className="notice red">{err}</p>}

      <div className="card">
        <div className="row">
          <button className="btn sm" disabled={!ready} onClick={() => p().seekTo(Math.max(0, p().getCurrentTime() - 5), true)}>⏪ 5秒</button>
          <button className="btn sm blue grow" disabled={!ready} onClick={() => (p().getPlayerState() === 1 ? p().pauseVideo() : p().playVideo())}>▶ / ❚❚</button>
          <button className={'btn sm' + (rate === 0.75 ? ' on' : '')} disabled={!ready} onClick={() => { const r = rate === 1 ? 0.75 : 1; setRate(r); p().setPlaybackRate(r); }}>{rate === 0.75 ? '0.75倍' : '1.0倍'}</button>
        </div>
        <div className="row">
          <button className="btn sm" disabled={!ready} onClick={() => setA(p().getCurrentTime())}>A {a != null ? fmt(a) : '--'}</button>
          <button className="btn sm" disabled={!ready} onClick={() => setB(p().getCurrentTime())}>B {b != null ? fmt(b) : '--'}</button>
          <button className={'btn sm grow' + (loop ? ' on' : '')} onClick={() => setLoop(!loop)}>🔁 区間リピート {loop ? 'ON' : 'OFF'}</button>
        </div>
        <p className="sub small">現在 {fmt(cur)}。A と B を押して区間を決め、リピートをONにすると同じ所を何度も聞けます。</p>
      </div>

      <div className="card">
        <div className="row"><span className="pill">視聴 {v.views}回</span><span className="spacer" />
          <span className="sub small">ステップ</span>
          {STEPS.map((_, i) => <button key={i} className={'btn sm' + (stepView === i ? ' on' : '')} onClick={() => setStepView(i)}>{i + 1}</button>)}
        </div>
        <h3>{st.title}</h3>
        <p className="small">{st.how}</p>
        <button className="btn green block" onClick={() => { onChange({ ...v, views: v.views + 1 }); addXP(15); }}>✅ 見終わった（{v.views + 1}回目）</button>
      </div>

      {stepView >= 1 && (
        <div className="card">
          <div className="row"><h3 className="grow">字幕（{sentences.length}文）</h3><button className="btn sm" onClick={() => setEditing(!editing)}>{editing ? '閉じる' : '字幕を貼る・直す'}</button></div>
          {editing && (
            <>
              <textarea value={tr} onChange={(e) => setTr(e.target.value)} placeholder="英語の字幕テキストを貼る（時刻つき可）" />
              <button className="btn primary" onClick={() => { onChange({ ...v, transcript: tr, sentences: splitTranscript(tr) }); setEditing(false); }}>保存して1文ずつに分ける</button>
            </>
          )}
          {sentences.length === 0 && !editing && <p className="sub small">字幕テキストを貼ると、1文ずつ再生・シャドーイング・単語登録ができます。</p>}
          {!hasTimes && sentences.length > 0 && <p className="sub small">時刻のない字幕なので、文の再生は読み上げ音声になります（時刻つきで貼ると動画の音声で再生できます）。</p>}
          <div className="list">
            {sentences.map((s: Sentence, i) => (
              <div key={i} className="card" style={{ padding: 10, borderColor: sel === i ? 'var(--red)' : undefined }}>
                {stepView >= 2 ? <TappableSentence text={s.text} className="" /> : <p>{s.text}</p>}
                {stepView >= 3 && (
                  <div className="row">
                    {s.start != null ? <button className="btn sm blue" disabled={!ready} onClick={() => playSentence(i)}>▶ この文 {fmt(s.start)}</button>
                      : <SpeakButton text={s.text} label="▶ 読み上げ" className="btn sm blue" />}
                    <button className={'btn sm' + (sel === i ? ' on' : '')} onClick={() => setSel(sel === i ? null : i)}>🎤 練習</button>
                  </div>
                )}
                {stepView >= 3 && sel === i && (
                  <>
                    <SpeakCheck target={s.text} />
                    <RecordPanel itemId={`video:${v.id}:${i}`} text={s.text} />
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {onDelete && <button className="btn ghost sub" onClick={() => confirm('この動画をリストから削除しますか？') && onDelete()}>この動画を削除</button>}
    </div>
  );
}
