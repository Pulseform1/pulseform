/* Flat out. what the picture does while he sprints (keep.js says how much: fast, and kick for the first moment of it): the edges are dragged outwards, away from where he is going, and thin torn streaks shoot past in the colour of the house. he and the way ahead stay sharp.
   the picture has already been drawn straight to the screen, so it is copied from there, and only the rim of it is drawn again. the light look does it with fewer steps, and the lightest copies nothing and has only the streaks */
import * as THREE from 'three';
const V = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }';
const F = blur => `varying vec2 vU; uniform sampler2D uM; uniform float uK,uP,uT,uA; float h(float n){ return fract(sin(n*91.7)*43758.5); }
void main(){ vec2 c=vec2(.5,.56),d=vU-c; float tall=step(uA,1.); /* wider than high: the sides go first, and the floor under him hardly at all */ float r=length(d*mix(vec2(2.,1.15),vec2(1.5,1.9),tall)); float e=smoothstep(.56,1.12,r)*min(1.,uK+uP*.6);
  vec4 o=vec4(0.);
  ${blur ? `if(e>.004){ float j=h(dot(floor(gl_FragCoord.xy),vec2(.0671,.00583))*13.7); vec3 s=vec3(0.); for(int i=0;i<${blur};i++){ float q=(float(i)+j)/${blur}.; s+=texture2D(uM,c+d*(1.-q*(.085+.06*uP)*e)).rgb; } o=vec4(s/${blur}.,smoothstep(0.,.25,e)); }` : ''}
  /* streaks. each lives for a twelfth of a second at one angle */ float a=atan(d.y,d.x*uA)*(1./6.28318)+.5,f=floor(uT*12.); for(int i=0;i<2;i++){ float n=i==0?74.:41.,g=a*n,k=floor(g),v=h(k+f*17.3+float(i)*5.1); if(v>.90){ float w=abs(fract(g)-.5-(h(k*3.1+f)-.5)*.4),st=.40+.42*h(k*7.7+f*2.9),t=smoothstep(st,st+.50,r); float l=(1.-smoothstep(.03*t,.17*t+.02,w))*min(1.,t*1.6)*(.26+(v-.90)*1.6)*min(1.,e*1.6); vec3 col=i==0?vec3(.93,.90,1.):vec3(.55,.96,.80); o.rgb=mix(o.rgb,col,o.a>0.?l*.6:1.); o.a=max(o.a,l*.6); } }
  if(o.a<.01) discard; gl_FragColor=o; }`;
export class Dash {
  constructor() { const u = this.u = { uM: { value: null }, uK: { value: 0 }, uP: { value: 0 }, uT: { value: 0 }, uA: { value: 1 } }; this.cam = new THREE.Camera(); this.s = new THREE.Scene(); this.mats = [0, 7, 9].map(b => new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: F(b), transparent: true, depthTest: false, depthWrite: false })); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mats[0]); this.q.frustumCulled = false; this.s.add(this.q); this.v = new THREE.Vector2(); }
  draw(R, k, kick, t, low) { if (k < .02 && kick < .02) return; const u = this.u, v = R.getDrawingBufferSize(this.v); u.uK.value = k; u.uP.value = kick; u.uT.value = t; u.uA.value = v.x / v.y; this.q.material = this.mats[low === 2 ? 0 : low ? 1 : 2];
    if (low !== 2) { if (!this.t || this.t.image.width !== v.x || this.t.image.height !== v.y) { if (this.t) this.t.dispose(); this.t = new THREE.FramebufferTexture(v.x, v.y); this.t.minFilter = this.t.magFilter = THREE.LinearFilter; } R.copyFramebufferToTexture(this.t); u.uM.value = this.t; }
    const was = R.autoClear; R.autoClear = false; R.render(this.s, this.cam); R.autoClear = was; }
}
