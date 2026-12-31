// Where things meet: the shade that gathers in corners, under tables and between stones, and the light that near things throw on each other (a red seat warms the cloth beside it, a sunlit wall lights
// the pavement). Both come out of one walk round each dot of the picture, at half its size, for High and above. renderer.js runs the two passes and lays the result over the picture (DEEP in makePost).
import { COMMON } from './glsl.js';
// N looks round each dot, closer together near by. rgb: light thrown here, a: how open it is. The pattern repeats every four dots, and the second pass takes the mean over exactly those four by four
export const corners = N => COMMON + /* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D uDepth,uT; uniform mat4 uIP; uniform vec2 uPx; uniform vec3 uF; // uF: how large a metre is a metre away, how far round (m), most of the picture
  vec3 at(vec2 u){ float d=textureLod(uDepth,u,0.).r; vec4 v=uIP*vec4(u*2.-1.,d*2.-1.,1.); return v.xyz/v.w; }
  void main(){ float d=textureLod(uDepth,vUv,0.).r; if(d>=.99999){ o=vec4(0.,0.,0.,1.); return; } vec3 p=at(vUv); vec3 l=at(vUv-vec2(uPx.x,0.)),r=at(vUv+vec2(uPx.x,0.)),t=at(vUv+vec2(0.,uPx.y)),b=at(vUv-vec2(0.,uPx.y));
    vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p; vec3 N=normalize(cross(dx,dy)); float z=-p.z,R=uF.y+.016*z,sc=min(R*uF.x/z,uF.z); R=min(R,sc*z/uF.x*1.15);
    ivec2 g=ivec2(gl_FragCoord.xy)&3; int i0=((g.x^g.y)&1)*8+(g.y&1)*4+(((g.x^g.y)>>1)&1)*2+((g.y>>1)&1); float a0=float(i0)*.3927,j=fract(float(i0)*.618+.31),s=0.; vec3 c=vec3(0.); vec2 as=vec2(1.,uPx.y/uPx.x);
    for(int i=0;i<${N};i++){ float k=(float(i)+j)/${N}.,a=a0+float(i)*2.39996; vec2 u=vUv+vec2(cos(a),sin(a))*as*max(sc*k*(.35+.65*k),uPx.x*1.5); vec3 q=at(u)-p; float ll=dot(q,q),n=dot(q,N)/sqrt(ll+1e-6),f=clamp(1.-ll/(R*R),0.,1.);
      s+=max(0.,n-.07-.004*z)*f; if(f>0.&&n>.02){ vec3 v=min(textureLod(uT,u,0.).rgb,vec3(2.6)); c+=v*n*f; } }
    o=vec4(c*(2.2/${N}.),clamp(1.-s*(2.15/${N}.),0.,1.)); if(!(o.a>=0.)) o=vec4(0.,0.,0.,1.); }`;
export const SOFTEN = /* glsl */`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT,uDepth; uniform vec2 uPx,uZk; float zl(vec2 u){ return uZk.x/max(1e-7,uZk.y-textureLod(uDepth,u,0.).r); }
  void main(){ float z=zl(vUv),w=0.,f=9./(.35+z*.09); vec4 s=vec4(0.); for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){ vec2 u=vUv+vec2(x,y)*uPx; float k=exp(-abs(zl(u)-z)*f)+1e-4; s+=textureLod(uT,u,0.)*k; w+=k; } o=s/w; }`;
// in the last pass: read back at full size without spilling over edges. What is already dark there stays coloured: light that is caught in a red corner is red
export const OVER = /* glsl */`
        { float z0=zl(uv); vec2 a=(floor(uv/uAPx-.5)+.5)*uAPx,f=fract(uv/uAPx-.5); vec4 zz=vec4(zl(a),zl(a+vec2(uAPx.x,0.)),zl(a+vec2(0.,uAPx.y)),zl(a+uAPx)),e=abs(zz-z0)/z0,k=(vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y)+.02)/(e*e*400.+.004); vec4 q=(texture(uA,a)*k.x+texture(uA,a+vec2(uAPx.x,0.))*k.y+texture(uA,a+vec2(0.,uAPx.y))*k.z+texture(uA,a+uAPx)*k.w)/(k.x+k.y+k.z+k.w);
          float soft=clamp(m.a,0.,1.),ao=mix(1.,q.a,uAO*soft); vec3 al=s/(max(s.r,max(s.g,s.b))+.05)*.66; s*=max(vec3(ao),((ao*(2.0404*al-.3324)-4.7951*al+.6417)*ao+2.7552*al+.6903)*ao); s+=q.rgb*al*uBnc; }`;
