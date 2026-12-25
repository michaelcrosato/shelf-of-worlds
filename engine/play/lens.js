// Looking through a camera: a mover that puts the lens where your head is, lets another mover do the moving (slowly), zooms while a button is held,
// and takes a picture when asked. What counts as a good picture is up to the world.
//
//   const lens = new Lens(W, W.swim, { see: W => best thing in the frame or null, shot: (W, best, pic) => {}, done: W => W.board(W.swim, true) });
//   W.board(lens)            // see() answers { text, stars, ... } and is shown over the frame as it is
//
// grab(R, w, h, cap): the picture on the screen now as a small jpeg address, no longer than cap letters, or '' where the browser says no.
const { max, min, exp } = Math;
export function grab(R, w = 216, h = 144, cap = 9000) {
  try { R.render(0); const s = R.renderer.domElement, c = document.createElement('canvas'), P = R.pair, B = P ? P.box[P.eyes[1].camera === R.camera ? 1 : 0] : null, sw = B ? B[2] : s.width, sh = B ? B[3] : s.height, k = min(sw / w, sh / h) * .92, x0 = B ? B[0] : 0, y0 = B ? s.height - B[1] - B[3] : 0; /* with two playing, only their half */ if (c.constructor !== s.constructor) return ''; /* a stand in for a screen */ c.width = w; c.height = h; c.getContext('2d').drawImage(s, x0 + (sw - w * k) / 2, y0 + (sh - h * k) / 2, w * k, h * k, 0, 0, w, h); for (let q = .74; q > .12; q -= .1) { const d = c.toDataURL('image/jpeg', q); if (d.length <= cap && /^data:image\/jpeg/.test(d)) return d; } } catch { /* no picture then, the log still keeps the name */ } return '';
}
export class Lens {
  scheme = 'lens'; hides = true; camera = { dist: .04, up: .12, side: 0, lazy: 0, rest: 0, low: -1.35, high: 1.35, wide: 0, free: true, fov: 50, stiff: 14 };
  constructor(W, by, o) { this.W = W; this.by = by; this.o = { slow: 1.25, near: 22, ...o }; this.on = false; this.f = 0; }
  enter() { const W = this.W; this.by.enter?.(); this.on = true; this.zoomWas = W.cam.zoom; W.cam.zoom = 1; this.k = 0; this.best = null; this.cool = .35; this.f = 0; W.ui.lens({ text: '', stars: 0 }); }
  leave() { const W = this.W; this.on = false; W.cam.zoom = this.zoomWas || 1; W.ui.lens(null); this.by.leave?.(); }
  update(dt, I, cam) {
    const W = this.W, b = this.by, o = b.o, a = o.slow, z = o.fast; o.slow = o.fast = this.o.slow; let F; try { F = b.update(dt, I, cam); } finally { o.slow = a; o.fast = z; }
    // the closer you look, the finer the aim
    this.k += ((I.held('near') ? 1 : 0) - this.k) * (1 - exp(-dt * 7)); cam.fov = this.camera.fov + (this.o.near - this.camera.fov) * this.k; const s = cam.fov / 62; I.look.x *= s; I.look.y *= s; cam.zoom = 1;
    if (this.f++ % 5 === 0) { this.best = this.o.see(W); W.ui.lens(this.best || { text: '', stars: 0 }); } this.cool = max(0, this.cool - dt);
    if (I.pressed('photo') && this.cool <= 0) { I.eat('photo'); this.cool = .9; this.best = this.o.see(W); W.sound.play('shutter'); I.rumble(.15, .7, 60); const pic = this.best ? grab(W.R) : ''; W.ui.flash(); this.o.shot(W, this.best, pic); }
    else if (I.pressed('use')) { I.eat('use'); this.o.done(W); } return { ...F, speed: 0, fast: 0 };
  }
}
