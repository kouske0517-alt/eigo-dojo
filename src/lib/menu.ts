export type Mode = 'vocab' | 'phrase' | 'listen' | 'pattern' | 'video' | 'shadow' | 'writing' | 'quiz';
export type Course = 5 | 30 | 60 | 90;

export interface Block {
  mode: Mode;
  minutes: number;
  label: string;
}

export const MODE_LABEL: Record<Mode, string> = {
  vocab: '単語の復習',
  phrase: '定型文',
  listen: '耳トレ',
  pattern: '文章の型',
  video: '海外動画',
  shadow: '精聴・シャドーイング',
  writing: 'AI添削つき英作文',
  quiz: '4択クイズ（音なし）',
};

const b = (mode: Mode, minutes: number, label = MODE_LABEL[mode]): Block => ({ mode, minutes, label });

/** silent：音を出せないとき。耳・動画のブロックを音なしクイズに置きかえる */
export function buildMenu(course: Course, hasVideo: boolean, silent = false): Block[] {
  if (course === 5) return [b('vocab', 5, '単語の復習（5分だけ）')];
  if (silent) {
    const s: Block[] = [b('vocab', 10), b('phrase', 10), b('quiz', 10, '4択クイズ（ミックス）')];
    if (course === 30) return s;
    s.push(b('pattern', 15), b('quiz', 15, '4択クイズ（もう1ラウンド）'));
    if (course === 60) return s;
    s.push(b('quiz', 20, '4択クイズ（総復習）'), b('writing', 10));
    return s;
  }
  const m: Block[] = [b('vocab', 10), b('phrase', 10), b('listen', 10)];
  if (course === 30) return m;
  m.push(b('pattern', 15));
  m.push(hasVideo ? b('video', 15) : b('listen', 15, '耳トレ（動画の代わり）'));
  if (course === 60) return m;
  m.push(hasVideo ? b('shadow', 20) : b('listen', 20, '精聴・シャドーイング（短文）'));
  m.push(b('writing', 10));
  return m;
}
