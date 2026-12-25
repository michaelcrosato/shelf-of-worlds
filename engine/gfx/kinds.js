// More animals out of the fox's mesh, each by bending it: a cub, a badger, a roe deer, a hare, a hedgehog and a farm dog. See beast.js.
import { FOX, bent } from './beast.js';
const { sin, abs, max, min, hypot } = Math, sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, spot = (x, y, z) => sin(x * 97 + y * 61) * sin(y * 83 - z * 57 + 1) * sin(z * 71 + x * 43 + 2);
const HX = .262, HY = .486; // the back of the head
// parts to bend with: legs (how long), len (of the back), wide, head (how big), snout (how long, how thick), ear (how long, how wide), tail (how long, how thick), neck (up, forward), arch
const shape = o => (x, y, z) => {
  const { legs = 1, len = 1, wide = 1, deep = 1, head = 1, snout = [1, 1], ear = [1, 1], tail = [1, 1], neck = [0, 0], arch = 0, thin = 1, lean = 0 } = o, X = abs(x), tl = z < -.236 && y > .19 ? sm((-.236 - z) / .05) : 0, hd = sm((z - .205) / .05) * sm((y - .425) / .05), er = y > .53 && X > .012 && z < .305 && z > .22 ? sm((y - .53) / .012) : 0;
  if (er) { const t = (y - .53) / .10; x = mix(x, (x < 0 ? -1 : 1) * (.037 + (X - .037) * ear[1] + (ear[2] || 0) * t), er); y = .53 + (y - .53) * ear[0]; z = .272 + (z - .272) * ear[1] - lean * t; }
  if (z > .325 && hd > .5) { const t = sm((z - .325) / .03); z = .325 + (z - .325) * snout[0]; x *= mix(1, snout[1], t); y = .482 + (y - .482) * mix(1, snout[1], t); }
  if (hd) { x *= mix(1, head, hd); y = mix(y, HY + (y - HY) * head, hd); z = mix(z, HX + (z - HX) * head, hd); }
  if (tl) { const t = (-.236 - z) / .44, cy = .358 - .19 * t * .5 - .02 * t; x *= mix(1, tail[1], tl); y = mix(y, cy + (y - cy) * tail[1], tl); z = -.236 + (z + .236) * tail[0]; }
  const nk = sm((z - .13) / .12) * sm((y - .33) / .14); if (y > .30 && !tl) y = .30 + (y - .30) * mix(deep, 1, nk); if (y > .16 && !tl && nk < 1) x *= mix(1, wide, sm((y - .16) / .1) * (1 - nk)); if (y < .2) x *= thin;
  z *= len; y += nk * neck[0]; z += nk * neck[1]; y += arch * max(0, 1 - ((z / len + .06) / .19) ** 2); y = y < .30 ? y * legs : y + .30 * (legs - 1); return [x, y, z];
};
// not quite grown: a little more head and ear, a little less neck and leg
export const YOUNG = bent(FOX, { name: 'young fox' }, shape({ legs: .95, len: .93, head: 1.13, snout: [.96, 1.04], ear: [1.03, 1.08], tail: [1.0, 1.10], neck: [-.014, .002], wide: 1.03 }));
export const CUB = bent(FOX, { name: 'cub', eye: [.0325, .5105, .3225, .0128], look: { coat: [.80, .34, .11], white: [1.22, 1.08, .90], dark: [.075, .05, .042], back: [.56, .22, .075] }, gait: { stride: [.34, .27], trot: [1.0, 1.5], run: [3.2, 4.4], lift: [.05, .08, .11], reach: .26, narrow: .7 } }, shape({ legs: .78, len: .80, head: 1.30, snout: [.74, 1.12], ear: [.86, 1.05], tail: [.62, .84], wide: 1.05 }));
export const BADGER = bent(FOX, {
  name: 'badger', eye: [.0300, .5090, .3250, .0075], iris: null, slit: 0, snout: .0125, look: { coat: [.40, .37, .34], white: [1.35, 1.30, 1.20], dark: [.030, .028, .030], back: [.62, .58, .54] }, ear: { ...FOX.ear, back: 3, round: 1 },
  paint(x, y, z, n) { const X = abs(x), w = .008 * spot(x * .5, y * .5, z * .5), k = .86 + .22 * spot(x, y, z); if (z > .245 && y > .43) { const st = X > .016 + w && X < .040 + w && y > .485 || hypot(X - .0325, y - .5095, z - .325) < .013; return [st ? 3 : 2, k, z > .335 ? .003 : .007]; } if (y < .28 + w * 2 || z > .14 && n[1] < .2 && y < .44 || n[1] < -.4) return [3, k, y < .2 ? .005 : .018]; return [n[1] > .25 ? 4 : 1, k, .030]; },
  gait: { stride: [.30, .24], trot: [.9, 1.5], run: [3, 4], lift: [.03, .05, .07], reach: .24, narrow: .9 }, tail: { stand: -.30, go: -.1, run: 0, creep: -.2 }
}, shape({ legs: .54, len: .94, wide: 1.55, deep: 1.14, head: 1.04, snout: [1.12, 1.35], ear: [.34, .62], tail: [.36, .82], neck: [-.075, -.015], thin: 1.5 }));
// a roe deer: legs, a long neck, a white rump, two small horns
export const DEER = bent(FOX, {
  name: 'deer', eye: [.0345, .5080, .3180, .0120], iris: null, slit: 0, snout: .0105, look: { coat: [.62, .30, .125], white: [1.18, 1.05, .86], dark: [.10, .065, .045], back: [.46, .215, .085] }, ear: { ...FOX.ear, back: 1, w: .032 },
  paint(x, y, z, n) { const X = abs(x), k = .90 + .16 * spot(x, y, z); if (z < -.232 && y > .20) return [2, k, .012]; if (z < -.215 && y > .26 && X < .046) return [2, k, .010]; if (z > .26 && y > .43) { if (hypot(X - .0345, (y - .508) * 1.2, z - .322) < .013) return [3, k, 0]; return [z > .385 ? 3 : y < .474 || z > .365 ? 2 : 1, k, .003]; } if (y < .045) return [3, k, 0]; if (n[1] < -.5 && y > .22 && y < .33) return [2, k, .007]; return [n[1] > .5 ? 4 : 1, k, y < .2 ? .003 : .008]; },
  extra(g, lod) { g.set({ l: 'plastic', c: [.24, .16, .10], r: .1 }); for (const s of [-1, 1]) { g.tube([[s * .014, .540, .292], [s * .020, .590, .288], [s * .031, .640, .282], [s * .034, .668, .288]], t => .0060 * (1 - .75 * t), lod ? 3 : 6); if (!lod) g.tube([[s * .027, .618, .284], [s * .030, .632, .302], [s * .031, .645, .312]], t => .0040 * (1 - .8 * t), 5); } },
  gait: { stride: [.55, .30], trot: [1.4, 2.2], run: [3.8, 5.2], lift: [.07, .13, .20], reach: .52, narrow: .8 }, tail: { stand: -.6, go: -.4, run: .5, creep: -.4 }, foot: FOX.foot
}, shape({ legs: 1.86, len: 1.06, wide: 1.05, deep: 1.16, head: .98, snout: [1.02, 1.15], ear: [.98, 1.05, .020], tail: [.16, .5], neck: [.150, .035], thin: .78 }));
export const HARE = bent(FOX, {
  name: 'hare', hop: 1, eye: [.0370, .5060, .3080, .0115], iris: [.62, .34, .08], slit: 0, look: { coat: [.56, .40, .24], white: [1.25, 1.18, 1.05], dark: [.045, .038, .032], back: [.40, .27, .15] }, ear: { ...FOX.ear, w: .025, back: 1 },
  paint(x, y, z, n) { const X = abs(x), k = .84 + .30 * spot(x * 1.3, y * 1.3, z * 1.3); if (z < -.24 && y > .2) return [n[1] > .35 ? 3 : 2, k, .016]; if (z > .26 && y > .43) { if (hypot(X - .037, (y - .506) * 1.2, z - .310) < .013) return [3, k, 0]; return [y < .478 ? 2 : 1, k, .005]; } if (n[1] < -.45 && y > .2 && y < .34) return [2, k, .012]; return [n[1] > .3 ? 4 : 1, k, y < .2 ? .005 : .014]; },
  gait: { stride: [.36, .27], trot: [90, 91], run: [2, 4], lift: [.05, .08, .12], reach: .34, narrow: .8 }, tail: { stand: .3, go: .3, run: .3, creep: .2 }
}, shape({ legs: .84, len: .74, wide: 1.12, deep: 1.05, head: .96, snout: [.52, 1.35], ear: [1.62, 1.0, .010], tail: [.20, .75], arch: .045, lean: .04, neck: [-.02, -.01] }));
export const HEDGEHOG = bent(FOX, {
  name: 'hedgehog', eye: [.0290, .5060, .3280, .0095], iris: null, slit: 0, snout: .0140, look: { coat: [.42, .30, .19], white: [1.05, .86, .62], dark: [.055, .040, .030], back: [.30, .21, .13] }, ear: { ...FOX.ear, back: 1, round: 1 },
  paint(x, y, z, n) { const k = .60 + .75 * abs(spot(x * 2, y * 2, z * 2)); if (z > .275 && y > .43) return [n[1] < -.2 ? 2 : 1, .95, .004]; if (y < .20 || n[1] < -.5) return [1, .8, .004]; return [y > .36 ? 3.7 : 3.4, k, .042]; }, comb: (x, y, z) => { const l = hypot(x, .4, 1) || 1; return [x * 3, .35, -.65].map(v => v / l); },
  gait: { stride: [.20, .22], trot: [1.2, 1.8], run: [9, 10], lift: [.02, .03, .03], reach: .2, narrow: 1 }, tail: { stand: 0, go: 0, run: 0, creep: 0 }
}, shape({ legs: .40, len: .74, wide: 1.95, deep: 1.7, head: .92, snout: [1.0, 1.05], ear: [.22, .55], tail: [.06, .5], neck: [-.10, -.045], thin: 1.5 }));
export const HOUND = bent(FOX, {
  name: 'hound', eye: [.0310, .5130, .3240, .0105], iris: [.45, .22, .08], slit: 0, snout: .0135, look: { coat: [.46, .26, .12], white: [1.25, 1.18, 1.04], dark: [.07, .05, .045], back: [.12, .085, .07] }, ear: { ...FOX.ear, back: 1, w: .040 },
  paint(x, y, z, n) { const X = abs(x), w = .02 * spot(x * .4, y * .4, z * .4), k = .9 + .16 * spot(x, y, z); if (z > .26 && y > .43) { if (hypot(X - .031, (y - .513) * 1.2, z - .326) < .012) return [3, k, 0]; return [z > .34 || X < .011 + w * .3 || y < .478 ? 2 : 1, k, .004]; } if (z < -.55 || y < .12 + w || z > .15 && y < .44 || n[1] < -.4) return [2, k, .006]; return [y > .33 + w * 2 && z > -.19 && z < .10 ? 4 : 1, k, .007]; },
  gait: { stride: [.45, .28], trot: [1.2, 1.8], run: [4, 5.5], lift: [.05, .08, .12], reach: .36, narrow: .7 }, tail: { stand: .25, go: .25, run: .15, creep: 0 }
}, shape({ legs: 1.0, len: .96, wide: 1.12, deep: 1.1, head: 1.02, snout: [.90, 1.75], ear: [.74, 1.05], tail: [.72, .38], thin: 1.25 }));
void min;
