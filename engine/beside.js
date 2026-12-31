// Work beside the page. What is only numbers (bodies, animals, sounds that go round, thinner shapes, lamp light) is asked for here and made on a second thread, while the page builds the rest.
//   const job = ask('kind', what, here)      here: a plain function that gives the same answer on this page. null when there is no second thread: then make it yourself
//   R.soon.push(until(job, got => ...))      goes on when the answer is there. If the thread is refused, breaks or stays silent, or if the page has nothing better to do, it is made here
//   lend()                                   the page is waiting anyway: it takes the last job nobody has begun, or one that is long overdue, and does it itself
// The kinds are in beside-worker.js. still.js has a thread of its own for sorting, so with both a page and two threads are at work.
const LINE = [], HANDS = []; let state = 0, way = 0, proved = false, ID = 0; // state 0: not tried yet, 1: at work, -1: there is none
// one more thread where the computer or phone has cores to spare
const many = () => { const n = globalThis.navigator || {}, c = n.hardwareConcurrency || 4; return c < 3 ? 0 : c < 6 || (n.deviceMemory || 4) < 4 ? 1 : 2; };
// some frames refuse a thread from a file, but allow one from a line of text that asks for the same file
function hire() {
  proved = false; state = 1; const at = new URL('./beside-worker.js', import.meta.url).href; for (let n = many(); n > 0; n--) { let w; try { w = new Worker(way ? URL.createObjectURL(new Blob([`import ${JSON.stringify(at)};`], { type: 'text/javascript' })) : at, { type: 'module' }); } catch { return lost(); }
    const h = { w, out: new Map() }; HANDS.push(h); w.onmessage = e => { if (!HANDS.includes(h)) return; proved = true; const { id, got, bad } = e.data, j = h.out.get(id); if (!j) return more(); h.out.delete(id); if (bad) j.bad = true; else { j.got = got; j.ok = true; } done(j); more(); }; w.onerror = w.onmessageerror = e => { e.preventDefault?.(); if (HANDS.includes(h)) lost(); }; }
  if (!HANDS.length) state = -1;
}
// a thread is gone, and so are all of them: they are tried once more in the other way if none has ever answered. What they had is made here
function lost() { const L = HANDS.splice(0).flatMap(h => { try { h.w.terminate?.(); } catch { /* it never was */ } return [...h.out.values()]; }); if (!proved && !way++) { for (const j of L) j.t = 0; LINE.unshift(...L); hire(); if (state > 0) more(); return; } state = -1; L.push(...LINE.splice(0)); for (const j of L) { j.bad = true; done(j); } }
const done = j => { const f = j.then; j.then = null; if (f) f(j.got, j); };
// two at a time are handed over, so that a thread always has the next one there, and the rest can still be taken back
function more() { for (let n = 0; n < 2; n++) for (const h of HANDS.slice()) { if (h.out.size > n || !LINE.length) continue; const j = LINE.shift(), id = ++ID; j.t = performance.now(); h.out.set(id, j); try { h.w.postMessage({ id, kind: j.kind, what: j.what }); } catch { h.out.delete(id); j.bad = true; done(j); } } }
export const threads = () => { if (!state) { if (typeof Worker === 'function') hire(); else state = -1; } return state > 0; };
// late: 1 or 2, it may come after the world is open, so it goes behind what the opening waits for; -1: the page is at it this very moment, so it goes first. then: called with the answer, or with nothing when it has to be made here
export function ask(kind, what, here, { late = 0, then = null } = {}) { if (!threads()) return null; const j = { kind, what, here, late, then, t: 0, got: undefined, ok: false, bad: false }; let i = LINE.length; while (i && LINE[i - 1].late > late) i--; LINE.splice(i, 0, j); more(); return j; }
// longest it may stay silent: the first answer brings the whole file with it, and a slow phone has much to do
const tired = j => j.t && performance.now() - j.t > (proved ? 9000 : 4000);
export function* wait(job) { while (!job.ok && !job.bad) { stir(); if (!job.ok && !job.bad) yield 'wait'; } }
export function* until(job, put) { yield* wait(job); put(job.ok ? job.got : job.here()); }
export function lend() {
  const mine = j => { try { j.got = j.here(); j.ok = true; } catch { j.bad = true; } done(j); return true; }; for (let i = LINE.length - 1; i >= 0; i--) if (!LINE[i].late) return mine(LINE.splice(i, 1)[0]);
  // nothing left in the line, and one that was handed over long ago is still not there: the page does it too, and whoever comes second is not listened to
  for (const h of HANDS) for (const [id, j] of h.out) if (!j.late && j.here && performance.now() - j.t > 1200) { h.out.delete(id); return mine(j); } return false;
}
// what is this late or later and has not been begun is not wanted any more
export function drop(late) { for (let i = LINE.length - 1; i >= 0; i--) if (LINE[i].late >= late) LINE.splice(i, 1); }
// not wanted any more, or made here after all
export function forget(...jobs) { for (const j of jobs) { const i = LINE.indexOf(j); if (i >= 0) LINE.splice(i, 1); j.then = null; } }
// has anything that may come late been silent for too long? (asked now and then while you play)
export function stir() { for (const h of HANDS) for (const j of h.out.values()) if (tired(j)) { lost(); return; } }
