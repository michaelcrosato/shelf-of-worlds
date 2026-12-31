// What makes one person not like the next, and what moves by itself: the shape of a face and a body, blinking, glancing, smiling and talking,
// fingers that close, toes that bend, hair, hems and scarves that swing. Pose first (poses.js), then this fills in the small bones.
import { len2 } from '../fast.js';
import { B, NB, FARS, EYE, MY, hash, sm, clamp } from './figure.js';
const PI = Math.PI, { sin, cos, max, min, abs, hypot, atan2, exp } = Math, wrap = a => a - Math.round(a / (PI * 2)) * PI * 2;

// ---- who somebody is: worked out once from their number, their size and the colour of their hair
// o: age 'child' | 'old', build -1 thin .. 1 stout, tall, glasses, freckles, smile, eyes [colour]
const EYES = [[.16, .075, .03], [.10, .045, .02], [.24, .13, .045], [.10, .22, .36], [.13, .24, .13], [.22, .27, .30], [.065, .03, .016]];
export function form(p) {
  if (p.own) return { ...form({ id: p.id, size: 1, o: { hero: 1 } }), ls: new Float32Array(NB * 3).fill(1), leg: 1, head: 1, high: 1, own: true };
  const o = p.o, h = k => hash(p.id * 3.17 + k * 17.3 + 1), s = k => h(k) * 2 - 1, me = !!o.hero, c = o.hairc || [.05, .04, .04], grey = min(...c) > .24 && max(...c) - min(...c) < .16, kid = o.age === 'child' || !o.age && p.size < .87, old = o.age === 'old' || !o.age && !kid && grey, ls = new Float32Array(NB * 3).fill(1), n = me ? 0 : 1;
  const b = o.build ?? n * clamp(s(1) * .95 + (old ? .15 : 0), -.85, 1), w = n * s(2) * (kid ? .3 : 1), leg = kid ? .86 : 1 + n * .050 * s(3), arm = kid ? .92 : 1 + (leg - 1) * .8, L = (k, x, y, z) => { const e = B[k] * 3; ls[e] = x; ls[e + 1] = y; ls[e + 2] = z; };
  const stout = max(0, b); L('hips', 1 + .13 * b - .03 * w, 1, 1 + .13 * b + .05 * stout); L('spine', 1 + .16 * b + .03 * stout, kid ? .95 : 1, 1 + .12 * b + .24 * stout); L('chest', 1 + .10 * w + .10 * b - (kid ? .06 : 0), kid ? .96 : 1, 1 + .09 * b + .04 * w + .06 * stout); L('neck', 1.04 + .10 * b + .06 * w, kid ? .62 : .80 - .10 * b, 1.04 + .10 * b);
  for (const e of 'LR') { const t = 1 + .15 * b + .06 * w + (kid ? .08 : 0), l = 1 + .13 * b + (kid ? .08 : 0); L('arm' + e, t, arm, t); L('fore' + e, 1 + (t - 1) * .7, arm, 1 + (t - 1) * .7); L('thigh' + e, l, leg, l); L('shin' + e, 1 + (l - 1) * .8, leg, 1 + (l - 1) * .8); L('hand' + e, 1.16, 1.14, 1.16); L('foot' + e, 1.14, 1, 1.13); }
  const sk = o.skin, dark = sk ? sk[0] + sk[1] + sk[2] < 1.1 : false, wide = n * s(4), long = n * s(5);
  return { ls, leg, kid, old, me, high: me ? 1 : 1 + (kid ? .03 : .055) * s(6) - (old ? .015 : 0), head: (kid ? 1.25 : 1.115) + n * .02 * s(7),
    skull: [1 + .045 * wide, 1 - .03 * wide + .035 * long, 1 + .025 * s(8) * n], jaw: [1 + .12 * wide + n * .08 * s(9) - (kid ? .05 : 0), 1 + .15 * long - (kid ? .10 : 0) + .02 * w, 1 + .05 * n * s(10) - (kid ? .05 : 0)], cheek: [1 + .07 * b + .03 * wide + (kid ? .05 : 0) - (old ? .03 : 0), kid ? 1.05 : 1], nose: kid ? [.86, .84,
      .72] : [1 + .20 * n * s(11) + (old ? .06 : 0), 1 + .13 * n * s(12) + (old ? .05 : 0), 1 + .22 * n * s(13) + (old ? .06 : 0)],
    lid: (old ? .16 : kid ? -.10 : 0) + n * .11 * s(14), brow: { y: n * .0025 * s(15) + (kid ? .001 : 0), tilt: n * .13 * s(16), h: me ? 1 : .85 + .55 * h(17) - (kid ? .2 : 0), x: 1 + .05 * n * s(18) }, eyes: o.eyes || EYES[dark ? [0, 1, 6][floor3(h(19))] : Math.floor(h(19) * 6.99)], mood: o.smile ?? (me ? .30 : .08 + .34 * h(20)),
    glass: o.glasses ?? (!me && !o.hatMask && (old ? h(21) < .55 : h(21) < .10)), lines: old, freck: o.freckles ?? (!me && !dark && c[0] > c[2] * 2.2 && c[0] > .2 ? h(22) < .7 : !me && h(22) < .10),
    // how they walk and stand
    gait: { arm: me ? 1 : .72 + .55 * h(23), bend: me ? 0 : .16 * s(24), out: me ? 0 : .05 * s(25), hip: me ? 1 : .7 + .8 * h(26), stoop: old ? .13 : n * .03 * s(27), lazy: n * .12 * s(28), side: h(29) < .5 ? 1 : -1, toe: me ? .06 : .04 + .12 * h(30), long: old ? .84 : kid ? .95 : 1 } };
}
const floor3 = v => Math.min(2, Math.floor(v * 3));

// ---- before the bones are solved: heads turn to the player who comes near
const calm = { bike: 0, swim: 0, dive: 0, glide: 0, rally: 0, sled: 0, helm: .4, row: .3, lie: .2, kite: .3, trumpet: .3, cook: .5, work: .5, phone: .35, fish: .5, bass: .5, rail: .5, look: .5 };
// a way in the world as somebody on a round world sees it: to their left, up, and ahead. q: how they stand
const OWN = [0, 0, 0], own = (q, x, y, z) => { const a = -q.x, b = -q.y, c = -q.z, w = q.w, i = w * x + b * z - c * y, j = w * y + c * x - a * z, k = w * z + a * y - b * x, l = -a * x - b * y - c * z; OWN[0] = i * w - l * a - j * c + k * b; OWN[1] = j * w - l * b - k * a + i * c; OWN[2] = k * w - l * c - i * b + j * a; return OWN; };
export function notice(p, me, dt) {
  const F = p.fa ||= { t: hash(p.id) * 3, blink: 0, wink: 1 + hash(p.id + 5) * 3, gx: 0, gy: 0, sx: 0, sy: 0, sac: 0, see: 0, smile: p.fm.mood, open: 0, hx: 0, hz: 0, vx: 0, vz: 0, lx: p.x, lz: p.z, lr: p.ry, sp: 0, tx: 0, tz: 0, wx: 0, wz: 0, h1: 0, u1: 0, kR: null, kL: null, tail: null }; F.t += dt; let see = 0, a = 0;
  if (me && me !== p && me.visible !== false) { const g = p.globe && own(p.globe, me.x - p.x, me.y - p.y, me.z - p.z), dx = g ? g[0] : me.x - p.x, dz = g ? g[2] : me.z - p.z, d = len2(dx, dz); a = wrap(atan2(dx, dz) - (g ? 0 : p.ry)); if (d < 3.4 && abs(g ? g[1] : me.y - p.y) < 1.6 && abs(a) < 1.5) see = (calm[p.act] ?? 1) * (1 - sm(d, 2.4, 3.4)) * (1 - sm(abs(a), 1.0, 1.5)); }
  const k = 1 - exp(-dt * 4.5); F.see += (see - F.see) * k; if (see > .01) F.at = F.at === undefined ? a : F.at + wrap(a - F.at) * k; const y = clamp((F.at || 0) - (p.look || 0) * .9, -.95, .95) * F.see; if (F.see > .01) { p.rig.add(B.neck, 0, y * .30); p.rig.add(B.head, 0, y * .45); } F.rest = y * .25; return F;
}

// ---- after: the small bones of the face, hands, feet and cloth, written beside the big ones. a: the numbers, o: where this person's row starts
const M = new Float32Array(12);
// D = parent x (turn and stretch about a point, then shift). What it is to do is laid out in V first: numbers handed over in a call are made anew each time, thirty times for everybody at every frame, and
// that was the greater part of all the rubbish a phone had to clear away.   V: the point (3), the turn (3), and for grow the stretch (3) and the shift (3) as well
const V = new Float64Array(12);
function hang(a, o, bone, parent) { V[6] = V[7] = V[8] = 1; V[9] = V[10] = V[11] = 0; grow(a, o, bone, parent); }
function grow(a, o, bone, parent) {
  const px = V[0], py = V[1], pz = V[2], sx = V[6], sy = V[7], sz = V[8], A = cos(V[3]), Q = sin(V[3]), C = cos(V[4]), D = sin(V[4]), E = cos(V[5]), F = sin(V[5]); M[0] = C * E * sx; M[1] = -C * F * sy; M[2] = D * sz; M[4] = (A * F + Q * E * D) * sx; M[5] = (A * E - Q * F * D) * sy; M[6] = -Q * C * sz; M[8] = (Q * F - A * E * D) * sx; M[9] = (Q * E + A * F * D) * sy; M[10] = A * C * sz;
  M[3] = px + V[9] - M[0] * px - M[1] * py - M[2] * pz; M[7] = py + V[10] - M[4] * px - M[5] * py - M[6] * pz; M[11] = pz + V[11] - M[8] * px - M[9] * py - M[10] * pz; times(a, o + bone * 12, o + parent * 12, M);
}
function times(a, d, s, M) { for (let t = 0; t < 12; t += 4) { const A = a[s + t], E = a[s + t + 1], C = a[s + t + 2], w = a[s + t + 3]; a[d + t] = A * M[0] + E * M[4] + C * M[8]; a[d + t + 1] = A * M[1] + E * M[5] + C * M[9]; a[d + t + 2] = A * M[2] + E * M[6] + C * M[10]; a[d + t + 3] = A * M[3] + E * M[7] + C * M[11] + w; } }
const same = (a, o, bone, parent, on = 1) => { const d = o + bone * 12, s = o + parent * 12; for (let i = 0; i < 12; i++) a[d + i] = on ? a[s + i] : 0; };
// how far the fingers close: [fingers, tips, first finger, its tip, thumb in, thumb down, room for what is held]
const REST = [.34, .42, .22, .30, .10, .0, 0], FIST = [1.30, 1.35, 1.25, 1.30, .55, .35, 0], GRIP = [1.05, 1.15, .95, 1.05, .50, .25, .012], CUP = [.95, .80, .85, .75, .55, .1, .034], FLAT = [.05, .06, .04, .05, -.05, 0, 0], POINT = [1.35, 1.45, .02, .05, .55, .3, 0], HOOK = [1.15, .9, 1.1, .9, .2, 0, .010], SOFT = [.55, .55, .42, .45, .2, .05, 0], PINCH = [.75, .55, .60, .45, .35, .1, .006];
const HAND = { cup: [0, CUP], umb: [GRIP, 0], phone: [0, PINCH], bagR: [0, HOOK], leash: [0, GRIP], box: [SOFT, SOFT], balloon: [0, GRIP], lamp: [HOOK, 0], cook: [SOFT, GRIP], work: [SOFT, GRIP], photo: [PINCH, PINCH], wave: [0, FLAT], flag: [0, GRIP], point: [0, POINT], clap: [FLAT, FLAT], kite: [GRIP, GRIP], push: [GRIP, GRIP],
  rail: [SOFT, SOFT], lean: [SOFT, SOFT], trumpet: [GRIP, SOFT], drum: [GRIP, GRIP], bass: [GRIP, SOFT], accordion: [SOFT, SOFT], bike: [GRIP, GRIP], drive: [GRIP, GRIP], rally: [GRIP, GRIP], helm: [GRIP, GRIP], row: [GRIP, GRIP], sled: [GRIP, GRIP], swim: [FLAT, FLAT], glide: [GRIP, GRIP], fish: [GRIP, GRIP], sit: [SOFT, SOFT],
  bench: [REST, REST], throw: [REST, SOFT], pickup: [REST, SOFT], cello: [GRIP, GRIP] };
const TALKS = { talk: 1 }, GLAD = { wave: 1, clap: .8, dance: .8, kite: .5, throw: .5, flag: .8 };

// (these lists are kept out here: made afresh for everybody at every frame they were a tenth of all the rubbish a phone had to clear away)
const HEM = [[B.hemFL, 12, 1, 1], [B.hemFR, 15, -1, 1], [B.hemBL, 12, 1, 0], [B.hemBR, 15, -1, 0]], TOE = [[B.toeL, 14, 1], [B.toeR, 17, -1]], SIDE = [1, -1].map((s, i) => ({ i, s, hand: i ? 'handR' : 'handL', k: i ? 'kR' : 'kL', hb: B[i ? 'handR' : 'handL'], fing: B[i ? 'fingR' : 'fingL'], tip: B[i ? 'tipR' : 'tipL'], idx: B[i ? 'idxR' : 'idxL'], idt: B[i ? 'idtR' : 'idtL'], thumb: B[i ? 'thumbR' : 'thumbL'] }));
const holds = (p, b) => { const L = p.items; for (let i = 0; i < L.length; i++) if (L[i].bone === b && !L[i].off) return true; return false; };
export function small(p, a, o, dt, near) {
  const f = p.fm, F = p.fa, g = p.rig, r = g.r, R = b => r[b * 3], t = p.t, id = p.id, H = B.head, ex = EYE[0], ey = EYE[1], ez = EYE[2];
  // --- how they move, felt by hair and cloth
  const G = p.globe, inv = 1 / max(dt, 1e-3), dx = p.x - F.lx, dz = p.z - F.lz, jump = len2(dx, dz) > 2, cs = cos(p.ry), sn = sin(p.ry), vf = G ? p.speed : jump ? 0 : (dx * sn + dz * cs) * inv, vs = G || jump ? 0 : (dx * cs - dz * sn) * inv, vr = G ? p.spin || 0 : jump ? 0 : wrap(p.ry - F.lr) * inv; F.lx = p.x; F.lz = p.z; F.lr = p.ry; const lie = min(1, abs(p.rx) / .9), wind = .5 + .5 * sin(t * .8 + p.x * .2 + p.z * .13);
  const go = clamp(vf, -8, 9), bob = min(1, p.speed / 2.2) * sin(p.phase * 2 + .6), wantX = clamp(go * .085, -.3, .55) + bob * .09 + .02 * sin(t * 1.3 + id) + .02 * wind, wantZ = clamp(vr * .10 + vs * .06, -.45, .45) + min(1, p.speed / 2) * .10 * sin(p.phase + .5) + .015 * sin(t * 1.1 + id * 2);
  const st = min(dt, .05), n = max(1, Math.ceil(dt / .05)); for (let i = 0; i < min(n, 4); i++) { F.vx += ((wantX - F.hx) * 90 - F.vx * 9) * st; F.vz += ((wantZ - F.hz) * 90 - F.vz * 9) * st; F.hx += F.vx * st; F.hz += F.vz * st; }
  // --- the hems of skirts and coats: each quarter follows its own leg, and hangs down when it can
  for (let h = 0; h < 4; h++) { const l = HEM[h], q = l[0], th = l[1], s = l[2], fr = l[3], x = R(th), hx = R(1), sit = sm(-x, .75, 1.25), up = -clamp(hx, -.5, .5) * (1 - sit) * .8, rx = fr ? min(up + max(0, F.hx) * .12, x * (.92 + .04 * sit) + .04) - .02 : max(up,
    x * .80) * (1 - sit) + F.hx * .55 * (1 - sit) + x * .95 * sit; V[0] = s * .07; V[1] = .90; V[2] = 0; V[3] = rx; V[4] = 0; V[5] = r[th * 3 + 2] * .6 - F.hz * .30 + s * abs(F.hx) * .06; V[6] = 1; V[7] = 1; V[8] = 1 - sit * (fr ? .52 : .30); V[9] = 0; V[10] = 0; V[11] = 0; grow(a, o, q, 1); }
  if (p.o.scarf && !p.tail) { const k = 1 - lie; F.tail ||= [0, 0, 0, 0, 0, 0]; const T = F.tail; T[0] = F.hx * .95 * k + .05; T[1] = F.hz * .8; T[2] = F.hx * .55 + .05 * sin(t * 2.3 + id) * min(1, .3 + go * .2); T[3] = F.hz * .8 + .06 * sin(t * 1.9 + id) * min(1, .3 + go * .2); T[4] = F.hx * .40 + .09 * sin(t * 3.1 + id) * min(1, .2 + go * .2); T[5] = F.hz + .08 * sin(t * 2.7 + id); }
  // --- toes give as the heel comes up
  for (let h = 0; h < 2; h++) { const l = TOE[h], q = l[0], ft = l[1], s = l[2]; V[0] = s * .096; V[1] = .018; V[2] = .066; V[3] = clamp(-(p.toe?.[s > 0 ? 0 : 1] || 0), -1, .3); V[4] = 0; V[5] = 0; hang(a, o, q, ft); }
  // --- hands
  const hold = HAND[p.hold] || 0, act = HAND[p.act] || 0, breathe = .04 * sin(t * 1.1 + id); for (let h = 0; h < 2; h++) { const e = SIDE[h], i = e.i, s = e.s;
    const it = holds(p, e.hand), base = p.speed > 3 && !p.act ? FIST : REST, G = hold && hold[i] || act && act[i] || (it ? GRIP : base), K = (F[e.k] ||= G.slice()), k = 1 - exp(-dt * 10); for (let j = 0; j < 7; j++) K[j] += (G[j] - K[j]) * k; const hb = e.hb, z = -s, wv = G === REST ? breathe : 0;
    if (K[6] > .001 && !f.own) { const m = o + hb * 12, sh = s * K[6]; a[m + 3] += a[m] * sh; a[m + 7] += a[m + 4] * sh; a[m + 11] += a[m + 8] * sh; } // open round what is held
    if (!near) { V[0] = s * .2535; V[1] = .767; V[2] = .031; V[3] = 0; V[4] = 0; V[5] = z * K[0] * .8; hang(a, o, e.fing, hb); V[0] = s * .2525; V[1] = .724; V[2] = .031; V[3] = 0; V[4] = 0; V[5] = z * K[1] * 1.1; hang(a, o, e.tip, e.fing); V[0] = s * .247; V[1] = .826; V[2] = .050; V[3] = K[5]; V[4] = 0; V[5] = z * K[4]; hang(a, o, e.thumb, hb); continue; }
    V[0] = s * .2535; V[1] = .770; V[2] = .031; V[3] = 0; V[4] = 0; V[5] = z * (K[0] + wv); hang(a, o, e.fing, hb); V[0] = s * .2525; V[1] = .738; V[2] = .031; V[3] = 0; V[4] = 0; V[5] = z * K[1]; hang(a, o, e.tip, e.fing); V[0] = s * .2535; V[1] = .770; V[2] = .060; V[3] = 0; V[4] = 0; V[5] = z * (K[2] + wv * 1.5); hang(a, o, e.idx, hb); V[0] = s * .2525; V[1] = .738; V[2] = .060; V[3] = 0; V[4] = 0; V[5] = z * K[3]; hang(a, o, e.idt, e.idx); V[0] = s * .247; V[1] = .826; V[2] = .050; V[3] = K[5]; V[4] = 0; V[5] = z * K[4]; hang(a, o, e.thumb, hb);
  }
  // --- the face
  const S = B.skull, glad = max(p.happy > 0 ? 1 : 0, GLAD[p.act] || 0, F.see * .8 * (f.mood > .1 ? 1 : .5)); F.smile += (min(1, f.mood + glad * .75) - F.smile) * (1 - exp(-dt * 5));
  const says = p.talking || TALKS[p.act] && p.talking !== false ? 1 : 0, sings = p.singing ?? (p.sing !== undefined && p.lookx > 0) ? 1 : 0, phrase = sm(sin(t * .9 + id * 2.7) + .55), syl = max(0, .55 * sin(t * 11.3 + id) + .45 * sin(t * 17.1 + id * 3) + .25),
    want = p.gape ?? (sings ? .45 + .4 * sin(t * 2.4 + id) ** 2 : says ? phrase * min(1, syl * 1.2) : glad > .7 ? .22 : 0); F.open += (want - F.open) * (1 - exp(-dt * 22)); const op = F.open, sm1 = F.smile * (1 - op * .45);
  V[0] = 0; V[1] = 1.47; V[2] = -.012; V[3] = 0; V[4] = 0; V[5] = 0; V[6] = f.skull[0]; V[7] = f.skull[1]; V[8] = f.skull[2]; V[9] = 0; V[10] = 0; V[11] = 0; grow(a, o, S, H); V[0] = 0; V[1] = 1.532; V[2] = 0; V[3] = 0; V[4] = 0; V[5] = 0; V[6] = f.jaw[0]; V[7] = f.jaw[1]; V[8] = f.jaw[2]; V[9] = 0; V[10] = 0; V[11] = 0; grow(a, o, B.jaw, S); V[0] = 0; V[1] = 1.535; V[2] = -.012; V[3] = op * .20; V[4] = 0; V[5] = 0; V[6] = 1 + sm1 * .05 - op * .06; V[7] = 1; V[8] = 1; V[9] = 0; V[10] = 0; V[11] = 0; grow(a, o, B.lip, B.jaw); V[0] = 0; V[1] = MY; V[2] = .09; V[3] = 0; V[4] = 0; V[5] = 0; V[6] = 1 + sm1 * .20 - op * .10; V[7] = 1; V[8] = 1; V[9] = 0; V[10] = sm1 * .0085 - .0008 - op * .004; V[11] = -sm1 * .004; grow(a, o, B.corner, S);
  V[0] = 0; V[1] = 1.512; V[2] = .055; V[3] = 0; V[4] = 0; V[5] = 0; V[6] = f.cheek[0] + sm1 * .015; V[7] = f.cheek[1]; V[8] = f.cheek[1]; V[9] = 0; V[10] = sm1 * .0045; V[11] = 0; grow(a, o, B.cheek, S); V[0] = 0; V[1] = 1.556; V[2] = .100; V[3] = 0; V[4] = 0; V[5] = 0; V[6] = f.nose[0]; V[7] = f.nose[1]; V[8] = f.nose[2]; V[9] = 0; V[10] = 0; V[11] = 0; grow(a, o, B.nose, S);
  if ((F.wink -= dt) < 0) { F.blink = 1; F.wink = 1.6 + 4.2 * hash(id + Math.floor(t * 3)); if (F.wink < 2.0) F.wink = .28; } F.blink = max(0, F.blink - dt / .17); const bl = sin(min(1, F.blink) * PI);
  if ((F.sac -= dt) < 0) { const q = Math.floor(t * 7) + id, busy = F.see > .4 && hash(q) < .75; F.sac = busy ? .8 + 1.6 * hash(q + 1) : .5 + 2.4 * hash(q + 1); F.sx = busy ? (hash(q + 2) - .5) * .10 : (hash(q + 2) - .5) * .75; F.sy = busy ? (hash(q + 3) - .5) * .06 : (hash(q + 3) - .5) * .24;
    } const kg = 1 - exp(-dt * 26), down = R(5) + R(4) > .25 && !(F.see > .4) ? .16 : 0; F.gx += (clamp(F.sx + (F.rest || 0), -.5, .5) - F.gx) * kg; F.gy += (F.sy + down - F.gy) * kg;
  for (let h = 0; h < 2; h++) { const s = h ? -1 : 1; V[0] = s * ex; V[1] = ey; V[2] = ez; V[3] = F.gy; V[4] = F.gx - s * .035; V[5] = 0; hang(a, o, h ? B.eyeR : B.eyeL, S); }
  const lu = f.lid + F.gy * .55 + sm1 * .05 + bl * (1.02 - f.lid - F.gy * .4), ld = -(sm1 * .20 + max(0, -F.gy) * .2 + bl * .10); V[0] = 0; V[1] = ey; V[2] = ez; V[3] = clamp(lu, -.3, 1.06); V[4] = 0; V[5] = 0; hang(a, o, B.lidU, S); V[0] = 0; V[1] = ey; V[2] = ez; V[3] = ld; V[4] = 0; V[5] = 0; hang(a, o, B.lidD, S);
  const by = f.brow.y + .0045 * F.see + .003 * op + .0025 * sm1 - F.gy * .008 + .002 * sin(t * .7 + id) * says; for (let h = 0; h < 2; h++) { const s = h ? -1 : 1; V[0] = s * .042; V[1] = 1.594; V[2] = .098; V[3] = 0; V[4] = 0; V[5] = s * (f.brow.tilt - .05 * F.see); V[6] = f.brow.x; V[7] = f.brow.h; V[8] = 1; V[9] = 0; V[10] = by + (s === f.gait.side ? .0015 : 0); V[11] = 0; grow(a, o, h ? B.browR : B.browL, S); }
  same(a, o, B.glass, S, f.glass); same(a, o, B.lines, S, f.lines); same(a, o, B.freck, S, f.freck);
  // --- hair hangs straight whatever the head does
  const hp = R(5) + R(4) + R(3) + R(2) + R(1) + p.rx, low = 1 - lie; V[0] = 0; V[1] = 1.585; V[2] = -.115; V[3] = clamp(-hp * .75 * low, -.6, .7) + F.hx * .62; V[4] = 0; V[5] = -F.hz * .55 - (r[17] + r[14]) * .5; hang(a, o, B.hair1, S); V[0] = 0; V[1] = 1.40; V[2] = -.130; V[3] = F.hx * .55 + .03 * sin(t * 1.7 + id); V[4] = 0; V[5] = -F.hz * .55; hang(a, o, B.hair2, B.hair1);
}
// far people: which pieces of the shared shape this one wears
const PK = {}; FARS.forEach(n => { PK[n] = B['f_' + n]; });
export function pieces(p, a, o) {
  const w = p.wear, H = B.head, g = p.rig.r, x = (g[36] + g[45]) * .5, put = (on, b, par, y, z, rx, sx, sy) => { if (!on) return same(a, o, b, par, 0); V[0] = V[4] = V[5] = V[9] = V[10] = V[11] = 0; V[1] = y; V[2] = z; V[3] = rx; V[6] = V[8] = sx; V[7] = sy; grow(a, o, b, par); };
  put(w.skirt, PK.skirt, 1, .9, 0, x < -.8 ? x : x * .5, w.skirt, w.skirtLen); put(w.coat, PK.coat, 1, .9, 0, x < -.8 ? x : x * .4, 1, 1); put(w.long, PK.long, H, 1.5, 0, 0, w.long, 1); put(w.bun, PK.bun, H, 1.5, 0, 0, 1, 1); put(w.dome, PK.dome, H, 1.6, 0, 0, 1, w.dome); put(w.brim, PK.brim, H, 1.6, w.brimZ || 0, 0, w.brim, 1); put(w.pack, PK.pack, 3, 1.17, 0, 0, 1, 1); put(1, PK.puff, H, 1.59, -.014, 0, w.puff, w.puff);
}
