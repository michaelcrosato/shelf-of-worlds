// The night groove. It writes itself two beats at a time, and how much of it you hear is how well you are moving: a pad and a bell when you
// stand still, then bass, a hat, a plucked line, drums, and a horn on top when the chain runs hot.
const { max, min, random, floor } = Math, SC = [0, 2, 3, 5, 7, 9, 10], ROOT = 50; // D, with a bright sixth
const N = (d, o = 0) => ROOT + 12 * (o + floor(d / 7)) + SC[((d % 7) + 7) % 7];
const CH = [[0, 2, 4, 6], [3, 5, 7, 9], [5, 7, 9, 11], [4, 6, 8, 10]], BASS = [[[0, 0], [.75, 0], [1.5, 4]], [[0, 0], [1, 7], [1.75, 4]]], RIFF = [[0, 4, 6, 7], [7, 6, 4, 2], [4, 6, 9, 7], [2, 4, 7, 6]];
export const groove = level => {
  let last = 7; return { bpm: 104, beats: 2, swing: .10, make(bar) {
    const k = max(0, min(1, level())), c = CH[floor(bar / 4) % 4], b2 = bar % 2, P = []; if (b2 === 0) P.push({ voice: 'pad', k: .40 + .12 * k, notes: [[0, c.slice(0, 3).map(d => N(d, 1)), 4.1]] }); if (k < .30 && random() < .55) P.push({ voice: 'bell', k: .13, notes: [[floor(random() * 4) / 2, N(c[floor(random() * 4)], 2), 1.5]] });
    if (k > .10) P.push({ voice: 'bass', k: .15 + .13 * min(1, k * 1.6), notes: BASS[b2].map(([b, d]) => [b, N(c[0] + d, -1), .55]) }); if (k > .18) P.push({ voice: 'hat', k: .10 + .10 * k, notes: k > .5 ? [[0, 60, .1], [.5, 60, .1], [1, 60, .1], [1.5, 60, .1], [1.75, 60, .1]] : [[.5, 60, .1], [1.5, 60, .1]] });
    if (k > .28) { const r = RIFF[(floor(bar / 2) + b2) % 4], a = []; r.forEach((d, i) => { if (random() < .55 + .45 * k) a.push([i * .5, N(c[0] + d, 1), .45]); }); P.push({ voice: 'pluck', k: .15 + .10 * k, notes: a }); }
      if (k > .42) P.push({ voice: 'kick', k: .34 + .16 * k, notes: b2 ? [[0, 40, .2], [.75, 40, .2]] : [[0, 40, .2], [1.5, 40, .2]] }, { voice: 'snare', k: .11 + .10 * k, notes: [[1, 50, .1]] });
    if (k > .60 && bar % 4 < 3) { const a = []; let b = random() < .5 ? 0 : .5; while (b < 1.9) { last = max(4, min(13, last + floor(random() * 5) - 2)); const l = random() < .4 ? 1 : .5; a.push([b, N(last, 1), l * .9]); b += l; } P.push({ voice: 'brass', k: .13 + .09 * k, notes: a }); } if (k > .80) P.push({ voice: 'glass', k: .12, notes: [[0, [N(c[2], 2), N(c[3], 2)], 1.6]] });
    return P; } };
};
// one horn alone, for the player on the west roof: slow turns round the same notes, with room to breathe
export const HORN = at => { let l = 7; return { bpm: 72, beats: 4, swing: .14, at, near: 11, make(bar) { const a = []; if (bar % 4 === 3) return [{ voice: 'pad', k: .16, notes: [[0, [N(0, 1), N(2, 1), N(4, 1)], 4]] }]; let b = random() < .4 ? .5 : 0;
    while (b < 3.4) { const q = [.5, .5, 1, 1.5, 2][floor(random() * 5)]; l = max(2, min(12, l + [-2, -1, -1, 1, 1, 2, 3][floor(random() * 7)])); a.push([b, N(l, 1), q * .92]); b += q + (random() < .2 ? .5 : 0); } return [{ voice: 'sax', k: .60, notes: a }, { voice: 'pad', k: .14, notes: [[0, CH[bar % 4].slice(0, 3).map(d => N(d, 1)), 4]] }]; } }; };
// what the party dances to
export const PARTY = at => ({ bpm: 118, beats: 4, swing: .06, at, near: 10, make(bar) { const c = CH[floor(bar / 2) % 4];
  return [{ voice: 'kick', k: .5, notes: [0, 1, 2, 3].map(b => [b, 40, .2]) }, { voice: 'hat', k: .2, notes: [.5, 1.5, 2.5, 3.5].map(b => [b, 60, .1]) }, { voice: 'snare', k: .2, notes: [[1, 50, .1], [3, 50, .1]] }, { voice: 'bass', k: .34, notes: [0, .75, 1.5, 2.5, 3.25].map((b, i) => [b, N(c[0] + [0,
      0, 4, 0, 6][i], -1), .4]) }, { voice: 'brass', k: .13, notes: [[.5, [N(c[0], 1), N(c[1], 1)], .3], [2, [N(c[1], 1), N(c[2], 1)], .3], [2.75, [N(c[1], 1), N(c[2], 1)], .3]] }]; } });
// the music box in the third parcel's paper: eight bars that go round
export const BOX = { bpm: 84, beats: 4, swing: 0, make(bar) { const L = [[7, 9, 11, 9], [8, 7, 6, 4], [5, 7, 9, 7], [6, 4, 3, 1]][floor(bar / 1) % 4], a = []; L.forEach((d, i) => { a.push([i, N(d, 1), 1], [i + .5, N(CH[bar % 4][i % 3], 1), .5]); }); return [{ voice: 'musicbox', k: .55, notes: a }]; } };
