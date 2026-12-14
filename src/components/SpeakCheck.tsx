import { useEffect, useRef, useState } from 'react';
import { hasSTT, listenOnce } from '../lib/speech';
import { matchWords, type MatchResult } from '../lib/match';
import { MatchView } from './ui';
import { IcMic } from './Icons';
import { useStore } from '../store';

/** 声に出して言い、音声認識でお手本と比べる。非対応ブラウザでは自己判定。 */
export function SpeakCheck({ target, onResult, label = '言ってみる', pass = 80 }:
  { target: string; onResult?: (r: MatchResult, heard: string) => void; label?: string; pass?: number }) {
  const [state, setState] = useState<'idle' | 'listening'>('idle');
  const [res, setRes] = useState<{ r: MatchResult; heard: string } | null>(null);
  const [err, setErr] = useState('');
  const stopRef = useRef<() => void>(() => {});
  useEffect(() => { setRes(null); setErr(''); }, [target]);
  useEffect(() => () => stopRef.current(), []);

  const silent = !!useStore().profile.settings.silent;
  if (!hasSTT || silent) {
    return (
      <div className="card">
        <p className="sub small">{silent
          ? '音なしモード：心の中で（または口パクで）言ってから、お手本と見比べて自分で判定してください。'
          : 'この端末は音声認識に対応していません（Android・PC の Chrome 推奨）。声に出して言ってから、自分で判定してください。'}</p>
        <div className="grid2">
          <button className="btn" onClick={() => onResult?.(matchWords(target, ''), '')}>言えなかった</button>
          <button className="btn green" onClick={() => onResult?.(matchWords(target, target), target)}>{silent ? '心の中で言えた' : '言えた'}</button>
        </div>
      </div>
    );
  }

  const start = async () => {
    setErr(''); setRes(null); setState('listening');
    const l = listenOnce();
    stopRef.current = l.stop;
    try {
      const heard = await l.promise;
      const r = matchWords(target, heard);
      setRes({ r, heard });
      onResult?.(r, heard);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setState('idle');
    }
  };

  return (
    <div className="card">
      <button className={'btn block ' + (state === 'listening' ? 'on' : 'primary')} onClick={state === 'listening' ? () => stopRef.current() : start}>
        {state === 'listening' ? '● 聞き取り中…（タップで終了）' : <><span style={{ width: 22, height: 22, display: 'inline-flex' }}><IcMic /></span>{label}</>}
      </button>
      {err && <p className="notice red">{err}</p>}
      {res && (
        <>
          <div className="row"><b style={{ fontSize: 28, color: res.r.rate >= pass ? '#138265' : '#C0262D' }}>{res.r.rate}%</b>
            <span className="sub small grow">{res.r.rate >= pass ? 'いいですね！' : res.r.rate >= 60 ? '6割OK！次へ進んでも大丈夫' : '赤い語をもう一度聞いてみよう'}</span></div>
          <MatchView words={res.r.words} />
          <p className="sub small">聞き取られた文：{res.heard || '（なし）'}</p>
        </>
      )}
    </div>
  );
}
