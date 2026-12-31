// The second chapters, straight from their address (#harbour/storm), by touch and upright, for somebody who has never been in that world: the picture of the world stays up until the chapter
// stands, the line at the top speaks of it, nothing is counted before one is ready, and another picture quality (or a lost picture card) brings one back into it.  node tests/chapters.mjs [world ...]
import { openPage, ok, end } from './page.mjs'; import { CHAPTERS } from '../worlds/shelves.js';
const ask = process.argv.slice(2), ids = Object.keys(CHAPTERS).filter(k => !ask.length || ask.includes(k)); console.warn = () => { };
const P = await openPage({ touch: true, w: 390, h: 844 }), A = P.app, goal = () => (P.$('#goal .line')?.textContent || '').trim(), said = () => P.$('#say').textContent, wait = async id => { for (let i = 0; i < 6000 && !(A.state === 'play' && A.world?.id === id); i++) await new Promise(r => setTimeout(r, 20)); }, cover = () => !P.$('#load').classList.contains('off');
// what its goal says when it has just begun
const SAYS = { harbour: /Tie down/, market: /arch/, reef: /tune/, sky: /rings/, jungle: /beautiful/, fair: /ghost car/, fox: /old stone/, toys: /soldier|drum/, moon: /seedlings/, village: /Dig out/ };
for (const id of ids) {
  const c = CHAPTERS[id]; localStorage.clear(); if (id === 'fox') { A.open(id, false, c.id); await wait(id); P.run(11); ok(/evening when all four/.test(said()), 'fox: too early, and it says so', said()); localStorage.setItem('pw:fox:quest', '[0,1,2,3]'); A.world.close(); A.world = null; A.state = 'none'; }
  A.open(id, false, c.id); await wait(id); ok(P.$('#load .ltitle').textContent === c.title, `${id}: its own name while it opens`, P.$('#load .ltitle').textContent); let n = 0; while (cover() && n++ < 60) P.run(.1); ok(n < 60, `${id}: stands after ${(n / 10).toFixed(1)} s`); ok(SAYS[id].test(goal()), `${id}: the goal is its own`, goal()); P.run(1.5); ok(SAYS[id].test(goal()), `${id}: and stays so`, goal());
  if (id === 'sky') { const r = A.world.cup.now; P.run(9); ok(r.hold && r.count > 3, 'the first race waits', r.count); P.touch('pointerdown', 1, 90, 640); P.touch('pointermove', 1, 90, 590); P.run(.2); P.touch('pointerup', 1, 90, 590); P.run(4.5); ok(!r.hold && r.on, 'until a thumb is pushed forward', r.count); }
  if (id === 'jungle') { const F = A.world.raft; F.to(120); let turns = 0, was = F.ry; P.touch('pointerdown', 1, 90, 640); P.touch('pointermove', 1, 140, 640); for (let i = 0; i < 200; i++) { P.run(.1); turns += Math.atan2(Math.sin(F.ry - was), Math.cos(F.ry - was)); was = F.ry; } P.touch('pointerup', 1, 140, 640); ok(Math.abs(turns) < 4, 'whoever leans on the stick is not spun round', turns); }
  if (c.on) { ok(c.on(A.world), `${id}: one is in it`); A.reopen(); await wait(id); P.run(6); ok(c.on(A.world), `${id}: and in it again after another picture quality`, A.world.mover?.scheme); }
}
ok(!P.errs.length, 'no errors', P.errs[0]); end('chapters');
