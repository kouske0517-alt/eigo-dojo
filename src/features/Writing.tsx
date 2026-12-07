import { useEffect, useRef, useState } from 'react';
import { PHRASES, PATTERNS } from '../data';
import { useStore, useStudyTime } from '../store';
import { Corrector, geminiAvailable, markQuotaUsed, PrivacyNote } from '../components/Corrector';
import { geminiGenerate, parseJsonLoose, paraphrasePrompt, chatSystem, QuotaError, type Paraphrase } from '../lib/gemini';
import { hasSTT, listenOnce, speak } from '../lib/speech';
import { SpeakButton, TopBar } from '../components/ui';
import { shuffle } from '../lib/queue';
import { go, useRoute } from '../router';

const THEMES = [
  { ja: '自己紹介', q: 'Introduce yourself. （仕事・趣味など。本名は書かなくてOK）' },
  { ja: '週末にしたこと', q: 'What did you do last weekend?' },
  { ja: '自分の仕事', q: 'What do you do at work?' },
  { ja: '好きな食べ物', q: 'What food do you like? Why?' },
  { ja: '今週の予定', q: 'What are you going to do this week?' },
  { ja: 'お客さんへのお礼', q: 'Write a short thank-you message to a customer.' },
  { ja: '会議の日程調整', q: 'Ask a client for a good time to meet.' },
  { ja: '行ってみたい国', q: 'Where do you want to go? Why?' },
];

type Tab = 'essay' | 'para' | 'chat';

export default function Writing({ embedded = false }: { embedded?: boolean }) {
  useStudyTime('writing');
  const { params } = useRoute();
  const { profile } = useStore();
  const [tab, setTab] = useState<Tab>((params.get('tab') as Tab) || 'essay');
  const ai = geminiAvailable(profile.settings.geminiKey);
  return (
    <div className={'screen' + (embedded ? ' noTab' : '')}>
      {!embedded && <TopBar title="AI添削" back="#/learn" />}
      <div className="row">
        {([['essay', '✍️ 英作文'], ['para', '🔁 言い換え'], ['chat', '💬 英会話']] as [Tab, string][]).map(([t, l]) => (
          <button key={t} className={'btn sm grow' + (tab === t ? ' on' : '')} onClick={() => setTab(t)}>{l}</button>
        ))}
      </div>
      {!ai && (
        <p className="notice small">いまは<b>キー不要の添削（文法・スペル）</b>で動いています。{profile.settings.geminiKey ? '（今日の Gemini 無料枠は使い切りました。明日また使えます）' : <>言い換え・英会話は <a href="#/settings" onClick={(e) => { e.preventDefault(); go('#/settings'); }}>設定</a> で Gemini キーを入れると使えます。</>}</p>
      )}
      {tab === 'essay' && <Essay />}
      {tab === 'para' && (ai ? <Para /> : <NeedKey />)}
      {tab === 'chat' && (ai ? <Chat /> : <NeedKey />)}
    </div>
  );
}

function NeedKey() {
  return <div className="card"><p>この機能は Gemini の APIキー（無料）が必要です。</p><button className="btn primary" onClick={() => go('#/settings')}>設定でキーを入れる</button><p className="sub small">キーの取り方は README の「Gemini APIキーの取り方」を見てください。</p></div>;
}

function Essay() {
  const { params } = useRoute();
  const pattern = PATTERNS.find((p) => p.id === params.get('pattern'));
  const [theme, setTheme] = useState(() => THEMES[Math.floor(Math.random() * THEMES.length)]);
  return (
    <>
      <div className="card">
        {pattern ? (
          <><span className="pill">文章の型</span><h3>{pattern.name}</h3><p className="sub small">この型を使って、自分のことを1文書いてみよう。</p></>
        ) : (
          <><div className="row"><span className="pill">お題</span><b className="grow">{theme.ja}</b>
            <button className="btn sm" onClick={() => setTheme(THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length])}>別のお題</button></div>
            <p className="mid-en">{theme.q}</p><p className="sub small">2〜3文でOK。知っている単語だけで書いてみましょう。</p></>
        )}
      </div>
      <Corrector hint={pattern ? `${pattern.name} ${pattern.form}` : ''} />
    </>
  );
}

function Para() {
  const { profile, setToast } = useStore();
  const [phrase, setPhrase] = useState(() => shuffle(PHRASES.filter((p) => p.en.split(' ').length >= 3))[0]);
  const [out, setOut] = useState<Paraphrase | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = async () => {
    setBusy(true); setErr(''); setOut(null);
    try {
      const r = await geminiGenerate(profile.settings.geminiKey, paraphrasePrompt(phrase.en, phrase.ja), { json: true, model: profile.settings.geminiModel });
      setOut(parseJsonLoose<Paraphrase>(r));
    } catch (e) {
      if (e instanceof QuotaError) { markQuotaUsed(); setToast(e.message); }
      setErr((e as Error).message);
    } finally { setBusy(false); }
  };
  return (
    <>
      <div className="card">
        <p className="ja">{phrase.ja}</p>
        <div className="row"><p className="mid-en grow">{phrase.en}</p><SpeakButton text={phrase.en} label="▶" className="btn sm blue" /></div>
        <div className="grid2">
          <button className="btn" onClick={() => { setPhrase(shuffle(PHRASES)[0]); setOut(null); }}>別の文</button>
          <button className="btn primary" disabled={busy} onClick={run}>{busy ? '考え中…' : '言い換えを見る'}</button>
        </div>
      </div>
      {err && <p className="notice red">{err}</p>}
      {out?.options?.map((o, i) => (
        <div key={i} className="card">
          <div className="row"><p className="mid-en grow">{o.en}</p><SpeakButton text={o.en} label="▶" className="btn sm blue" /></div>
          <p className="small">{o.nuance}</p>
        </div>
      ))}
    </>
  );
}

const CHAT_THEMES = ['自己紹介', 'カフェで注文', '週末の予定', '営業：製品紹介', '電話で日程調整', '旅行：ホテルでチェックイン', '雑談：天気と趣味'];

function Chat() {
  const { profile, setToast, log } = useStore();
  const [theme, setTheme] = useState<string | null>(null);
  const [hist, setHist] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [hist]);

  const send = async (h: typeof hist, prompt: string) => {
    setBusy(true); setErr('');
    try {
      const r = await geminiGenerate(profile.settings.geminiKey, prompt, { history: h, model: profile.settings.geminiModel });
      const nh = [...h, { role: 'user' as const, text: prompt }, { role: 'model' as const, text: r }];
      setHist(nh);
      speak(r.split('\n').filter((l) => !l.startsWith('💡')).join(' '), profile.settings.rate);
    } catch (e) {
      if (e instanceof QuotaError) { markQuotaUsed(); setToast(e.message); }
      setErr((e as Error).message);
    } finally { setBusy(false); }
  };

  if (!theme) {
    return (
      <div className="list">
        <p className="sub small">テーマを選ぶと、AIが短い英語で話しかけてきます。返事は英語で（わからなければ日本語でもOK）。</p>
        {CHAT_THEMES.map((t) => <button key={t} className="list-item" onClick={() => { setTheme(t); setHist([]); send([], chatSystem(t)); }}>{t}</button>)}
      </div>
    );
  }
  // 最初のシステム指示は表示しない
  const shown = hist.slice(1);
  return (
    <>
      <div className="row"><span className="pill">{theme}</span><span className="spacer" /><button className="btn sm" onClick={() => setTheme(null)}>テーマを変える</button></div>
      <div className="list">
        {shown.map((m, i) => (
          <div key={i} className="card" style={{ padding: 12, alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '88%', background: m.role === 'user' ? 'var(--blue-soft)' : '#fff' }}>
            {m.text.split('\n').filter(Boolean).map((l, j) => <p key={j} className={l.startsWith('💡') ? 'small' : ''}>{l}</p>)}
            {m.role === 'model' && <SpeakButton text={m.text.split('\n').filter((l) => !l.startsWith('💡')).join(' ')} label="▶" className="btn sm" />}
          </div>
        ))}
        {busy && <p className="sub">…</p>}
        <div ref={end} />
      </div>
      {err && <p className="notice red">{err}</p>}
      <div className="card">
        <textarea style={{ minHeight: 70 }} value={input} placeholder="英語で返事をしてみよう" onChange={(e) => setInput(e.target.value)} />
        <div className="grid2">
          {hasSTT ? <button className="btn" onClick={async () => { try { setInput(await listenOnce().promise); } catch (e) { setErr((e as Error).message); } }}>🎤 声で入力</button> : <span />}
          <button className="btn primary" disabled={busy || !input.trim()} onClick={() => { const t = input.trim(); setInput(''); log({ mode: 'writing', total: 1, correct: 1 }); send(hist, t); }}>送信</button>
        </div>
        <PrivacyNote />
      </div>
    </>
  );
}
