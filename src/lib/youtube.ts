/** YouTube IFrame Player API の読み込み（1回だけ）。失敗時は日本語のエラー。 */
let loading: Promise<any> | null = null;

export function loadYouTubeApi(timeoutMs = 12000): Promise<any> {
  const w = window as any;
  if (w.YT?.Player) return Promise.resolve(w.YT);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const t = setTimeout(() => { loading = null; reject(new Error('YouTube を読み込めませんでした。通信を確認してください')); }, timeoutMs);
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => { clearTimeout(t); prev?.(); resolve(w.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { clearTimeout(t); loading = null; reject(new Error('YouTube を読み込めませんでした。通信を確認してください')); };
    document.head.appendChild(s);
  });
  return loading;
}
