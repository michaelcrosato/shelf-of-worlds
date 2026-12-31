// What each sunlit room needs worked out once: its own shadows from what stands still, how much sky each place sees, and a small picture of itself for what shines.
import { THREE } from './kit.js';
import { bakeSkyVis } from '../../engine/gfx/skyvis.js';
// shadows of a whole room. at: its middle, far: how far they reach from there
export function shadeRoom(W, K, at, far, n = 1024, up = 30) {
  const R = W.R, s = R.sh, r = K.r, U = R.U; if (!s) return; W.T.casters(r); const old = s.rt[1], M = U.uShM1.value.clone(), q = U.uSh1.value, sun = U.uSunDir.value.clone(), k = Math.min(n, R.quality.shadow[1]); if (r.shadow) { R.owned.delete(r.shadow.rt); r.shadow.rt.depthTexture.dispose(); r.shadow.rt.dispose(); }
  const rt = s.mk(k); s.rt[1] = rt; const was = s.up; s.up = up; U.uSunDir.value.set(...r.u.uSunDir); R.drawShadow(1, new THREE.Vector3(K.x + at[0], at[1], K.z + at[2]), far); r.shadow = { rt, tex: rt.depthTexture, m: U.uShM1.value.clone() }; s.up = was; s.rt[1] = old; U.uShM1.value.copy(M); U.uSh1.value = q; U.uSunDir.value.copy(sun); W.T.worn = null;
}
// the open sky over a room, and the light its ground throws back. land: its height
export function* airRoom(W, K, height, o = {}) {
  const R = W.R, T = W.T, U = R.U, b = K.p.box, r = K.r, m = 5, map = { org: [K.x + b[0] - m, K.z + b[1] - m], size: [b[2] - b[0] + 2 * m, b[3] - b[1] + 2 * m], height: (x, z) => height(x - K.x, z - K.z), hres: 128, res: 256, cell: 1.1 }; r.map = map; T.worn = null; T.wear(r, false); const w = { root: K.group, map }; R.setMap(w); r.ground = map.ground; if (o.vis === false) { T.worn = null; return; }
  const hid = []; for (const q of R.scene.children) if (q !== R.root && q.visible && q !== R.fx && q !== R.dome) { q.visible = false; hid.push(q); } T.show(r); T.casters(r); T.worn = null; T.wear(r, false); yield* bakeSkyVis(R, w); r.vis = U.uVis.value; r.bounce = U.uBounce.value; for (const q of hid) q.visible = true; T.worn = null;
}
// what shines shows this. box: the walls it stands within
export function mirrorRoom(W, K, at, o = {}) {
  const R = W.R, T = W.T, r = K.r, b = K.p.box, U = R.U; T.worn = null; r.env = null; T.wear(r, false); T.show(r); const E = { size: o.size || 64 }; const old = R.env; const t = R.captureEnv([K.x + at[0], at[1], K.z + at[2]], E); R.env = old; r.env = { tex: t, at: [K.x + at[0], at[1], K.z + at[2]], box: o.open ? null : [[K.x + b[0], -.02, K.z + b[1]], [K.x + b[2], K.p.top, K.z + b[3]]] }; U.uBoxA.value.set(0, 0, 0, 0); T.worn = null;
}
