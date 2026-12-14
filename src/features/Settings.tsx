import { useRef, useState } from 'react';
import { useStore } from '../store';
import { LEVEL_NAMES, dateKey } from '../lib/progress';
import { RateSwitch, SilentSwitch } from '../components/ui';
import { hasSTT, hasTTS } from '../lib/speech';
import { hasRecorder } from '../lib/recorder';
import { go } from '../router';
import { GeminiSettings } from './GeminiSettings';

export default function Settings() {
  const { profile, updateProfile, exportData, importData, setToast } = useStore();
  const file = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState('');

  const doExport = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `eigo-dojo-backup-${dateKey()}.json`;
    a.click();
    setToast('バックアップを書き出しました');
  };

  return (
    <div className="screen">
      <h1>設定</h1>
      <div className="card">
        <h3>音声の速さ</h3>
        <RateSwitch />
      </div>
      <div className="card">
        <div className="row"><h3 className="grow" style={{ margin: 0 }}>音なしモード</h3><SilentSwitch /></div>
        <p className="sub small" style={{ margin: 0 }}>電車の中など、音を出せないとき用。自動の読み上げを止め、今日のメニューの耳トレ・動画を4択クイズに置きかえます。発音チェックは「心の中で言えた」で自己判定。▶ボタンを押したときだけは音が出ます（イヤホンなら聞けます）。</p>
      </div>
      <div className="card">
        <h3>レベル：{LEVEL_NAMES[profile.level]}</h3>
        <p className="sub small">学習中の正答率で自動調整されます。手動でも変えられます。</p>
        <div className="row">{([0, 1, 2] as const).map((l) => (
          <button key={l} className={'btn sm' + (profile.level === l ? ' on' : '')} onClick={() => updateProfile((p) => ({ ...p, level: l }))}>{LEVEL_NAMES[l]}</button>
        ))}</div>
        <button className="btn block" onClick={() => go('#/placement')}>レベル診断をやり直す</button>
      </div>
      <GeminiSettings />
      <div className="card">
        <h3>バックアップ</h3>
        <p className="sub small">学習記録は この端末の中だけ に保存されています。機種変更やブラウザのデータ削除に備えて、ときどき書き出しておきましょう（録音は含まれません）。</p>
        <div className="grid2">
          <button className="btn" onClick={doExport}>書き出す</button>
          <button className="btn" onClick={() => file.current?.click()}>読み込む</button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          setErr('');
          if (!confirm('今の記録を、バックアップの内容で置き換えます。よろしいですか？')) return;
          try { await importData(await f.text()); setToast('バックアップを読み込みました'); }
          catch (er) { setErr((er as Error).message); }
        }} />
        {err && <p className="notice red">{err}</p>}
      </div>
      <div className="card">
        <h3>この端末の対応状況</h3>
        <p className="small">読み上げ：{hasTTS ? '使える' : '使えない'}　音声認識：{hasSTT ? '使える' : '使えない（Chrome 推奨）'}　録音：{hasRecorder ? '使える' : '使えない'}</p>
      </div>
      <p className="sub small center">英語道場 v0.1 — 教材はすべてオリジナルです。</p>
    </div>
  );
}
