// This world's page in the passport: its stamp, and what has been done here. A small file of its own, so that the world need not load for it.
// Read engine/ui/stamps.js for how a stamp is written, and engine/ui/passport.js for what s can do
export const stamp = { shape: 'arch', ink: '#0f7468', ring: 'SKATE YARD', art: [
  // the low sun, and the board in front of it
  ['M-27-16a27 27 0 0 1 54 0Z', 'f'], ['M-40-16H-33M33-16H40M-34-36L-28-32M34-36L28-32M-19-51L-16-45M19-51L16-45M0-57V-50', 3],
  ['M-58-9Q-57-14-51-12L-39-5H39L51-12Q57-14 58-9L43 4H-43Z', 'f'], ['M-31 4H-19L-21 9H-29ZM19 4H31L29 9H21Z', 'f'], ['M-25 7a8.500 8.500 0 1 0 .1 0ZM25 7a8.500 8.500 0 1 0 .1 0Z', 'f'], ['M-25 12.500a3 3 0 1 0 .1 0ZM25 12.500a3 3 0 1 0 .1 0Z', 'k'], ['M-39-1.500H39', ['k', 1.6]],
  // the water that comes tomorrow
  ['M-58 33Q-48 25-38 33T-18 33T2 33T22 33T42 33T58 31M-50 44Q-40 36-30 44T-10 44T10 44T30 44T50 43', 3.2]
] };
export const passport = s => {
  const q = s.story(8), film = !!s('film'), two = s('two') || {}, n = v => Object.keys(v || {}).length;
  return { done: q.got === 8 && film, lines: [{ ...q, name: 'Eight last scenes' }, s.tick('The film on the wall', film), s.run('Before the light goes', 'home', [31, 35, 43]), s.best('Two minutes', two.best, v => `${v} points`, two.best >= 2500), s.part('Old bathing signs', (s('signs') || []).length || 0, 10), s.part('A hand for the small ones', n(s('kids')), 3)] };
};
