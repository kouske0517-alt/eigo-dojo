import type { ComponentType } from 'react';
import type { Mode } from '../lib/menu';
import Listening from './Listening';
import Patterns from './Patterns';
import Writing from './Writing';
import Video from './Video';
import Quiz from './Quiz';
import { loadVideos } from '../lib/video';

/** 90分コースの精聴：字幕つき動画があれば動画、なければ耳トレの短文 */
function Shadow({ embedded }: { embedded?: boolean }) {
  return loadVideos().some((v) => v.sentences.length) ? <Video embedded={embedded} /> : <Listening embedded={embedded} />;
}


export const modeScreens: Record<Exclude<Mode, 'vocab' | 'phrase' | 'listen'>, ComponentType<{ embedded?: boolean }>> = {
  pattern: Patterns,
  video: Video,
  shadow: Shadow,
  writing: Writing,
  quiz: Quiz,
};
