// The second thread of beside.js. Each kind of work: from plain data to plain data. Nothing in here may bring in three.js, which a thread cannot find by its name.
import { sewn } from './gfx/outfit.js';
import { gone } from './gfx/parts.js';
import { thinned } from './gfx/cells.js';
import { grow, sculpt } from './gfx/sculpt.js';
import { dogField, DOG } from './kit/dogform.js';
import { ring } from './audio/airs.js';
import { makeLighting } from './gfx/lightmath.js';
import { leafMips } from './gfx/mips.js';
import { struck } from './audio/hands.js';
import { played } from './audio/band.js';
import './audio/deck.js'; import './audio/gale.js'; import './audio/paint.js'; import './audio/rails.js';
const now = g => { let r; while (!(r = g.next()).done); return r.value; };
let grid = null, gridId = 0; // the lamps of the grid that is being worked on
const KINDS = {
  mips: ({ d, size, n }) => leafMips(d, size, n),
  light: q => { if (gridId !== q.L.id) { grid = makeLighting(q.L); gridId = q.L.id; } return grid.part(q); },
  thin: ({ shape, fine }) => thinned(shape, fine) || false,
  outfit: ({ o, q, keys }) => { const L = sewn(o, q, keys); for (const k of keys) gone(k); return L; }, beast: ({ K, h }) => pure(now(grow(K, h))), dog: h => pure(sculpt(dogField, DOG.lo, DOG.hi, h)), air: ({ kind, i }) => ring(kind, i), note: ({ v, m }) => played(v, m), hit: q => struck(q.name, q.set, q.a, q.r, q.db)
};
const pure = m => ({ p: Float64Array.from(m.p), n: Float64Array.from(m.n), i: Uint32Array.from(m.i) });
// every run of numbers in an answer is handed over and not copied
const runs = (v, L = new Set()) => { if (ArrayBuffer.isView(v)) L.add(v.buffer); else if (v && typeof v === 'object') for (const k in v) runs(v[k], L); return L; };
self.onmessage = e => { const { id, kind, what } = e.data; try { const got = KINDS[kind](what); self.postMessage({ id, got }, [...runs(got)]); } catch (x) { self.postMessage({ id, bad: String(x?.stack || x) }); } };
