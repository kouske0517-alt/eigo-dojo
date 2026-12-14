import { useRoute, go } from './router';
import { useStore } from './store';
import { Toast } from './components/ui';
import Home from './features/Home';
import Learn from './features/Learn';
import Stats from './features/Stats';
import Settings from './features/Settings';
import Vocab from './features/Vocab';
import Phrases from './features/Phrases';
import Listening from './features/Listening';
import Placement from './features/Placement';
import Run from './features/Run';
import { modeScreens } from './features/modeScreens';
import { IcHome, IcLearn, IcStats, IcGear, IcQuiz } from './components/Icons';
import Quiz from './features/Quiz';

const TABS = [
  { path: '/', icon: <IcHome />, label: 'ホーム' },
  { path: '/learn', icon: <IcLearn />, label: '学ぶ' },
  { path: '/quiz', icon: <IcQuiz />, label: 'クイズ' },
  { path: '/stats', icon: <IcStats />, label: '記録' },
  { path: '/settings', icon: <IcGear />, label: '設定' },
];

export default function App() {
  const { path, params } = useRoute();
  const { loaded } = useStore();
  if (!loaded) return <div className="screen"><p className="sub">読み込み中…</p></div>;

  let screen;
  switch (path) {
    case '/learn': screen = <Learn />; break;
    case '/quiz': screen = <Quiz key={params.get('k') ?? 'hub'} />; break;
    case '/stats': screen = <Stats />; break;
    case '/settings': screen = <Settings />; break;
    case '/vocab': screen = <Vocab />; break;
    case '/phrase': screen = <Phrases />; break;
    case '/listen': screen = <Listening />; break;
    case '/placement': screen = <Placement />; break;
    case '/run': screen = <Run key={params.get('c')} />; break;
    case '/pattern': { const C = modeScreens.pattern; screen = <C />; break; }
    case '/video': { const C = modeScreens.video; screen = <C />; break; }
    case '/writing': { const C = modeScreens.writing; screen = <C />; break; }
    default: screen = <Home />;
  }
  const showTabs = !['/run', '/placement'].includes(path);
  const activeTab = TABS.find((t) => t.path === path)?.path ?? (['/vocab', '/phrase', '/listen', '/pattern', '/video', '/writing'].includes(path) ? '/learn' : '/');

  return (
    <>
      {screen}
      {showTabs && (
        <div className="tabbar"><nav>
          {TABS.map((t) => (
            <a key={t.path} href={'#' + t.path} className={activeTab === t.path ? 'active' : ''} onClick={(e) => { e.preventDefault(); go('#' + t.path); }}>
              {t.icon}{t.label}
            </a>
          ))}
        </nav></div>
      )}
      <Toast />
    </>
  );
}
