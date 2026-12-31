// How the worlds stand on the shelf: in which bay, under which short name, with one line each, where to look in their picture, and what the second chapter of each is called.
// The first screen (engine/ui/first.js) and the shelf room (worlds/shelf) both stand them up by this. A world that is not in here yet still shows: it goes to the end, with what worlds/list.js says of it.
const has = (o, k) => !!o && typeof o === 'object' && k in o, size = v => Array.isArray(v) ? v.length : 0;

// the world for somebody who has never been here: it opens quickly, it is light on a phone, and the first step in it is already a surprise
export const START = 'planets';
// the bays from left to right. Every world stands in one of them, by what you are in the mood for
export const BAYS = [
  { id: 'quick', title: 'Five quick minutes', has: ['golf', 'skate', 'canyon', 'roofs'] },
  { id: 'quiet', title: 'A quiet hour', has: ['giants', 'harbour', 'paint', 'fox', 'reef'] },
  { id: 'out', title: 'Out among people', has: ['market', 'fair', 'park', 'village', 'train'] },
  { id: 'up', title: 'Off the ground', has: ['planets', 'sky', 'moon'] },
  { id: 'find', title: 'Secrets to find', has: ['doors', 'jungle', 'toys'] }
];
// name: short, for a small print.  line: one breath.  at: the part of its picture to keep when it is cut, across and down in percent.  two: better still with somebody beside you
export const ABOUT = {
  shelf: { name: 'Shelf room', line: 'All of them on one long shelf, each a small lit model.', at: [45, 40] },
  market: { name: 'Night market', line: 'Rain, neon, and a noodle bar that needs a cook.', at: [50, 60] },
  park: { name: 'Summer park', line: 'A hot afternoon, a bike, and a band without its music.', at: [40, 70] },
  reef: { name: 'Reef dive', line: 'Swim down the coral to a ship that never came home.', at: [70, 35] },
  harbour: { name: 'Harbour', line: 'Take a boat out at sunset, and light the way home.', at: [46, 45] },
  village: { name: 'Snow village', line: 'Sleds, snowballs, and five lost lights for the big tree.', at: [50, 60] },
  sky: { name: 'Sky islands', line: 'Open a wing, and bring seven islands their post.', at: [34, 40], two: true },
  canyon: { name: 'Canyon rally', line: 'A small loud car, red rock, and a clock to beat.', at: [42, 85], two: true },
  toys: { name: 'Toy room', line: 'As tall as a pencil, with a domino chain to mend.', at: [34, 60] },
  moon: { name: 'Moon base', line: 'Long slow leaps, a rover, and a base gone dark.', at: [46, 40] },
  jungle: { name: 'Jungle temple', line: 'Climb and swing into a temple asleep under its roots.', at: [50, 45] },
  roofs: { name: 'Rooftops', line: 'Run, vault and zip across the city, and never touch the street.', at: [50, 45] },
  fair: { name: 'Lantern fair', line: 'Ride everything, win something silly, wake the great organ.', at: [50, 65] },
  fox: { name: 'Fox wood', line: 'Be a young fox. Follow your nose, and bring the cubs home.', at: [46, 70] },
  train: { name: 'Night train', line: 'Carry the tea through a sleeper in the snow, then drive it.', at: [70, 40] },
  golf: { name: 'Little golf', line: 'Nine tiny holes. Pull back, aim, let go.', at: [34, 45], two: true },
  doors: { name: 'House of doors', line: 'An old house whose doors open somewhere else.', at: [70, 60] },
  paint: { name: 'Painted valley', line: 'Carry a brush as tall as you are, and bring back the colour.', at: [66, 55] },
  skate: { name: 'Skate yard', line: 'A dry old pool, a board, and the last of the sun.', at: [45, 30], two: true },
  planets: { name: 'Small planets', line: 'Eight tiny worlds, close enough to jump between.', at: [44, 45] },
  giants: { name: 'Valley of giants', line: 'Walk in the mist beside animals as big as houses.', at: [54, 40] }
};
// a line of the To do page, by its name, and what choosing it does
const row = (W, re, open = () => true) => { const L = (W.def.things?.(W) || []).filter(r => re.test(r.name) && r.go), r = L.find(open) || L[0]; if (!r) return false; r.go(W); return true; };
const near = (W, x, z, ry) => { if (W.mover !== W.feet) W.board(W.feet, true); W.off(x, z, ry); W.cam.snap(W.me); };
// The second chapters.  s('key') reads what is kept under pw:<world>:key, as in a passport page.  ready: when it can begin (left out: at any time).
// begun, done: has it been seen, and is it finished?  enter(W): start it, in the world as it has just opened. It answers false when it could not.
// there(W): is it standing? Until then the picture of the world stays up (left out: at once).  on(W): is somebody in the middle of it?
export const CHAPTERS = {
  harbour: { id: 'storm', title: 'Storm night', line: 'The glass is falling, and a small boat has not come home.', begun: s => s('storm') !== null || !!s('storm:done'), done: s => !!s('storm:done'), on: W => !!W.storm?.step, enter: W => row(W, /^The storm$/) },
  market: { id: 'canal', title: 'Boxes by boat', line: 'Seven hot boxes, seven doors, and the canals after dark.', begun: s => !!s('canal'), done: s => !!s('canal')?.done, there: W => W.mover === W.canal?.punt, on: W => W.mover === W.canal?.punt, enter: W => row(W, /^Seven boxes/) },
  reef: { id: 'deep', title: 'Into the deep', line: 'Down past the edge in a small yellow submarine.', begun: s => !!s('deep'), done: s => s('deep')?.n >= 3, there: W => W.mover === W.sub, on: W => !!W.dive?.on, enter: W => row(W, /submarine/) },
  village: { id: 'ski', title: 'First tracks', line: 'The morning after, and a whole mountain nobody has skied yet.', begun: s => !!s('ski')?.seen, done: s => !!s('ski')?.torch, there: W => !!W.ski?.on && !W.ski.busy, on: W => !!W.ski?.on, enter: W => row(W, /^First tracks$/) },
  sky: { id: 'cup', title: 'The Cloud Cup', line: 'Six wings, one line, and the length of the sky.', begun: s => !!s('cup'), done: s => ['roots', 'breath', 'lantern'].every(k => has(s('cup')?.best, k)), on: W => !!W.cup?.now, enter: W => { const is = row(W, /^Cloud Cup/, r => !r.state); if (is) W.cup?.think(); return is; } },
  jungle: { id: 'river', title: 'Down the river', line: 'The way home by raft, and the sea at the end of it.', begun: s => !!s('river'), done: s => !!s('river')?.done, there: W => W.mover !== W.feet, on: W => /river|village/.test(W.ride?.at), enter: W => row(W, /^Down the river$/) },
  fair: { id: 'ghosts', title: 'Polite ghosts', line: 'A ride through the dark, among twelve who mean no harm.', begun: s => size(s('polite')) > 0, done: s => size(s('polite')) >= 12, enter(W) { // before the door of the ride, looking in
    const at = re => W.spots.list.find(q => re.test(String(W.spots.label(q)))), a = at(/polite ghosts/), b = at(/manager|sheet/); if (!a) return row(W, /ghosts/); const x = b ? b.x - a.x : 1, z = b ? b.z - a.z : 0, ry = Math.atan2(.55 * x - 2.35 * z, 2.35 * x + .55 * z); near(W, a.x + Math.sin(ry) * .4, a.z + Math.cos(ry) * .4, ry + Math.PI); W.haunt?.think(); return true; } },
  fox: { id: 'year', title: 'The year turns', line: 'Sing on the old stone, and the seasons go round.', ready: s => size(s('quest')) >= 4, begun: s => !!s('year'), done: s => Object.keys(s('year')?.f || {}).length >= 4, enter(W) { const n = W.year?.next(); if (!n) { W.after(9.5, () => W.ui.say('<b>The year turns</b> on the evening when all four cubs are home. So this is where it begins.', 6)); return false; } near(W, n.x + 1.6, n.z + 3.6, Math.atan2(-1.6, -3.6)); W.ping = 9; return true; } },
  moon: { id: 'launch', title: 'Lift off', line: 'A rocket stands on the plain, and tonight you take her up.', begun: s => !!s('launch')?.n || !!s('launch')?.done, done: s => !!s('launch')?.done, there: W => W.launch?.on && !W.launch.busy, on: W => !!W.launch?.on, enter: W => row(W, /^Lift off$/) },
  toys: { id: 'night', title: 'After bedtime', line: 'The child is asleep, and the toys want to build.', begun: s => !!s('night'), done: s => !!s('night')?.great, there: W => W.night?.on, on: W => !!W.night?.on, enter: W => row(W, /^After bedtime$/) }
};
// the worlds in the order they stand in: [{ id, title, worlds: [...] }]. What nobody has put in a bay comes last, in one of its own
export function bays(worlds) {
  const L = worlds.filter(w => !w.home), out = BAYS.map(b => ({ id: b.id, title: b.title, worlds: b.has.map(id => L.find(w => w.id === id)).filter(Boolean) })), rest = L.filter(w => !BAYS.some(b => b.has.includes(w.id)));
  if (rest.length) out.push({ id: 'more', title: 'Just arrived', worlds: rest }); return out.filter(b => b.worlds.length);
}
export const about = w => ({ name: w.title, line: w.line, at: [50, 50], ...ABOUT[w.id] });
// the second chapter of a world as it stands now, or null.  state: 'new' | 'begun' | 'done'
export function chapter(w, s) { const c = CHAPTERS[w?.id]; if (!c) return null; try { if (c.ready && !c.ready(s)) return null; return { ...c, world: w.id, state: c.done(s) ? 'done' : c.begun(s) ? 'begun' : 'new' }; } catch { return { ...c, world: w.id, state: 'new' }; } }
