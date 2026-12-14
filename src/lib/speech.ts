/** ブラウザ音声（読み上げ・音声認識）。非対応でも例外を出さない。 */

export const hasTTS = typeof window !== 'undefined' && 'speechSynthesis' in window;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SR: any = typeof window !== 'undefined'
  ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  : undefined;
export const hasSTT = !!SR;

let voice: SpeechSynthesisVoice | null = null;
function pickVoice() {
  if (!hasTTS) return;
  const vs = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'));
  voice =
    vs.find((v) => v.lang === 'en-US' && /Google|Samantha|Aria|Jenny/.test(v.name)) ??
    vs.find((v) => v.lang === 'en-US') ?? vs[0] ?? null;
}
if (hasTTS) {
  pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export function speak(text: string, rate = 0.8): Promise<void> {
  return new Promise((resolve) => {
    if (!hasTTS) return resolve();
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      if (voice) u.voice = voice;
      u.rate = rate;
      // 端末によって onend が来ないことがあるので、長さから計算した時間で必ず終える
      const t = setTimeout(resolve, 1500 + (text.length * 90) / rate);
      u.onend = () => { clearTimeout(t); resolve(); };
      u.onerror = () => { clearTimeout(t); resolve(); };
      speechSynthesis.speak(u);
    } catch {
      resolve();
    }
  });
}

let silent = false;
/** 音なしモード：自動の読み上げを止める（ボタンを押したときは鳴る） */
export function setSilent(v: boolean) { silent = v; if (v) stopSpeaking(); }
export const isSilent = () => silent;
/** 画面の流れで自動的に読み上げるとき用。音なしモードでは鳴らさない。 */
export function autoSpeak(text: string, rate = 0.8): Promise<void> {
  return silent ? Promise.resolve() : speak(text, rate);
}

export function stopSpeaking() {
  try { if (hasTTS) speechSynthesis.cancel(); } catch { /* noop */ }
}

/** 1回だけ聞き取る。失敗時は日本語のメッセージで reject。 */
export function listenOnce(): { promise: Promise<string>; stop: () => void } {
  if (!SR) {
    return { promise: Promise.reject(new Error('このブラウザは音声認識に対応していません（Chrome 推奨）')), stop: () => {} };
  }
  const rec = new SR();
  rec.lang = 'en-US';
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  const promise = new Promise<string>((resolve, reject) => {
    let done = false;
    rec.onresult = (e: any) => { done = true; resolve(String(e.results[0][0].transcript)); };
    rec.onerror = (e: any) => {
      done = true;
      const msg: Record<string, string> = {
        'not-allowed': 'マイクの使用が許可されていません。ブラウザの設定で許可してください。',
        'no-speech': '声が聞き取れませんでした。もう一度どうぞ。',
        network: '音声認識にはインターネット接続が必要です。',
        'audio-capture': 'マイクが見つかりません。',
      };
      reject(new Error(msg[e.error] ?? '音声認識でエラーが起きました。もう一度どうぞ。'));
    };
    rec.onend = () => { if (!done) reject(new Error('声が聞き取れませんでした。もう一度どうぞ。')); };
  });
  try { rec.start(); } catch { /* already started */ }
  return { promise, stop: () => { try { rec.stop(); } catch { /* noop */ } } };
}
