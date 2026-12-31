import { App } from './engine/app.js';
import { WORLDS } from './worlds/list.js';
// the lettering comes after the first picture: nothing waits for it
{ const f = document.createElement('link'); f.rel = 'stylesheet'; f.crossOrigin = 'anonymous'; f.href = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&display=swap'; document.head.append(f); }
// where you were is handed over when the page is updated while it is open
const start = kept => { globalThis.app = new App(WORLDS); globalThis.app.start(kept); }, hot = globalThis.claude?.hot;
if (hot?.ready) hot.ready(start); else start(hot?.data);
// putting it on a home screen, and playing without a network: only where this page stands by itself (engine/keep.js). The packed copy has none of it
if (typeof PACKED === 'undefined') { addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.homeScreen = e; }, { once: true }); import('./engine/keep.js').then(m => { globalThis.app.keeper = new m.Keeper(globalThis.app); return globalThis.app.keeper.begin(); }).catch(e => console.warn('nothing is kept for later', e)); }
