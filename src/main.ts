/**
 * Entry point. URL shortcuts for authoring and testing:
 *   ?lesson=osc-1            start a lesson
 *   ?lesson=osc-1&card=eom   start at a card
 *   ?bridge=chain            open a bridge on its own
 *   ?skin=lp                 switch the look (remembered)
 */
import './styles/app.css';
import { useSkin } from './skins';
import { ui } from './ui/shell';
import { bridgeLayer } from './ui/bridge';
import { router } from './screens/router';
import { homeScreen } from './screens/home';
import { lessonScreen } from './screens/lesson';

ui.primary.addEventListener('click', () => router.current?.primary());
addEventListener('keydown', e => {
  if (bridgeLayer.isOpen()) { bridgeLayer.key(e); return; }
  router.current?.key?.(e);
});

const q = new URLSearchParams(location.search);
useSkin(q.get('skin'));
if (q.get('lesson')) lessonScreen(q.get('lesson')!, q.get('card') ?? undefined);
else homeScreen();
if (q.get('bridge')) bridgeLayer.open(q.get('bridge')!);
