// This world's page in the passport: its stamp, and what has been done here. A small file of its own, so that the world need not load for it.
// Read engine/ui/stamps.js for how a stamp is written, and engine/ui/passport.js for what s can do
export const stamp = { shape: 'arch', ink: '#2f6b3c', ring: 'VALLEY OF GIANTS', art: [
  ['M-46 34V8C-46-14-30-26-8-26C6-26 14-22 22-20C30-24 44-22 48-10C51-1 46 6 36 7C30 8 26 6 22 6L20 34H6V16C-4 19-14 19-22 16V34Z', 'f'], ['M-22 34V20M6 34V20', ['k', 2.4]], ['M37-11a2.600 2.600 0 1 0 5.200 0a2.600 2.600 0 1 0-5.200 0Z', 'k'], ['M28-19C22-12 21-4 25 3C30-2 32-10 28-19Z', 'k'], ['M28-14L25.500 0', 1.6],
  ['M-14-26V-40', 4], ['M-14-62C-26-62-30-50-23-43C-18-37-9-37-4-43C3-50-2-62-14-62Z', 'f'], ['M-6-46L5-40M4-40V-31M9-39V-31M3-31H10', 1.6], ['M-40 12V24M-34 14V28M-28 14V22M-12 18V27M-4 18V24', ['k', 2]], ['M-54 36C-30 42 30 42 54 36', 3], ['M40 34V26M37 34L40 30L43 34', 2], ['M38 23a2 2 0 1 0 4 0a2 2 0 1 0-4 0Z', 'f']
] };
export const passport = s => { const q = s.story(7), w = !!s('walked'), h = s('seek') || 0; return { done: q.got === 7 && w, lines: [{ ...q, name: 'Pages of the count' }, s.tick('Walked with them to the high meadow', w), s.run('Down the line', 'line', [23, 26, 32]), s.part('Pebble found, hiding', Math.min(3, h), 3), s.tick('Lifted up by one of them', !!s('lift'))] }; };
