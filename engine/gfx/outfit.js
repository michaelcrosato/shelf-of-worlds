// What each outfit is put together from. Every part is made once for each level of detail and kept for as long as the page is open; the crowd (people.js) joins them up.
// Pure numbers, so that a second thread can make them while the page builds the rest (beside.js):
//   outfit(o, q)      all parts of it, making here what is still missing
//   sew(o, q)         asks for what is missing on the second thread, and gives the jobs to wait for      sewn(o, q, keys)   what that thread does: [[key, part], ...]
import { made, has, given, head, neck, hands, chain, on, Shape } from './parts.js';
import { ask } from '../beside.js';
import { hair, HAIRS } from './hair.js';
import { top, bareArms, legs, shoes, hat, beard, scarf, bag, HATCUT } from './wardrobe.js';
const PI = Math.PI, { sin, cos, abs } = Math;

// the parts of one outfit at one level of detail (0 the player, 1 near, 2 middle; 3 and 4 far, one shape for everybody): [key, what makes it], in the order they are laid on each other
function parts(o, q) {
  if (q > 2) return [['everybody,' + q, g => distant(g, q === 4)]]; const L = [], add = (k, f) => L.push([k + '|' + q, f]), H = o.hat || '', st = o.hair || 'short', style = HAIRS.includes(st) ? st : 'short', hides = H === 'racer', body = o.body || 'coat', bald = style === 'bald' || style === 'fringe', cut = HATCUT[H],
    flat = H === 'goggles' || H === 'mask' || H === 'band' ? .017 : H === 'hood' ? .012 : cut ? .0165 : 9, key = [body, o.legs, o.shoe, o.hat === 'hood', o.apron, o.stripe, o.hero, o.print].join();
  const plain = !!o.hero && !o.glasses && !o.freckles && o.age !== 'old'; add('head' + (bald && !hides ? 'bare' : '') + (plain ? 'plain' : ''), g => { head(g, q, bald && !hides, plain); neck(g, q); }); add('hands' + !!o.gloves, g => hands(g, q, o.gloves));
    if (!hides && style !== 'bald') add('hair' + style + (cut || '') + flat, g => hair(g, q, style, { cut, max: flat })); if (o.beard) add('beard', g => beard(g, q)); if (H) add('hat' + H, g => hat(g, q, o));
  const tk = 'top' + [body, o.hat === 'hood', o.apron, o.stripe, !!o.hero, o.print, o.legs === 'skirt', q ? key : ''].join(); const sew = g => { const T = top(g, q, o, key); CUTS.set(tk + q, T); return T; }; add(tk, sew); if (body === 'tee' || body === 'vest' || body === 'dress') add('arms', g => bareArms(g, q));
  add('legs' + [body === 'wetsuit' || body === 'dress' || body === 'vest' ? body : '', o.legs, (o.body === 'wetsuit' ? 'fin' : o.shoe || (o.hero ? 'boot' : 'sneaker')) === 'boot', o.stripe && o.legs === 'skirt', o.print === 'suit'].join(), g => legs(g, q, { ...o, shoe: o.shoe || (o.hero ? 'boot' : 'sneaker') }));
    add('shoes' + [body === 'wetsuit', o.shoe, !!o.hero, o.legs === 'shorts' || o.legs === 'skirt' || body === 'dress'].join(), g => shoes(g, q, o));
  if (o.scarf) add('scarf' + (o.scarf === 'short'), g => scarf(g, q, o)); if (o.bag) add('bag' + o.bag + body + !!o.hero, g => bag(g, q, o, CUTS.get(tk + q) || sew(new Shape()))); return L;
}
// how the cloth of each top lies, for a bag to hang on. (A top that was made on another thread is sewn again here only if a bag of ours needs it)
const CUTS = new Map();
// everybody far off shares one shape. Pieces that a person does not wear are folded away to nothing
function distant(g, tiny) {
  const n = tiny ? 4 : 7, k = tiny ? 3 : 4, arm = s => chain('arm' + s, 1.065, .03, 'fore' + s, .85, .02, 'hand' + s), lg = s => chain('thigh' + s, .49, .04, 'shin' + s), tor = chain('chest', 1.13, .06, 'spine', 1.0, .05, 'hips'), f = b => on('f_' + b), skull = on('head');
  g.lathe([0, 0, -.004], tiny ? [[.06, .80], [.142, .87], [.132, 1.05], [.166, 1.27], [.055, 1.42]] : [[.05, .79], [.140, .84], [.144, .92], [.130, 1.04], [.158, 1.20], [.170, 1.29], [.120, 1.35], [.052, 1.42]], n, { sz: .74, bones: tor, styles: [{ part: 'top' }, { part: 'pants' }, { part: 'skin' }], cell: (i, j) => j < (tiny ? 1 : 2) ? 1 : !tiny && j === 6 ? 2 : 0 });
  for (const s of [-1, 1]) { const e = s > 0 ? 'L' : 'R', st = [{ part: 'top' }, { part: 'fore' }, { part: 'skin' }, { part: 'pants' }, { part: 'shin' }, { part: 'shoe' }];
    const A = tiny ? [[.150, 1.31, 0, .055], [.222, 1.065, -.01, .046], [.252, .76, .028, .026]] : [[.140, 1.325, 0, .045], [.178, 1.29, 0, .064], [.222, 1.065, -.012, .050], [.248, .87, .02, .042], [.253, .80, .03, .036], [.250, .70, .03, .014]];
    g.tube(A.map(p => [p[0] * s, p[1], p[2]]), A.map(p => p[3]), tiny ? 3 : 4, { styles: st, bones: arm(e), cell: (i, j) => tiny ? j ? 1 : 0 : j < 2 ? 0 : j < 3 ? 1 : 2 });
    const G = tiny ? [[.080, .87, 0, .075], [.095, .48, .01, .056], [.096, .04, 0, .050]] : [[.076, .885, -.004, .074], [.090, .70, 0, .070], [.095, .49, .013, .057], [.096, .28, -.006, .053], [.096, .10, -.012, .050]];
      g.tube(G.map(p => [p[0] * s, p[1], p[2]]), G.map(p => p[3]), k, { styles: st, bones: lg(e), cell: (i, j) => (tiny ? j : j > 1) ? 4 : 3 }); const F = tiny ? [[s * .096, .045, -.07], [s * .098, .035, .155]] : [[s * .096, .055, -.085], [s * .096, .060, -.02], [s * .098, .045, .09], [s * .098, .030, .160]];
      g.tube(F, tiny ? [[.045, .045], [.042, .030]] : [[.030, .040], [.046, .055], [.050, .040], [.030, .022]], tiny ? 4 : 5, { styles: st, bones: on('foot' + e), cell: () => 5 }); }
  g.ball([0, 1.555, 0], [.106, .130, .120], n, tiny ? 3 : 5, { part: 'skin', bones: skull }); if (!tiny) for (const s of [-1, 1]) g.grid(1, 1, (u, v) => [s * .042 + (u - .5) * .024, 1.555 + (v - .5) * .040, .119 - abs(s * .042 + (u - .5) * .024) * .22], { styles: [{ c: [.03, .025, .025], l: 'plastic' }], bones: skull });
  // hair, open at the face
  const hairy = (H, W, m) => g.grid(n, m, (u, v) => { const a = (u - .5) * PI * 2, lo = abs(a) < .7 ? .34 : abs(a) < 1.7 ? .06 : -.80, e = PI / 2 + (lo - PI / 2) * v; return [sin(a) * cos(e) * W, 1.592 + sin(e) * H, -.016 + cos(a) * cos(e) * (W + .012)]; }, { wrap: true, flip: true, part: 'hair', bones: f('puff') }); hairy(.136, .126, tiny ? 2 : 3);
  g.grid(tiny ? 2 : 5, tiny ? 1 : 2, (u, v) => { const a = PI + (u - .5) * 2.7; return [sin(a) * .122, 1.58 - v * .33, -.014 + cos(a) * (.120 + .014 * v)]; }, { part: 'hair', flip: true, bones: f('long') });
  g.lathe([0, 0, 0], tiny ? [[.24, .50], [.128, 1.0]] : [[.245, .50], [.190, .74], [.126, 1.0]], n, { sz: .84, part: 'gown', bones: f('skirt') }); g.lathe([0, 0, -.004], tiny ? [[.196, .72], [.150, .92]] : [[.200, .72], [.176, .82], [.146, .98]], n, { sz: .80, part: 'top', bones: f('coat') });
  if (!tiny) g.ball([0, 1.695, -.115], .046, 5, 3, { part: 'hair', bones: f('bun') }); g.lathe([0, 1.600, -.014], tiny ? [[.139, 0], [.100, .10], [.001, .135]] : [[.138, -.008], [.140, .030], [.112, .095], [.001, .137]], n, { sz: 1.04, part: 'cap', bones: f('dome') });
    g.lathe([0, 1.598, -.014], [[.128, .008], [.235, -.016]], n, { flip: true, part: 'cap', bones: f('brim') }); if (!tiny) g.ball([0, 1.17, -.20], [.125, .175, .075], 5, 3, { part: 'accent', bones: f('pack') });
}

// ---- made here or elsewhere
const ASKED = new Map(), SAID = ['body', 'legs', 'shoe', 'hair', 'hat', 'bag', 'scarf', 'hero', 'apron', 'stripe', 'gloves', 'beard', 'print', 'glasses', 'freckles', 'age', 'trim'];
export const outfit = (o, q) => parts(o, q).map(([k, f]) => made(k, f));
export const sewn = (o, q, keys) => parts(o, q).filter(p => keys.includes(p[0])).map(([k, f]) => [k, made(k, f)]);
// what of an outfit is not there yet is asked for on the second thread, part by part. Gives the jobs to wait for, some of which another outfit may have asked for; none: everything is there, or there is no such thread
export function sew(o, q) {
  const L = parts(o, q).map(p => p[0]).filter(k => !has(k)); let w = null; for (const k of L) {
    if (ASKED.has(k)) continue; if (!w) { w = {}; for (const n of SAID) if (o[n] !== undefined) w[n] = o[n]; } /* only what the shape hangs on goes across */
    const j = ask('outfit', { o: w, q, keys: [k] }, () => sewn(o, q, [k]), { then: got => { ASKED.delete(k); for (const [n, s] of got || []) given(n, s); } }); if (!j) return []; if (!j.ok && !j.bad) ASKED.set(k, j); }
  return [...new Set(L.map(k => ASKED.get(k)).filter(Boolean))];
}
