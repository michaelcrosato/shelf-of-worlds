import { App } from './engine/app.js';
import { WORLDS } from './worlds/list.js';
// where you were is handed over when the page is updated while it is open
const start = kept => { globalThis.app = new App(WORLDS); globalThis.app.start(kept); }, hot = globalThis.claude?.hot;
if (hot?.ready) hot.ready(start); else start(hot?.data);
