// The other half of the sea log: ten who live where no diver can go, photographed through Pudding's window.
import { named } from './plan.js';
import * as THREE from 'three';
import { Lens } from '../../engine/play/lens.js';
const { max, min, abs, hypot, floor, round, tan, sin, PI } = Math, sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, KEY = 'pw:reef:deeplog', V = new THREE.Vector3();
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } }, write = L => { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(L).map(([k, v]) => [k, { ...v, p: '' }])))); } catch { } } };
// id, name, a line about it, where to look, and what makes a better picture
export const DEEP = [
  ['lily', 'Slow applause', 'Ten feathered arms that open and close all day. Nobody knows what for, but it feels encouraging.', 'On the wall, below forty metres', 'wide open'],
  ['glass', 'Glass house', 'A vase knitted out of threads thinner than hair. It took four hundred years, and it is not finished.', 'In the forest at the foot of the wall', 'a tall one, all of it'],
  ['answer', 'Answering lamp', 'Shine at it and it shines back. It would talk all night if you let it.', 'Drifting past the forest and the springs', 'lit up in answer'],
  ['shrimp', 'Kettle crowd', 'They stand where it is just not too hot, and nobody ever sits down.', 'On the tall chimneys of the hot springs', 'close, a whole crowd'],
  ['mitten', 'Woolly mitten', 'Knits its own dinner. Waves to everybody, in case it is somebody it knows.', 'On the ground by the hot springs', 'waving'],
  ['bloom', 'Bone flower', 'Grows on nothing but whales, and waits as long as it takes.', 'On the old bones', 'a bunch of them'],
  ['comb', 'Rainbow comb', 'It has no lamp at all. It combs the dark, and colours fall out.', 'By the springs and all along the valley', 'close enough to count the colours'],
  ['porter', 'Night porter', 'Looks worried, means well, and carries the lamp so that you do not have to.', 'In the valley, once your lamps are out', 'facing you'],
  ['ears', 'Ear swimmer', 'Rows with its ears. Has never been in a hurry, and never been late.', 'By the springs, and near the bottom', 'ears up'],
  ['hush', 'Old Hush', 'You thought it was a hill. It does not mind. Most people do.', 'At the very bottom, asleep', 'with an eye open']
].map(([id, name, line, where, act]) => ({ id, name, line, where, act }));
const BY = Object.fromEntries(DEEP.map(k => [k.id, k]));
export function judge(W) {
  const c = W.R.camera, T = tan(c.fov * PI / 360), as = c.aspect, p = c.position, L = W.beings, B = W.below, t = W.t, G = W.deepLog; c.updateMatrixWorld(); const MI = c.matrixWorldInverse; let best = null; if (!L) return null;
  const at = (x, y, z, r) => { const d0 = hypot(x - p.x, y - p.y, z - p.z); if (d0 > 60 || d0 < .3) return null; V.set(x, y, z).applyMatrix4(MI); const d = -V.z; if (d < .3) return null; const sx = V.x / (d * T * as), sy = V.y / (d * T), size = r / (d * T); if (abs(sx) > .86 || abs(sy) > .82 || size < .04) return null; return { x, y, z, r, d: d0, size, off: hypot(sx * min(as, 1.5), sy) }; };
  const offer = (id, a, act) => { if (!a) return; const near = sm((a.size - .04) / .27) * (a.size > 2.2 ? .7 : 1), mid = 1 - sm((a.off - .10) / .62), v = near * 1.75 + mid * 1.2 + act * 1.05, pick = near * .8 + mid * 1.6 + (G.L[id] ? 0 : .14); if (best && best.pick >= pick) return; const k = W.space.clear(p.x, p.y, p.z, a.x, a.y, a.z, .02); if (k < 1 && (1 - k) * a.d > a.r + 1.2) return; best = { id, pick, v, stars: max(1, min(5, 1 + floor(v + .35))), act }; };
  // the best placed one of many, and how many there are with it
  const crowd = (id, P, f, r, full) => { let b = null, q = -9, n = 0; for (const e of P) { const [x, y, z] = f(e); if (abs(x - p.x) + abs(z - p.z) > 50) continue; const a = at(x, y, z, r(e)); if (!a) continue; n++; const k = a.size * 2.2 - a.off; if (k > q) { q = k; b = a; b.e = e; } } if (b) offer(id, b, typeof full === 'function' ? full(b.e) : min(1, n / full)); };
  crowd('lily', L.lily, e => [e.x, e.y + e.s, e.z], e => e.s * .32, e => e.k > .75 ? 1 : .3); crowd('glass', B.trees, e => [e[0], W.space.height(e[0], e[1]) + e[2] / .30 * .55, e[1]], e => e[2] / .30 * .42, e => e[2] > 1.1 ? 1 : .5); crowd('answer', L.jelly, e => [e.X ?? e.x, e.Y ?? e.y, e.Z ?? e.z], e => e.s * .7, e => e.e > .5 ? 1 : .2); crowd('shrimp', L.shrimp, e => [e.x, e.y, e.z], () => .34, 14); crowd('mitten', L.crab, e => [e.x, e.y + .25, e.z], e => e.s * .55, e => sin(t * 2.2 + e.p) > -.3 ? 1 : .4); crowd('bloom', L.bloom, e => [e.x, e.y + .15, e.z], () => .26, 9); crowd('comb', L.comb, e => [e.X ?? e.x, e.Y ?? e.y, e.Z ?? e.z], e => e.s * .8, e => hypot((e.X ?? e.x) - p.x, (e.Z ?? e.z) - p.z) < 7 ? 1 : .4);
  crowd('porter', L.porter.list, e => [e.p.x, e.p.y, e.p.z], e => e.size * .55, e => { const d = hypot(p.x - e.p.x, p.z - e.p.z) || 1; return (sin(e.ry) * (p.x - e.p.x) + Math.cos(e.ry) * (p.z - e.p.z)) / d > .2 ? 1 : .4; }); crowd('ears', L.ears.list, e => [e.p.x, e.p.y, e.p.z], e => e.size * .55, () => sin(t * 3) > -.2 ? 1 : .5); { const h = W.hill.head, a = at(h[0], h[1], h[2], 3.4); if (a) offer('hush', a, W.hill.open > .4 ? 1 : .3); }
  if (best) best.text = (G.L[best.id] ? BY[best.id].name : 'Something new') + (best.act > .85 ? ', ' + BY[best.id].act : ''); return best;
}
function shot(W, b, pic) {
  const G = W.deepLog; if (!b) { W.ui.say('<b>Only dark water.</b> Get somebody in the frame first.', 3); return; } W.tell('deepshot', { id: b.id, stars: b.stars }); const k = BY[b.id], old = G.L[b.id], first = !old; if (first || b.stars > old.s || b.stars === old.s && b.v >= (old.v || 0) || !old.p && pic) G.L[b.id] = { s: b.stars, v: round(b.v * 100) / 100, p: pic || old?.p || '' }; write(G.L); const n = deepCount(W), st = '★'.repeat(b.stars), all = DEEP.length; W.last = b;
  if (first) { W.after(.5, () => W.sound.play(n === all ? 'done' : 'take')); W.ui.say(n === all ? `<b>${k.name}, and that is all ten.</b> Nobody has a deeper book than you.` : `<b>${k.name}.</b> ${k.line} ${st}`, n === all ? 9 : 6.5); } else W.ui.say(b.stars > old.s ? `<b>Better!</b> ${k.name}, ${st}` : `<b>${k.name},</b> ${st}`, 3.6);
}
export function deepLog(W) { W.deepLog = { L: read() }; const L = W.deepLens = new Lens(W, W.sub, { slow: 1.4, see: judge, shot, done: W => { W.board(W.sub, true); W.sound.play('ui'); } }), e = L.enter.bind(L), l = L.leave.bind(L); L.enter = () => { e(); W.sub.eye = 1.5; }; L.leave = () => { l(); W.sub.eye = 0; }; }
export function deepLens(W) { W.board(W.deepLens, true); W.sound.play('ui'); if (!W.deepSaid) { W.deepSaid = 1; const c = named(W); W.ui.say(`${c('photo')} takes the picture, ${c('near')} looks closer, ${c('use')} puts the camera away. Whoever lives down here goes into your deep log.`, 7); } }
export const deepCount = W => Object.keys(W.deepLog?.L || {}).filter(k => BY[k]).length;
export const deepPage = W => DEEP.map(k => { const g = W.deepLog.L[k.id]; return { name: g ? k.name : 'Not seen yet', help: g ? `${k.line} Best caught ${k.act}.` : k.where + '.', state: g ? '★'.repeat(g.s) + '☆'.repeat(5 - g.s) : '', dim: !g, pic: g?.p && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(g.p) ? `<img alt="" src="${g.p}">` : g ? '<span>★</span>' : '<span>?</span>' }; });
export function forgetDeepLog(W) { try { localStorage.removeItem(KEY); } catch { } if (W?.deepLog) W.deepLog.L = {}; }
