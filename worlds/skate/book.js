// The trick book: every trick there is, which of them you have landed, and how the next one goes. Any of them, in any order.
import { FLIPS, GRABS, GRINDS, STALLS } from '../../engine/play/board.js';
import { keep } from './story.js';
const DIR = ['', 'forward', 'forward and right', 'right', 'back and right', 'back', 'back and left', 'left', 'forward and left'], by = (L, kind) => L.map((q, i) => ({ name: q.name ?? q[0], kind, dir: DIR[i] }));
export const BOOK = [...by(FLIPS, 'flip'), ...by(GRABS, 'grab'), ...by(GRINDS, 'grind'), ...by(STALLS, 'stall')].filter((q, i, A) => A.findIndex(p => p.name === q.name) === i), NAMES = new Set(BOOK.map(q => q.name));
const HOW = {
  flip: (W, d) => W.input.device === 'touch' ? `In the air, flick your other thumb ${d || 'a little'}.` : `In the air, press ${W.input.chip('flip')}${d ? ` with the stick ${d}` : ' and nothing else'}.`,
  grab: (W, d) => `In the air, hold ${W.input.chip('grab')}${d ? ` and lean ${d}` : ' and nothing else'}.`,
  grind: (W, d) => `Come down on a rail or an edge${d ? `, leaning ${d}` : ' with the stick at rest'}.`,
  stall: (W, d) => `Go gently up a wall to its rim, holding ${W.input.chip('grab')}${d ? ` and leaning ${d}` : ''}.`
}, keys = (W, s) => W.input.device === 'keys' ? s.replace('with the stick ', 'while you hold ').replace('with the stick at rest', 'with no arrow held') : s;
export const learnt = () => { const L = keep('tricks'); return Array.isArray(L) ? L.filter(n => NAMES.has(n)) : []; };
// a trick was landed: if it is new it goes into the book, with a word for the first ones and for every eighth
export function write(W, names) {
  if (W.who.n) return; const L = learnt(), fresh = [...new Set(names)].filter(n => NAMES.has(n) && !L.includes(n)); if (!fresh.length) return; L.push(...fresh); keep('tricks', L); W.tell('trickbook', L.length);
  if (L.length === BOOK.length) { W.after(1.5, () => { W.sound.play('done'); W.ui.say('<b>That is the whole book.</b> Every trick there is. Now make up your own.', 7); }); return; } if (Math.floor(L.length / 8) > Math.floor((L.length - fresh.length) / 8) && !W.scene && !W.two2 && !W.trial?.on && !(W.ui.sayT > 0)) W.ui.say(`<b>${L.length} in the trick book.</b> ${BOOK.length - L.length} to go, and the menu knows how each one is done.`, 5);
}
export function bookRow(W) {
  const L = learnt(), left = BOOK.filter(q => !L.includes(q.name)); return { name: 'The trick book', help: left.length ? 'Pick this to hear about one you have not landed yet. Pick it again for another.' : 'Every trick there is, and you have landed them all.', state: `${L.length} of ${BOOK.length}`, go: () => { if (!left.length) return W.ui.say('<b>Nothing left to teach you.</b>', 4); const q = left[(W.page = (W.page ?? -1) + 1) % left.length]; if (W.got && !riding2(W) && W.me.act !== 'float') W.def.use(W); W.ui.say(`<b>${q.name}.</b> ${keys(W, HOW[q.kind](W, q.dir))}`, 10); } };
}
const riding2 = W => W.mover === W.deck;
