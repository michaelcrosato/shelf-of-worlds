const PI = Math.PI;
export default {
  cover: W => { W.lit = true; W.fin = 1; W.light(1); W.off(-.15, 6.2, PI); return { eye: [.75, 1.35, 11.2], at: [-.45, 2.75, -4], fov: 50, t: 1 }; },
  start: { play: [0, 11.2, PI] },
  stalls: { eye: [1.6, 1.7, 3.6], at: [-3.6, 1.6, -3.2], fov: 56 },
  down: { eye: [0.4, 1.8, 8.5], at: [-0.4, 2.6, -14], fov: 56 },
  tanks: { eye: [0.6, 1.6, -0.6], at: [4.4, 1.2, -0.9], fov: 55 },
  hero: { eye: [1.3, 1.5, 8.9], at: [0, 1.0, 11.2], fov: 42 },
  lit: W => { W.lit = true; W.fin = 1; W.light(1); return { eye: [2.2, 1.7, 4.4], at: [-3.2, 3.4, -5], fov: 60, t: 1 }; }
};
