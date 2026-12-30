// This world's page in the passport: its stamp, and what has been done here. A small file of its own, so that the world need not load for it.
// Read engine/ui/stamps.js for how a stamp is written, and engine/ui/passport.js for what s can do. The stamp: the engine from in front, plough down, under a moon.
export const stamp = { shape: 'ticket', ink: '#24468f', ring: 'THE NIGHTJAR', art: [
  ['M-66 12L-44-18L-34-6L-22-24', 2.4], ['M66 12L50-10L40 0L26-20', 2.4], ['M44-38A8.500 8.500 0 1 1 43.900-38Z', 'f'], ['M-5-36H5V-23H-5ZM-7-40H7V-35H-7Z', 'f'],
  ['M0-24A22 22 0 1 1-.100-24Z', 'f'], ['M0-17A15 15 0 1 1-.100-17Z', ['k', 2.2]], ['M0-6A4 4 0 1 1-.100-6Z', 'k'], ['M0-30A5.500 5.500 0 1 1-.100-30Z', 'f'],
  ['M-26 18H26V24H-26Z', 'f'], ['M-36 46Q-20 40-14 26H14Q20 40 36 46Z', 'f'], ['M0 27V46', ['k', 2.4]], ['M-15 32Q-8 36-3 45M15 32Q8 36 3 45', ['k', 1.6]], ['M-46 50H46', 3], ['M-54 30l3-3M-50 38l-5-1M54 30l-3-3M50 38l5-1', 2.4] ] };
export const passport = s => ({ done: !!s('dawn'), lines: [{ ...s.story(6), name: 'Whose is whose' }, s.tick('Over the top at first light', !!s('dawn')), s.best('The tea round', (s('tea') || {}).best, v => `${v} of 100`), s.best('The night mail', s('mail'), v => `${v} of 36`), s.run('Late for the driver', 'late', [41, 47, 58]), s.tick('The comet', !!s('comet'))] });
