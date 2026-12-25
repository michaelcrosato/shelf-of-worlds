// The light of the place: low gold sun from the east, blue green shade, mist in the gorge. Also moss that settles on every stone, and wet stone by the water.
import { LAYER } from '../../engine/gfx/geo.js';
import { Beams } from '../../engine/gfx/beams.js';
import { SUN } from './plan.js';
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('jungle light: the shader has changed: ' + a.slice(0, 40)); return s.replace(a, b); };
export function look(R) {
  const beams = new Beams(R, { max: 26, dust: 40 });
  return {
    beams, dress(m, o) {
      if (!m.defines.SUN) return; let f = m.fragmentShader; const wet = 'float wk=smoothstep(1.1,.15,vP.y+.35*vn(vP.xz*1.7)); alb*=1.-.55*wk; rough=mix(rough,.22,wk*.8);';
      // o.mossy: how thick it grows on whatever faces up, 0..1. o.hang: green that runs down steep faces in long streaks
      if (o.mossy) f = swap(f, 'metal=clamp(T.a*step(.004,T.a)+vFx.z,0.,1.);', `metal=clamp(T.a*step(.004,T.a)+vFx.z,0.,1.); { float gk=vn(vP.xz*.35+vP.y*.21)*.55+vn(vP.xz*1.9+vP.yy*1.3)*.35+vn(vec2(vP.x+vP.z,vP.y)*6.)*.22; float mk=smoothstep(.42,.70,gk*.70+N.y*.36-${(.40 - .40 * o.mossy).toFixed(3)}+.14*(1.-vCol.a)${o.hang ? `+${o.hang.toFixed(2)}*(1.-abs(N.y))*smoothstep(.46,.74,vn(vec2((vP.x+vP.z)*.22,vP.y*.045))*.66+vn(vec2((vP.x-vP.z)*1.1+7.,vP.y*.20))*.34)` : ''})*step(vFx.x,.2); if(mk>.01){ vec2 mq=abs(N.y)>.5?vP.xz:vec2(vP.x+vP.z,vP.y); vec4 B=texture(uAlb,vec3(mq*.42,${LAYER.moss}.)); vec3 ma=B.rgb*B.rgb*mix(vec3(.19,.31,.13),vec3(.34,.44,.15),vn(vP.xz*.23+3.))*mix(1.,.66,smoothstep(.55,.15,abs(N.y))); alb=mix(alb,ma,mk); rough=mix(rough,.9,mk); metal*=1.-mk; } ${wet} }`);
      else if (o.terrain) f = swap(f, 'metal=clamp(T.a*step(.004,T.a)+vFx.z,0.,1.);', `metal=0.; alb*=vec3(.27,.275,.225)*sp.x+vec3(.29,.41,.19)*sp.y+vec3(.52,.54,.50)*sp.z+vec3(.50,.47,.40)*sp.w; { ${wet} }`);
      m.fragmentShader = f; beams.dress(m);
    },
    sky: { zen: [.15, .47, .70], hor: [.88, .88, .76], gnd: [.10, .17, .15], glow: [.90, .56, .25], disk: [80, 62, 36], sun: SUN, k: [3.8, 5, 5, 9], ambient: .84, clouds: { cover: .42, tall: 1.1, thick: .8, lit: [2.9, 2.35, 1.7], dark: [.86, .84, .86], seed: 4.7, drift: .0003 } },
    sunCol: [4.9, 3.25, 1.70], fill: [.016, .042, .046], wind: [.75, .5, .30, 0], shadow: { near: 26, far: 168, actors: 22, up: 90, at: [0, 6, 0] }, far: 1100, clear: 0x9fb8a8,
    haze: { density: [.0042, .0190, .080, .0], color: [.125, .200, .215], sun: [.88, .57, .27, .60], reach: 150, sky: .42, noise: .55 },
    env: { size: 128 }, grade: { exposure: .62, contrast: .50, saturation: 1.10, bloomMix: .10, bloomAdd: .05, knee: 1.0, vignette: .55, grain: .012, fringe: .002, lo: [-.006, .004, .010], hi: [.022, .010, -.010] }, ao: .85
  };
}
