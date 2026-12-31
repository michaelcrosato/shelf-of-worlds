// The parts of people (parts.js) joined up as one shape for the graphics card.
import * as THREE from 'three';
import { LAYER } from './geo.js';
import { SURF } from './parts.js';
export * from './parts.js';
// several parts as one shape for the graphics card, ready for up to `count` people
export function weld(parts, count) {
  let n = 0, m = 0; for (const s of parts) { n += s.n; m += s.i.length; } const P = new Float32Array(n * 3), A = new Int8Array(n * 4), T = new Float32Array(n * 2), C = new Uint8Array(n * 4), F = new Uint8Array(n * 4), Bn = new Uint8Array(n * 4), W = new Uint8Array(n * 4), K = new Uint8Array(n),
    I = new (n > 65535 ? Uint32Array : Uint16Array)(m), lay = SURF.map(s => LAYER[s] ?? LAYER.fabric ?? 0); let v = 0, q = 0;
  for (const s of parts) { P.set(s.p, v * 3); A.set(s.a, v * 4); T.set(s.t, v * 2); C.set(s.c, v * 4); F.set(s.f, v * 4); Bn.set(s.b, v * 4); W.set(s.w, v * 4); K.set(s.k, v); for (let i = 0; i < s.n; i++) F[(v + i) * 4] = lay[s.f[i * 4]]; for (let i = 0; i < s.i.length; i++) I[q++] = s.i[i] + v; v += s.n; }
  const g = new THREE.InstancedBufferGeometry(), at = (k, a, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm)); at('position', P, 3); at('normal', A, 4, true); at('uv', T, 2); at('aCol', C, 4, true); at('aFx', F, 4, true); at('aBone', Bn, 4, true); at('aWeight', W, 4, true); at('aPart', K, 1); g.setIndex(new THREE.BufferAttribute(I, 1));
  const r = new THREE.InstancedBufferAttribute(new Float32Array(count), 1); r.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRow', r); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g;
}
