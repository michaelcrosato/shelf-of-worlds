// Little golf: where everything stands. One unit is about 5 cm: the table is 78 by 66 of them, and you are as tall as a matchbox on end. x runs east, z runs south, y up, the table top is y 0.
const { PI } = Math;
export const TABLE = { x0: -39, x1: 39, z0: -33, z1: 33 }, BOUNDS = [-38, -32, 38, 32], MAP = { org: [-42, -36], size: [84, 72] };
export const BOOKS = { x: -30.7, z: 25.6, w: 13.4, d: 11, y: .97 }, START = [-31.2, 25.0, PI * .72];
export const VMAX = 9.6, BALL = .17, TEN = 10;
// the nine, in the order they are played. par, what the board says, and a word on its two ways
export const HOLES = [
  { id: 'market', name: 'Night market', par: 2, at: [-17, 22.5], ry: -PI / 2, words: 'Under the noodle cart, or down the gutter beside it.' },
  { id: 'park', name: 'Summer park', par: 3, at: [5, 22.5], ry: -PI / 2, words: 'Over the hump bridge. Then across the carousel, or round it.' },
  { id: 'reef', name: 'Coral reef', par: 3, at: [27, 20], ry: 0, words: 'Through the clam while it yawns, or round with the current.' },
  { id: 'harbour', name: 'Old harbour', par: 3, at: [27, 0], ry: 0, words: 'Take the ferry, or fly off the slipway.' },
  { id: 'village', name: 'Snow village', par: 3, at: [5, 0], ry: PI / 2, words: 'Follow the sled run, or go straight down between the firs.' },
  { id: 'sky', name: 'Sky islands', par: 3, at: [-18, 0], ry: PI / 2, words: 'Leap from isle to isle and mind the wind, or take the plank bridges.' },
  { id: 'canyon', name: 'Red canyon', par: 3, at: [-24, -21], ry: -PI / 2, words: 'Round the loop at full tilt, or over the rope bridge.' },
  { id: 'moon', name: 'Moon base', par: 3, at: [-2, -21], ry: -PI / 2, words: 'Everything is light up here. Long low hops, or the rover\'s track.' },
  { id: 'fair', name: 'Lantern fair', par: 4, at: [22, -21], ry: -PI / 2, words: 'Let the big wheel lift you to the slide, or take the low road.' }
];
export const PARS = HOLES.map(h => h.par), PAR = PARS.reduce((a, b) => a + b, 0);
// who sleeps in the open space between the first hole and the sky islands
export const CAT = [-20.6, 11.4];
