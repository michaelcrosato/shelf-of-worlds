// The train as numbers: where every carriage, wall, window and door is. The train stands still, its floor at height 0, and points along +z: the open end platform is at z 0 and the engine
// is at the far end. +x is the left hand side as you look forward (the corridor side), -x the right (the valley side at the start).
import { strokes, round } from '../../engine/gfx/geo.js';
export const HW = 1.86, OUT = 2.0, WALL = 2.28, CEIL = 2.92, ROOF = 3.28, RAIL = -1.25, BED = -1.52;
// each vehicle: from, to (its walls), and the points where they are coupled, about which they turn on a bend
export const CARS = [
  { id: 'lounge', name: 'the lounge', z0: 0, z1: 19 },
  { id: 'sleeper', name: 'the sleeping car', z0: 20.2, z1: 44.2 },
  { id: 'dining', name: 'the dining car', z0: 45.4, z1: 63.4 },
  { id: 'kitchen', name: 'the kitchen', z0: 64.6, z1: 74.6 },
  { id: 'van', name: 'the luggage van', z0: 75.8, z1: 89.8 },
  { id: 'tender', name: 'the tender', z0: 91, z1: 98.4 },
  { id: 'engine', name: 'the cab', z0: 98.4, z1: 113.4 }
];
export const JOINT = [-30, 19.6, 44.8, 64, 75.2, 90.4, 98.4, 125], END = 113.4;
export const carAt = z => { let k = 0; while (k < 6 && z > JOINT[k + 1]) k++; return k; };
// ---- windows: car, side (+1 or -1), middle, width, sill, head
export const WIN = [];
const win = (c, s, z, w, y0, y1) => WIN.push({ c, s, z, w, y0, y1 });
for (let i = 0; i < 6; i++) for (const s of [1, -1]) win(0, s, 4.35 + i * 2.55, 1.85, .72, 2.10);
// the sleeping car: eight compartments, a wall between the corridor and them
export const COMP = { n: 8, z0: 22.1, d: 2.5, wall: .70, door: .98 }, compZ = i => COMP.z0 + (i + .5) * COMP.d;
for (let i = 0; i < 8; i++) { win(1, 1, compZ(i), 1.55, .92, 2.12); win(1, -1, compZ(i), 1.35, .90, 2.10); }
// the dining car: five bays of tables
export const BAY = { n: 6, z0: 47.4, d: 2.4 }, bayZ = i => BAY.z0 + (i + .5) * BAY.d;
for (let i = 0; i < 6; i++) for (const s of [1, -1]) win(2, s, bayZ(i), 1.75, .86, 2.12);
for (const z of [66.6, 69.6, 72.6]) for (const s of [1, -1]) win(3, s, z, .95, 1.14, 2.06);
for (const z of [78.2, 87.4]) for (const s of [1, -1]) win(4, s, z, .8, 1.3, 2.0);
// the big sliding door of the van, on the valley side: open while the mail is caught
export const HATCH = { c: 4, s: -1, z: 82.8, w: 2.3, y0: 0, y1: 2.12 };
for (const s of [1, -1]) win(6, s, 100.1, 1.3, .98, 1.98);
// ---- doors across the train: where, and the middle of the opening. All .96 wide. Between carriages there is a short plate to step over, under a leather hood
export const DOORW = .96, DOORH = 2.06;
export const DOORS = [
  { z: 2.66, x: 0, c: 0 }, { z: 18.9, x: 0, c: 0 }, { z: 20.3, x: 0, c: 1 }, { z: 44.1, x: 0, c: 1 }, { z: 45.5, x: 0, c: 2 }, { z: 63.3, x: 0, c: 2 }, { z: 64.7, x: 0, c: 3 }, { z: 74.5, x: 0, c: 3 }, { z: 75.9, x: 0, c: 4 }, { z: 89.7, x: 0, c: 4 },
  { z: 98.3, x: 0, c: 5, cab: 1 }
];
// what stands where
export const PIANO = [1.02, 12.4], SHELF = [-1.6, 17.2], START = [1.22, 27.4, Math.PI], BUNK = 7, URN = [-.98, 66.1], TROLLEY = [.6, 73.2], GONG = [1.45, 62.6], DOG = [1.2, 88.0], CABZ = 99.2;
// the pile of luggage the cat sleeps on: how far along, and how high its top trunk is
export const PILE = [80.3, .73];
export const BOUNDS = [-1.86, .12, 1.86, 101.0];
// what your feet sound like
export const kind = (x, z) => z < 2.6 ? 'metal' : z > 90 ? 'metal' : z > 64 ? 'wood' : z > 19 && z < 20.2 || z > 44.2 && z < 45.4 || z > 63.4 ? 'metal' : 'rug';
// ---- the hours: the moon and the first sun, as they stand over the country (the train turns under them)
export const MOON = [-.80, .37, .42], DAWN = [-.80, .125, .60];
// lettering in brass: h is its height, the pen stands in the middle
export const strokesOf = strokes, write = (g, text, h, t = .05) => { const q = strokes(text); for (const s of q.lines) g.tube(round(s).map(p => [(p[0] - q.w / 2) * h, (p[1] - .5) * h, 0]), h * t, 4); };
