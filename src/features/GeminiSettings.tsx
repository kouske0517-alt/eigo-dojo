import { useState } from 'react';
import { useStore } from '../store';
import { DEFAULT_MODEL, geminiGenerate, QuotaError } from '../lib/gemini';
import { markQuotaUsed } from '../components/Corrector';

export function GeminiSettings() {
  const { profile, updateProfile, setToast } = useStore();
  const [key, setKey] = useState(profile.settings.geminiKey);
  const [model, setModel] = useState(profile.settings.geminiModel ?? DEFAULT_MODEL);
  const [msg, setMsg] = useState('');
  const save = (k = key, m = model) => updateProfile((p) => ({ ...p, settings: { ...p.settings, geminiKey: k.trim(), geminiModel: m.trim() || DEFAULT_MODEL } }));
  return (
    <div className="card">
      <h3>🤖 AI添削（Gemini・任意）</h3>
      <p className="sub small">Google の Gemini API の無料枠を使うと、より自然な言い方の提案・言い換え・英会話練習ができます。キーは この端末の中だけ に保存され、外部には Google への送信時以外は出ません。キーがなくても、文法・スペルの添削は使えます。</p>
      <input type="password" placeholder="APIキー（AIza…）" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" />
      <details><summary className="sub small">モデル名（ふつうは変更不要）</summary>
        <input type="text" value={model} onChange={(e) => setModel(e.target.value)} />
      </details>
      <div className="grid2">
        <button className="btn primary" onClick={async () => {
          save(); setMsg('確認中…');
          if (!key.trim()) { setMsg('キーを削除しました'); return; }
          try { await geminiGenerate(key, 'Reply with: OK', { model }); setMsg('✅ キーは使えます'); setToast('Gemini キーを保存しました'); }
          catch (e) { if (e instanceof QuotaError) markQuotaUsed(); setMsg((e as Error).message); }
        }}>保存して確認</button>
        <button className="btn" onClick={() => { setKey(''); save('', model); setMsg('キーを削除しました'); }}>キーを削除</button>
      </div>
      {msg && <p className="small">{msg}</p>}
      <p className="notice small">⚠ 無料枠では、入力した内容が Google のサービス改善に使われる場合があります。個人情報は入れないでください。</p>
    </div>
  );
}
