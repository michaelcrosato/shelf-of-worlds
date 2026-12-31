// Lamp light in a 3D grid, handed to the shaders. How it is worked out: lightmath.js.
import * as THREE from 'three';
export { makeLighting } from './lightmath.js';
// hand the grid to the shaders. Returns set(f): f from 0 to 1 brings in the finale lights
export function useLighting(R, li) {
  const [nx, ny, nz] = li.N, n = nx * ny * nz, U = R.U, vol = []; for (let c = 0; c < 4; c++) { const t = R.own(new THREE.Data3DTexture(new Uint16Array(n * 4), nx, ny, nz)); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; vol.push(t); }
  U.uVolR.value = vol[0]; U.uVolG.value = vol[1]; U.uVolB.value = vol[2]; U.uVolC.value = vol[3]; U.uVolOrg.value.set(li.org[0] - li.cell / 2, li.org[1] - li.cell / 2, li.org[2] - li.cell / 2); U.uVolInv.value.set(1 / (nx * li.cell), 1 / (ny * li.cell), 1 / (nz * li.cell));
  // set.dim: how strong all of it is, for lamps that are out by day (skies.js)
  const set = f => { U.uFin.value = f; const { base, fin } = li, q = set.dim, H = THREE.DataUtils.toHalfFloat, a = vol.map(t => t.image.data), hf = li.hasFin; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const o = i * 12 + c * 4; for (let e = 0; e < 4; e++) { const v = (base[o + e] + (hf ? f * fin[o + e] : 0)) * q; a[c][i * 4 + e] = H(v); if (!e) a[3][i * 4 + c] = H(v); } } for (const t of vol) t.needsUpdate = true; }; set.dim = 1; set(0); return set;
}
