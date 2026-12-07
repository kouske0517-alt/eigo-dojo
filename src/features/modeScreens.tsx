import type { ComponentType } from 'react';
import type { Mode } from '../lib/menu';
import Listening from './Listening';
import Patterns from './Patterns';
import Writing from './Writing';

function Soon({ embedded }: { embedded?: boolean }) {
  return <div className={'screen' + (embedded ? ' noTab' : '')}><div className="card"><p>このモードは準備中です。</p></div></div>;
}

export const modeScreens: Record<Exclude<Mode, 'vocab' | 'phrase' | 'listen'>, ComponentType<{ embedded?: boolean }>> = {
  pattern: Patterns,
  video: Soon,
  shadow: Listening,
  writing: Writing,
};
