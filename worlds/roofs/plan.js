// Rooftops at blue hour: where everything is. Roofs, what stands on them, the ways across, the places people live their evening in.
// Metres; x east, z south, y up. The street is at STREET, roofs are about 0. Nothing in here draws: city.js, props.js and places.js do that,
// and solid() hands the same list to the collision world, so a shape and what you bump into can never drift apart.
export const STREET = -42, MAP = { org: [-164, -144], size: [328, 288] }, BOUNDS = [-151, -131, 151, 127], START = [-29.2, 107.2, Math.PI + .30, 0], KERB = .38, KW = .44;
export const AVE = { A: [-58, -42], B: [44, 60] }, ST = { one: [-50, -36], two: [34, 48] };
const { PI, sin, cos, max, min, abs, hypot, atan2, floor } = Math;

// ---- roofs: id, x0, z0, x1, z1, height, wall (see WALLS in city.js), floor
export const ROOFS = [
  ['post', -42, 84, -17, 126, 0, 'brick', 'tar'], ['cs2', -17, 90, 12, 126, 2.2, 'stone', 'gravel'], ['cs3', -42, 48, -20, 78, -1, 'plum', 'tar'], ['cs4', -15, 48, 14, 84, 1.2, 'cream', 'gravel'], ['hotel', 18, 86, 44, 126, 9, 'hotel', 'tile'], ['cs6', 18, 48, 44, 80, 4.5, 'brick2', 'tar'],
  ['cm1', -42, 6, -20, 34, 1.5, 'brick2', 'gravel'], ['cm2', -42, -36, -20, 1, 4, 'stone', 'tar'], ['atr', -16, -12, 18, 22, 2, 'glass', 'glass'], ['cm3', -16, 22, 18, 34, 2.2, 'cream', 'tile'], ['cm4', -16, -36, 18, -12, 3.5, 'plum', 'gravel'], ['cm5', 22, -4, 44, 34, 3, 'brick', 'wood'], ['cm6', 22, -36, 44, -9, 6, 'office', 'gravel'],
  ['cn1', -42, -82, -18, -50, 2, 'brick', 'tar'], ['cn2', -42, -130, -18, -88, 6, 'cream', 'gravel'], ['cine', -13, -130, 24, -92, 1, 'brick2', 'tar'], ['cn4', -13, -86, 24, -50, 4, 'stone', 'tar'], ['cn5', 28, -130, 44, -96, 8, 'office', 'gravel'], ['cn6', 28, -90, 44, -50, 5, 'plum', 'tar'],
  ['em1', 60, 4, 90, 34, 4, 'cream', 'tar'], ['em2', 60, -36, 84, -2, 7, 'brick', 'gravel'], ['em3', 94, 0, 124, 34, 2.5, 'stone', 'tar'], ['em4', 89, -36, 118, -5, 4.5, 'brick2', 'tar'], ['em5', 128, -36, 150, 34, 6.5, 'office', 'gravel'],
  ['es1', 60, 48, 86, 84, 3, 'plum', 'tar'], ['es2', 60, 89, 92, 126, 6, 'stone', 'gravel'], ['es3', 90, 48, 120, 84, 5.5, 'brick', 'tar'], ['es4', 96, 89, 150, 126, 2, 'cream', 'tar'], ['es5', 125, 48, 150, 84, 8, 'brick2', 'gravel'],
  ['en1', 60, -84, 88, -50, 8, 'office', 'gravel'], ['en2', 60, -130, 92, -89, 5, 'brick', 'tar'], ['en3', 93, -84, 124, -50, 6, 'cream', 'tar'], ['en4', 97, -130, 150, -89, 9, 'stone', 'gravel'], ['en5', 129, -84, 150, -50, 4, 'plum', 'tar'],
  ['half', -84, -20, -58, 12, 4, 'frame', 'concrete'], ['wm2', -84, 17, -58, 34, 2, 'brick', 'tar'], ['wm3', -84, -36, -58, -24, 3, 'cream', 'tar'], ['wm4', -120, -4, -89, 34, 3.5, 'stone', 'gravel'], ['wm5', -120, -36, -89, -9, 5, 'brick2', 'tar'], ['wm6', -150, -36, -125, 34, 1, 'plum', 'wood'],
  ['ws1', -88, 48, -58, 80, -1.5, 'brick2', 'wood'], ['ws2', -92, 85, -58, 126, 2, 'brick', 'gravel'], ['ws3', -124, 48, -93, 86, 1, 'cream', 'tar'], ['ws4', -124, 91, -97, 126, 4.5, 'plum', 'tar'], ['ws5', -150, 48, -129, 126, 0, 'stone', 'wood'],
  ['wn1', -88, -82, -58, -50, 4, 'plum', 'tar'], ['wn2', -90, -130, -58, -87, 7, 'office', 'gravel'], ['clk', -128, -130, -95, -87, 8, 'stone', 'tile'], ['wn4', -124, -83, -93, -50, 6, 'brick', 'tar'], ['wn6', -150, -130, -133, -50, 3, 'brick2', 'wood']
].map(([id, x0, z0, x1, z1, y, wall, top]) => ({ id, x0, z0, x1, z1, y, wall, top, w: x1 - x0, d: z1 - z0, x: (x0 + x1) / 2, z: (z0 + z1) / 2 }));
export const R = Object.fromEntries(ROOFS.map(r => [r.id, r]));
export const roofAt = (x, z) => { for (const r of ROOFS) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r; return null; };
// the city's own height, for the light: tops of roofs, and the street between them
export const height = (x, z) => { const r = roofAt(x, z); return r ? r.y : STREET; };
export const kind = () => 'stone';

// ---- the clock tower: a shaft with stairs round the inside walls, a room behind the faces, a balcony round the outside
export const CLOCK = { x: -112, z: -108, w: 12, in: 5.1, y0: 8, y1: 25, top: 41, face: 33.2, r: 4.3, door: { z: -103.9, w: 1.9, h: 3.0 }, gal: 1.9 };
// ---- the hotel's name on its frame, facing south; two rows of letters and three catwalks behind them
export const SIGN = { x0: 20.6, x1: 41.4, z: 101, y: 9, rows: ['HOTEL', 'ZEFIRA'], h: 4, low: 11.6, gap: 1.1, walk: [11.2, 16.3, 21.4] };
export const SCREEN = { x: 5.5, z: -126.2, w: 19, h: 9.4, y: 3.2 }, HALF = { f: [4, 8.4, 12.8], x0: -84, x1: -58, z0: -20, z1: 12 }, CRANE = { x: -87.2, z: -27, y0: -36, y1: 33, reach: 44, ry: .28 };
export const ATR = { x0: -16, x1: 18, z0: -12, z1: 22, y: 2, rise: 1.9 }, atrTop = (x, z) => ATR.y + .12 + ATR.rise * max(0, min(1 - abs(x - 1) / 17, (z - ATR.z0) / 5, (ATR.z1 - z) / 5));
export const TRAIN = { xs: [49.2, 54.8], deck: -3.3, roof: .5, wide: 2.9, car: 15.4, cars: 3, z0: -330, z1: 330, stops: [68, -77], hold: 7, v: 11 };

// ---- ways across. beams: walked with arms out. zips: down only. poles: swung round
const BE = (a, b, o = {}) => ({ a, b, ...o });
export const BEAMS = [BE([-42.2, 1.88, 22], [-57.8, 2.38, 22]), BE([-42.2, 2.38, -70], [-57.8, 4.38, -70], { cable: 1, sag: .35 }), BE([-104, 5.38, -36.2], [-104, 6.38, -49.8], { cable: 1, sag: .3 }), BE([72, 7.38, -36.2], [72, 8.38, -49.8]), BE([44.2, 6.38, -24], [59.8, 7.38, -24]), BE([-108, 1.38, 47.8], [-108, 3.88, 34.2]), BE([-124.8, 1.38, 20], [-120.2, 3.88, 20])];
export const ZIPS = [BE([-41.0, 2.45, 62], [-61.4, .95, 62], { sag: .25, from: 'cs3', up: 1.2 }), BE([-31, 7.6, -34.4], [-31, 4.5, -53.6], { sag: .3, from: 'cm2', up: 1.2 }), BE([31, 7.9, 49.6], [31, 5.4, 30.6], { sag: .3, from: 'cs6', up: 1.0 }), BE([-72, 5.3, 32.4], [-72, 1.0, 51.6], { sag: .3,
    from: 'wm2', up: 1.0 }), BE([61.6, 10.3, -5.4], [41, 5.5, 3.6], { sag: .4, from: 'em2', up: .9 }), BE([61.6, 11.2, -58], [42, 7.4, -58], { sag: .4, from: 'en1', up: .8 }), BE([-59.6, 15.2, -8], [-39.6, 6.5, -13], { sag: .5, from: 'half', up: 0 }), BE([-59.6, 10.7, -100], [-39.6, 8.5, -104], { sag: .3, from: 'wn2', up: 1.2 })];
export const POLES = [{ x: 1, y: 6.6, z: -43, ax: 1, az: 0, w: 4 }, { x: -47.0, y: 7.25, z: -16, ax: 0, az: 1, w: 3.6 }, { x: -52.9, y: 7.3, z: -16, ax: 0, az: 1, w: 3.6 }, { x: -30, y: 2.05, z: 41, ax: 1, az: 0, w: 4 }, { x: 15.9, y: 6.7, z: -66, ax: 0, az: 1, w: 0 }].filter(p => p.w);
// bridges you simply walk over: a deck from one height to another
const BR = (x, z, w, d, ya, yb, o = {}) => ({ x, z, w, d, ya, yb, ...o });
export const BRIDGES = [BR(-50, 104, 16.4, 2.4, 2.38, .38, { look: 'pipe', along: 'x' }), BR(-70, -43, 2.4, 14.4, 4.38, 3.38, { look: 'steel' }), BR(104, -43, 2.4, 14.4, 6.38, 4.88, { look: 'steel' }), BR(-141, -43, 2.6, 14.4, 3.38, 1.38, { look: 'wood' }), BR(0, 41, 4.4, 14.4, 2.58, 1.58, { look: 'sky' }),
    BR(106, 41, 2.6, 14.4, 2.88, 5.88, { look: 'steel' }), BR(-140, 41, 2.6, 14.4, 1.38, .38, { look: 'wood' }), BR(52, 64, 16.4, 3.0, 4.88, 3.38, { look: 'station', along: 'x' }), BR(52, -70, 16.4, 3.0, 5.38, 8.38, { look: 'station', along: 'x' })];

// ---- what stands on the roofs. y is the floor it stands on unless given
export const ITEMS = [], it = (k, x, z, o = {}) => { const r = roofAt(x, z); ITEMS.push({ k, x, z, ry: 0, y: r ? r.y : 0, roof: r?.id, ...o }); return ITEMS.at(-1); };
const duct = (x, z, w, ry = 0, o = {}) => it('duct', x, z, { w, ry, d: .95, lo: .92, h: .80, ...o }), pipe = (x, z, w, ry = 0, o = {}) => it('pipe', x, z, { w, ry, d: .5, h: .80, ...o }), unit = (x, z, w = 1.9, d = 1.3, h = 1.05, o = {}) => it('unit', x, z, { w, d, h, ...o }),
  sky = (x, z, w, d, o = {}) => it('skylight', x, z, { w, d, h: .62, ...o }), hut = (x, z, ry = 0, o = {}) => it('hut', x, z, { ry, w: 3.2, d: 4.2, h: 2.9, ...o }), tank = (x, z, o = {}) => it('tank', x, z, { s: 1, ...o }), stack = (x, z, ry = 0, o = {}) => it('chimney', x, z, { ry, w: 1.9, d: .8, h: 2.3, ...o }),
  board = (x, z, w, y0, y1, ry = 0) => it('board', x, z, { w, ry, d: .34, y: y0, h: y1 - y0 }), wall = (x, z, w, ry = 0, h = 1.0) => it('wall', x, z, { w, ry, d: .34, h }), vent = (x, z, o = {}) => it('vent', x, z, { r: .27, h: .95, ...o }), step = (x, z, w, d, top, o = {}) => it('step', x, z, { w, d, top, ...o });
// the post roof and its neighbours
hut(-38.6, 117, PI / 2); tank(-21.4, 120); pipe(-30, 87.6, 9); vent(-24.2, 92.6); sky(-38.2, 90.2, 3.2, 2.2); stack(-18.4, 88, PI / 2); step(-18.4, 97, 1.6, 3.4, 1.1, { look: 'crate' }); it('antenna', -40.4, 122.6, { h: 6 });
sky(-5, 100, 5, 2.4); unit(6.8, 95.4, 2.4, 1.6, 1.1); duct(-9.4, 95.6, 6.4, 0); hut(6.6, 120, 0); tank(-10.6, 118); vent(1.2, 108); vent(-2.4, 115); stack(10.6, 107, PI / 2); step(-2.4, 91.4, 4, 1.2, 3.2, { look: 'crate' });
for (const [z, y] of [[103, 3.6], [109, 5.4], [115, 7.2]]) it('scaf', 15, z, { w: 5.2, d: 5.6, top: y, y: STREET });
wall(-31, 71, 8); pipe(-35.6, 66.4, 6, .2); unit(-24.6, 60, 2.2, 1.5, 1.0); vent(-25.4, 74); it('antenna', -22, 51, { h: 5 }); sky(-28, 54, 4, 2.4); step(-40.6, 62, 2.2, 3, .2, { look: 'crate' }); stack(-41, 73.6, PI / 2, { w: 1.4 });
duct(-2.2, 74, 9); pipe(-1.4, 57.4, 5.6); sky(4.8, 64, 3, 6); hut(-11.6, 58, PI / 2); unit(-9.6, 68.4, 2.2, 1.6, 1.1); vent(10.6, 77); pipe(3.4, 54.4, 6); step(12.4, 66, 2.4, 3.4, 2.9, { look: 'unit' }); tank(9.8, 52.6, { s: .9 });
unit(40.4, 91.4, 3.2, 2, 1.3); hut(38.8, 119.6, PI, { w: 4 }); sky(26, 116, 6, 3); vent(21.4, 122); vent(33, 113.6); pipe(31, 95.0, 9); stack(43, 105, PI / 2);
duct(30.4, 70.4, 10); wall(27, 62.6, 7); unit(39, 58, 2.2, 1.6, 1.1); hut(21.4, 54, PI / 2, { d: 3.6 }); step(31, 51.2, 3, 2.4, 5.5, { look: 'crate' }); vent(23, 74); tank(40.4, 74.6); step(44.9, 74.2, 1.7, 2.2, 1.7, { look: 'steel', y: .3 }); step(44.9, 76.8, 1.7, 2.2, 3.1, { look: 'steel', y: .3 });
// long hoardings that stand across a gap: run along them
board(123, -22.4, 19, 5.4, 9.8); board(-17.5, 49.4, 14, 1.6, 5.6); board(-15.6, -62.2, 13, 4.6, 8.6); board(-90.6, 119, 13, 4.9, 8.6);
// the middle: a terrace for two, the glass hall, the party
hut(-38.4, 11, PI / 2); vent(-24, 9.4); pipe(-30, 14.4, 7); sky(-25.6, 28.6, 3, 4); it('antenna', -40.6, 32, { h: 5 }); stack(-21, 20.6, PI / 2);
duct(-33, -5.4, 8); unit(-24.4, -14, 2, 3, 1.2); wall(-32, -20.6, 8); tank(-38.4, -29); vent(-26.6, -24); vent(-28, -3.4); step(-31, -33.2, 3, 2, 5.2, { look: 'crate' }); hut(-23, -31, 0, { d: 3.4 });
stack(-13.4, 32, 0); hut(14.8, 29.4, -PI / 2, { d: 3.4 });
pipe(1, -16.6, 9); duct(-5, -24.4, 7.4); unit(9.6, -22, 2.4, 1.6, 1.1); hut(14.4, -31, 0, { d: 3.6 }); tank(-12, -32); vent(4.6, -30); vent(-10.8, -16.4); sky(8, -28.4, 4, 2.2);
hut(40.6, 30.4, PI, { d: 3.4 }); unit(24.4, 1, 2, 1.6, 1.1); stack(42.8, 12, PI / 2);
unit(28, -14, 3.4, 2.2, 1.5); unit(28, -18.4, 3.4, 2.2, 1.5); duct(36.6, -18, 7, PI / 2); hut(26, -31.4, 0); vent(40, -32); pipe(37, -28, 8); it('antenna', 24, -10.6, { h: 7 }); step(24, -11, 2, 2.2, 7.4, { look: 'crate' });
// north of the first street: the cinema and its neighbours
wall(-30, -58.4, 7); duct(-31, -73.6, 9, PI / 2); unit(-23.6, -76, 2, 1.6, 1.05); pipe(-24.4, -62, 6, PI / 2); hut(-38.4, -56.6, PI / 2); sky(-36.6, -64.6, 2.4, 3.6); vent(-20.4, -54); stack(-40.4, -79, PI / 2, { w: 1.3 });
tank(-37.4, -122); hut(-22.4, -124, 0); sky(-30, -108, 5, 3); vent(-24, -94); unit(-34.6, -96, 2.2, 1.6, 1.1); duct(-26, -101.4, 6); step(-20, -90.4, 2, 2, 7.2, { look: 'crate' });
hut(20.6, -96.6, 0, { d: 3.6 }); it('booth', 5.5, -96.4, { w: 4.2, d: 3, h: 2.6 }); vent(-10.4, -95.4); stack(-11.4, -124, PI / 2);
duct(4, -57.6, 9); pipe(-4, -66, 7, PI / 2); sky(12, -66, 4, 5); unit(19.6, -58, 2.2, 1.6, 1.1); hut(20, -80, 0); vent(-10, -80); vent(3.4, -80.6); tank(-9.4, -54, { s: .9 }); wall(6, -76.6, 7);
it('antenna', 41.4, -127, { h: 8 }); hut(32, -124, 0, { d: 3.6 }); unit(37.6, -106, 3, 2, 1.4); vent(31, -100);
duct(36, -80, 8, 0); unit(31.4, -64, 2, 1.6, 1.1); stack(29.4, -74, PI / 2); hut(40.8, -84, PI, { d: 3.4 }); vent(34, -55); sky(37.6, -62, 3, 3); step(44.9, -84, 1.7, 2.2, 1.9, { look: 'steel', y: .3 }); step(44.9, -86.6, 1.7, 2.2, 3.5, { look: 'steel', y: .3 });
// east, over the railway
sky(74, 20, 6, 3); duct(80, 11, 8); hut(86, 30, PI / 2); unit(66.6, 27, 2.2, 1.6, 1.1); vent(64, 12); tank(86.6, 8); pipe(74, 28, 7);
unit(70, -18, 3, 2, 1.4); hut(80, -30, 0); vent(66, -30); duct(76.4, -10, 7); step(61.8, -5.4, 2, 2.4, 7.9, { look: 'crate' }); stack(82, -8, PI / 2); pipe(70, -29, 6);
hut(120, 4.6, 0); sky(108, 14, 5, 4); pipe(108, 24, 8); unit(98, 8, 2.2, 1.6, 1.1); vent(116, 28); wall(100, 20, 7, PI / 2); step(122.4, 16, 2.4, 3, 4.3, { look: 'unit' });
tank(92.6, -31.4); duct(104, -20, 8); unit(112, -12, 2.2, 1.6, 1.1); vent(96, -11); wall(104, -29.6, 7); stack(116, -30, PI / 2);
hut(146, 28, PI, { d: 3.6 }); sky(138, -8, 5, 4); unit(133, 12, 3, 2, 1.4); unit(133, 17, 3, 2, 1.4); duct(140, 4, 8); tank(145, -30); it('antenna', 130.6, -33, { h: 7 });
duct(72, 60, 9); hut(82, 79, PI, { d: 3.6 }); vent(64.4, 76); sky(73, 72, 5, 3); unit(80.6, 54, 2.2, 1.6, 1.1); step(59.1, 76, 1.7, 2.2, 1.7, { look: 'steel', y: .3 });
tank(65, 121); hut(87, 120, PI); sky(76, 106, 6, 4); unit(68, 95.4, 2.2, 1.6, 1.1); pipe(82, 97, 8); vent(88, 104); stack(61.4, 104, PI / 2);
sky(98, 60, 3, 5); hut(116, 79, PI, { d: 3.6 }); duct(108, 66, 9); pipe(104, 75.6, 8); tank(94, 78.6); vent(117, 54);
wall(110, 100, 9); hut(100, 120, 0); sky(124, 108, 6, 4); unit(134, 96, 3, 2, 1.3); duct(118, 117, 8); tank(145, 95); vent(106, 108); pipe(136, 110, 8, PI / 2);
hut(146, 54, 0, { d: 3.6 }); unit(130, 60, 3, 2, 1.4); sky(137, 72, 5, 3); vent(128.4, 80); it('antenna', 147.6, 81, { h: 7 });
unit(68, -74, 3.2, 2.2, 1.5); unit(68, -78.4, 3.2, 2.2, 1.5); hut(84, -80, 0, { d: 3.6 }); duct(76.6, -66, 8); vent(83.4, -55); sky(71.6, -58, 4, 2.6); step(61.6, -58, 1.8, 2.6, 8.8, { look: 'crate' }); for (const [z, y] of [[-79, 1.9], [-81.6, 3.5], [-84.2, 5.1], [-86.8, 6.6]]) step(59.1, z, 1.7, 2.2, y, { look: 'steel', y: .3 });
tank(65, -124); duct(76, -98, 9); hut(88, -125, 0); sky(74, -112, 5, 4); unit(85, -106, 2.2, 1.6, 1.1); vent(63.6, -94); wall(84, -95, 7);
duct(108, -62, 9); unit(98, -76, 2.2, 1.6, 1.1); hut(120, -79, 0, { d: 3.6 }); tank(97.4, -55); pipe(112, -73, 8); vent(118, -56);
hut(146, -125, PI); unit(104, -96, 3, 2, 1.4); vent(112, -94); sky(134, -98, 5, 3); it('antenna', 100, -127, { h: 9 }); pipe(122, -99, 8);
sky(139, -66, 4, 5); hut(146, -78, 0, { d: 3.6 }); pipe(138, -56, 7); vent(132, -80);
// west: the unfinished tower, the terrace over the water, the gardens
for (const [x, z, y] of [[-86.4, 0, 5.9], [-86.4, 5.4, 7.4], [-86.4, -5.4, 9.8], [-86.4, -10.8, 11.4]]) it('scaf', x, z, { w: 3.4, d: 5.0, top: y, y: STREET });
unit(-64, 21, 2.2, 1.6, 1.1); hut(-80.6, 29.6, PI / 2, { d: 3.4 }); step(-72, 31.6, 3, 2, 3, { look: 'crate' }); vent(-62, 30); pipe(-74, 22.6, 6);
unit(-79, -30, 2.2, 1.6, 1.1); vent(-62, -33); duct(-68, -29.6, 5.4);
hut(-93, 29.4, 0, { d: 3.6 }); sky(-104, 12, 6, 4); duct(-112, 4, 8); wall(-101, 24, 8); unit(-95, 2, 2.2, 1.6, 1.1); vent(-116, 28); stack(-118, 10, PI / 2); pipe(-99, -.6, 6);
tank(-94, -31); duct(-104, -17, 9); unit(-114, -14, 2.2, 1.6, 1.1); hut(-116, -31, PI / 2, { d: 3.4 }); vent(-97, -13); sky(-108, -26, 4, 2.6);
tank(-133, -30, { s: 1 }); hut(-128.6, 30, -PI / 2, { d: 3.4 }); sky(-133, -14, 3, 4); unit(-130, 8, 2, 1.6, 1.05); vent(-128, -4);
hut(-84.4, 76, PI / 2, { d: 3.4 }); stack(-86.6, 52, PI / 2); vent(-60.4, 76.4);
tank(-88, 121); hut(-62.4, 121.4, 0, { d: 3.6 }); wall(-72, 98.4, 8); sky(-83, 95, 4, 3); unit(-64, 92, 2.2, 1.6, 1.1); vent(-88, 104); duct(-70, 91, 6, 0);
duct(-108, 60, 8); hut(-120, 81, PI / 2, { d: 3.4 }); sky(-103, 72, 5, 4); unit(-97, 55, 2.2, 1.6, 1.1); pipe(-113, 70, 7, .3); vent(-96, 80);
tank(-120, 121); sky(-110, 108, 5, 3); unit(-103, 98, 2.4, 1.6, 1.1); hut(-101, 122, PI, { d: 3.4 }); duct(-114, 97, 7);
hut(-132.6, 121, PI, { d: 3.4 }); unit(-133, 70, 2.2, 1.6, 1.05); vent(-131.4, 56); sky(-138, 106, 3, 4);
duct(-72, -58.6, 9, .0); wall(-66, -76.6, 7); hut(-84, -78, 0, { d: 3.6 }); unit(-81, -54, 2.2, 1.6, 1.1); sky(-78, -67, 4, 3); vent(-61, -53); tank(-61.8, -79, { s: .9 });
unit(-66, -112, 3.4, 2.2, 1.5); unit(-66, -117, 3.4, 2.2, 1.5); hut(-86, -125, 0, { d: 3.6 }); duct(-76, -96, 9); vent(-62, -91); sky(-77, -110, 5, 4); step(-61.4, -100, 2, 2.6, 8.2, { look: 'crate' }); it('antenna', -88, -91, { h: 8 });
pipe(-108, -61, 8); duct(-100, -72, 7, PI / 2); unit(-117, -56, 2.2, 1.6, 1.1); hut(-120, -78, 0, { d: 3.6 }); vent(-96, -54); tank(-119.6, -68, { s: .9 }); sky(-109, -68, 3, 4);
hut(-146, -125, 0, { d: 3.6 }); sky(-140, -110, 4, 3); unit(-136, -80, 2.2, 1.6, 1.05); tank(-146.4, -56); vent(-136, -96);

// ---- the seven weather vanes, and what each one is a picture of
export const VANES = [['cockerel', 39.6, 100.1, 21.4, 'on the hotel\'s sign, right at the top'], ['whale', -75, 110.6, 4.7, 'on the pigeon loft across the pipe bridge'], ['snail', -62, 8.6, 12.8, 'at the top of the unfinished tower'], ['cat', 13.9, -126.9, 12.7, 'above the cinema screen'], ['ship',
    146, 27.6, 9.4, 'on the stair head at the far east end'], ['fox', 143, 121.4, 2, 'in the south east corner, by the water'], ['moon', -105.1, -114.7, 25, 'on the clock tower\'s balcony']].map(([shape, x, z, y, where]) => ({ shape, x, z, y, where }));
// ---- where people are (folk.js puts them there)
export const PLACES = { box: [-24.6, 102.4], garden: [-70, 64], table: [-6.4, 30.2], booth: [5.5, -94.0], party: [33, 16], scope: [122, -112], sax: [-146.4, -4], paint: [-146.6, 88] };

// ---- the six rounds: a line of places to go by, in order. Heights come from the floor
export const ROUNDS = [
  { id: 'garden', from: 'post', line: [[-27, 101], [-31, 93], [-32, 84.6], [-32, 76.4], [-33, 69], [-35.4, 62], [-41, 62], [-61, 62], [-65, 62.6], [-68.6, 63.8]] },
  { id: 'table', from: 'cs2', line: [[-8.6, 107], [-9.6, 98], [-7, 90.6], [-6, 83.6], [-4, 77], [-3, 70], [-1.4, 60], [0, 48], [0, 34], [-3, 31.4], [-5.4, 30.8]] },
  { id: 'reel', from: 'cs4', line: [[-6, 63], [-2, 55], [0, 48], [0, 34], [1, 27], [1, 20], [1, -10], [1, -14], [-1.6, -28], [1, -35.6], [1, -50.6], [2, -60], [-1, -73], [-1.6, -86], [1, -91.6], [3.6, -93.6]] },
  { id: 'ice', from: 'cn4', line: [[12, -72], [23, -71], [29, -70.6], [33, -68], [34.6, -58], [34, -50.4], [33.4, -42], [33, -36], [32, -24], [33, -10], [33, -3.4], [32.4, 8], [32.6, 13.6]], poles: 1 },
  { id: 'lens', from: 'cm5', line: [[29, 8], [32, -3.6], [33, -9.6], [34, -22], [43, -24], [61, -24], [68, -25], [72, -35], [72, -51], [78, -61], [87.6, -68], [94, -68], [104, -68], [113, -78], [115, -84], [116, -90], [117, -104], [120, -110]] },
  { id: 'reed', from: 'cn1', line: [[-27, -66], [-36, -69.6], [-42, -70], [-58, -70], [-65, -67], [-70, -52], [-70, -36], [-73, -32], [-84, -31], [-89.6, -30], [-98, -24], [-111, -20], [-120, -20], [-126, -20], [-134, -8], [-143, -4.6]] }];
export const POLE2 = { x: 33.4, y: 7.6, z: -43, ax: 1, az: 0, w: 4 }; POLES.push(POLE2);
// up the inside of the clock and out onto its balcony
function stairLine() { const C = CLOCK, a = C.in - .85, P = [[a, a], [a, -a], [-a, -a], [-a, a]], L = []; for (let i = 1; i <= 8; i++) { const p = P[i % 4]; L.push([C.x + p[0], C.z + p[1]]); } L.push([C.x + a - .2, C.z], [C.x + C.w / 2 + 1, C.z]); return L; }
// the long run: from the hotel's name to the clock
export const RUN = [[31, 116], [31, 101], [31, 91], [31, 85], [30.6, 78], [30.4, 66], [31, 58], [31, 50], [31, 30], [28, 20], [22, 10], [15, 8], [2, 2], [1, -12], [-1.4, -26], [1, -36], [1, -50.6], [3, -60], [-4, -63.3], [-12, -63.05], [-19.4, -63.05], [-28, -67], [-36, -70], [-42, -70], [-58, -70],
    [-65, -67.6], [-70, -62], [-70, -51], [-70, -36], [-70, -30], [-71, -24], [-71.4, -19], [-74, -14.6], [-84, -14.4], [-90, -14.8], [-98, -16.6], [-103.6, -24], [-104, -36], [-104, -50.4], [-102, -60], [-100, -72], [-103, -83], [-105, -88], [-103.4, -96], [-103.6, -103.8], [-107.8, -103.9], ...stairLine()];

// ---- hand it all to the collision world
export function solid(S) {
  S.height = () => STREET; for (const r of ROOFS) { const k = { tar: 'stone', gravel: 'gravel', tile: 'stone', glass: 'glass', wood: 'wood', concrete: 'stone' }[r.top]; if (r.id === 'atr') { S.box(r.x, r.z, r.w, r.d, { y0: STREET, y1: r.y - .02 }); S.deck(r.x, r.z, r.w, r.d, atrTop, { kind: 'glass' }); continue; }
      S.box(r.x, r.z, r.w, r.d, { y0: STREET, y1: r.y - .02 }); S.deck(r.x, r.z, r.w, r.d, r.y, { kind: k }); for (const [x, z, w, d] of kerbs(r)) S.deck(x, z, w, d, r.y + KERB, { kind: 'stone' }); }
  for (const b of BEAMS) { const L = hypot(b.b[0] - b.a[0], b.b[2] - b.a[2]), ry = atan2(-(b.b[2] - b.a[2]), b.b[0] - b.a[0]); S.deck((b.a[0] + b.b[0]) / 2, (b.a[2] + b.b[2]) / 2, L, .34, (x, z) => { const t = max(0, min(1, ((x - b.a[0]) * (b.b[0] - b.a[0]) + (z - b.a[2]) * (b.b[2] - b.a[2])) / L / L));
        return b.a[1] + (b.b[1] - b.a[1]) * t - (b.sag || 0) * 4 * t * (1 - t); }, { ry, kind: 'beam' }); }
  for (const b of BRIDGES) { const ax = b.along === 'x', L = ax ? b.w : b.d, top = (x, z) => { const t = (ax ? x - b.x : z - b.z) / L + .5; return b.ya + (b.yb - b.ya) * max(0, min(1, t)); }; S.deck(b.x, b.z, b.w, b.d, top, { kind: b.look === 'wood' ? 'wood' : b.look === 'sky' ? 'stone' : 'metal' }); if (b.look === 'sky') S.box(b.x, b.z, b.w, b.d, { y0: -3, y1: min(b.ya, b.yb) - .3 }); }
  for (const q of ITEMS) SOLID[q.k]?.(S, q); places(S);
}
// the raised edge of a roof, left out where a neighbour stands against it as high or higher
export function kerbs(r) { const out = [], e = KW / 2, near = (x, z) => { const q = roofAt(x, z); return q && q !== r && q.y > r.y - .1; }; for (const [x, z, w, d, nx, nz] of [[r.x, r.z0 + e, r.w, KW, 0, -1], [r.x, r.z1 - e, r.w, KW, 0, 1], [r.x0 + e, r.z, KW, r.d, -1, 0], [r.x1 - e, r.z, KW, r.d, 1, 0]]) if (!near(x + nx * .8, z + nz * .8)) out.push([x, z, w, d, nx, nz]); return out; }
const bx = (S, q, w, d, y0, y1, o = {}) => { S.box(q.x, q.z, w, d, { y0, y1, ry: q.ry, ...o }); if (o.top !== false) S.deck(q.x, q.z, w, d, y1, { ry: q.ry, kind: o.kind || 'metal' }); };
const SOLID = {
  duct: (S, q) => bx(S, q, q.w, q.d, q.y + q.lo, q.y + q.lo + q.h), pipe: (S, q) => bx(S, q, q.w, q.d, q.y - .1, q.y + q.h), unit: (S, q) => bx(S, q, q.w, q.d, q.y - .1, q.y + q.h), skylight: (S, q) => bx(S, q, q.w, q.d, q.y - .1, q.y + q.h, { kind: 'glass', cam: false }),
    hut: (S, q) => bx(S, q, q.w, q.d, q.y - .1, q.y + q.h, { kind: 'stone' }), booth: (S, q) => bx(S, q, q.w, q.d, q.y - .1, q.y + q.h, { kind: 'wood' }),
  chimney: (S, q) => bx(S, q, q.w, q.d, q.y - .1, q.y + q.h, { kind: 'stone' }), wall: (S, q) => bx(S, q, q.w, q.d, q.y - .1, q.y + q.h, { kind: 'stone' }), board: (S, q) => { S.box(q.x, q.z, q.w, q.d, { y0: q.y, y1: q.y + q.h, ry: q.ry }).board = 1; S.deck(q.x, q.z, q.w, q.d, q.y + q.h, { ry: q.ry, kind: 'metal' }); }, vent: (S, q) => {
    S.post(q.x, q.z, q.r, { y0: q.y - .1, y1: q.y + q.h }); }, step: (S, q) => bx(S, q, q.w, q.d, q.y - .1, q.top, { kind: q.look === 'crate' ? 'wood' : 'metal' }), scaf: (S, q) => bx(S, q, q.w, q.d, q.top - .14, q.top, { kind: 'wood', cam: false }),
  tank: (S, q) => { const s = q.s; for (const a of [1, 3, 5, 7]) S.post(q.x + cos(a * PI / 4) * 1.32 * s, q.z + sin(a * PI / 4) * 1.32 * s, .09, { y0: q.y - .1, y1: q.y + 3.2 * s }); S.post(q.x, q.z, 1.62 * s, { y0: q.y + 3.1 * s, y1: q.y + 6.8 * s, cam: true }); }, antenna: () => { }
};
function places(S) {
  // the clock tower
  const C = CLOCK, h = C.w / 2, t = h - C.in, wl = (x, z, w, d, y0, y1, o) => S.box(x, z, w, d, { y0, y1, ...o }); wl(C.x, C.z - h + t / 2, C.w, t, C.y0 - 1, C.top); wl(C.x - h + t / 2, C.z, t, C.w, C.y0 - 1, C.top); wl(C.x, C.z + h - t / 2, C.w, t, C.y0 - 1, C.top); const D = C.door, x = C.x + h - t / 2, y9 = C.y0 + D.h;
    wl(x, (C.z - h + D.z - D.w / 2) / 2, t, D.z - D.w / 2 - (C.z - h), C.y0 - 1, C.y1); wl(x, (C.z + h + D.z + D.w / 2) / 2, t, C.z + h - (D.z + D.w / 2), C.y0 - 1, C.y1); wl(x, D.z, t, D.w, y9, C.y1); wl(x, C.z + 3.55, t, 4.9, C.y1, C.top); wl(x, C.z - 3.55, t, 4.9, C.y1, C.top); wl(x, C.z, t, 2.2, C.y1 + 2.9, C.top);
  for (const f of flights()) S.deck(f.x, f.z, f.w, f.d, f.top, { kind: 'wood' }); S.deck(C.x, C.z, C.in * 2, C.in * 2, (px, pz) => hole(px, pz) ? -99 : C.y1, { kind: 'wood' }); S.deck(C.x, C.z, C.w + C.gal * 2, C.w + C.gal * 2, (px, pz) => max(abs(px - C.x), abs(pz - C.z)) > h - .5 ? C.y1 : -99, { kind: 'stone' });
    const e = h + C.gal - .12; for (const s of [-1, 1]) { S.box(C.x + s * e, C.z, .2, e * 2, { y0: C.y1 - .4, y1: C.y1 + 1.02, slick: 1 }).slick = 1; S.box(C.x, C.z + s * e, e * 2, .2, { y0: C.y1 - .4, y1: C.y1 + 1.02 }).slick = 1; }
  // the hotel's sign: posts, and three catwalks joined by steps at each end
  const G = SIGN; for (let i = 0; i < 6; i++) { const px = G.x0 + (G.x1 - G.x0) * i / 5; S.post(px, G.z - 1.5, .09, { y0: 9, y1: 21 }); S.post(px, G.z + .1, .09, { y0: 9, y1: 21 }); } G.walk.forEach((y, i) => { S.deck(31, G.z - .8, G.x1 - G.x0, 1.5, y, { kind: 'metal' }); S.box(31, G.z - .8, G.x1 - G.x0, 1.5, { y0: y - .12, y1: y, cam: false }); });
    for (const [xx, yy] of signSteps()) { S.deck(xx, G.z - 2.4, 2.4, 1.7, yy, { kind: 'metal' }); S.box(xx, G.z - 2.4, 2.4, 1.7, { y0: yy - .1, y1: yy, cam: false }); }
  // the cinema screen and the walk along its top, with steps up behind it
  const Q = SCREEN, top = Q.y + Q.h + .1; S.box(Q.x, Q.z, Q.w, .5, { y0: Q.y - .3, y1: top }); S.deck(Q.x, Q.z - .6, Q.w, 1.6, top, { kind: 'metal' }); S.box(Q.x, Q.z - .6, Q.w, 1.6, { y0: top - .14, y1: top, cam: false });
    for (let i = 0; i < 6; i++) { const y = 1 + (top - 1) * (i + 1) / 7; S.deck(Q.x + 9 - i * 2.2, Q.z - 2.6, 2.3, 1.7, y, { kind: 'metal' }); S.box(Q.x + 9 - i * 2.2, Q.z - 2.6, 2.3, 1.7, { y0: y - .1, y1: y, cam: false }); }
  // the unfinished tower: posts, two more floors and a stair shaft open at the front, for climbing from wall to wall
  const H = HALF; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) S.box(H.x0 + .5 + i * 8.33, H.z0 + .5 + j * 7.75, .7, .7, { y0: 4, y1: j < 4 ? 12.4 : 8.2 });
    for (const f of [1, 2]) { const y = H.f[f], z1 = f === 1 ? H.z1 : 3.4, d = z1 - H.z0, z = (z1 + H.z0) / 2; if (f === 1) { S.deck(-71, z, 26, d, (px, pz) => px > -66.4 && pz > 5.6 ? -99 : y, { kind: 'stone' }); S.box(-71, (H.z0 + 5.6) / 2, 26, 5.6 - H.z0, { y0: y - .3, y1: y });
        S.box(-75.2, 8.8, 17.6, 6.4, { y0: y - .3, y1: y }); } else { S.deck(-71, z, 26, d, y, { kind: 'stone' }); S.box(-71, z, 26, d, { y0: y - .3, y1: y }); } } S.box(-66.3, 8.8, .3, 6.2, { y0: 4, y1: 12.8 }); S.box(-62.9, 8.8, .3, 6.2, { y0: 4, y1: 12.8 }).tall = 1; S.box(-61, 8.8, 3.7, 6.2, { y0: 12.5, y1: 12.8, cam: false }); S.deck(-61, 8.8, 4.1, 6.2, 12.8, { kind: 'stone' });
  // stations: roofs over the platforms on both sides of the line, which the trains pass at stepping height
  for (const z of TRAIN.stops) for (const px of [45.75, 58.25]) { S.deck(px, z, 3.2, 30, .3, { kind: 'metal' }); S.box(px, z, 3.2, 30, { y0: .12, y1: .3, cam: false }); }
  // gardens, the loft, tables
  for (const b of BEDS) { S.box(b[0], b[1], b[2], b[3], { y0: -2, y1: -1.5 + .55 }); S.deck(b[0], b[1], b[2], b[3], -1.5 + .5, { kind: 'grass' }); } S.box(-77, 71, 5.4, 3.6, { y0: -1.6, y1: .9 }); S.box(-75, 110.4, 5, 3.2, { y0: 1.9, y1: 4.7 }); S.deck(-75, 110.4, 5, 3.2, 4.7, { kind: 'wood' });
    S.box(-71.8, 109.6, 1.4, 1.6, { y0: 1.9, y1: 3.4 }); S.deck(-71.8, 109.6, 1.4, 1.6, 3.4, { kind: 'wood' }); S.box(-38.9, 106.4, 4.4, 3.2, { y0: -.1, y1: 2.6 }); S.deck(-38.9, 106.4, 4.4, 3.2, 2.6, { kind: 'wood' });
}
// the steps behind the sign, from the roof to the top walk
export const signSteps = () => { const G = SIGN, out = [[G.x0 + 1, 10.1]]; for (const i of [1, 2]) for (const k of [1, 2]) out.push([i === 1 ? G.x1 - 1 - (k - 1) * 2.3 : G.x0 + 1 + (k - 1) * 2.3, G.walk[i - 1] + (G.walk[i] - G.walk[i - 1]) * k / 3]); return out; };
export const BEDS = [[-80, 55, 5, 1.5], [-80, 59, 5, 1.5], [-66, 53, 5, 1.4], [-79, 65, 1.5, 4], [-63, 70, 1.5, 5]];
// the clock's stairs: landings in the corners, flights along the walls, up and round
export function flights() { const C = CLOCK, n = 8, w = 1.7, a = C.in - w / 2, L = C.in * 2 - w * 2, out = [], rise = (C.y1 - C.y0) / n; const side = [[a, 0, 0, -1], [0, -a, -1, 0], [-a, 0, 0, 1], [0, a, 1, 0]];
  for (let i = 0; i < n; i++) { const [ox, oz, dx, dz] = side[i % 4], y0 = C.y0 + rise * i, y1 = y0 + rise, x = C.x + ox, z = C.z + oz; out.push({ x, z, w: dx ? L : w, d: dz ? L : w, y0, y1, dx, dz, L, top: (px, pz) => y0 + rise * max(0, min(1, ((px - x) * dx + (pz - z) * dz) / L + .5)) });
    out.push({ x: C.x + ox + (dx ? dx * a : 0), z: C.z + oz + (dz ? dz * a : 0), w, d: w, y0: y1, y1, land: 1, dx, dz, L: w, top: () => y1 }); } return out; }
// where the floor of the clock room is open over the last flight
const hole = (x, z) => { const C = CLOCK; return z > C.z + C.in - 1.75 && x < C.x + C.in - 1.9 && x > C.x - C.in + 1.5; };
export { hole };
export const floorY = (S, x, z, y = 200) => S.floor(x, z, y);
void sin; void floor;
