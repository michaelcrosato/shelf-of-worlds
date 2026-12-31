// The photo at the line. As you cross, one picture is taken from beside the last gate: you, and whoever else is there. It hangs on the screen for a few seconds, and the first one of each course goes into the passport.
import { album } from '../../engine/ui/album.js';
const { min, max, tan, atan, PI, sin, cos, hypot } = Math;
export function photo(cup, run, n) {
  const W = cup.W, R = W.R, C = run.C, G = C.gates.at(-1); W.sound.play('shutter'); W.whiteK = max(W.whiteK || 0, .75); if (W.two || typeof document === 'undefined') return; let pic = null;
    const c = R.camera, p0 = c.position.clone(), q0 = c.quaternion.clone(), f0 = c.fov, w = W.wing, m = W.mover === w ? w : W.me;
  try {
    const src = cup.source?.() || R.renderer.domElement, sw = src.width, sh = src.height, a = min(1.6, max(.8, sw / sh)), cw = min(sw, sh * a), ch = cw / a, s = sin(G.ry), k = cos(G.ry); let x = m.x, y = m.y, z = m.z, t = 1;
      for (const r of cup.crew) { const d = hypot(r.x - m.x, r.y - m.y, r.z - m.z); if (d < 26) { const e = .5 * (1 - d / 30); x += r.x * e; y += r.y * e; z += r.z * e; t += e; } } x /= t; y /= t; z /= t;
    // from the side away from whatever stands there, a little in front and a little above
    const side = cup.W.space.solid(G.x + k * 24, G.y + 4, G.z - s * 24) > cup.W.space.solid(G.x - k * 24, G.y + 4, G.z + s * 24) ? 1 : -1; c.position.set(G.x + k * side * 18 + s * 11, max(G.y, y) + 3.5, G.z - s * side * 18 + k * 11); c.lookAt(x, y + .4, z);
      c.fov = 2 * atan(tan(23 * PI / 180) * sh / ch) * 180 / PI; c.updateProjectionMatrix(); c.updateMatrixWorld(true); W.clouds.white(0); run.gates?.hide(); W.def.see?.(W); R.render(0);
    pic = document.createElement('canvas'); pic.width = 480; pic.height = Math.round(480 / a); pic.getContext('2d').drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, pic.width, pic.height); } catch { pic = null; /* no picture, then */ }
  c.position.copy(p0); c.quaternion.copy(q0); c.fov = f0; c.updateProjectionMatrix(); c.updateMatrixWorld(true); if (!pic) return; const K = cup.K; K.shot ||= {}; if (!K.shot[C.id]) { K.shot[C.id] = 1; try { album.add({ world: W.id, title: C.title, canvas: pic });
    } catch { /* it is only shown then */ } cup.save(); }
  const e = document.createElement('div'), up = innerHeight > innerWidth; e.className = 'cupshot'; e.setAttribute('aria-hidden', 'true');
    e.style.cssText = `position:absolute;pointer-events:none;left:50%;top:calc(env(safe-area-inset-top,0px) + ${up ? 17 : 21}vh);width:${up ? 'min(66vw,300px)' : 'min(34vw,440px)'};padding:8px 8px 6px;background:#fffaf0;box-shadow:0 10px 34px rgba(20,10,40,.45);transform:translateX(-50%) rotate(-2.2deg) scale(.7);opacity:0;transition:transform .45s cubic-bezier(.2,1.4,.4,1),opacity .25s;color:#4a3524;font-weight:700;text-align:center;font-size:clamp(14px,1.8vmin + 6px,22px)`;
    if (pic.style) pic.style.cssText = 'display:block;width:100%'; const t = document.createElement('span'); t.textContent = `${['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'][n]} over the line`; t.style.cssText = 'display:block;padding:5px 0 1px'; e.append(pic, t);
    (W.ui.box?.append ? W.ui.box : document.getElementById('hud'))?.append(e); W.shot?.remove(); W.shot = e;
  W.after(.25, () => { e.style.opacity = 1; e.style.transform = 'translateX(-50%) rotate(-2.2deg) scale(1)'; }); W.after(5.4, () => { e.style.opacity = 0; }); W.after(6, () => { e.remove(); if (W.shot === e) W.shot = null; });
}
