// The form of a dog as plain numbers, so that a second thread can carve it (beside.js). dogs.js dresses it and makes it move.
import '../fast.js';
import { smin, ball, limb } from '../gfx/sculpt.js';
const { sin, min, max, abs } = Math;
// name, parent, resting place, facing +z
export const N = [['root', -1, 0, .40, -.04], ['hips', 0, 0, .41, -.20], ['chest', 0, 0, .41, .06], ['neck', 2, 0, .465, .205], ['head', 3, 0, .625, .315], ['earL', 4, .046, .716, .325], ['earR', 4, -.046, .716, .325], ['fL', 2, .066, .385, .165], ['fL2', 7, .070, .255, .135], ['fL3', 8, .070, .115, .160], ['fR', 2, -.066, .385, .165], ['fR2', 10, -.070, .255, .135], ['fR3', 11, -.070, .115, .160], ['hL', 1, .064, .390, -.215], ['hL2', 13, .076, .265, -.150], ['hL3', 14, .072, .145, -.265], ['hR', 1, -.064, .390, -.215], ['hR2', 16, -.076, .265, -.150], ['hR3', 17, -.072, .145, -.265], ['tail', 1, 0, .452, -.300], ['tail2', 19, 0, .555, -.415]], NB = N.length, B = Object.fromEntries(N.map((b, i) => [b[0], i])), at = i => [N[i][2], N[i][3], N[i][4]];
export const paw = { fL3: [.070, .022, .190], fR3: [-.070, .022, .190], hL3: [.072, .022, -.232], hR3: [-.072, .022, -.232] };
export function dogField(x, y, z) {
  const X = abs(x), leg = (P, r) => { let d = limb(X, y, z, P[0], P[1], r[0], r[1]); d = smin(d, limb(X, y, z, P[1], P[2], r[1], r[2]), .02); d = smin(d, limb(X, y, z, P[2], P[3], r[2], r[2] * 1.02), .015); return smin(d, ball(X, y, z, [P[3][0], .021, P[3][2] + .012], [.034, .023, .044]), .018); }, q = n => at(B[n]);
  let d = ball(x, y, z, [0, .395, .125], [.108, .128, .135]); d = smin(d, ball(x, y, z, [0, .400, -.02], [.104, .114, .150]), .06); d = smin(d, ball(x, y, z, [0, .422, -.205], [.096, .100, .115]), .07); d = smin(d, limb(x, y, z, [0, .445, .175], [0, .620, .310], .090, .066), .05);
  let h = ball(x, y, z, [0, .688, .340], [.076, .070, .078]); h = smin(h, limb(x, y, z, [0, .664, .392], [0, .652, .470], .045, .037), .030); h = smin(h, ball(X, y, z, [.042, .656, .388], [.034, .032, .040]), .02); h = smin(h, ball(X, y, z, [.031, .722, .392], [.024, .014, .020]), .014); d = smin(d, h, .045);
  d = smin(d, leg([q('fL'), q('fL2'), q('fL3'), paw.fL3], [.052, .034, .026]), .035); d = smin(d, leg([q('hL'), q('hL2'), q('hL3'), paw.hL3], [.072, .043, .025]), .035); d = smin(d, ball(X, y, z, [.052, .375, -.205], [.044, .085, .075]), .03);
  const ear = max(ball(X, y, z, [.082, .672, .328], [.032, .078, .052]), -(X - .050)); d = smin(d, ear, .010); let t = limb(x, y, z, [0, .452, -.285], [0, .505, -.375], .028, .034); t = smin(t, limb(x, y, z, [0, .505, -.375], [0, .600, -.430], .034, .044), .02); t = smin(t, limb(x, y, z, [0, .600, -.430], [0, .715, -.415], .044, .012), .02); d = smin(d, t, .025);
  return d + .0026 * sin(z * 95 + y * 60) * sin(y * 120 + x * 70) * min(1, y * 3); // a little fur
}
// from, to, and how fine near and far
export const DOG = { lo: [-.14, -.02, -.50], hi: [.14, .79, .56], fine: [.0188, .034] };
