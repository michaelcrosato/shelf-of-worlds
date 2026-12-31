// The light of the place: low gold sun from the east, blue green shade, mist in the gorge. Also moss that settles on every stone, and wet stone by the water.
import { LAYER } from '../../engine/gfx/geo.js';
import { Beams } from '../../engine/gfx/beams.js';
import { SUN } from './plan.js';
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('jungle light: the shader has changed: ' + a.slice(0, 40)); return s.replace(a, b); };
export const GLOWN = { value: 0 }; // how much the moss shines by itself: only at night
export function look(R) {
  const beams = new Beams(R, { max: 26, dust: 40 });
  return {
    beams, dress(m, o) {
      if (!m.defines.SUN) return; let f = m.fragmentShader; const wet = 'float wk=smoothstep(1.1,.15,vP.y+.35*vn(vP.xz*1.7)); alb*=1.-.55*wk; rough=mix(rough,.22,wk*.8);';
      // (fd: from some way off the stone is calmer and paler and the moss thins out, so that the temple is the one light, quiet shape among all that green)
      // o.mossy: how thick it grows on whatever faces up, 0..1. o.hang: green that runs down steep faces in long streaks
      if (o.mossy) f = swap(f, 'metal=clamp(T.a*step(.004,T.a)+vFx.z,0.,1.);', `metal=clamp(T.a*step(.004,T.a)+vFx.z,0.,1.); { float gk=vn(vP.xz*.35+vP.y*.21)*.55+vn(vP.xz*1.9+vP.yy*1.3)*.35+vn(vec2(vP.x+vP.z,vP.y)*6.)*.22; float mk=smoothstep(.42,.70,gk*.70+N.y*.36-${(.40 - .40 * o.mossy).toFixed(3)}+.14*(1.-vCol.a)${o.hang ? `+${o.hang.toFixed(2)}*(1.-abs(N.y))*smoothstep(.46,.74,vn(vec2((vP.x+vP.z)*.22,vP.y*.045))*.66+vn(vec2((vP.x-vP.z)*1.1+7.,vP.y*.20))*.34)` : ''})*step(vFx.x,.2); float fd=smoothstep(20.,78.,distance(vP,cameraPosition)); mk*=1.-.62*fd; alb=mix(alb,mix(alb,vec3(.40,.335,.235),.60)*1.15,fd*step(vFx.x,.2)); if(N.y>.7&&vP.y>9.6&&vP.y<10.35&&vP.x>-13.4&&vP.x<20.9&&vP.z>-47.4&&vP.z<-20.6){ float hw=vn(vP.xz*.23+3.1)*.66+vn(vP.xz*.85+1.)*.34; mk*=smoothstep(.42,.60,hw); float pu=smoothstep(.375,.315,hw); alb*=mix(1.12,.42,pu); rough=mix(rough,.08,pu); } if(mk>.01){ vec2 mq=abs(N.y)>.5?vP.xz:vec2(vP.x+vP.z,vP.y); vec4 B=texture(uAlb,vec3(mq*.42,${LAYER.moss}.)); vec3 ma=B.rgb*B.rgb*mix(vec3(.19,.31,.13),vec3(.34,.44,.15),vn(vP.xz*.23+3.))*mix(1.,.66,smoothstep(.55,.15,abs(N.y))); alb=mix(alb,ma,mk); rough=mix(rough,.9,mk); metal*=1.-mk; } ${wet} }`);
      else if (o.terrain) f = swap(f, 'metal=clamp(T.a*step(.004,T.a)+vFx.z,0.,1.);', `metal=0.; alb*=vec3(.27,.275,.225)*sp.x+vec3(.29,.41,.19)*sp.y+vec3(.52,.54,.50)*sp.z+vec3(.50,.47,.40)*sp.w; { // steep rock stands in ledges, each with a dark foot; water has run down it in long streaks, and green hangs from the edges
        float cz=sp.z*smoothstep(.86,.60,abs(N.y))*(1.-.58*smoothstep(26.,90.,distance(vP,cameraPosition))); if(cz>.01){ float q=vP.x*.80+vP.z*.90,ly=vP.y*.36+1.5*vn(vP.xz*.075)+.42*vn(vP.xz*.60)+.10*vn(vec2(q*2.7,vP.y*3.)),lf=fract(ly),lg=smoothstep(0.,.09,lf)*(1.-.50*lf); alb*=mix(1.,.50+.92*lg,cz); float ws=smoothstep(.54,.72,vn(vec2(q*.85,vP.y*.045))*.62+vn(vec2(q*3.1+5.,vP.y*.11))*.38)*cz; alb*=1.-.58*ws; rough=mix(rough,.24,ws*.85); alb*=mix(1.,.72+.60*vn(vec2(q*.16+3.,vP.y*.13)),cz); float hg=smoothstep(.62,.86,vn(vec2(q*1.5+9.,vP.y*.14))+.34*smoothstep(.55,1.,lf))*cz; alb*=mix(vec3(1.),vec3(.60,.80,.90),cz*smoothstep(40.,120.,distance(vP,cameraPosition))); alb=mix(alb,mix(vec3(.030,.062,.016),vec3(.075,.115,.026),vn(vP.xz*2.3+vP.yy)),hg*.82); rough=mix(rough,.9,hg*.8); } ${wet} }`);
      // by night moss gives back light in veins and spots, blue green, more in the hollows
      if (o.mossy || o.terrain) { const at = f.lastIndexOf('void main(){'); f = f.slice(0, at) + 'uniform float uMoss; ' + f.slice(at).replace('void main(){', 'void main(){ float mg=0.;'); f = o.mossy ? swap(f, 'if(mk>.01){', 'mg=mk; if(mk>.01){') : swap(f, 'metal=0.; alb*=', 'mg=sp.y*.40; metal=0.; alb*='); f = swap(f, 'outC=vec4(clamp(col*uGain,', `if(uMoss>.01&&mg>.02){ vec3 q=vP*1.7; float a=vn(q.xz*1.3+q.yy*.9),b=vn(q.xz*3.7-q.yx*2.1),ve=1.-abs(2.*vn(q.xz*.8+q.yy*.7+4.)-1.); float s=smoothstep(.80,.99,ve)*.55+smoothstep(.66,.90,b)*smoothstep(.45,.75,a)*1.15; col+=uMoss*mg*s*mix(vec3(.010,.210,.170),vec3(.040,.300,.110),a)*(1.2-.6*clamp(N.y,0.,1.)); }\n  outC=vec4(clamp(col*uGain,`); m.uniforms.uMoss = GLOWN; }
      m.fragmentShader = f; beams.dress(m);
    },
    sky: { zen: [.15, .47, .70], hor: [.88, .88, .76], gnd: [.10, .17, .15], glow: [.90, .56, .25], disk: [80, 62, 36], sun: SUN, k: [3.8, 5, 5, 9], ambient: .84, clouds: { cover: .42, tall: 1.1, thick: .8, lit: [2.9, 2.35, 1.7], dark: [.86, .84, .86], seed: 4.7, drift: .0003 } },
    sunCol: [4.9, 3.25, 1.70], fill: [.016, .042, .046], wind: [.75, .5, .30, 0], shadow: { near: 26, far: 168, actors: 22, up: 90, at: [0, 6, 0] }, far: 1100, clear: 0x9fb8a8,
    haze: { density: [.0042, .0190, .080, .0], color: [.125, .200, .215], sun: [.88, .57, .27, .60], reach: 150, sky: .42, noise: .55 },
    env: { size: 128 }, grade: { exposure: .62, contrast: .50, saturation: 1.10, bloomMix: .10, bloomAdd: .05, knee: 1.0, vignette: .55, grain: .012, fringe: .002, lo: [-.006, .004, .010], hi: [.022, .010, -.010] }, ao: .85
  };
}
