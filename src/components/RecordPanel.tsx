import { useEffect, useRef, useState } from 'react';
import { hasRecorder, startRecording, saveRecording, listRecordings, loadRecording, deleteRecording, type RecordingMeta } from '../lib/recorder';
import { dateKey } from '../lib/progress';
import { SpeakButton } from './ui';
import { IcMic } from './Icons';

/** 録音してお手本と聴き比べ。過去の録音も日付つきで聴ける。 */
export function RecordPanel({ itemId, text }: { itemId: string; text: string }) {
  const [list, setList] = useState<RecordingMeta[]>([]);
  const [rec, setRec] = useState<null | { stop: () => Promise<{ blob: Blob; seconds: number }> }>(null);
  const [err, setErr] = useState('');
  const audio = useRef<HTMLAudioElement | null>(null);

  const refresh = () => listRecordings(itemId).then(setList);
  useEffect(() => { refresh(); return () => audio.current?.pause(); }, [itemId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!hasRecorder) return <p className="notice">この端末では録音が使えません。声に出す練習はそのまま続けられます。</p>;

  const play = async (id: string) => {
    const blob = await loadRecording(id);
    if (!blob) return setErr('録音が見つかりませんでした');
    audio.current?.pause();
    const a = new Audio(URL.createObjectURL(blob));
    audio.current = a;
    a.play().catch(() => setErr('再生できませんでした'));
  };

  return (
    <div className="card">
      <h3 className="row" style={{ gap: 6 }}><span style={{ width: 22, height: 22, display: 'inline-flex' }}><IcMic /></span>録音して聴き比べ</h3>
      <div className="grid2">
        <SpeakButton text={text} label="▶ お手本" className="btn blue" />
        {rec ? (
          <button className="btn on" onClick={async () => {
            const { blob, seconds } = await rec.stop();
            setRec(null);
            await saveRecording(itemId, blob, seconds, dateKey());
            const l = await listRecordings(itemId);
            setList(l);
            if (l[0]) play(l[0].id);
          }}>■ 止める</button>
        ) : (
          <button className="btn primary" onClick={async () => {
            setErr('');
            try { setRec(await startRecording()); } catch (e) { setErr((e as Error).message); }
          }}>● 録音</button>
        )}
      </div>
      {err && <p className="notice red">{err}</p>}
      {list.length > 0 && (
        <div className="list">
          {list.slice(0, 6).map((r, i) => (
            <div key={r.id} className="row">
              <button className="btn sm grow" onClick={() => play(r.id)}>▶ {i === 0 ? '最新' : r.date}（{Math.round(r.seconds)}秒）</button>
              <button className="btn sm ghost" aria-label="この録音を削除" onClick={async () => { await deleteRecording(r.id); refresh(); }}>削除</button>
            </div>
          ))}
          {list.length > 1 && <p className="sub small">いちばん古い録音（{list[list.length - 1].date}）と聴き比べると成長がわかります。</p>}
          {list.length > 6 && <button className="btn sm" onClick={() => play(list[list.length - 1].id)}>▶ いちばん古い録音（{list[list.length - 1].date}）</button>}
        </div>
      )}
    </div>
  );
}
