// The sea log: a camera in your hand, twenty one kinds of living things to find, and a page for each with your own picture on it.
import * as THREE from 'three';
import { Lens } from '../../engine/play/lens.js';
import { VENTS, CLAM, height } from './plan.js';
const { sin, cos, max, min, abs, hypot, round, floor, tan, PI } = Math, sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, KEY = 'pw:reef:log';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
// if the device has no room left, the names are kept and the pictures go
const write = L => { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(L).map(([k, v]) => [k, { ...v, p: '' }])))); } catch { } } };

// what lives here. id, name, a line about it, where to look, and what makes a better picture
export const LIFE = [
  ['sun', 'Noon fish', 'Bright as a lamp at midday, and never far from its own coral.', 'In the lagoon, by day', 'close together'],
  ['bars', 'Gate fish', 'Stripes like a garden gate. They all turn the same way at once.', 'In the lagoon, near the boat', 'close together'],
  ['band', 'Porch fish', 'Lives in the arms of the waving house and says hello at the door.', 'Low down in the west of the lagoon', 'close together'],
  ['painter', 'Painter', 'Be very quiet and you can hear it scraping colours off the coral.', 'In twos and threes over the lagoon', 'in company'],
  ['streak', 'Blue arrow', 'Always late for something, always along the edge of the reef.', 'Along the top of the reef wall', 'close together'],
  ['ember', 'Ember', 'A whole cloud of sparks that no water puts out.', 'Where the reef drops away', 'close together'],
  ['silver', 'Spoon fish', 'From the side, a drawer full of spoons. From the front, almost nothing.', 'Above the old ruins', 'close together'],
  ['lantern', 'Night clerk', 'Keeps a row of small lights on, in case somebody comes by.', 'In the dark cave inside the reef', 'close together'],
  ['grouper', 'Old grumble', 'Has a favourite stone and an opinion about you.', 'Close to the bottom, near big rocks', 'giving you a look'],
  ['turtle', 'Slow traveller', 'Knows the way to everywhere and is in no hurry to arrive.', 'From the lagoon down to the ruins and back', 'flippers up'],
  ['clam', 'Blue frown', 'As old as the ruins, they say. It has not told anyone what is so annoying.', 'On the sand in the shallows', 'with its mouth open'],
  ['anemone', 'Waving house', 'Looks like a flower, works like a hotel.', 'On the coral, all over the lagoon', 'with somebody in'],
  ['shark', 'Grey walker', 'Goes its rounds, looks stern, and minds its own business.', 'Going round above the ruins', 'coming your way'],
  ['manta', 'Cloak ray', 'It flies. There is no other word for it.', 'In the open water past the wall', 'right overhead'],
  ['jelly', 'Paper lamp', 'Opens, closes, opens, closes. That is the whole plan, and it works.', 'Drifting around the ruins', 'opening up'],
  ['whale', 'Deep singer', 'You feel the song in your ribs before you see who is singing.', 'Far out, passing by. Listen for it', 'side on'],
  ['host', 'Silver thousand', 'So many of them that they move like one animal with one idea.', 'Over the sunken ship', 'turning as one'],
  ['kite', 'Star kite', 'A bit of night sky that came down to look at the ship.', 'Gliding round the sunken ship', 'right overhead'],
  ['octopus', 'Old inkpot', 'Three hearts, eight arms, and a colour for every mood.', 'Somewhere on the sunken ship', 'changing colour'],
  ['worms', 'Red hats', 'They live where the water is warm, and wave their hats at it all day.', 'Round the warm springs, west of the ship', 'in a crowd'],
  ['deep', 'Night necklace', 'A string of lights as long as a bus. Nobody has seen who wears it.', 'Far down, past the last edge', 'lit from end to end']
].map(([id, name, line, where, act]) => ({ id, name, line, where, act }));
const BY = Object.fromEntries(LIFE.map(k => [k.id, k]));

// ---- what is in the frame, and how good a picture it would make
const V = new THREE.Vector3();
export function judge(W) {
  const c = W.R.camera, T = tan(c.fov * PI / 360), as = c.aspect, p = c.position, L = W.life, t = W.t; c.updateMatrixWorld(); const MI = c.matrixWorldInverse; let best = null;
  const at = (x, y, z, r) => { const d0 = hypot(x - p.x, y - p.y, z - p.z); if (d0 > 60 || d0 < .15) return null; V.set(x, y, z).applyMatrix4(MI); const d = -V.z; if (d < .15) return null; const sx = V.x / (d * T * as), sy = V.y / (d * T), size = r / (d * T); if (abs(sx) > .86 || abs(sy) > .82 || size < .04) return null; return { x, y, z, r, d: d0, size, off: hypot(sx * min(as, 1.5), sy) }; };
  const offer = (id, a, act) => { if (!a) return; const near = sm((a.size - .04) / .27) * (a.size > 1.7 ? .6 : 1), mid = 1 - sm((a.off - .10) / .62), v = near * 1.75 + mid * 1.2 + act * 1.05, pick = near * .8 + mid * 1.6 + (W.log.L[id] ? 0 : .12); if (best && best.pick >= pick) return; const k = W.space.clear(p.x, p.y, p.z, a.x, a.y, a.z, .02); if (k < 1 && (1 - k) * a.d > a.r + .55) return; best = { id, pick, v, stars: max(1, min(5, 1 + floor(v + .35))), act, a }; };
  if (!W.under.side) return null;
  for (const f of L.schools) { if (f.away) continue; const id = f.kind; let b = null, n = 0, q = -1; const P = f.p, r = f.o.size * .52; for (let i = 0; i < f.n; i++) { const a = at(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], r); if (!a) continue; n++; const k = a.size * 2.2 - a.off; if (!b || k > q) { b = a; q = k; } } offer(id, b, min(1, n / (id === 'painter' ? 2 : min(12, f.n * .3)))); }
  const toward = a => { const d = hypot(p.x - a.p.x, p.z - a.p.z) || 1; return (sin(a.ry) * (p.x - a.p.x) + cos(a.ry) * (p.z - a.p.z)) / d; };
  for (const a of L.grouper.list) offer('grouper', at(a.p.x, a.p.y, a.p.z, a.size * .5), toward(a) > .2 ? 1 : .4); for (const a of L.shark.list) offer('shark', at(a.p.x, a.p.y, a.p.z, a.size * .7), toward(a) > .25 ? 1 : .45); for (const a of L.turtle.list) offer('turtle', at(a.p.x, a.p.y, a.p.z, a.size * .5), sin(a.beat) > .1 ? 1 : .5);
  for (const id of ['manta', 'kite']) for (const a of L[id].list) offer(id, at(a.p.x, a.p.y, a.p.z, a.size * .75), a.p.y > p.y + .8 ? 1 : .45); { const a = L.whale.list[0]; if (!a.off) offer('whale', at(a.p.x, a.p.y, a.p.z, 4.6), abs(toward(a)) < .55 ? 1 : .5); }
  L.jelly.forEach(j => offer('jelly', at(j.x, j.y, j.z, j.s * .62), .5 + .5 * sin(t * 1.5 + j.p))); { const y = height(...CLAM) + .45; offer('clam', at(CLAM[0], y, CLAM[1], .85), 1); }
  const H = W.host; if (H.m.visible) { let b = null, n = 0, q = -9; for (let i = 0; i < H.n; i += 2) { const f = H.F[i], a = at(f.x, f.y, f.z, f.s * .55); if (!a) continue; n++; const k = a.size * 2 - a.off; if (k > q) { b = a; q = k; } } if (b) { b.size *= 1.5; offer('host', b, max(min(1, n / 60) * .6, abs(H.turn) < .75 || H.near > 14 ? 1 : 0)); } }
  const O = W.octo; if (O.b.visible) offer('octopus', at(O.p.x, O.p.y + .35, O.p.z, .62), O.st === 'jet' || O.calm > 3 ? 1 : O.st === 'sleep' && O.t % 9 < 1.4 ? .9 : .4);
  for (const [x, y, z, s] of W.blooms || []) { if (hypot(x - p.x, z - p.z) > 9) continue; const a = at(x, y + s * .2, z, s * .42); if (!a) continue; const f = L.schools.find(q => q.kind === 'band'); let in_ = 0; for (let i = 0; i < f.n && !in_; i++) if (hypot(f.p[i * 3] - x, f.p[i * 3 + 1] - y, f.p[i * 3 + 2] - z) < 1.3) in_ = 1; offer('anemone', a, in_ ? 1 : .45); }
  if (hypot(p.x - VENTS[0], p.z - VENTS[1]) < 24) { let b = null, n = 0, q = -9; for (const [x, y, z] of W.hats) { const a = at(x, y, z, .16); if (!a) continue; n++; const k = a.size * 2 - a.off; if (k > q) { b = a; q = k; } } if (b) { b.size *= 1.4; offer('worms', b, min(1, n / 7)); } }
  if (W.deep.pts.visible) { const D = W.deep; for (let i = 0; i < 105; i += 15) { const x = D.P[i * 3 + 18], y = D.P[i * 3 + 19], z = D.P[i * 3 + 20]; V.set(x, y, z).applyMatrix4(MI); const d = -V.z; if (d < 1 || d > 80) continue; const sx = V.x / (d * T * as), sy = V.y / (d * T); if (abs(sx) > .8 || abs(sy) > .8) continue; offer('deep', { x, y, z, r: 60, d, size: 4.4 / (d * T), off: hypot(sx * min(as, 1.5), sy) }, .9); } }
  if (!best) return null; const k = BY[best.id], had = W.log.L[best.id]; best.text = (had ? k.name : 'Something new') + (best.act > .85 ? ', ' + k.act : ''); return best;
}

// ---- the picture is taken
function shot(W, b, pic) {
  const G = W.log; if (!b) { W.ui.say('<b>Only water.</b> Get something living in the frame first.', 3); return; } W.flashT = 1.1; W.tell?.('shot', { id: b.id, stars: b.stars }); const k = BY[b.id], old = G.L[b.id], first = !old; if (first || b.stars > old.s || b.stars === old.s && b.v >= (old.v || 0) || !old.p && pic) G.L[b.id] = { s: b.stars, v: round(b.v * 100) / 100, p: pic || old?.p || '' }; write(G.L); const n = Object.keys(G.L).length, st = '★'.repeat(b.stars), all = LIFE.length; W.last = b;
  if (first) { W.after(.5, () => W.sound.play(n === all ? 'done' : 'take')); W.ui.say(n === all ? `<b>${k.name}, and that is all of them.</b> Every living thing you know by name is in your log.` : `<b>${k.name}.</b> ${k.line} ${st}`, n === all ? 9 : 6.5); }
  else W.ui.say(b.stars > old.s ? `<b>Better!</b> ${k.name}, ${st}` : b.stars === old.s ? `<b>${k.name}</b> again, ${st}` : `<b>${k.name},</b> ${st}. You have a better one in the log.`, 3.6);
  if (first && n === 1) W.after(7, () => W.ui.say('Your pictures are in the <b>Sea log</b>, under To do. Closer, nearer the middle and doing something is worth more stars.', 7));
}
export function log(W) { W.log = { L: read() }; W.lens = new Lens(W, W.swim, { see: judge, shot, done: W => { W.board(W.swim, true); W.sound.play('ui'); } }); }
export function openLens(W) { W.board(W.lens, true); W.sound.play('ui'); if (!W.lensSaid) { W.lensSaid = 1; const c = k => W.input.chip(k); W.ui.say(`${c('photo')} takes the picture, ${c('near')} looks closer, ${c('use')} puts the camera away. Fish mind you less while you look through it.`, 7); } }
export const logCount = W => Object.keys(W.log.L).filter(k => BY[k]).length;
export const logPage = W => LIFE.map(k => { const g = W.log.L[k.id]; return { name: g ? k.name : 'Not seen yet', help: g ? `${k.line} Best caught ${k.act}.` : k.where + '.', state: g ? '★'.repeat(g.s) + '☆'.repeat(5 - g.s) : '', dim: !g, pic: g?.p && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(g.p) ? `<img alt="" src="${g.p}">` : g ? '<span>★</span>' : '<span>?</span>' }; });
export function forgetLog(W) { try { localStorage.removeItem(KEY); } catch { } if (W?.log) W.log.L = {}; }
