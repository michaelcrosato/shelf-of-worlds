import { App } from './engine/app.js';
import { WORLDS } from './worlds/list.js';
globalThis.app = new App(WORLDS); globalThis.app.start();
