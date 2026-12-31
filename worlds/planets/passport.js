// This world's page in the passport: its stamp, and what has been done here. A small file of its own, so that the world need not load for it.
// Read engine/ui/stamps.js for how a stamp is written, and engine/ui/passport.js for what s can do
export const stamp = { shape: 'round', ink: '#4a4fa8', ring: 'SMALL PLANETS', art: [
  ['M-31 16A31 31 0 1 0 31 16A31 31 0 1 0-31 16Z', 'f'], ['M0-12C7 0-11 9-2 22C4 31 14 30 20 38', ['k', 4]],
  ['M-10-10V-27H10V-10Z', 'f'], ['M-16-25L0-41L16-25Z', 'f'], ['M-3.500-14V-20Q0-24 3.500-20V-14Z', 'k'], ['M24-4L37-15', 4.4], ['M31-20a7 7 0 1 0 14 0a7 7 0 1 0-14 0ZM38-13a6 6 0 1 0 12 0a6 6 0 1 0-12 0ZM38-26a6 6 0 1 0 12 0a6 6 0 1 0-12 0Z', 'f'],
  ['M-27 2L-41-7', 2.6], ['M-51-13a5 5 0 1 0 10 0a5 5 0 1 0-10 0Z', 'f'], ['M-46-22v-4M-46 0v-4M-55-13h-4M-39.500-19.500l2.500-2.500M-52.500-19.500l-2.500-2.500M-52.500-6.500l-2.500 2.500', 2],
  ['M-54 30C-36 56 34 58 54 28', 2.2], ['M-42 43a6 6 0 1 0 12 0a6 6 0 1 0-12 0Z', 'f'], ['M-26-36v7M-29.500-32.500h7M27-42v6M24-39h6', 2]
] };
export const passport = s => { const q = s.story(8), seeds = Object.keys(s('seeds') || {}).length, vines = (s('vines') || []).length, laps = Object.keys(s('laps') || {}).length, lit = !!s('lit'); return { done: q.got === 8 && lit, lines: [{ ...q, name: 'Lights won from the neighbours' }, s.tick('The dark one is lit', lit), s.run('Round the houses', 'houses', [26, 30, 38]), s.part('Seeds found', seeds, 8), s.best('Plants between the worlds', vines, v => String(v)), s.best('Worlds walked right round', laps, v => String(v))] }; };
