// Where everything in the shelf room is, in metres. The room is a loft: x runs along its ridge (the round window is at the west end, -x), the long shelf is on the north wall (-z).
const { round, max, min } = Math;
export const ROOM = { x0: -4.5, x1: 4.5, z0: -3, z1: 3, ridge: 3.5, rz: -.5, n: 2.25, s: 1.45 };
// how high the roof is over a line of the floor
export const top = z => z < ROOM.rz ? ROOM.n + (z - ROOM.z0) / (ROOM.rz - ROOM.z0) * (ROOM.ridge - ROOM.n) : ROOM.ridge - (z - ROOM.rz) / (ROOM.z1 - ROOM.rz) * (ROOM.ridge - ROOM.s);
// the long shelf: its top, how deep it is, and how far it runs along the two walls
export const SHELF = { y: 1.0, d: .54, x0: -3.72, z1: 1.86 };
export const ROUND = { x: -4.5, y: 1.52, z: .08, r: .70 }, DORMER = { x0: 1.36, x1: 3.06, y0: .98, y1: 2.06, ceil: 2.18, z: 1.72 };
export const SEAT = { x: -4.12, z: .08, w: 2.3, y: .46 }, CASE = { x: -4.31, z: -2.04, w: 1.78, d: .38, h: 2.16 }, LADDER = { z: -1.62, x0: -3.60, x1: -4.06, y: 2.22 };
export const STOVE = { x: -2.62, z: 2.24, w: .86, d: .62, h: 1.34 }, CHAIR = { x: -1.12, z: 1.62, ry: -2.45 }, TABLE = { x: -.22, z: 2.10, r: .27, y: .56 }, STAND = { x: -.62, z: 2.42 };
export const CABINET = { x: .52, z: 2.80, w: .94, d: .36, h: 1.42 }, DESK = { x: 2.2, z: 2.56, w: 1.76, d: .72, y: .76 }, STOOL = { x: 2.2, z: 1.86 }, HATCH = { x: 3.86, z: 2.42, w: .86, d: .80 }, RUG = { x: -.25, z: -.15, rx: 1.95, rz: 1.12 };
// you begin right beside the shelf, looking along it: four models on the right, the round window behind. SNUG: how near the camera is then; it draws back as you walk off
export const START = [.06, -1.23, -1.75, 0, 1.27], SNUG = .57;
// a place on the shelf for each world, left to right: along the north wall, round the corner, down the east wall. The more worlds there are, the closer they stand
export function places(n) {
  const A = [-3.24, 3.30], B = [-1.90, 1.46], a = A[1] - A[0], b = B[1] - B[0], e = max(1, round(n * b / (a + b))), k = n - e, L = [];
  for (let i = 0; i < k; i++) { const x = A[0] + a * (k > 1 ? i / (k - 1) : .5); L.push({ i, x, y: SHELF.y, z: -2.722, ry: 0, sx: x, sz: -1.93, sry: Math.PI }); }
  for (let i = 0; i < e; i++) { const z = B[0] + b * (e > 1 ? i / (e - 1) : .5); L.push({ i: k + i, x: 4.222, y: SHELF.y, z, ry: -Math.PI / 2, sx: 3.43, sz: z, sry: Math.PI / 2 }); }
  const gap = min(k > 1 ? a / (k - 1) : 1, e > 1 ? b / (e - 1) : 1); for (const p of L) p.s = min(1, gap / .70); return L;
}
// good places for a cat: [x, y, z, which way it lies]
export const NAPS = [[-1.10, .50, 1.58, -2.4], [-4.10, .56, -.62, 1.2], [-1.86, .03, 2.02, 2.6], [3.86, 1.0, -2.70, -.6], [2.86, .77, 2.62, -2.5], [-4.24, 2.17, -1.62, 1.6], [-4.12, .56, .78, 2.2], [-.55, .03, -.35, .7], [4.02, .05, 2.52, -2.3], [-3.55, .03, 1.72, 1.9], [.55, .03, .25, -1.9], [3.62, .03, 1.2, -1.2],
  [-3.92, .56, .10, 1.6], [-.98, .03, -.75, 2.8], [1.62, .77, 2.42, 2.9]];
