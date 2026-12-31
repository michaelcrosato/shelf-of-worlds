// A skateboard. It rolls on anything a height function can say: pools, bowls, quarter pipes, ramps, steps, a street. Speed is height and comes back from it.
//
//   W.deck = new Board(me, W, { high: (x, z) => y, kind: (x, z) => 'tile', edges: [{ pts: [[x, y, z], ...], closed, kind, low: [x, z] }], put: (board, matrix) => {} })
//   W.board(W.deck)                    get on.   W.deck.place(x, z, ry)   stand somewhere, at rest
//   on(W, 'trick', { name, pts, n, sum, times, fresh })     one trick of a chain, the moment it is done          on(W, 'line', { n, pts, clean, names })   the chain is over and counted
//   on(W, 'pop' | 'drop' | 'touch' | 'edge' | 'push' | 'tumble' | 'knock' | 'pump', ...)                          what happened, for sound, dust and the story
//
// Turning is by leaning: left and right on the stick. Forward pushes, back slows. Hold jump to crouch, let go to leave the ground. In the air: flip with the stick pointing anywhere, hold grab
// with the stick pointing anywhere, left and right spin. Edges catch the board by themselves. In a round wall pushing on becomes pumping. Every number is metres, seconds, radians.
//
// The rider's body is a pose for people.js ('board'), read from p.sk, so that others can skate with it too: see Rider at the end, who goes along a line somebody drew.
import { wrap } from './camera.js';
import { ACTS, reach, grab } from '../gfx/poses.js';
const { sin, cos, max, min, abs, hypot, atan2, exp, PI, sign, floor, sqrt, ceil } = Math, ease = (dt, k) => 1 - exp(-dt * k), cl = (v, a = 0, b = 1) => max(a, min(b, v)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); }, UP = [0, 1, 0];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const about = (v, n, a) => { const c = cos(a), s = sin(a), d = dot(v, n) * (1 - c), q = cross(n, v); return [v[0] * c + q[0] * s + n[0] * d, v[1] * c + q[1] * s + n[1] * d, v[2] * c + q[2] * s + n[2] * d]; };
export const RIDE = .112; // the top of the deck over the ground

// ---- the tricks: which way the stick points chooses. 0 none, then clockwise from forward: 1 up, 2 up right, 3 right ... 8 up left
const way = (x, y) => hypot(x, y) < .42 ? 0 : 1 + (Math.round(atan2(x, -y) / (PI / 4)) + 8) % 8;
// roll: turns about its length, yaw: turns flat, pitch: end over end. t: how long one takes
export const FLIPS = [['Kickflip', 1, 0, 0, 100], ['Hardflip', 1, .5, .15, 170], ['Varial heelflip', -1, -.5, 0, 160], ['Heelflip', -1, 0, 0, 110], ['Big spin', 0, -1, 0, 170], ['Three sixty flip', 1, 1, 0, 220], ['Impossible', 0, 0, 1, 190], ['Shove it', 0, .5, 0, 90], ['Varial flip', 1, .5, 0, 150]].map(([name, roll, yaw, pitch, pts]) => ({ name, roll, yaw, pitch, pts }));
// hand: which one (1 front), x: where along the board, z: which edge (+ toes), tweak: how the body goes with it
export const GRABS = [['Indy', 0, .02, 1, 0, 120], ['Nose grab', 1, .36, 0, .5, 140], ['Mute', 1, .16, 1, .7, 150], ['Stalefish', 0, -.04, -1, .6, 160], ['Benihana', 0, -.36, -.4, 1, 200], ['Tail grab', 0, -.38, 0, -.5, 140], ['Roast beef', 0, .05, -1, -.6, 170], ['Melon', 1, .04, -1, -.4, 130], ['Method', 1, .06, -1, 1, 190]].map(([name, front, x, z, tweak, pts]) => ({ name, front, x, z, tweak, pts }));
// turn: how the board lies over the edge, tilt: nose up or down, off: which end is on it
export const GRINDS = [['Fifty', 0, 0, 0, 90], ['Nose grind', 0, -.20, .30, 120], ['Crooked grind', .42, -.18, .28, 150], ['Board slide', PI / 2, 0, 0, 120], ['Tail slide', PI / 2, .02, -.34, 150], ['Five o', 0, .24, -.30, 120], ['Smith grind', -.30, .20, -.24, 160], ['Lip slide', -PI / 2, 0, 0, 140], ['Nose slide', -PI / 2, -.02, .34, 150]].map(([name, turn, tilt, off, pts]) => ({ name, turn, tilt, off, pts }));
export const STALLS = [['Axle stall', 90], ['Nose stall', 120], ['Rock to fakie', 130], ['Rock to fakie', 130], ['Rock to fakie', 130], ['Tail stall', 110], ['Handplant', 260], ['Handplant', 260], ['Handplant', 260]];

// ---- edges, on a grid, so that asking for the nearest is quick
class Edges {
  constructor(list, C = 2) { this.C = C; this.g = new Map(); this.list = list; list.forEach(e => { const P = e.pts, n = P.length; e.n = e.closed ? n : n - 1; e.at = [0]; for (let i = 0; i < e.n; i++) { const a = P[i], b = P[(i + 1) % n]; e.at.push(e.at[i] + hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); const m = ceil(hypot(b[0] - a[0], b[2] - a[2]) / C) + 1; const seen = new Set(); for (let k = 0; k <= m; k++) { const x = a[0] + (b[0] - a[0]) * k / m, z = a[2] + (b[2] - a[2]) * k / m; for (const dx of [-.7, .7]) for (const dz of [-.7, .7]) { const q = floor((x + dx) / C) + ',' + floor((z + dz) / C); if (!seen.has(q)) { seen.add(q); let L = this.g.get(q); if (!L) this.g.set(q, L = []); L.push([e, i]); } } } } e.len = e.at.at(-1); }); }
  // the nearest within r of a place: { e, s, x, y, z, t: along it, d: how far off to the side }
  near(x, y, z, r = .55, up = .4, down = .3, but = null) { const L = this.g.get(floor(x / this.C) + ',' + floor(z / this.C)); if (!L) return null; let best = null, bd = r; for (const [e, i] of L) { if (e === but) continue; const P = e.pts, a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], q = dx * dx + dz * dz || 1e-6, k = cl(((x - a[0]) * dx + (z - a[2]) * dz) / q), px = a[0] + dx * k, py = a[1] + dy * k, pz = a[2] + dz * k, d = hypot(x - px, z - pz); if (d < bd && y - py < up && py - y < down) { bd = d; const l = sqrt(q + dy * dy); best = { e, i, s: e.at[i] + k * (e.at[i + 1] - e.at[i]), x: px, y: py, z: pz, t: [dx / l, dy / l, dz / l], d }; } } return best; }
  // the place s metres along one
  at(e, s) { if (e.closed) s = ((s % e.len) + e.len) % e.len; let i = e.hint || 0; if (i >= e.n || e.at[i] > s) i = 0; while (i < e.n - 1 && e.at[i + 1] < s) i++; e.hint = i; const P = e.pts, a = P[i], b = P[(i + 1) % P.length], l = e.at[i + 1] - e.at[i] || 1, k = cl((s - e.at[i]) / l), c = P[(i + 2) % P.length]; const t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), t2 = e.closed || i < e.n - 1 ? unit([c[0] - b[0], c[1] - b[1], c[2] - b[2]]) : t; return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k, t: e.pts.length > 8 ? unit([t[0] + (t2[0] - t[0]) * k, t[1] + (t2[1] - t[1]) * k, t[2] + (t2[2] - t[2]) * k]) : t }; }
}

// how somebody stands on a board: all that the pose needs to know, and what is kept for the film
export const stance = () => ({ side: 1, crouch: 0, lean: 0, push: 0, arms: 0, air: 0, tuck: 0, roll: 0, yaw: 0, pitch: 0, off: 0, grab: 0, gx: 0, gz: 0, gf: 0, tweak: 0, look: 0, tilt: 0, turn: 0, plant: 0, fall: 0, wob: 0, drop: 0 });

export class Board {
  scheme = 'board'; camera = { dist: 3.5, up: 1.0, side: 0, fov: 60, wide: 10, rest: .13, low: -.35, high: 1.25, lazy: 0 };
  constructor(me, W, o) {
    this.me = me; this.W = W; this.o = { g: 11.5, cruise: 5.4, sprint: 7.4, top: 12.5, push: 5.2, pop: 3.7, ...o }; this.high = o.high; this.edges = o.edgeSet || new Edges(o.edges || []); this.sk = me.sk ||= stance(); this.kinds = new Map(); this.last = []; this.clear(); this.x = me.x; this.y = me.y; this.z = me.z; this.safe = { x: me.x, z: me.z, ry: me.ry };
  }
  clear() { this.v = [0, 0, 0]; this.f = [sin(this.me.ry), 0, cos(this.me.ry)]; this.n = [0, 1, 0]; this.mode = 'roll'; this.t = 0; this.steer = 0; this.hold = 0; this.airT = 0; this.spin = 0; this.spun = 0; this.flip = null; this.grab = null; this.on = null; this.vert = null; this.pushT = 0; this.man = 0; this.chain = null; this.squash = 0; this.off = 0; this.wait = 0; this.yawOff = 0; this.kick = 0; this.want = 0; this.ruts = 0; this.fast = 0; this.big = 0; this.lip = 0; this.idle = 0; this.sk.side = this.sk.side || 1; this.under = 'tile'; this.flown = 0; this.rail = 0; }
  enter() { const m = this.me; this.clear(); this.x = m.x; this.z = m.z; this.y = this.ground(m.x, m.z, m.y); m.act = 'board'; m.speed = 0; m.turn = 0; m.air = 0; m.squat = 0; m.lean = 0; m.snap = true; this.v = mad([0, 0, 0], this.f, 1.6); this.pose(0); }
  leave() { const m = this.me; this.end(); m.act = ''; m.rx = m.rz = 0; m.snap = false; m.y = this.ground(this.x, this.z, this.y + .3); m.ry = atan2(this.f[0], this.f[2]); }
  get speed() { return len(this.v); }
  get ry() { return this.yaw ?? this.me.ry; } set ry(v) { this.me.ry = v; this.f = [sin(v), 0, cos(v)]; this.yaw = v; }
  place(x, z, ry = 0, v = 0, y) { this.end(true); this.me.ry = ry; this.clear(); this.x = x; this.z = z; this.y = y ?? this.ground(x, z, 1e4); this.f = [sin(ry), 0, cos(ry)]; this.yaw = ry; const n = this.normal(x, z, this.y); this.n = n; this.f = unit(mad(this.f, n, -dot(this.f, n))); this.v = mad([0, 0, 0], this.f, v); this.cy = undefined; Object.assign(this.safe, { x, z, ry }); this.pose(0); }
  // ---- what is under the wheels
  ground(x, z, y) { return this.o.floor ? this.o.floor(x, z, y) : this.high(x, z); }
  // the slope there. Where the ground breaks off (a kerb, the end of a ramp) only the near side counts
  normal(x, z, y) { const e = .035, h = this.ground(x, z, y), K = .28; const g = (a, b) => { a = h - a; b = b - h; const A = abs(a) > K, B = abs(b) > K; return A && B ? 0 : A ? b / e : B ? a / e : (a + b) / (2 * e); }; const gx = g(this.ground(x - e, z, y), this.ground(x + e, z, y)), gz = g(this.ground(x, z - e, y), this.ground(x, z + e, y)); return unit([-gx, 1, -gz]); }

  update(dt, I, cam) {
    const m = this.me, W = this.W; this.t += dt; this.read(dt, I); const n = max(1, ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) this[this.mode](h, I);
    this.counting(dt); this.pose(dt); this.film(dt, I, cam); const hv = hypot(this.v[0], this.v[2]); if (hv > .6 && this.mode !== 'tumble') this.yaw = atan2(this.v[0], this.v[2]);
    const flat = this.mode === 'roll' && this.n[1] > .97; if (flat && (this.safeT = (this.safeT || 0) - dt) < 0) { this.safeT = .4; Object.assign(this.safe, { x: this.x, z: this.z, y: this.y, ry: this.yaw ?? m.ry }); } if (!(abs(this.x) < 1e4) || !(abs(this.y) < 1e4)) this.place(this.safe.x, this.safe.z, this.safe.ry);
    void W; return { x: this.x, y: this.cy, z: this.z, ry: this.yaw ?? m.ry, speed: max(.51, this.speed), fast: this.fast, slope: 0 };
  }
  // what the hands ask for
  read(dt, I) {
    const mx = I.move.x, my = I.move.y, busy = this.me.busy, touch = I.device === 'touch', help = I.set?.assist !== false; this.help = help; this.tx = busy ? 0 : mx; this.ty = busy ? 0 : my; const far = hypot(mx, my), lx = I.assist && far > .3 ? cl(this.tx / far * 1.3, -1, 1) : this.tx /* by touch the pushing is done for you, so all of the thumb is for leaning: half way to the side is hard over */, s = sign(lx) * max(0, abs(lx) - .08) ** 1.25 * 1.12; const lead = I.assist && this.guide && !busy ? this.guide(this) * cl(1 - abs(this.tx) / .5) : 0; /* guide: d => -1 .. 1, a hand on the shoulder for somebody's first minute, gone as soon as the thumb leans */ this.steer += (cl(s * lead > 0 ? sign(s) * max(abs(s), abs(lead)) : s + lead, -1, 1) - this.steer) * ease(dt, 13); this.run = I.held('run') && !busy && (!touch || abs(this.tx) < .25);
    // by touch the thumb only steers: the pushing is done for you, unless you pull back
    this.go = busy ? 0 : I.assist ? (my > .55 ? 0 : hypot(mx, my) > .12 ? 1 : 0) : max(I.value('run') > .1 ? 1 : 0, my < -.25 ? 1 : 0, !I.keyed && abs(mx) > .5 && my < .3 ? .6 : 0); this.brake = busy ? .6 : max(I.value('brake'), my > .55 && abs(mx) < .75 ? (my - .4) * 1.6 : 0);
    // jump: the crouch is while it is down, the leap is when it lets go. A tap is a small one
    const j = I.held('jump') && !busy; if (j) { this.hold += dt; this.held = true; } else if (this.held) { this.held = false; this.want = .14; this.power = cl((this.hold - .05) / .42); this.hold = 0; } else this.want = max(0, this.want - dt);
    if (I.pressed('flip') && !busy) { this.ask = .22; this.askW = this.aim(); } else this.ask = max(0, (this.ask || 0) - dt); const sw = this.swipe; if (sw) { this.swipe = null; this.ask = .25; this.askW = way(sw[0], sw[1]); if (this.want > 0) this.power = max(this.power, .6); /* let go with a flick: high enough for the board to come round */ }
    this.g2 = (I.held('grab') || touch && this.mode === 'air' && j && this.airT > .16) && !busy; if (touch && this.mode === 'air') { I.look.x *= .15; I.look.y *= .15; }
  }
  aim() { return way(this.tx, this.ty); }

  // ---- rolling
  roll(h) {
    const o = this.o; let { v, f, n } = this; const g = o.g, a = [g * n[0] * n[1], -g + g * n[1] * n[1], g * n[2] * n[1]]; v = mad(v, a, h); let sp = dot(v, f); this.airT = 0;
    // going back down the way you came: you roll backwards, which is a stance like any other
    if (sp < -.12) { f = [-f[0], -f[1], -f[2]]; this.sk.side *= -1; sp = -sp; this.fak = true; this.steer *= .3; }
    // leaning turns the board. Slowly it goes round on its back wheels, fast it carves
    const slow = cl(1 - sp / 2.2), rate = (2.9 / (1 + .11 * sp) + 2.4 * slow) * (this.man ? .55 : 1); let w = -this.steer * rate; if (sp < .25 && !this.go) w *= sp / .25 + abs(this.steer) * .8;
    // on a wall the hill turns you down it, the more the slower you go, and less where you hold against it
    const s = cross(n, f), side = dot(a, s), fall = side / max(1.6, sp) * (n[1] < .985 ? .74 : .2); w += abs(this.steer) > .3 && sign(w) !== sign(fall) ? fall * .25 : fall; f = unit(about(f, n, w * h)); this.w = w;
    const al = dot(v, f), sd = dot(v, cross(n, f)); sp = al; if (al > 0) { sp = sqrt(al * al + sd * sd * .92); }
    // what slows you, and what speeds you up
    const cruise = this.run ? o.sprint : o.cruise, flat = n[1] > .93; sp -= (.10 + .0045 * sp * sp + (this.under === 'step' ? .55 : 0) + (this.man ? .25 : 0)) * h * (sp > 0 ? 1 : 0);
    if (this.brake > 0 && sp > 0) sp = max(0, sp - this.brake * 9 * h); this.slid = this.brake > .5 && sp > 2.5;
    if (this.go && !o.nopush && !this.hold && flat && sp < cruise && this.pushT <= 0 && this.brake <= 0) { this.pushT = .62; this.kicked = false; } if (this.pushT > 0) { this.pushT -= h; const k = this.pushT; if (k < .48 && k > .16) { if (sp < cruise + .4) sp += o.push * (1.25 - .5 * sp / cruise) * h * 1.7; if (!this.kicked) { this.kicked = true; this.W.on?.('push', this); } } }
    if (this.go && !o.nopush && sp < 1.6 && flat) sp += 4 * h;
    v = mad([0, 0, 0], f, sp); if (this.want > 0 && this.t > .05) { this.x += v[0] * h; this.z += v[2] * h; this.v = v; this.f = f; const lip = n[1] < .6 ? 1 : 0; return this.leap(lip); }
    // on to the next place, and down (or up) onto the ground there
    const ox = this.x, oy = this.y, oz = this.z; let x = ox + v[0] * h, y = oy + v[1] * h, z = oz + v[2] * h; const over = y; let q = this.ground(x, z, y + .3); const fallsAway = y - q, jump = q - y; if (jump > .15 && jump > abs(v[1] * h) + 1.2 * hypot(x - ox, z - oz) * (n[1] < .5 ? 7 : 2)) { if (jump < .20 && sp > 1.2) { sp *= .985; this.squash = max(this.squash, .25); this.W.on?.('bump2', this); } else return this.wall(ox, oy, oz, v, f, n); }
    const nn = this.normal(x, z, q + .001); for (let k = 0; k < 3; k++) { const F = y - this.ground(x, z, y + .3), ny = nn[1]; if (abs(F) < 1e-4) break; if (nn[1] > .995) { y -= F; break; } x -= F * ny * nn[0]; y -= F * ny * ny; z -= F * ny * nn[2]; } q = this.ground(x, z, y + .3); if (abs(y - q) < .06) y = q;
    // over a crest: the ground leaves you when it bends away faster than you fall
    let turn = dot(v, nn), away = turn / h, nl = nn; if (turn > .02 && n[1] > .85 && nn[1] > .6 && sp < 5.6) { /* the edge of a drop is felt a hand's breadth ahead */ const e = .07 / sp, t = this.normal(x + v[0] * e, z + v[2] * e, y + .1); if (t[1] < .6) nl = t; }
    if (turn > 0 && (fallsAway > .012 || turn > .2 || nl !== nn)) {
      const nn0 = nn, into = v[0] * nl[0] + v[2] * nl[2]; void nn0; if (n[1] > .85 && nl[1] < .62 && into > .2 && sp < 5.6) { /* over the lip and in */ const d = unit(mad(mad([0, 0, 0], v, 1), nl, -dot(v, nl))), down = unit(mad([0, -1, 0], nl, nl[1])), m2 = unit(mad(d, down, .8)); const e = this.edge(x, y, z); if (e) { x = e.x + nl[0] * .05; z = e.z + nl[2] * .05; } else { x += nl[0] * .03; z += nl[2] * .03; } this.x = x; this.z = z; this.y = this.ground(x, z, oy + .3); this.n = this.normal(x, z, this.y); this.f = unit(mad(m2, this.n, -dot(m2, this.n))); this.v = mad([0, 0, 0], this.f, max(sp, 2)); this.sk.drop = 1; this.big = max(this.big, .5); this.W.on?.('drop', this); return; }
      if (away > g * max(.1, nn[1]) + (sp < 3 ? 5 : 1.6) || fallsAway > .30) { // off it goes
        const lip = n[1] < .62 && v[1] > .6; this.v = v; this.f = f; this.x = ox + v[0] * h; this.y = max(over, this.ground(this.x, this.z, over + .3) + .002); this.z = oz + v[2] * h; if (lip) return this.lift(n, 0); this.fly(0); return; }
    }
    // the ground bends up to meet you: a round wall turns your speed upward and loses none of it, a corner costs
    const nv = dot(v, nn); let u = mad(v, nn, -nv); const ul = len(u); if (nv < 0 && -nv < .45 * sp) u = mad([0, 0, 0], u, sp / (ul || 1)); else if (nv < 0) { this.squash = max(this.squash, cl(-nv / 7)); }
    // pumping: pushing on through the round of a wall, or standing up out of a crouch in it, gives a little more each time, up to a height that is still fun
    const bend = nv < 0 ? cl(-nv / max(h * sp, 1e-4) / 1.2) : 0; this.bend = (this.bend || 0) + (bend - (this.bend || 0)) * min(1, h * 14); if (bend > .1 && (this.go || this.hold > 0) && sp > 1) { const E = sp * sp / 2 + g * (y - (this.o.rim?.(x, z) || 0)), top = g * (this.run || this.hold > 0 ? 2.4 : 1.5); if (E < top) { const p = 1 + h * 1.5 * bend * cl((top - E) / 6, .15, 1); u = mad([0, 0, 0], u, p); this.pumped = (this.pumped || 0) + h; if (this.pumped > .22) { this.pumped = -.3; this.W.on?.('pump', this); } } }
    const l = this.o.top, c = len(u); if (c > l) u = mad([0, 0, 0], u, l / c); this.x = x; this.y = y; this.z = z; this.n = nn; this.f = unit(mad(f, nn, -dot(f, nn))); this.v = u; this.under = this.o.kind?.(x, z) || 'tile'; if (this.W.space && this.solid()) return;
    // near the rim: along it and slow enough, the trucks catch the edge. Barely there, with the grab held: a stall
    if (this.off > 0) this.off -= h; else if (nn[1] < .5 && !this.hold) { const e = this.edges.near(this.x, this.y, this.z, .22, .1, .30); if (e && e.e.kind !== 'hand') { const al2 = dot(this.v, e.t), up = this.v[1]; if (abs(al2) > 1.6 && abs(al2) > abs(up) * 1.15 && up > -.6) return this.catch_(e); if (this.g2 && up > -.2 && up < 2.6 && this.wait <= 0) return this.stall_(e); } } this.wait = max(0, this.wait - h);
    // on two wheels
    if (this.g2 && nn[1] > .8 && sp > .8) { if (!this.man) { this.man = this.ty < -.35 ? -1 : 1; this.manT = 0; this.wob = .02; } } else if (this.man) this.manual(); if (this.man) this.balance(h);
    if (this.ask > 0 && nn[1] > .7 && sp > 1.2) { this.ask = 0; this.slide(); }
  }
  edge(x, y, z) { return this.edges.near(x, y, z, .5, .5, .5); }
  // walls, people, posts: along them if it is a glance, back off them if it is not
  solid() { const S = this.W.space, p = this.pp ||= { x: 0, z: 0 }; p.x = this.x; p.z = this.z; p.self = this.o.self; if (!(S.push(p, .26, this.y + .02, 1.6, .5) > .0005)) return false; const nx = S.nx, nz = S.nz, soft = !!S.what?.soft; this.x = p.x; this.z = p.z; const y = this.ground(p.x, p.z, this.y + .3); if (this.mode === 'roll') this.y = y; this.bounce(nx, nz, soft); return true; }
  wall(x, y, z, v, f, n) { const e = .22, H = (a, b) => this.ground(a, b, y + 9); let gx = H(x + e, z) - H(x - e, z), gz = H(x, z + e) - H(x, z - e); const l = hypot(gx, gz) || 1; this.x = x; this.y = y; this.z = z; this.v = v; this.f = f; this.n = n; gx /= l; gz /= l; this.x -= gx * .02; this.z -= gz * .02; const g = this.ground(this.x, this.z, y + .3); if (abs(g - y) < .3) this.y = g; this.bounce(-gx, -gz); }
  bounce(nx, nz, soft) {
    const v = this.v, into = -(v[0] * nx + v[2] * nz); if (into <= 0) return; const sp = this.speed; if (into > 4.6 && into > sp * .72 && !soft) { this.W.on?.('knock', into); if (!this.help) return this.tumble_(); } else if (into > 1.2) this.W.on?.('knock', into * .6);
    const back = into > sp * .72 ? 1.28 : 1.02; let u = [v[0] + nx * into * back, v[1], v[2] + nz * into * back]; if (this.mode === 'roll') { u = mad(u, this.n, -dot(u, this.n)); const l = len(u); if (into > sp * .72) { u = mad([0, 0, 0], u, .55); this.squash = max(this.squash, .5); this.sk.wob = 1; } if (l > .05) { const d = unit(u); if (dot(d, this.f) < -.2) { this.sk.side *= -1; } this.f = d; } } this.v = u; this.yawKick = 0;
  }
  // ---- off the ground
  leap(lip) {
    const p = this.power ?? .3, n = this.n, up = this.o.pop * (.82 + .52 * p); this.want = 0; this.W.on?.('pop', { k: p, lip, kind: this.under }); if (this.man) this.manual(); this.trick(lip ? 'Boneless' : 'Ollie', lip ? 60 : 30, true); if (this.chain) this.chain.soft = true;
    if (lip && this.v[1] > .4) { this.v = [this.v[0], this.v[1] + up * .62, this.v[2]]; return this.lift(n, 1); } const nn = n[1] > .8 ? UP : unit(mad(n, UP, .6)); this.v = mad(this.v, nn, up); this.y += .015; this.fly(up); this.sk.pop = 1;
  }
  fly(up) { this.mode = 'air'; this.airT = 0; this.vert = null; this.flown = 0; this.spin = cl(-this.steer * 1.2 + (this.w || 0) * .5, -2.4, 2.4) * (up ? .5 : .3); this.spun = 0; this.pushT = 0; this.y0 = this.y; this.top = this.y; this.flips = 0; this.W.on?.('air', this); }
  // straight up off a lip: it comes back down the same wall, turned round, unless you lean out over the edge
  lift(n, popped) {
    const l = hypot(n[0], n[2]) || 1, i = [n[0] / l, n[2] / l], v = this.v, vy = v[1], al = [v[0] - i[0] * (v[0] * i[0] + v[2] * i[1]), v[2] - i[1] * (v[0] * i[0] + v[2] * i[1])]; const e = this.edge(this.x, this.y, this.z), rim = e ? e.y : this.y; const out = (this.ty < -.5 && (vy < 2.5 || popped) || vy < 1.3 && this.go || this.wantOut?.(this)) && !this.g2; /* wantOut: d => true, when what comes next is up there and not in here */ this.fly(1); this.off = out ? .4 : .18;
    // up (or down) to the rim, and just inside it
    this.y = max(this.y, rim); const T = max(.2, 2 * vy / this.o.g), t = hypot(al[0], al[1]); if (out) { this.v = [al[0] * .7 - i[0] * 1.9, max(1.4, vy), al[1] * .7 - i[1] * 1.9]; this.vert = null; this.f = unit([this.v[0], this.v[1] * .4, this.v[2]]); this.spin = 0; return; }
    if (e) { this.x = e.x + i[0] * .03; this.z = e.z + i[1] * .03; } this.v = [al[0] + i[0] * .16 / T, vy, al[1] + i[1] * .16 / T]; const c = cross(this.n, this.f), sd = abs(this.steer) > .25 ? -sign(this.steer) : t > .3 ? sign((al[0] * -i[1] + al[1] * i[0])) * -1 : (this.turned = -(this.turned || 1)); void c;
    // which way round is down: turn the nose towards the way you are travelling along the lip
    const s3 = cross(this.n, this.f), along = s3[0] * al[0] + s3[2] * al[1], dir = t > .3 ? sign(along) || 1 : sd; this.vert = { i, rim, T, dir, base: PI, e: e?.e, d: .16 }; this.spin = 0; this.spun = 0; this.lipOut = true;
  }
  air(h) {
    const o = this.o; this.airT += h; const v = this.v; v[1] -= o.g * h; if (v[1] < -15) v[1] = -15; this.x += v[0] * h; this.y += v[1] * h; this.z += v[2] * h; this.top = max(this.top, this.y); const V = this.vert;
    // turning: the stick spins you. Off a lip half a turn comes by itself, so that you always point down again
    if (V) { const k = cl(this.airT / V.T), want = V.dir * V.base * sm(k), had = V.had || 0; V.had = want; const s = (this.g2 ? .8 : 1) * -this.steer * 5.6; this.spin += ((abs(this.steer) > .2 && V.T > .7 ? s : 0) - this.spin) * min(1, h * 6); this.f = about(this.f, this.n, want - had + this.spin * h); this.spun += this.spin * h; const N = unit([V.i[0], .20 + .55 * sin(PI * k) * (this.go ? 0 : 0), V.i[1]]); this.tip(N, h * 6); }
    else { this.spin += (-this.steer * (this.g2 ? 5.2 : 6.6) - this.spin) * min(1, h * (abs(this.steer) > .15 ? 7 : 3)); this.f = about(this.f, this.n, this.spin * h); this.spun += this.spin * h; const g = this.ground(this.x, this.z, this.y + .1), near = cl(1.4 - (this.y - g) / 1.2); const N = near > 0 && v[1] < 1 ? this.normal(this.x + v[0] * .06, this.z + v[2] * .06, this.y + .1) : UP; this.tip(N, h * (near > 0 ? 7 : 3)); }
    this.play(h);
    if (this.off > 0) this.off -= h; else if (v[1] < 1.4 || this.airT > .16) { const e = this.edges.near(this.x, this.y, this.z, this.help ? .52 : .34, .34, this.help ? .22 : .12); if (e && v[1] < 2.2 && this.y - e.y < (v[1] < 0 ? .16 : .30)) { const al = dot(v, e.t), hv = hypot(v[0], v[2]); if (abs(al) > max(1.3, hv * .72) && !(V && V.e === e.e && this.airT < V.T * .8)) return this.catch_(e); } }
    if (this.W.space && this.solidAir()) return; const g = this.ground(this.x, this.z, this.y - v[1] * h + .25); if (this.y <= g + .002) this.land(g);
  }
  solidAir() { const S = this.W.space, p = this.pp ||= { x: 0, z: 0 }; p.x = this.x; p.z = this.z; p.self = this.o.self; const y = this.ground(this.x, this.z, this.y + .3); if (S.push(p, .26, this.y + .1, 1.5, .4) > .001) { this.x = p.x; this.z = p.z; this.vert = null; this.bounce(S.nx, S.nz); return false; } void y; return false; }
  // lean the whole of you towards another up
  tip(N, k) { const n = this.n; let q = mad(n, [N[0] - n[0], N[1] - n[1], N[2] - n[2]], min(1, k)); if (len(q) < .05) q = N; q = unit(q); this.n = q; this.f = unit(mad(this.f, q, -dot(this.f, q))); }
  // flips and grabs while there is air for them
  play(h) {
    const left = this.left(); if (this.ask > 0 && !this.flip && !this.grab && this.airT > .03) { const F = FLIPS[this.askW ?? 0]; this.ask = 0; this.flip = { F, k: 0, T: F.pitch ? .46 : .30 + .10 * (abs(F.yaw) + (F.roll && F.yaw ? .3 : 0)), n: 1 }; this.W.on?.('flip', F); }
    const q = this.flip; if (q) { const rush = this.help && left < q.T * (q.n - q.k) ? min(3.2, q.T * (q.n - q.k) / max(.03, left - .03)) : 1; q.k += h / q.T * rush; if (q.k > q.n - .3 && this.ask > 0 && left > q.T * .9) { this.ask = 0; q.n++; } if (q.k >= q.n) { this.flip = null; this.trick((q.n > 1 ? ['', '', 'Double ', 'Triple ', 'Quad '][min(4, q.n)] : '') + (q.n > 1 ? q.F.name.toLowerCase() : q.F.name), q.F.pts * q.n * (q.n > 1 ? 1.25 : 1)); this.W.on?.('caught2', this); this.sk.roll = this.sk.yaw = this.sk.pitch = 0; if ((q.F.yaw * q.n) % 1) this.sk.flipd = !this.sk.flipd; } }
    if (this.g2 && !this.flip && this.airT > .08 && left > .12) { if (!this.grab) { this.grab = { G: GRABS[this.aim()], t: 0 }; this.W.on?.('grab', this); } this.grab.t += h; const w = this.aim(); if (this.grab.t < .12 && w) this.grab.G = GRABS[w]; } else if (this.grab) { const b = this.grab; this.grab = null; if (b.t > .10) this.trick(b.G.name, b.G.pts * (.7 + min(1.6, b.t * 1.5))); }
  }
  // how long until something is under you again
  left() { const v = this.v[1], g = this.o.g, V = this.vert, y = V ? V.rim : this.ground(this.x + this.v[0] * .2, this.z + this.v[2] * .2, this.y), d = max(0, this.y - y); return (v + sqrt(max(0, v * v + 2 * g * d))) / g; }
  land(g) {
    const v = this.v, V = this.vert; this.y = g; if (V && this.airT > .2) { const p = this.inner(V); if (p) { this.x = p[0]; this.z = p[1]; this.y = this.ground(p[0], p[1], this.y + .3); } } const nn = this.normal(this.x, this.z, this.y + .001), hit = max(0, -dot(v, nn)); if (this.grab) { const b = this.grab; this.grab = null; if (b.t > .10) this.trick(b.G.name, b.G.pts * (.7 + min(1.6, b.t * 1.5))); } let rough = false; if (this.flip) { const q = this.flip; this.flip = null; this.sk.roll = this.sk.yaw = this.sk.pitch = 0; if (q.k > q.n - .45 || this.help) this.trick(q.F.name, q.F.pts * .8); else rough = true; }
    // turns: every half counts
    const half = floor((abs(this.spun) + .62) / PI) * 180; if (half) this.trick(half + '', half * .8 + (V ? 60 : 0), false, 'spin'); else if (V && this.top - V.rim > .75) this.trick(this.top - V.rim > 1.8 ? 'High air' : 'Air', 60 + 60 * (this.top - V.rim)); else if (!V && this.y0 - this.y > 1.1) this.trick('Long drop', 90 + 40 * (this.y0 - this.y));
    let u = mad(v, nn, -dot(v, nn)); let sp = len(u); const f = unit(mad(this.f, nn, -dot(this.f, nn))), al = sp > .3 ? dot(unit(u), f) : 1; let off = Math.acos(cl(abs(al), 0, 1)); this.mode = 'roll'; this.n = nn; this.off = .12; this.vert = null; this.pumped = 0;
    if (V) { // back into the round: all of the fall is speed again
      const d = unit(mad([0, -1, 0], nn, nn[1])), t = [u[0], u[1], u[2]]; sp = max(sp, abs(v[1]) * .97); const w = unit(mad(mad([0, 0, 0], unit(t), .55), d, .6)); u = mad([0, 0, 0], w, sp); if (dot(f, w) < 0) { this.sk.side *= -1; } this.f = w; off = 0; }
    else { if (sp > .3) { if (al < 0) this.sk.side *= -1; this.yawOff = atan2(dot(cross(f, unit(u)), nn), abs(al) < .02 ? .02 : al) * (al < 0 ? 1 : 1); if (al < 0) this.yawOff = wrap(this.yawOff - PI); this.f = unit(u); } else this.f = f; }
    const clean = off < .42 && !rough, bad = (off > (this.help ? 9 : 1.05) || rough || hit > (this.help ? 99 : 11)) && this.airT > .25; this.v = u; this.under = this.o.kind?.(this.x, this.z) || 'tile'; this.squash = max(this.squash, cl(hit / 7.5)); this.W.on?.('touch', { hit, clean, kind: this.under, air: this.airT, high: this.top - this.y, vert: !!V }); if (bad) return this.tumble_(); if (!clean && this.chain) this.chain.messy = true; if (off > .42) { this.v = mad([0, 0, 0], this.v, .8); this.sk.wob = 1; }
  }
  // just inside the rim, wherever the arc came down
  inner(V) { const e = V.e && this.edges.near(this.x, V.rim, this.z, 1.6, 9, 9); if (!e) return null; return [e.x + V.i[0] * .07, e.z + V.i[1] * .07]; }

  // ---- along an edge
  catch_(e) {
    const al = dot(this.v, e.t), W = this.W; if (this.grab) { this.grab = null; } if (this.flip) { this.trick(this.flip.F.name, this.flip.F.pts); this.flip = null; this.sk.roll = this.sk.yaw = this.sk.pitch = 0; } const half = floor((abs(this.spun) + .62) / PI) * 180; if (this.mode === 'air' && half) this.trick(half + '', half * .8, false, 'spin'); this.spun = 0;
    const w = this.aim(), G = GRINDS[w === 1 && this.go && this.mode === 'roll' ? 0 : w]; this.mode = 'grind'; this.vert = null; this.on = { e: e.e, s: e.s, v: sign(al) * max(abs(al), min(this.speed * .96, abs(al) * 1.25), 2.6), G, t: 0, from: this.y < e.y + .02 && this.n[1] < .6 ? 1 : 0, len: 0, bal: 0, side: this.sideOf(e) }; this.trick(G.name, G.pts * .6); W.on?.('edge', { on: true, kind: e.e.kind, id: e.e.id, name: G.name }); this.squash = max(this.squash, .35); this.airT = 0; this.man = 0; this.f = mad([0, 0, 0], e.t, sign(al) || 1); this.n = [0, 1, 0]; this.x = e.x; this.y = e.y; this.z = e.z;
  }
  sideOf(e) { const c = [e.t[2], -e.t[0]]; return sign((this.x - e.x) * c[0] + (this.z - e.z) * c[1]) || 1; }
  grind(h) {
    const q = this.on, E = this.edges, e = q.e; q.t += h; const a = E.at(e, q.s), kind = e.kind; q.v -= this.o.g * a.t[1] * h; const fr = kind === 'steel' ? .35 : kind === 'coping' ? 1.0 : .9; q.v -= sign(q.v) * min(abs(q.v), (fr + (this.brake > .3 ? 4 : 0)) * h); if (this.go && abs(q.v) < 4.2 && (q.t < 1.6 || kind !== 'coping')) q.v += sign(q.v) * .9 * h; q.s += q.v * h; q.len += abs(q.v * h); const d = sign(q.v) || 1;
    this.x = a.x; this.y = a.y; this.z = a.z; this.f = mad([0, 0, 0], a.t, d); this.v = mad([0, 0, 0], a.t, q.v); if (this.chain) this.chain.rest = 1.25; q.pay = (q.pay || 0) + abs(q.v) * h; if (q.pay > 1 && this.chain) { q.pay -= 1; this.chain.pts += 14; } this.airT = 0; q.bal += (q.bal * 1.1 + this.steer * -.6 + (Math.sin(this.t * 1.7) * .25)) * h * (this.help ? .25 : 1);
    if (!this.help && abs(q.bal) > 1) return this.tumble_(); if (this.want > 0) { this.want = 0; const p = this.power ?? .3, c = [a.t[2], 0, -a.t[0]], lean = this.steer * d; this.end_('hop'); this.v = mad(mad(this.v, [-c[0], 0, -c[2]], lean * 1.8), UP, this.o.pop * (.72 + .45 * p)); this.y += .03; this.W.on?.('pop', { k: p, kind }); this.fly(1); this.spin = 0; this.off = .35; return; }
    const out = !e.closed && (q.s <= 0 || q.s >= e.len), round_ = e.closed && q.len > e.len * 1.04, lean = abs(this.steer) > .85 && q.t > .35 && (this.brake > .1 || abs(this.ty) < .3) ? 1 : 0; q.lean = lean ? (q.lean || 0) + h : 0; if (out || round_ || abs(q.v) < .7 || q.lean > .28 && kind !== 'steel') { // off the end, or off the side
      this.end_('off'); if (out) { this.v = mad(this.v, UP, kind === 'steel' ? .9 : .6); this.fly(0); this.off = .4; return; } const c = [a.t[2], -a.t[0]], low = e.pool ? this.o.inward?.(e.pool, this.x, this.z) : e.low; let s = low ? sign(low[0] * c[0] + low[1] * c[1]) || 1 : 1; if (q.lean > .28) { const want = -sign(this.steer) * d; if (!e.pool || want === s) s = want; else s = want; } const n = [c[0] * s, c[1] * s]; this.x += n[0] * .12; this.z += n[1] * .12; const y = this.ground(this.x, this.z, this.y + .2); this.off = .5; if (this.y - y < 1.0 && this.normal(this.x, this.z, y)[1] < .7) { this.y = y; this.n = this.normal(this.x, this.z, y); const u = [this.v[0] * .9 + n[0] * .4, -1.2, this.v[2] * .9 + n[1] * .4]; this.v = mad(u, this.n, -dot(u, this.n)); this.f = unit(this.v); this.mode = 'roll'; this.sk.drop = .6; } else { this.v = [this.v[0] + n[0] * .9, .8, this.v[2] + n[1] * .9]; this.fly(0); } }
  }
  end_(why) { const q = this.on; this.on = null; this.mode = 'roll'; this.W.on?.('edge', { on: false, id: q.e.id, kind: q.e.kind, len: q.len, why, name: q.G.name, all: q.e.closed && q.len > q.e.len }); this.rail = 0; }
  // ---- standing on the rim
  stall_(e) { const w = this.aim(), S = STALLS[w]; const low = e.e.pool ? this.o.inward?.(e.e.pool, e.x, e.z) : e.e.low, i = low || [this.n[0], this.n[2]], l = hypot(...i) || 1; this.mode = 'stall'; this.st = { S, t: 0, i: [i[0] / l, i[1] / l], e, plant: S[0] === 'Handplant' }; this.x = e.x; this.y = e.y; this.z = e.z; this.v = [0, 0, 0]; this.f = [-this.st.i[0], 0, -this.st.i[1]]; this.n = [0, 1, 0]; this.trick(S[0], S[1]); this.W.on?.('stall', { name: S[0], id: e.e.id }); }
  stall(h) { const q = this.st; q.t += h; if (this.chain) this.chain.rest = 1.25; if (this.chain && (q.pay = (q.pay || 0) + h) > .1) { q.pay = 0; this.chain.pts += 8; } if ((!this.g2 && q.t > .35) || q.t > 2.2 || this.want > 0) { this.want = 0; const i = q.i; this.st = null; this.mode = 'roll'; this.x += i[0] * .07; this.z += i[1] * .07; this.y = this.ground(this.x, this.z, this.y + .2); this.n = this.normal(this.x, this.z, this.y); const d = unit(mad([0, -1, 0], this.n, this.n[1])); this.f = d; this.sk.side *= -1; this.v = mad([0, 0, 0], d, 2.2); this.sk.drop = 1; this.wait = .8; this.off = .4; this.W.on?.('drop', this); } }
  // ---- on two wheels, and sideways
  balance(h) { this.manT += h; const b = this.wob += (this.wob * 1.6 + sin(this.t * 2.3) * .12 - (this.ty) * (this.help ? 0 : 1.3)) * h * (this.help ? .12 : 1); if (this.chain) { this.chain.rest = max(this.chain.rest, 1.1); if ((this.manP = (this.manP || 0) + h) > .1) { this.manP = 0; this.chain.pts += 6; } } else if (this.manT > .3) this.trick(this.man > 0 ? 'Manual' : 'Nose manual', 50); if (this.manT > .3 && !this.manSaid) { this.manSaid = true; if (this.chain?.names.at(-1) !== (this.man > 0 ? 'Manual' : 'Nose manual')) this.trick(this.man > 0 ? 'Manual' : 'Nose manual', 50); this.W.on?.('manual', this); } if (abs(b) > 1 && !this.help) { this.man = 0; this.v = mad([0, 0, 0], this.v, .6); } }
  manual() { this.man = 0; this.manSaid = false; this.manT = 0; }
  slide() { const s = abs(this.steer) > .2 ? -sign(this.steer) : 1; this.sk.side *= -1; this.yawOff = s * PI; this.v = mad([0, 0, 0], this.v, .93); this.trick('Revert', 40); this.W.on?.('revert', this); }
  // ---- down, and up again in a second
  tumble_() { const sp = this.speed; this.lose(); this.mode = 'tumble'; this.tt = 0; this.on = null; this.flip = null; this.grab = null; this.vert = null; this.man = 0; this.fallV = min(1, sp / 7); this.W.on?.('tumble', { v: sp, x: this.x, y: this.y, z: this.z }); }
  tumble(h) { this.tt += h; const v = this.v; v[0] *= 1 - h * 2.6; v[2] *= 1 - h * 2.6; v[1] -= this.o.g * h; this.x += v[0] * h; this.z += v[2] * h; this.y += v[1] * h; const g = this.ground(this.x, this.z, this.y + .4); if (this.y < g) { this.y = g; v[1] = 0; const n = this.normal(this.x, this.z, g); v[0] += n[0] * 9 * h; v[2] += n[2] * 9 * h; } this.n = unit(mad(this.n, UP, h * 6)); this.f = unit([this.f[0], 0, this.f[2] || .01]); if (this.W.space) { const p = this.pp ||= { x: 0, z: 0 }; p.x = this.x; p.z = this.z; if (this.W.space.push(p, .26, this.y, 1.2, .5) > 0) { this.x = p.x; this.z = p.z; } } if (this.tt > 1.15) { this.mode = 'roll'; this.n = this.normal(this.x, this.z, this.y); this.f = unit(mad(this.f, this.n, -dot(this.f, this.n))); this.v = mad([0, 0, 0], this.f, 1.5); this.sk.fall = 0; this.W.on?.('up', this); } }

  // ---- counting: a chain breathes while you roll, and is counted when it runs out of breath. The same thing again is worth less each time
  trick(name, pts, soft, kind) {
    const c = this.chain ||= { n: 0, pts: 0, names: [], set: new Set(), rest: 1.5, messy: false, soft: true, made: [] }, had = this.last.filter(q => q === name).length, k = max(.2, 1 - had * .22); this.last.push(name); if (this.last.length > 14) this.last.shift(); if (!soft) { c.soft = false; } else if (c.names.at(-1) === name) return;
    if (soft && c.n && this.mode !== 'roll') return; c.pts += pts * k; c.n++; c.names.push(name); if (!soft) { const id = kind === 'spin' ? name : name; if (!c.set.has(id)) c.set.add(id); } c.rest = 1.6; if (!soft) this.W.on?.('trick', { name, pts: Math.round(pts * k), n: c.n, times: max(1, c.set.size), sum: c.pts, fresh: !had, board: this });
  }
  counting(dt) { const c = this.chain; if (!c) return; if (this.mode === 'roll' && !this.man) { c.rest -= dt * (this.n[1] < .9 ? .35 : this.speed < 1 ? 1.5 : .8); if (c.rest <= 0) this.end(); } }
  end(quiet) { const c = this.chain; this.chain = null; if (!c || c.soft || quiet) return; const x = max(1, c.set.size), pts = Math.round(c.pts * x * (c.messy ? 1 : 2) / 10) * 10; this.W.on?.('line', { n: c.set.size, pts, clean: !c.messy, names: c.names.filter(q => q !== 'Ollie' && q !== 'Boneless'), board: this }); }
  lose() { const c = this.chain; this.chain = null; if (c && !c.soft) this.W.on?.('lost', { n: c.n }); }

  // ---- how it looks: the body and the board, from the numbers above
  pose(dt) {
    const m = this.me, s = this.sk, k = v => dt ? ease(dt, v) : 1, air = this.mode === 'air', sp = this.speed; this.squash = max(0, this.squash - dt * 2.6); s.drop = max(0, s.drop - dt * 2.2); s.wob = max(0, s.wob - dt * 1.6); s.pop = max(0, (s.pop || 0) - dt * 4); this.yawOff *= 1 - k(11);
    s.crouch += (cl((this.hold > 0 ? .55 + .35 * cl(this.hold / .4) : 0) + this.squash * .8 + (this.bend || 0) * .35 + (air ? .25 : 0) + (this.mode === 'grind' ? .42 : 0) + (this.man ? .22 : 0) + cl((sp - 6) / 8) * .3 + s.drop * .4) - s.crouch) * k(this.hold > 0 || this.squash > .2 ? 16 : 9); s.lean += (cl((this.w || 0) * sp * .055 * (this.mode === 'roll' ? 1 : 0), -.55, .55) - s.lean) * k(8); s.air += ((air ? 1 : 0) - s.air) * k(air ? 14 : 10); s.arms += ((air || this.mode === 'grind' || this.man || s.wob > .1 ? 1 : cl((sp - 4) / 6) * .35 + abs(s.lean) * .8) - s.arms) * k(8);
    s.push = this.pushT > 0 && this.mode === 'roll' ? 1 - this.pushT / .62 : 0; const q = this.flip; if (q) { const e = q.k; s.roll = q.F.roll * e * 2 * PI; s.yaw = q.F.yaw * e * 2 * PI; s.pitch = q.F.pitch * e * 2 * PI; s.off += (1 - s.off) * k(20); } else { s.roll = s.yaw = s.pitch = 0; s.off += -s.off * k(16); }
    const G = this.grab?.G; s.grab += ((G ? 1 : 0) - s.grab) * k(G ? 13 : 16); if (G) { s.gx = G.x; s.gz = G.z; s.gf = G.front; s.tweak = G.tweak; } const R = this.on; s.turn += ((R ? R.G.turn * 1 : 0) - s.turn) * k(14); s.tilt += ((R ? R.G.tilt : this.man ? this.man * (.23 + .03 * sin(this.t * 7)) + (this.wob || 0) * .06 : air && s.pop > .3 ? .5 * s.pop : this.mode === 'stall' ? (this.st.S[0] === 'Tail stall' ? .5 : this.st.S[0] === 'Nose stall' ? -.5 : 0) : 0) - s.tilt) * k(16); s.wave = this.mode === 'grind' ? R.bal : this.man ? this.wob : 0; s.plant += ((this.mode === 'stall' && this.st.plant ? 1 : 0) - s.plant) * k(9); s.fall = this.mode === 'tumble' ? cl(this.tt / 1.15) : 0; s.speed = sp;
    m.sk = s; settle(m, [this.x, this.y, this.z], this.f, this.n, this.yawOff + s.turn * (s.side > 0 ? 1 : -1), this.on ? .03 : 0); m.speed = 0; m.phase += dt * 2; this.o.put?.(this, m); // (the matrix of the board itself comes from place() below)
  }
  // the camera: low and close behind on the flat, higher and further out where the walls are round, and it never swings about while you are up in the air
  film(dt, I, cam) {
    const n1 = this.n[1], V = this.vert, sp = this.speed, hv = hypot(this.v[0], this.v[2]), C = this.camera, D0 = this.o.depth, low = D0 ? max(D0(this.x, this.z), D0(this.x + this.v[0] * .5, this.z + this.v[2] * .5)) : 0 /* it rises before you go over an edge, not after */, sink = cl(-this.v[1] / 5); this.big += (cl((1 - n1) * .9 + (V ? .9 : 0) + low * .34) - this.big) * ease(dt, 2.6); this.fast += (cl((sp - 4.6) / 6) - this.fast) * ease(dt, 2.5); if (this.cy === undefined) this.cy = this.y; this.cy += (this.y - this.cy) * ease(dt, V || n1 < .6 ? 6 : 12);
    const D = C.dist + 1.9 * this.big + .5 * this.fast; cam.dist += (D - cam.dist) * ease(dt, 2.6); cam.rest = C.rest + .36 * this.big + .26 * (this.sink = (this.sink || 0) + (sink - (this.sink || 0)) * ease(dt, 4)); cam.up += ((C.up + .15 * this.big) - cam.up) * ease(dt, 4); if (cam.idle > .7 && !(cam.toT > 0)) { cam.pitch += (cam.rest - cam.pitch) * ease(dt, 2.6);
      // which way to look: along the way you go. On a wall the way across it counts, and turning right round is taken slowly
      if (hv > .7 && this.mode !== 'stall') { const want = wrap(atan2(this.v[0], this.v[2]) + PI - cam.yaw), a = abs(want), wall = V || n1 < .55, r = wall ? .25 : a > 2.5 ? 1.7 : 2.7; cam.yaw = wrap(cam.yaw + want * ease(dt, r * cl(hv / 2.5) * (this.mode === 'grind' ? 1.2 : 1))); } } void I;
  }
}
// where a person stands who rides a board at p, going along f, with n up. yaw: how far round they are from it
export function settle(m, p, f, n, yaw = 0, up = 0) { const s = m.sk, F = yaw ? about(f, n, yaw) : f, x = s.side > 0 ? F : [-F[0], -F[1], -F[2]], z = cross(x, n); /* the left foot leads: x is the way you go, and you look across it */ const h = RIDE + up; m.x = p[0] + n[0] * h; m.y = p[1] + n[1] * h; m.z = p[2] + n[2] * h; m.rx = Math.asin(cl(-z[1], -1, 1)); m.ry = atan2(z[0], z[2]); m.rz = atan2(x[1], n[1]); s.F = F; s.N = n; s.P = p; s.up = up; }
// the board under them, as sixteen numbers in a list for an instanced mesh. It leaves the feet when it flips
export function lay(m, A, i = 0) {
  const s = m.sk, N = s.N || UP, F0 = s.F || [0, 0, 1]; let f = F0, n = N, r = cross(n, f); const T = s.tilt; if (T) { const c = cos(T), q = sin(T), g = f; f = mad(mad([0, 0, 0], g, c), n, q); n = mad(mad([0, 0, 0], n, c), g, -q); } if (s.lean) { const c = cos(s.lean * .45), q = sin(s.lean * .45), a = n; n = mad(mad([0, 0, 0], a, c), r, q); r = mad(mad([0, 0, 0], r, c), a, -q); }
  if (s.pitch) { f = about(f, r, -s.pitch); n = about(n, r, -s.pitch); } if (s.yaw) { f = about(f, n, s.yaw); } if (s.roll) { n = about(n, f, s.roll * s.side); } r = cross(n, f); const P = s.P || [m.x, m.y - RIDE, m.z], rise = s.up + tuckOf(s) + .06 * s.off + abs(sin(T)) * .16, h = s.fall > 0 ? 0 : rise, o = s.fall > 0 ? s.fall * 1.4 : 0; const x = P[0] + N[0] * h + F0[0] * o, y = P[1] + N[1] * h + (s.fall > 0 ? .12 * abs(sin(s.fall * 9)) * (1 - s.fall) : 0), z = P[2] + N[2] * h + F0[2] * o; if (s.fall > 0) { const a = s.fall * 7; n = about(n, f, a * (1 - s.fall)); r = cross(n, f); }
  // turned over, it is the middle of the deck it turns about, not the ground under it
  const e = s.off > .01 || s.plant > .3 ? .09 : 0, cx = x + N[0] * e - n[0] * e, cy = y + N[1] * e - n[1] * e, cz = z + N[2] * e - n[2] * e; A[i] = r[0]; A[i + 1] = r[1]; A[i + 2] = r[2]; A[i + 3] = 0; A[i + 4] = n[0]; A[i + 5] = n[1]; A[i + 6] = n[2]; A[i + 7] = 0; A[i + 8] = f[0]; A[i + 9] = f[1]; A[i + 10] = f[2]; A[i + 11] = 0; A[i + 12] = cx; A[i + 13] = cy; A[i + 14] = cz; A[i + 15] = 1;
}

// ---- the body on it. Sideways, one foot over each axle, knees that give, arms that find the balance
const hips = 1, spine = 2, chest = 3, neck = 4, head = 5, armL = 6, foreL = 7, handL = 8, armR = 9, foreR = 10, handR = 11;
const blend = (g, b, k, x = 0, y = 0, z = 0) => { b *= 3; g.r[b] += (x - g.r[b]) * k; g.r[b + 1] += (y - g.r[b + 1]) * k; g.r[b + 2] += (z - g.r[b + 2]) * k; };
ACTS.board = (g, p, t, id) => {
  const s = p.sk; if (!s) return; const d = s.side, c = s.crouch, a = s.air, L = s.lean, drop = p.drop || 0, push = s.push, w = s.wave || 0, F = s.fall; if (F > 0) return fallen(g, p, F, t); const br = sin(t * 2.1 + id) * .012, sh = sin(t * 9) * s.wob * .12;
  // lying down over a hand on the rim, feet to the sky
  const PL = s.plant, sink = .06 + .34 * c + .10 * a * (1 - s.off) + .16 * s.grab, tuck = tuckOf(s); g.o[3] = -d * (.02 + .05 * s.tilt * 2) + sh * .3; g.o[4] = drop - sink; g.o[5] = -.05 * c - .03; const fwd = .10 + .42 * c + .42 * s.grab * (1 - .3 * abs(s.tweak));
  g.set(hips, fwd * .62, d * .26, d * (.05 * s.tweak * s.grab) + L * .35 * d * 0); g.set(spine, fwd * .5 + .02, d * .20, -d * s.tilt * .5 + w * .2); g.set(chest, fwd * .22 + br, d * .34, -d * .05 + w * .25 + sh); g.o[5] += -L * d * .16;
  const lift = [0, 0], T = s.tilt; for (const e of [1, -1]) { const fr = e === d, x = e * (.235 + .02 * c), up = T * (e * d) * .27; lift[fr ? 0 : 1] = up; reach(g, p, e, x + (fr ? -d * .03 : d * .01), .090 + tuck + (abs(T) > .01 ? up + abs(sin(T)) * .16 : 0) + s.off * .21 * (fr ? .8 : 1), .02 + (fr ? .01 : -.02) + s.off * (fr ? -.05 : .04), 0, e * (fr ? .30 : .06)); }
  // pushing: the back foot steps down beside the board and goes past
  if (push > 0) { const k = push, in_ = sm(k / .22) * (1 - sm((k - .80) / .20)), u = cl((k - .22) / .52), far = -d, tw = in_; g.set(hips, .34 * tw + .12, d * (.26 + .80 * tw), 0); g.set(spine, .22 * tw + .06, d * (.2 - .10 * tw), 0); g.set(chest, .10 * tw, d * (.34 - .55 * tw * (.4 + u)), 0); g.o[4] = drop - .10 - .05 * tw; g.o[5] = -.02 + .04 * tw; const x0 = far * .235, x1 = d * .20 - d * .78 * u, y1 = .090 - RIDE + .10 * (1 - in_) + (u >= 1 ? .06 : 0) + .05 * sin(PI * cl(k / .25)) * (k < .25 ? 1 : 0); reach(g, p, d, d * .20, .090, .02, 0, d * (.30 + .5 * tw)); reach(g, p, far, x0 + (x1 - x0) * in_, .090 + (y1 - .090) * in_, -.02 + (.20 * in_) * -1 * 0 + .24 * in_, .45 * u * in_, far * .1 + d * .7 * in_); }
  // arms: low and easy when it is easy, out and wide when it is not
  const A = s.arms, sw = push > 0 ? sin(push * 2 * PI) : 0, up = .35 + .75 * A + .25 * a; const fl = -.30 - .25 * c + .12 * L * d - sw * .6 * d, fr = -.30 - .25 * c - .12 * L * d + sw * .6 * d; g.set(armL, fl - .10 * A, .1, up * (d > 0 ? 1.05 : .95) + w * .5 + .1 * L); g.set(armR, fr - .10 * A, -.1, -up * (d < 0 ? 1.05 : .95) + w * .5 + .1 * L); g.set(foreL, -.55 - .25 * c + .2 * A, 0, -.12); g.set(foreR, -.55 - .25 * c + .2 * A, 0, .12); g.set(handL, 0, 0, .1); g.set(handR, 0, 0, -.1);
  if (a > .05 && s.grab < .5) { blend(g, armL, a * .7, -.55, 0, 1.25 + .25 * sin(t * 5 + id) * a); blend(g, armR, a * .7, -.55, 0, -1.25 + .25 * sin(t * 5.3 + id) * a); blend(g, foreL, a * .6, -.35); blend(g, foreR, a * .6, -.35); }
  if (s.grab > .02) { const hnd = s.gf ? d : -d, k = s.grab, x = s.gx * d, z = .02 + s.gz * .115, y = .07 + tuck, B = hnd > 0 ? armL : armR, was = [B * 3, B * 3 + 1, B * 3 + 2, B * 3 + 3, B * 3 + 4, B * 3 + 5].map(i => g.r[i]); grab(g, p, hnd, x, y, z); for (let i = 0; i < 6; i++) { const q = B * 3 + i; g.r[q] = was[i] + (g.r[q] - was[i]) * k; } const O = hnd > 0 ? armR : armL; blend(g, O, k, -.9 + .3 * s.tweak, 0, -hnd * (1.7 + .2 * sin(t * 4))); blend(g, O + 1, k, -.25); g.add(chest, 0, 0, hnd * -.10 * k); g.add(hips, .16 * s.tweak * k, 0, d * .22 * s.tweak * k); }
  if (PL > .01) { const h = -d; g.o[4] = drop + (.52 - 0) * PL - sink * (1 - PL); blend(g, hips, PL, .25, d * .2, d * 2.55); blend(g, spine, PL, .1, 0, d * .15); blend(g, chest, PL, .05, 0, d * .15); for (const e of [1, -1]) { const x = -d * .15 + e * .2; reach(g, p, e, x, 1.15 + (e === d ? .08 : 0), .12, .2, e * .2); } const B = h > 0 ? armL : armR; blend(g, B, PL, -.1, 0, h * 2.75); blend(g, B + 1, PL, -.05); const O = h > 0 ? armR : armL; blend(g, O, PL, -1.1, 0, -h * .7); blend(g, O + 1, PL, -.9); }
  // the eyes go where the board goes
  const yaw = g.r[hips * 3 + 1] + g.r[spine * 3 + 1] + g.r[chest * 3 + 1], see = d * (1.35 - s.turn) + (p.look || 0) * .5, rest = see - yaw, pt = g.r[hips * 3] + g.r[spine * 3] + g.r[chest * 3]; g.set(neck, -pt * .30 * cos(rest), rest * .42, -pt * .16 * d); g.set(head, -pt * .28 + .06 + .16 * a * (1 - s.grab) + .10 * s.off, rest * .46, -pt * .10 * d - L * .2);
};
// how far knees and board are drawn up in the air
const tuckOf = s => s.air * (.07 + .17 * s.grab);
const fallen = (g, p, k, t) => { const d = p.sk.side, r = sm(k / .55), u = sm((k - .70) / .30), a = r * (1 - u); g.o[4] = (p.drop || 0) - .62 * a - .12 * u * (1 - u) * 4; g.set(hips, -1.0 * a + .3 * u * (1 - u), d * 1.2 * r * (1 - u) + 6.28 * d * sm(k / .6) * 0, d * .5 * a); g.set(spine, .5 * a); g.set(chest, .3 * a, 0, 0); for (const e of [1, -1]) { const T = e > 0 ? 12 : 15; g.set(T, -1.1 * a, 0, e * .3 * a); g.set(T + 1, 1.3 * a + .2 * u * (1 - u)); g.set(T + 2, -.1 * a); } g.set(armL, .4 * a, 0, .9 * a + .1); g.set(armR, .4 * a, 0, -.9 * a - .1); g.set(foreL, -.5 * a); g.set(foreR, -.5 * a); g.set(neck, .3 * a); g.set(head, .3 * a + .1 * sin(t * 6) * a); };
export { Edges, about, unit, cross, mad, dot, way };
