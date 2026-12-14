import { useEffect, useRef, useState, type ReactNode } from 'react';
import { speak, stopSpeaking, hasTTS } from '../lib/speech';
import { useStore } from '../store';
import { go } from '../router';

export function TopBar({ title, back = '#/' }: { title: string; back?: string | null }) {
  return (
    <div className="topbar">
      {back !== null && <button className="back" aria-label="戻る" onClick={() => go(back)}>←</button>}
      <h1 className="grow">{title}</h1>
    </div>
  );
}

/** お手本の再生ボタン（設定の速度で） */
export function SpeakButton({ text, label = '▶ 聞く', rate, className = 'btn blue', onPlay }:
  { text: string; label?: string; rate?: number; className?: string; onPlay?: () => void }) {
  const { profile } = useStore();
  const [busy, setBusy] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  if (!hasTTS) return <span className="sub small">（この端末は読み上げ非対応）</span>;
  return (
    <button className={className} disabled={busy} onClick={async () => {
      setBusy(true); onPlay?.();
      await speak(text, rate ?? profile.settings.rate);
      setBusy(false);
    }}>{busy ? <><span className="eq" aria-hidden="true"><i /><i /><i /></span>再生中</> : label}</button>
  );
}

export function RateSwitch() {
  const { profile, updateProfile } = useStore();
  return (
    <div className="row">
      <span className="sub small">速さ</span>
      {[0.6, 0.8, 1.0].map((r) => (
        <button key={r} className={'btn sm' + (profile.settings.rate === r ? ' on' : '')}
          onClick={() => updateProfile((p) => ({ ...p, settings: { ...p.settings, rate: r } }))}>
          {r.toFixed(1)}倍
        </button>
      ))}
    </div>
  );
}

/** 音なしモードの切り替え（電車の中など） */
export function SilentSwitch() {
  const { profile, updateProfile, setToast } = useStore();
  const on = !!profile.settings.silent;
  return (
    <button className={'switch' + (on ? ' on' : '')} role="switch" aria-checked={on}
      onClick={() => {
        updateProfile((p) => ({ ...p, settings: { ...p.settings, silent: !on } }));
        setToast(on ? '音ありモードにしました' : '音なしモードにしました（自動の読み上げを止めます）');
      }}>
      <span className="knob" aria-hidden="true" />音なし
    </button>
  );
}

export function Steps({ total, cur }: { total: number; cur: number }) {
  return <div className="steps">{Array.from({ length: total }, (_, i) => <i key={i} className={i < cur ? 'done' : i === cur ? 'cur' : ''} />)}</div>;
}

export function Toast() {
  const { toast, setToast } = useStore();
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(t);
  }, [toast, setToast]);
  return toast ? <div className="toast" role="status">{toast}</div> : null;
}

export function Modal({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

/** 文を単語ごとにタップでき、知らない単語を単語帳に追加できる */
export function TappableSentence({ text, className = 'mid-en' }: { text: string; className?: string }) {
  const { addWord, setToast } = useStore();
  const [picked, setPicked] = useState<string | null>(null);
  const [meaning, setMeaning] = useState('');
  return (
    <>
      <p className={className}>
        {text.split(/(\s+)/).map((t, i) =>
          /\s+/.test(t) ? t : <span key={i} className="word tap" onClick={() => { setPicked(t.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '')); setMeaning(''); }}>{t}</span>)}
      </p>
      {picked && (
        <Modal onClose={() => setPicked(null)}>
          <h2>「{picked}」を単語帳に追加</h2>
          <p className="sub small">意味がわかれば入れておきましょう（空でもOK）。</p>
          <input type="text" placeholder="意味（例：〜を確認する）" value={meaning} onChange={(e) => setMeaning(e.target.value)} />
          <div className="row">
            <SpeakButton text={picked} label="▶ 発音" className="btn" />
            <button className="btn primary grow" onClick={() => { setToast(addWord(picked, text, meaning)); setPicked(null); }}>追加する</button>
          </div>
        </Modal>
      )}
    </>
  );
}

/** お手本との一致を色分け表示 */
export function MatchView({ words }: { words: { text: string; ok: boolean }[] }) {
  return <p className="mid-en">{words.map((w, i) => <span key={i}><span className={'word ' + (w.ok ? 'ok' : 'ng')}>{w.text}</span> </span>)}</p>;
}

export function useInterval(fn: () => void, ms: number | null) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (ms == null) return;
    const id = setInterval(() => ref.current(), ms);
    return () => clearInterval(id);
  }, [ms]);
}
