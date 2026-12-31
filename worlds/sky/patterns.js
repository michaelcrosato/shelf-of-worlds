// The cloth of your wing: the morning stripes everybody starts with, and six patterns to win in the Cloud Cup.
// at(rib, band, s): the colour of one patch. rib 0 (by the keel) to 5 (the tip), band 0 (the front edge) to 5 (the back), s 1 left and -1 right.
const cream = [1.25, 1.12, .92], coral = [1.05, .34, .20], gold = [1.15, .72, .20], teal = [.14, .46, .50], sky = [.38, .60, .90], navy = [.05, .09, .26], leaf = [.40, .60, .22], moss = [.12, .30, .16], ink = [.07, .06, .10], white = [1.35, 1.32, 1.26], grey = [.46, .46, .48], amber = [1.6, .98, .36], plum = [.34, .12, .26], rose = [1.0, .50, .46];
export const PATTERNS = [
  { id: 'morning', name: 'Morning stripes', how: 'The post has always flown in these.' },
  { id: 'leaf', name: 'Root and branch', how: 'Finish the first course.', at: (r, b) => [moss, leaf, cream][(b + r) % 3] },
  { id: 'cloud', name: 'Deep breath', how: 'Finish the second course.', at: (r, b) => { const d = b - (r % 2) * .8; return d < .5 ? navy : d < 1.6 ? [.10, .28, .62] : d < 2.8 ? sky : white; } },
  { id: 'night', name: 'Lantern night', how: 'Finish the third course.', at: (r, b) => b === 0 ? plum : (r * 2 + b) % 5 === 2 ? amber : (r + b) % 2 ? navy : [.085, .13, .36] },
  { id: 'goose', name: 'Grey goose', how: 'Race the goose, and come home first.', at: (r, b) => b === 0 ? [1.2, .52, .10] : r > 3 ? b < 3 ? grey : ink : r === 3 && b > 2 ? grey : (b === 4 && r % 2) ? grey : white },
  { id: 'first', name: 'First over the line', how: 'Win any course of the cup.', at: (r, b) => b === 0 ? gold : (r + b) % 2 ? ink : cream },
  { id: 'dawn', name: 'All of the sky', how: 'Fly all three courses, and stay for supper.', at: (r, b) => { const d = Math.hypot(r * .92, b * .8 + .3); return d < 1.3 ? gold : d < 2.4 ? coral : d < 3.5 ? rose : d < 4.7 ? cream : d < 5.6 ? sky : [.12, .30, .66]; } }
];
export const pattern = id => PATTERNS.find(p => p.id === id) || PATTERNS[0];
// the wings of two who race you
export const VESPER = (r, b) => b === 0 ? gold : r === 5 ? gold : r > 2 && b > 3 ? gold : [.12, .05, .15].map(v => v * (1 + .25 * (r % 2)));
export const TWINS = (r, b, s) => s > 0 ? (r % 2 ? cream : [.95, .22, .16]) : (r % 2 ? cream : [.12, .42, .72]);
void teal;
