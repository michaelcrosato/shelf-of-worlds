// Places on the river to stand for a picture. free: from anywhere; ride_: from where you really are, on the raft
import { P, VIL } from './riverparts.js';
import { RUN } from './riverplan.js';
const lineView = () => { const a = VIL.at(-5.2, 4.6), b = VIL.at(-5.2, 9.7); return { eye: [a[0], VIL.y + 1.75, a[1]], at: [b[0], VIL.y + 1.5, b[1]], fov: 78 }; };
// a camera over the river: at s metres along, q to the left, h over the water, looking at another such place
const cam = (s, q, h, s2, q2, h2, fov = 56, o = {}) => W => { { const R = W.ride; R.arrive(o.at ?? s); R.body.show(false); R.beasts.hide(); W.painter.visible = W.me.visible = false; R.at = 'none'; } const a = P(s, q),
  b = P(s2, q2); return { eye: [a[0], RUN.base(s) + h, a[1]], at: [b[0], RUN.base(s2) + h2, b[1]], fov, t: .1 }; };
// from the raft, as it is in play: s and q where it is, turn how far the player looks round, secs how long it has drifted
const ride = (s, q = 0, o = {}) => W => { W.input.chip ||= () => ''; W.input.rumble ||= () => {}; W.input.trigger ||= () => {}; const R = W.ride; R.at = R.at === 'village' ? 'river' : R.at;
  if (o.pals !== 0) R.st.pals = o.pals || (s < 130 ? [] : s < 560 ? ['sloth'] : ['sloth', 'capy', ...(s > 700 ? ['heron'] : []), ...(s > 850 ? ['pelican'] : [])]); R.st.gate = o.gate ?? (s > 396 ? 1 : 0);
  R.st.got = Array.from({ length: Math.min(20, s / 40 | 0) }, (_, i) => 33 - i); for (const k of ['steer', 'wet', 'echo']) R.st['t_' + k] = 1; R.arrive(s); const F = W.raft; F.to(s, q); if (o.fix) F.fix = { s, q, ry: F.ry };
  for (let i = 0; i < 30 * (o.secs ?? 1); i++) W.step(1 / 30, true); W.cam.snap(W.me, F.head + Math.PI + (o.turn || 0)); W.cam.pitch = o.pitch ?? .16; o.then?.(W, R, F);
  if (o.eye) { const a = F.deck(...o.eye, {}), b = F.deck(...o.at, {}); return { eye: [a.x, a.y, a.z], at: [b.x, b.y, b.z], fov: o.fov || 50, t: .05 }; } return { t: .05 }; };
const village = o => W => { ride(900)(W); const R = W.ride, F = W.raft; R.st.pics = [0, 1, 2, 3, 4]; if (o.done) R.st.done = 1; F.to(924, 8); R.lampN = 1; R.ashore(); R.lampN = 1; R.glows?.set(1);
  for (let i = 0; i < 30; i++) W.step(1 / 30, true); return o.f(W, R); };
// back in the first chapter, should another picture have left us on the river
const ashore = W => { if (W.down.on) { W.ride.at = 'home'; W.down.leave(); if (W.mover !== W.feet) W.board(W.feet, true); } W.painter.visible = W.me.visible = true; };
export default {
  ride_start: ride(58, 0), ride_arch: ride(138, 0, { secs: .6 }), ride_deck: ride(100, 0, { fix: 1, eye: [-1.6, -4.6, 2.6], at: [.3, .8, .8], fov: 52, pals: ['sloth', 'capy', 'heron'] }), ride_faces: ride(236, 0),
    ride_head: ride(276, 2.5), ride_gate: ride(384, 1), ride_drop: ride(424, -.6, { secs: .9 }), ride_white: ride(470, 1, { secs: 1.2 }), ride_nose: ride(500, -.6, { secs: 1.0, eye: [-2.6, 6.2, 2.4], at: [0, 0, .5] }),
    ride_city: ride(640, 0), ride_temple: ride(690, -2, { turn: .8 }), ride_mouth: ride(866, 0), ride_lamps: ride(902, 2, { turn: -.25, then: (W, R) => { R.lampN = 1; R.glows?.set(1); } }),
  pool: W => { ashore(W); W.input.chip ||= () => ''; W.input.rumble ||= () => {}; W.awake = true; const R = W.ride; R.st.met = 1; R.st.have = ['rope', 'barrels', 'bamboo']; R.landing();
    for (let i = 0; i < 10; i++) W.step(1 / 30, true); return { play: [-66.9, -6.1, 3.9, 1.1], eye: [-62.5, 9.6, 3.2], at: [-77, 3.5, -22], fov: 62, t: .1 }; },
  underfall: W => { ashore(W); W.input.chip ||= () => ''; W.input.rumble ||= () => {}; W.input.trigger ||= () => {}; W.awake = true; const R = W.ride; R.st.met = 1; R.st.have = ['rope', 'barrels', 'bamboo']; R.landing();
    R.push(); for (let i = 0; i < 30 * 5.4; i++) W.step(1 / 30, true); return { t: .05 }; },
  ride_village: village({ f: (W, R) => { const V = R.W.ride; void V; return { t: .05 }; } }), ride_line: village({ f: W => { W.ride.look; return { t: .05, ...lineView() }; } }),
  r_cave: cam(38, 0, 2.6, 80, 0, 2.6, 60), r_tunnel: cam(92, 1, 2.8, 154, 0, 4, 58), r_arch: cam(122, -1, 2.6, 156, 0, 5, 58), r_slot: cam(204, 0, 3, 250, 0, 8, 60), r_faces: cam(232, 0, 2.8, 262, -1, 7, 64),
    r_head: cam(272, -5, 3, 300, 0, 3.6, 58), r_lips: cam(326, 3, 3, 348, -5, 8, 62), r_gate: cam(372, 0, 3, 398, 0, 5, 60),
  r_white: cam(418, 0, 4, 450, 0, -1, 62), r_drop: cam(466, 1, 4, 490, 0, -2, 60), r_needle: cam(492, 2, 4, 522, -6, 6, 62), r_lake: cam(598, 0, 3, 660, 0, 4, 58), r_city: cam(630, 3, 3.2, 716, -24, 5, 56),
    r_roofs: cam(676, 2, 5, 716, -30, 2, 62), r_dome: cam(712, -4, 3, 744, 26, 8, 58), r_man: cam(828, 0, 3, 880, 0, 3, 58), r_mouth: cam(884, 0, 3.4, 960, 8, 3, 56), r_vil: cam(908, -6, 4.4, 928, 22, 3, 58),
    r_over: cam(916, 0, 40, 930, 40, 0, 60)
};
