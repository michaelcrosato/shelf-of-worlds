// The worlds on offer. Each is opened only when it is picked, so one world never slows another down.
import { App } from './engine/app.js';
export const WORLDS = [
  { id: 'park', title: 'Summer park and avenue', line: 'A big city park on a hot afternoon, with a busy avenue along its edge. Walk it or take the bike, and bring the band back its sheet music.', picture: 'worlds/park/picture.jpg', theme: { deep: '#12302a', ink: '#fbfdf3', glow: '#ffd23f', mark: '#ffd23f' }, load: () => import('./worlds/park/index.js') }
];
if (typeof document !== 'undefined') { const app = globalThis.app = new App(WORLDS); app.start(); }
