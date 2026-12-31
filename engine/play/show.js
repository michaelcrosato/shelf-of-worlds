// A look at what has just happened: the camera leaves you for a moment, holds, and comes back to where it was. Whoever moves or looks about ends it at once, so nobody is held up.
//   show(W, { eye: [x, y, z], at: [x, y, z], fov: 50, s: 4 })   s: seconds it holds. cut: there at once, where the way there would lead through things. drift: metres the eye goes to the side meanwhile
import * as THREE from 'three';
import { Follow } from './camera.js';
const { min, max, hypot, abs, sin, cos, atan2 } = Math, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ease = t => t * t * (3 - 2 * t);
export function show(W, o) {
  const cam = W.cam; if (cam.mind) return false; let t = 0, k = o.cut ? 1 : 0, out = false; const s = o.s ?? 4, fov = o.fov ?? 50, turn = atan2(o.at[0] - o.eye[0], o.at[2] - o.eye[2]);
  const mind = (c, dt) => {
    dt = max(0, dt || 0); t += dt; const I = W.input; if (t > .5 && (hypot(I.move.x, I.move.y) > .3 || abs(I.look.x) + abs(I.look.y) > .004 || I.pressed('jump')) || t > s + 1.2 || !W.live) out = true; k = Follow.calm ? out ? 0 : 1 : out ? k - dt / .7 : min(1, k + dt / 1.1); /* less movement: a cut in place of a flight */ if (k <= 0) { if (cam.mind === mind) cam.mind = null; return; }
    W.ping = 0; const e = ease(k), d = (o.drift ?? .5) * (t / (s + 2) - .5); A.set(o.eye[0] - cos(turn) * d, o.eye[1], o.eye[2] + sin(turn) * d); B.set(...o.at); Q.setFromRotationMatrix(M.lookAt(A, B, UP)); c.position.lerp(A, e); c.quaternion.slerp(Q, e); c.fov += (fov + (c.aspect < 1 ? 12 : 0) - c.fov) * e;
  }; cam.mind = mind; return true;
}
// The story is done: a while later, when nobody is speaking, one line says what else there is and where it is written down
export function onward(W, words, s = 14) { let t = 0; W.each(dt => { t += dt; if (t < s || W.ui.sayT > 0 || W.mover !== W.feet || W.cam.mind) return !W.live; const I = W.input; W.ui.say(`<b>There is more to do here.</b> ${words} ${I.device === 'touch' ? 'The menu in the corner' : I.chip('pause')} has the list.`, 8); return true; }); }
