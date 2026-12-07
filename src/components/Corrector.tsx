import { useState } from 'react';
import { useStore } from '../store';
import { checkGrammar, type GrammarIssue } from '../lib/languagetool';
import { geminiGenerate, parseJsonLoose, correctionPrompt, QuotaError, type Correction } from '../lib/gemini';
import { lsGet, lsSet } from '../lib/storage';
import { dateKey } from '../lib/progress';
import { SpeakButton } from './ui';

export const geminiAvailable = (key: string) => !!key.trim() && lsGet('geminiQuotaDate', '') !== dateKey();
export const markQuotaUsed = () => lsSet('geminiQuotaDate', dateKey());

export function PrivacyNote() {
  return <p className="notice small">⚠ 名前・会社名・住所・電話番号などの個人情報は入れないでください。添削のため外部サービスに送信されます（Gemini 無料枠では入力内容がサービス改善に使われる場合があります）。</p>;
}

/** 英作文の添削。Gemini キーがあればレベル2、なければ（または上限なら）LanguageTool。 */
export function Corrector({ initial = '', hint = '', placeholder = '英語で書いてみよう', onChecked }:
  { initial?: string; hint?: string; placeholder?: string; onChecked?: () => void }) {
  const { profile, setToast, log } = useStore();
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [lt, setLt] = useState<{ text: string; issues: GrammarIssue[] } | null>(null);
  const [ai, setAi] = useState<Correction | null>(null);

  const runLT = async (t: string) => {
    const issues = await checkGrammar(t);
    setLt({ text: t, issues });
  };

  const submit = async () => {
    const t = text.trim();
    setErr(''); setLt(null); setAi(null); setBusy(true);
    try {
      if (geminiAvailable(profile.settings.geminiKey)) {
        try {
          const out = await geminiGenerate(profile.settings.geminiKey, correctionPrompt(t, hint), { json: true, model: profile.settings.geminiModel });
          const c = parseJsonLoose<Correction>(out);
          setAi({ corrected: c.corrected ?? t, points: Array.isArray(c.points) ? c.points : [], natural: c.natural ?? '', comment: c.comment ?? '' });
        } catch (e) {
          if (e instanceof QuotaError) { markQuotaUsed(); setToast(e.message); }
          else setErr(((e as Error).message || 'AI添削に失敗しました') + '（キー不要の添削で代わりにチェックします）');
          await runLT(t);
        }
      } else {
        await runLT(t);
      }
      log({ mode: 'writing', total: 1, correct: 1 });
      onChecked?.();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <textarea value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} autoCapitalize="sentences" spellCheck={false} />
      <button className="btn primary block" disabled={busy || !text.trim()} onClick={submit}>
        {busy ? '添削中…' : geminiAvailable(profile.settings.geminiKey) ? '🤖 AIで添削する' : '✅ 添削する（文法・スペル）'}
      </button>
      <PrivacyNote />
      {err && <p className="notice red">{err}</p>}
      {lt && <LTResult {...lt} />}
      {ai && (
        <div className="list">
          {ai.comment && <p className="notice green">👏 {ai.comment}</p>}
          <div><span className="pill">直した文</span><p className="mid-en">{ai.corrected}</p><SpeakButton text={ai.corrected} className="btn sm blue" /></div>
          {ai.points.length === 0 ? <p>間違いはありませんでした！</p> : ai.points.map((p, i) => (
            <div key={i} className="card" style={{ padding: 12 }}>
              <p><span className="word ng">{p.wrong}</span> → <b style={{ color: 'var(--green)' }}>{p.right}</b></p>
              <p className="small">{p.reason}</p>
            </div>
          ))}
          {ai.natural && <div><span className="pill blue">より自然な言い方</span><p className="mid-en">{ai.natural}</p><SpeakButton text={ai.natural} className="btn sm blue" /></div>}
        </div>
      )}
    </div>
  );
}

function LTResult({ text, issues }: { text: string; issues: GrammarIssue[] }) {
  if (!issues.length) return <p className="notice green">✅ 文法・スペルの間違いは見つかりませんでした。声に出して読んでみましょう。<br /><span className="small">（キー不要の添削は文法とスペルのチェックです。より自然な言い方の提案は、設定で Gemini キーを入れると使えます）</span></p>;
  const parts: { t: string; bad: boolean }[] = [];
  let pos = 0;
  for (const m of [...issues].sort((a, b) => a.offset - b.offset)) {
    if (m.offset < pos) continue;
    parts.push({ t: text.slice(pos, m.offset), bad: false }, { t: text.slice(m.offset, m.offset + m.length), bad: true });
    pos = m.offset + m.length;
  }
  parts.push({ t: text.slice(pos), bad: false });
  return (
    <div className="list">
      <p className="mid-en">{parts.map((p, i) => <span key={i} className={p.bad ? 'word ng' : ''}>{p.t}</span>)}</p>
      {issues.map((m, i) => (
        <div key={i} className="card" style={{ padding: 12 }}>
          <p><span className="pill">{m.kind}</span> <span className="word ng">{m.wrong}</span>{m.suggestions.length > 0 && <> → <b style={{ color: 'var(--green)' }}>{m.suggestions.join(' / ')}</b></>}</p>
          <p className="sub small">{m.message}</p>
        </div>
      ))}
    </div>
  );
}
