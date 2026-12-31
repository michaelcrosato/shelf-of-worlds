// Every way from one room to another.
import { gateAt, leaf, PI, sin, cos } from './kit.js';
import { LOOKS, HATCH, FRONT } from './hall.js';
import { TWIN, DIAL } from './rooms1.js';
import { PICS } from './rooms2.js';
import { DOLL, BIGWIN, WELL, OUT } from './rooms3.js';
export const mid = (WELL + OUT) / 2;
export function house(W) {
  const D = W.doors, K = W.K, mat = W.mat({ light: 'both' }), w = 1.05, h = 2.2, door = (id, a, b, o = {}) => D.door({ id, w, h, leaf: leaf(o.w ?? w, o.h ?? h, LOOKS[id] || o.look), mat, a, b, ...o }), M = K.meadow, c = K.hall.cup, g = M.gate, G = W.G = {};
  door('gallery', gateAt(K.hall, 'w', 4.3), gateAt(K.gallery, 'e', 3.2)); door('twins', gateAt(K.hall, 'w', .95), gateAt(K.twins, 'e', 2.6)); door('glass', gateAt(K.hall, 'w', -2.6), gateAt(K.glass, 'e', 3.4)); door('upside', gateAt(K.hall, 'e', 4.3), gateAt(K.upside, 'w', 0)); door('meadow', { room: 'hall', x: c.x + .1, y: 0, z: c.z, ry: -PI / 2 }, { room: 'meadow', x: M.x + g.x, y: 0, z: M.z + g.z + .1, ry: PI }, { w: c.w, h: c.h });
  G.near = door('corridor', gateAt(K.hall, 'n', -.8), { room: 'corridor', x: K.corridor.x, y: 0, z: 0, ry: PI }); G.far = door('library', { room: 'corridor', x: K.corridor.x, y: 0, z: -9, ry: 0 }, gateAt(K.library, 's', 0), { look: { c: [.10, .16, .26], style: 'glass' } });
  // arches and other openings without a leaf
  G.arch = D.hole({ id: 'stairs', w: 1.1, h: 2.15, walk: true, a: gateAt(K.hall, 'n', 3.8, 3.0), b: gateAt(K.stairs, 's', mid, 0) }); G.up = D.hole({ id: 'landing', w: 1.1, h: 1.8, walk: true, a: gateAt(K.stairs, 'w', -mid, 1.8), b: gateAt(K.landing, 's', -2.4) });
  const P = PICS, a1 = G.sea = D.hole({ id: 'sea', w: P.sea.w, h: P.sea.h, walk: true, a: gateAt(K.gallery, 'n', P.sea.u, P.sea.y), b: { room: 'sea', x: K.sea.x, y: .33, z: K.sea.z + 5.1, ry: PI } }), a2 = G.snow = D.hole({ id: 'snow', w: P.snow.w, h: P.snow.h, walk: true, a: gateAt(K.gallery, 'w', P.snow.u, P.snow.y), b: { room: 'snow', x: K.snow.x, y: .04, z: K.snow.z + 4.1, ry: PI } }); a1.paint = a2.paint = 1;
  G.twin = D.hole({ id: 'twin', w: TWIN.big.w, h: TWIN.big.h, walk: true, a: gateAt(K.twins, 'w', TWIN.big.u), b: gateAt(K.twins, 'e', TWIN.small.u, 0, TWIN.k, .02) }); const k = M.kennel; G.kennel = D.hole({ id: 'kennel', w: HATCH.w, h: HATCH.h, a: { room: 'meadow', x: M.x + k.x - sin(k.ry) * .05, y: k.y + .01, z: M.z + k.z - cos(k.ry) * .05, ry: k.ry }, b: gateAt(K.hall, 'n', HATCH.x, HATCH.y) });
  const L = K.library, q = DIAL; G.dial = D.hole({ id: 'dial', w: q.w, h: q.h, walk: true, a: { room: 'library', x: L.x + q.low.x - .24, y: 0, z: L.z + q.low.z, ry: -PI / 2 }, b: { room: 'library', x: L.x + q.ways[0].x, y: q.ways[0].y, z: L.z + q.ways[0].z, ry: q.ways[0].ry } });
  G.doll = D.hole({ id: 'doll', w: BIGWIN.w, h: BIGWIN.h, a: { room: 'landing', x: K.landing.x + DOLL.x - .008, y: DOLL.y, z: K.landing.z + DOLL.z, ry: PI / 2, s: DOLL.s }, b: gateAt(K.landing, 'e', BIGWIN.u, BIGWIN.y) });
  G.front = door('front', gateAt(K.hall, 's', FRONT.x), { room: 'garden', x: K.garden.x, y: .08, z: K.garden.z - 4.1, ry: 0 }, { w: FRONT.w, h: FRONT.h, look: { c: [.05, .20, .19], style: 'six' }, can: () => !!W.front }); G.front.A.shut = G.front.B.shut = true;
}
