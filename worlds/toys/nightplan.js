// The toy room after bedtime: the five places where the toys want a marble run, what may be used there, and where the letters of a run begin.
import { WINDOW } from './plan.js';
const { PI } = Math, S = WINDOW.sill;
export const LAMP = { x: 14.6, z: 11.4, h: 4.9 }, DOG = { x: 3.4, z: 12.2, r: 5.5 }, BEAR = { x: 2.6, z: -44.3, y: S }, CHAIR = { x: -19, z: 29, w: 8.4, seat: 9 }, CHILD = { x: -29.6, z: -23 }, SOLDIER = [-20.9, 11.9, 1.0], BIRD = [-35.3, 6.95, 36.9], CRATE = [-18.1, -13.6];
export const KEEP = [{ x: DOG.x, z: DOG.z, r: 6.0, y1: 90, why: 'Too close to the dog' }, { x: -29.6, z: -30, r: 6.4, y0: 9, y1: 18.5, why: 'Too close to somebody asleep' }, { x: -29, z: -18, r: 5.6, y0: 9, y1: 16.5, why: 'Too close to somebody asleep' }];
const A = ['straight', 'left', 'right', 'slope', 'steep'], B = [...A, 'roundleft', 'roundright', 'ruler', 'jump'], C = [...B, 'mug', 'bell', 'tunnel'], D = [...C, 'funnel', 'spiralleft', 'spiralright', 'seesaw', 'book'], E = [...D, 'wheel', 'loop', 'spoon', 'fork', 'musicbox'];
export const ALL = E;
// at: where the marble starts, and which way. goal: where it is to arrive. foot: where you stand to begin. gift: the piece that is new there
export const TASKS = [
  { id: 'bed', at: [-21.2, 12.6, -3, PI / 2], goal: { x: .4, y: 2.45, z: -4.8 }, foot: [-17.7, -3.4, PI / 2], kinds: A, title: 'Down from the bed', gift: 'steep', goalName: 'the drum',
    ask: '<b>Tin soldier:</b> "My drum has rolled off in the dark. Send a marble down after it, so that I hear where it is."', done: '<b>Tok.</b> "There it is! I would know that sound anywhere."', text: 'Build a run from the bed down to the drum' },
  { id: 'chair', at: [-20.6, 10.4, 29.6, -PI / 2], goal: { x: -31.2, y: 7.4, z: 36.4 }, foot: [-13.2, 31.2, -PI / 2], kinds: B, title: 'Across the gap', gift: 'jump', goalName: 'the paper nest',
    ask: '<b>Paper bird:</b> "I cannot sleep over here. It is so quiet. Could something roll across, just once?"', done: '<b>Paper bird:</b> "Oh, that is a good sound to..." It has folded its wings.', text: 'Build a run from the chair across to the bird' },
  { id: 'house', at: [26.4, 10.4, -10.3, PI / 2], goal: { x: 30.4, y: 1.5, z: -10.4 }, foot: [23.0, -11.4, PI / 2], kinds: C, title: 'Four bells', gift: 'mug', goalName: 'the hearth',
    rings: [[33.2, 9.0, -9.4, 2.6], [33.0, 8.4, -1.8, 2.6], [31.6, 2.9, -1.4, 2.8], [31.4, 2.4, -9.4, 2.8]],
    ask: '<b>Robot:</b> "Beep. There is a bell in every room of number four. We want the house to say good night to itself."', done: '<b>Four bells, one after the other.</b> The house has said good night.', text: 'Build a run through the house, past every bell' },
  { id: 'dog', at: [-12.4, 9.2, 8, PI / 2], goal: { x: LAMP.x, y: LAMP.h + .55, z: LAMP.z }, foot: [-10.4, 11.4, PI / 2], kinds: D, title: 'Round the dog', gift: 'funnel', goalName: 'the night lamp',
    ask: '<b>The night lamp has stopped turning.</b> A marble in the cup on top would start it again. But somebody is lying in the way.', done: '<b>It turns.</b> All the stars go round, and nobody has woken up.', text: 'Build a run round the dog to the night lamp' },
  { id: 'bear', at: [-36.4, 35.4, 20.5, PI], goal: { x: BEAR.x, y: S + 1.55, z: BEAR.z + 1.9 }, foot: [-26.2, 20.2, PI], kinds: E, title: 'All the way to the bear', gift: 'wheel', goalName: 'the old bear',
    ask: '<b>The old bear by the window</b> has not been played with for years. From the top of the bookcase it is a long way. He is not looking. Yet.', done: '<b>Old bear:</b> "For me?" He holds it in both paws, and does not put it down again.', text: 'Build a run from the bookcase to the old bear' }
];
// where a run of your own can begin. The first letter of its code
export const STARTS = [{ c: 'A', name: 'The top of the bookcase', at: [-36.4, 35.4, 20.5, PI] }, { c: 'B', name: 'The edge of the bed', at: [-21.2, 12.6, -3, PI / 2] }, { c: 'C', name: 'The chair', at: [-20.6, 10.4, 29.6, -PI / 2] }, { c: 'D', name: 'The book of clouds', at: [-12.4, 9.2, 8, PI / 2] }, { c: 'E', name: 'The desk', at: [24.5, 17.2, -27.4, 0] }, { c: 'F', name: 'High over the rug', at: [15, 24, 19, -PI / 2] }];
// what each piece plays: a slow tune of its own, one note to a piece, over and over. [half tones over middle C]
export const NOTES = [67, 71, 74, 79, 78, 74, 76, 72, 69, 72, 76, 81, 79, 76, 74, 71, 67, 69, 71, 74, 72, 69, 66, 69, 67, 71, 74, 83, 81, 79, 78, 74].map(m => 440 * 2 ** ((m - 69) / 12));
