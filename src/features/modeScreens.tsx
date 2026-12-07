import type { ComponentType } from 'react';
import type { Mode } from '../lib/menu';
import Listening from './Listening';

function Soon({ embedded }: { embedded?: boolean }) {
  return <div className={'screen' + (embedded ? ' noTab' : '')}><div className="card"><p>このモードは準備中です。</p></div></div>;
}

export const modeScreens: Record<Exclude<Mode, 'vocab' | 'phrase' | 'listen'>, ComponentType<{ embedded?: boolean }>> = {
  pattern: Soon,
  video: Soon,
  shadow: Listening,
  writing: Soon,
};
