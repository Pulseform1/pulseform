  /* ---------- the drawing engine. Back to front: paper, the painting where colour has soaked in, moving ink, big shapes, lines,
     particles, glow. Words are drawn above all of it on the kit's own canvas ---------- */
  const NOISE = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+17.3));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
`;
  const FSV = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}`;
  const HEAD = '#version 300 es\nprecision highp float;precision highp sampler2D;\n';
  const QUAL = [{ n: 'Low', parts: 1800, dye: 256, sim: 0, bloom: 2, fx: .5, px: 960 }, { n: 'Middle', parts: 5000, dye: 320, sim: 1, bloom: 3, fx: .62, px: 1280 }, { n: 'High', parts: 12000, dye: 448, sim: 1, bloom: 5, fx: .8, px: 1600 }];
  const X = (() => {
    let gl = null, cv2 = null, ok = false, q = 1, w = 0, h = 0, half = null, quad, prog = {}, tex = {}, vb, time = 0, night = 0, frameMs = 16, slowT = 0, fastT = 0, changedAt = 0;
    const shapes = [], strokes = [], splats = [], stains = [], words = [];
    const st = { night: .0, nightTo: 0, nightC: [.04, .05, .15], live: 0, aur: 0, master: 0, gentle: false, cam: 0, camTo: 0, sun: 0, wipe: 0 };
    let PN = 12000, pHead = 0, pData = null, pDirty = [1e9, -1], pVao, pBuf, lVao, lBuf, lData = new Float32Array(9 * 6 * 5200), lN = 0;
    function mk(vs, fs) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); p['s' + t] = o; } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return { p, u: null, fs }; }
    // a program's inputs are looked up the first time it is used, so the browser can compile them all side by side
    function use(P) { if (!P.u) { if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) { P.bad = (gl.getProgramInfoLog(P.p) || '') + (gl.getShaderInfoLog(P.p['s' + gl.FRAGMENT_SHADER]) || '') + (gl.getShaderInfoLog(P.p['s' + gl.VERTEX_SHADER]) || ''); console.error('shader', P.bad.slice(0, 600)); P.u = {}; } else { P.u = {}; const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P.p, i), nm = a.name.replace('[0]', ''); P.u[nm] = gl.getUniformLocation(P.p, a.name); } } } if (P.bad) return false; gl.useProgram(P.p); return true; }
    const F = (P, n, ...v) => { const u = P.u[n]; if (u == null) return; v.length === 1 ? gl.uniform1f(u, v[0]) : v.length === 2 ? gl.uniform2f(u, v[0], v[1]) : v.length === 3 ? gl.uniform3f(u, v[0], v[1], v[2]) : gl.uniform4f(u, v[0], v[1], v[2], v[3]); };
    const S = (P, n, t, unit) => { const u = P.u[n]; if (u == null) return; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(u, unit); };
    function target(W2, H2, float, near) { W2 = Math.max(2, W2 | 0); H2 = Math.max(2, H2 | 0); const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); const fl = float && half; gl.texImage2D(gl.TEXTURE_2D, 0, fl ? gl.RGBA16F : gl.RGBA8, W2, H2, 0, gl.RGBA, fl ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); const m = near ? gl.NEAREST : gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, m); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, m); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, W2, H2); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, w: W2, h: H2 }; }
    const free = o => { if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); } };
    const to = o => { gl.bindFramebuffer(gl.FRAMEBUFFER, o ? o.f : null); gl.viewport(0, 0, o ? o.w : w, o ? o.h : h); };
    const full = () => { gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const swap = n => { const t = tex[n + '0']; tex[n + '0'] = tex[n + '1']; tex[n + '1'] = t; };
    function init() {
      cv2 = document.createElement('canvas'); cv2.id = 'inkgl'; cv2.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block'; const kit = document.getElementById('cv'); kit.parentNode.insertBefore(cv2, kit);
      if (/[?&]flat/.test(location.search)) return false;
      try { gl = cv2.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) {} if (!gl) return false;
      half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear'); gl.getExtension('KHR_parallel_shader_compile');
      cv2.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; }); cv2.addEventListener('webglcontextrestored', () => { prog = {}; tex = {}; build(); });
      build(); return true;
    }
    function build() {
      quad = gl.createVertexArray(); gl.bindVertexArray(quad); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const M = (n, fs) => { prog[n] = mk(FSV, HEAD + fs); };
      // moving ink
      M('adv', 'in vec2 v;out vec4 o;uniform sampler2D s,vel;uniform float dt,k;void main(){vec2 c=v-dt*texture(vel,v).xy;o=texture(s,c)*k;}');
      M('splat', 'in vec2 v;out vec4 o;uniform sampler2D s;uniform vec2 p;uniform vec3 c;uniform float r,asp;void main(){vec2 d=v-p;d.x*=asp;o=vec4(texture(s,v).xyz+c*exp(-dot(d,d)/r),1.);}');
      M('div', 'in vec2 v;out vec4 o;uniform sampler2D vel;uniform vec2 px;void main(){float l=texture(vel,v-vec2(px.x,0)).x,r=texture(vel,v+vec2(px.x,0)).x,b=texture(vel,v-vec2(0,px.y)).y,t=texture(vel,v+vec2(0,px.y)).y;o=vec4(.5*(r-l+t-b),0,0,1);}');
      M('prs', 'in vec2 v;out vec4 o;uniform sampler2D s,d;uniform vec2 px;void main(){float l=texture(s,v-vec2(px.x,0)).x,r=texture(s,v+vec2(px.x,0)).x,b=texture(s,v-vec2(0,px.y)).x,t=texture(s,v+vec2(0,px.y)).x;o=vec4((l+r+b+t-texture(d,v).x)*.25,0,0,1);}');
      M('grd', NOISE + 'in vec2 v;out vec4 o;uniform sampler2D s,vel;uniform vec2 px;uniform float t;void main(){float l=texture(s,v-vec2(px.x,0)).x,r=texture(s,v+vec2(px.x,0)).x,b=texture(s,v-vec2(0,px.y)).x,u=texture(s,v+vec2(0,px.y)).x;vec2 a=texture(vel,v).xy-.5*vec2(r-l,u-b);float e=.01;vec2 q=v*vec2(5.,3.)+t*.07;float n=ns(q);a+=.0016*vec2(ns(q+vec2(0,e))-n,n-ns(q+vec2(e,0)))/e;o=vec4(a,0,1);}');
      // a stain: colour soaks in with a rough edge
      M('stain', NOISE + 'in vec2 v;out vec4 o;uniform vec4 view;uniform vec2 p;uniform vec3 c;uniform float r,a,sd;void main(){vec2 w=view.xy+vec2(v.x,1.-v.y)*view.zw,d=(w-p)/r;float an=atan(d.y,d.x),n=fb(d*1.7+sd)*.62+fb(d*6.+sd*2.)*.2+.16*sin(an*3.+sd*9.);float k=length(d)*(1.18)-n*.62;float e=1.-smoothstep(.3,.66,k);float dr=smoothstep(.8,.9,ns(d*8.+sd*3.))*(1.-smoothstep(.55,1.05,k));e=max(e,dr*.6);if(e<=.002)discard;float rim=smoothstep(.3,.5,k)*e;o=vec4(mix(c,c*.72,rim),e*a);}');
      M('copy', 'in vec2 v;out vec4 o;uniform sampler2D s;void main(){o=texture(s,v);}');
      M('down', 'in vec2 v;out vec4 o;uniform sampler2D s;uniform vec2 px;uniform float th;void main(){vec3 c=texture(s,v+px*vec2(-1,-1)).rgb+texture(s,v+px*vec2(1,-1)).rgb+texture(s,v+px*vec2(-1,1)).rgb+texture(s,v+px*vec2(1,1)).rgb;c*=.25;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.35,th*1.4,l);}o=vec4(min(c,vec3(6.)),1);}');
      M('up', 'in vec2 v;out vec4 o;uniform sampler2D s;uniform vec2 px;uniform float k;void main(){vec3 c=texture(s,v).rgb*4.;c+=2.*(texture(s,v+vec2(px.x,0)).rgb+texture(s,v-vec2(px.x,0)).rgb+texture(s,v+vec2(0,px.y)).rgb+texture(s,v-vec2(0,px.y)).rgb);c+=texture(s,v+px).rgb+texture(s,v-px).rgb+texture(s,v+vec2(px.x,-px.y)).rgb+texture(s,v+vec2(-px.x,px.y)).rgb;o=vec4(c/16.*k,1);}');
      // everything together
      M('mix', NOISE + `in vec2 v;out vec4 o;uniform sampler2D sPaint,sStain,sDye,sFx,sGlow;uniform vec4 view;uniform float t,night,live,aur,gl,sun,sPx,master,hasInk;uniform vec3 nc;uniform vec2 px;
vec3 aurora(vec2 w){vec3 c=vec3(0);for(int i=0;i<3;i++){float f=float(i);float y=.16+.1*f+.09*fb(vec2(w.x*.0021+f*3.7+t*.05,t*.06+f));float yy=w.y/720.;float b=smoothstep(y+.1,y,yy)*0.+exp(-max(yy-y,0.)*26.)*smoothstep(y-.3,y,yy);float r=.55+.45*ns(vec2(w.x*.022+f*9.,t*.35));c+=b*r*(f<.5?vec3(.1,.95,.62):f<1.5?vec3(.2,.55,1.):vec3(.78,.3,.95));}return c;}
void main(){vec2 w=view.xy+vec2(v.x,1.-v.y)*view.zw;
vec2 sw=vec2(sin(w.y*.028+t*1.7)+sin(w.x*.011-t*1.1),cos(w.x*.021+t*1.3))*live*(w.y>420.?3.4:1.2);
vec2 pu=(w+sw+vec2(240.,140.))/vec2(1760.,1000.);vec3 pic=texture(sPaint,pu).rgb;
vec4 s=texture(sStain,v);float cov=smoothstep(.04,.7,s.a+.16*(ns(w*.09)-.5)*smoothstep(0.,.3,s.a));float g=ns(w*.55)*.5+ns(w*1.4)*.5;
float e=length(vec2(texture(sStain,v+vec2(sPx*2.,0)).a-texture(sStain,v-vec2(sPx*2.,0)).a,texture(sStain,v+vec2(0,sPx*3.)).a-texture(sStain,v-vec2(0,sPx*3.)).a));
vec3 paper=vec3(.99,.968,.925)*(.95+.06*g)-.02*smoothstep(.62,.7,ns(w*vec2(.05,.6)));
vec3 tint=s.a>.01?s.rgb:vec3(1);vec3 col=mix(pic,pic*(.55+.75*tint),.28*(1.-live*.5));col*=.94+.1*g;col=mix(col,col*col*(3.-2.*col),live*.35);
vec3 b=mix(paper,col,cov);b*=1.-.2*smoothstep(.05,.45,e)*(1.-cov*.4)*vec3(.75,.9,1.);
vec3 ink=hasInk>.5?max(texture(sDye,v).rgb,0.):vec3(0);float il=max(ink.r,max(ink.g,ink.b));
vec3 inkc=ink/(il+.001);float ia=1.-exp(-il*1.5);
vec2 d=(w-vec2(640.,330.))/vec2(900.,560.);float vg=dot(d,d);
vec3 dk=b*b*(nc*1.7+.05)+nc*(.5-.28*min(vg,1.2))*(.8+.4*fb(w*.0032+vec2(t*.02,0.)));b=mix(b,dk,night);
b=mix(b,mix(b*(.35+.75*inkc),b+inkc*.62,night),ia*mix(.6,.85,night));
b+=aurora(w)*aur*(.35+.65*night);b+=vec3(1.,.72,.42)*sun*exp(-length((w-vec2(640.,470.))/vec2(760.,330.)))*.8;
vec4 fx=texture(sFx,v);b=b*(1.-clamp(fx.a,0.,1.))+fx.rgb;vec3 gw=texture(sGlow,v).rgb;b+=gw*(.55+.45*night);
b*=1.-.22*smoothstep(.55,1.5,vg);
b=max(b,0.);vec3 m=b/(1.+max(max(b.r,max(b.g,b.b))-.82,0.)*.85);float lum=dot(m,vec3(.3,.59,.11));m=mix(vec3(lum),m,1.06+.12*master);o=vec4(clamp(m,0.,1.),1);}`);
      // the last step: the limiter. Large areas may only get brighter (or darker) at a set speed, whatever the show asks for,
      // and the ground behind every word is held calm and dark
      M('small', 'in vec2 v;out vec4 o;uniform sampler2D s;void main(){float l=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++)l+=dot(pow(texture(s,v+(vec2(x,y)-1.5)*vec2(.0052,.0093)).rgb,vec3(2.2)),vec3(.2126,.7152,.0722));l=pow(l/16.,1./2.2);o=vec4(l,l,l,1);}');
      // each patch of the screen remembers its brightness, its last peak or dip, which way it is going, and how many times it has
      // turned lately. Two turns in hand, a little over two more a second: a patch that has used them up is held where it is
      M('limit', `in vec2 v;out vec4 o;uniform sampler2D s,p;uniform float up,dn,first,dt;float L(float x){return pow(max(x,0.),2.2);}float U(float x){return pow(max(x,0.),1./2.2);}
void main(){float a=texture(s,v).r;vec4 q=texture(p,v);if(first>.5){o=vec4(a,a,0.,1.);return;}float b=q.r,e=q.g,c=max(0.,q.b*8.-2.4*dt),d=q.a,x=clamp(a,b-dn,b+up),th=.06;
if(d>.5){if(x>=e)e=x;else if(L(e)-L(x)>=th){if(c<1.9){d=0.;e=x;c+=1.;}else x=U(L(e)-th*.96);}}
else{if(x<=e)e=x;else if(L(x)-L(e)>=th){if(c<1.9){d=1.;e=x;c+=1.;}else x=U(L(e)+th*.96);}}
o=vec4(x,e,c/8.,d);}`);
      M('out', NOISE + `in vec2 v;out vec4 o;uniform sampler2D s,cur,lim;uniform vec4 view;uniform vec4 wd[10];uniform float nw,t,soft;
void main(){vec3 c=texture(s,v).rgb;float a=texture(cur,v).r,b=texture(lim,v).r;c=b<a?c*(b+.02)/(a+.02):c+(b-a)*(1.-c);
vec2 w=view.xy+vec2(v.x,1.-v.y)*view.zw;float k=0.;for(int i=0;i<10;i++){if(float(i)>=nw)break;vec2 q=abs(w-wd[i].xy)-wd[i].zw;float d=length(max(q,0.))+min(max(q.x,q.y),0.);k=max(k,1.-smoothstep(-6.-soft,46.+soft*1.3,d));}
c*=1.-.42*k;c+=(h1(gl_FragCoord.xy+fract(t))-.5)/255.;o=vec4(c,1);}`);
      // big shapes: one program each
      for (const k in SHAPES) prog['s_' + k] = mk(FSV, HEAD + NOISE + `in vec2 v;out vec4 o;uniform vec4 view;uniform vec2 P;uniform float A,D,Z,sd,t,gn,cut;uniform vec3 c0,c1,c2,c3,c4,b1,b2;
float ein(float a,float b){float x=clamp((A-a)/b,0.,1.);return 1.-pow(1.-x,3.);}
float eout(){return 1.-smoothstep(D*.55,D,A);}
${SHAPES[k]}
void main(){vec2 w=view.xy+vec2(v.x,1.-v.y)*view.zw;vec4 r=shape(w-P,(w-P)/Z,w);o=max(r,0.)*gn;}`);
      // lines of light: ribbons with a hot middle and a soft edge
      prog.line = mk('#version 300 es\nlayout(location=0) in vec2 a;layout(location=1) in vec3 b;layout(location=2) in vec4 c;uniform vec4 view;out vec2 q;out vec4 k;void main(){q=b.xy;k=c;vec2 n=(a-view.xy)/view.zw;gl_Position=vec4(n.x*2.-1.,1.-n.y*2.,0,1);}', HEAD + 'in vec2 q;in vec4 k;out vec4 o;void main(){float d=abs(q.x);float core=smoothstep(.2,.08,d),halo=exp(-d*d*7.)*(1.-smoothstep(.8,1.,d));vec3 c=k.rgb*halo*.9+mix(k.rgb,vec3(1),.72)*core;o=vec4(c*k.a,core*k.a*.35);}');
      lVao = gl.createVertexArray(); gl.bindVertexArray(lVao); lBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, lBuf); gl.bufferData(gl.ARRAY_BUFFER, lData.byteLength, gl.DYNAMIC_DRAW); [[0, 2, 0], [1, 3, 2], [2, 4, 5]].forEach(([l, n, f]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, f * 4); });
      // particles: where each one is comes from how it started, worked out on the graphics chip
      prog.part = mk(`#version 300 es
layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec4 c;layout(location=3) in vec4 e;uniform vec4 view;uniform float t,sz;out vec4 k;out vec3 z;
void main(){float g=t-b.x,l=b.y;if(g<0.||g>l||l<=0.){gl_Position=vec4(9,9,0,1);gl_PointSize=1.;return;}
float dr=b.z,x=g/l;vec2 p=a.xy+a.zw*(1.-exp(-dr*g))/max(dr,.01);p.y+=.5*b.w*g*g;float w=e.z;p+=w*vec2(sin(g*2.1+e.w*6.3)+.5*sin(g*3.7+e.w*20.),cos(g*1.7+e.w*9.)*.6)*min(g,1.5);
vec2 n=(p-view.xy)/view.zw;gl_Position=vec4(n.x*2.-1.,1.-n.y*2.,0,1);float s=e.x*(e.y>1.5&&e.y<2.5?min(1.,g*3.):1.)*(1.-.55*x);gl_PointSize=max(1.5,s*sz);k=vec4(c.rgb,c.a*smoothstep(0.,.04,x)*(1.-smoothstep(.55,1.,x)));z=vec3(e.y,g*(1.+e.w*3.)+e.w*6.3,e.w);}`,
      HEAD + `in vec4 k;in vec3 z;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),d=0.,a=0.;vec3 c=k.rgb;
float cs=cos(z.y),sn=sin(z.y);vec2 q=mat2(cs,-sn,sn,cs)*p;
if(z.x<.5){d=exp(-r*r*5.)+smoothstep(.3,.1,r)*1.2;c=mix(c,vec3(1),smoothstep(.4,.0,r)*.7);}
else if(z.x<1.5){float s=max(.18,abs(cos(z.y*1.3)));q.x/=s;float e=length(vec2(q.x*1.7,q.y+.28*q.x*q.x));d=smoothstep(.82,.7,e)*(.62+.38*smoothstep(-.8,.8,q.y));a=d;}
else if(z.x<2.5){d=smoothstep(1.,.92,r)*smoothstep(.66,.95,r)*.8+smoothstep(.26,.1,length(p-vec2(-.35,-.4)))*1.1;}
else if(z.x<3.5){float s=pow(max(0.,1.-abs(p.x)*7.*(.2+r)),2.)*(1.-r)+pow(max(0.,1.-abs(p.y)*7.*(.2+r)),2.)*(1.-r);d=max(s,0.)*1.3+exp(-r*r*26.)*1.6;d*=.6+.4*sin(z.y*5.);c=mix(c,vec3(1),.45);}
else if(z.x<4.5){float an=atan(q.y,q.x),s=abs(mod(an,1.0472)-.5236);vec2 b=r*vec2(cos(s),sin(s));d=smoothstep(.1,.04,abs(b.y-.0))*step(r,.95);b.x-=.55;d=max(d,smoothstep(.09,.03,abs(b.y-abs(b.x)*.7))*step(b.x,.32)*step(0.,b.x));d*=.95;}
else if(z.x<5.5){vec2 m=p*1.15;float e=length((m-vec2(-.25,.55))*mat2(.95,.3,-.3,.95)*vec2(1.,1.35));d=smoothstep(.36,.3,e);d=max(d,smoothstep(.07,.03,abs(m.x-.07))*step(-.8,m.y)*step(m.y,.55));d=max(d,smoothstep(.12,.06,abs(m.y+.7-(m.x-.07)*.7))*step(.05,m.x)*step(m.x,.55));a=d*.6;}
else{d=smoothstep(1.,.2,r)*.5;}
if(d*k.a<.004)discard;o=vec4(c*d*k.a,a*k.a);}`);
      pVao = gl.createVertexArray(); gl.bindVertexArray(pVao); pBuf = gl.createBuffer(); pData = new Float32Array(PN * 16); gl.bindBuffer(gl.ARRAY_BUFFER, pBuf); gl.bufferData(gl.ARRAY_BUFFER, pData.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); }
      gl.bindVertexArray(null); tex.paint = null; stainAll = []; size(true); ok = true;
    }
    let stainAll = [], painting = null, firstLim = true;
    function setPaint(c) { painting = c; if (!gl) return; if (!tex.paint) tex.paint = { t: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_2D, tex.paint.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); }
    function size(force) {
      const Q = QUAL[q], k = Math.min(1, Q.px / innerWidth), W2 = Math.max(16, Math.round(innerWidth * k)), H2 = Math.max(16, Math.round(innerHeight * k)); if (!force && W2 === w && H2 === h) return; w = cv2.width = W2; h = cv2.height = H2;
      for (const n in tex) if (n !== 'paint') { free(tex[n]); delete tex[n]; }
      const fw = w * Q.fx, fh = h * Q.fx; tex.fx = target(fw, fh, true); tex.mix = target(w, h, false); tex.stain = target(Math.min(1024, w), Math.min(1024, w) * h / w, false); tex.b = null; delete tex.b; for (let i = 0; i < Q.bloom; i++) tex['g' + i] = target(fw / (2 << i), fh / (2 << i), true);
      for (const n of ['cur', 'lim0', 'lim1']) tex[n] = target(48, 27, true);
      if (half && Q.sim) { const a = h / w; for (const n of ['vel0', 'vel1', 'prs0', 'prs1', 'div']) tex[n] = target(128, 128 * a, true); for (const n of ['dye0', 'dye1']) tex[n] = target(Q.dye, Q.dye * a, true); }
      firstLim = true; stains.push(...stainAll); stainAll = [];
      if (painting) setPaint(painting); if (!painting) { const c = document.createElement('canvas'); c.width = c.height = 4; setPaint(c); painting = null; }
    }
    /* what the game asks for */
    const col = (c, k = 1) => [c[0] * k, c[1] * k, c[2] * k];
    function stain(x, y, r, c, a = 1) { stains.push([x, y, r, c, a, R() * 50]); }
    function splat(x, y, vx, vy, c, r = .004) { if (splats.length < 40) splats.push([x, y, vx, vy, c, r]); }
    // kind: which shape; z: its size; d: how long; p: five colours; o.p2: a second set (blends)
    function shape(kind, x, y, z, d, p, o = {}) { const s = Object.assign({ kind, x, y, z, d, p, age: -(o.delay || 0), sd: R() * 40, gain: 1, cut: 0 }, o); shapes.push(s); if (shapes.length > 7) shapes.shift(); return s; }
    // particles. k: 0 spark, 1 petal, 2 bubble, 3 star, 4 flake, 5 note, 6 mist
    function parts(x, y, n, o) { if (!pData || !ok) return; n = Math.round(n * QUAL[q].parts / 12000 * (st.gentle ? .6 : 1) + .5); const c = o.c; for (let i = 0; i < n; i++) { const j = pHead * 16, a = o.a0 != null ? o.a0 + (R() - .5) * (o.spread || 1) : R() * TAU, v = (o.v || 200) * (.25 + .75 * Math.pow(R(), o.pw || .7)), cc = pick(c), b = o.boost || 1;
      pData[j] = x + (o.w ? (R() - .5) * o.w : 0); pData[j + 1] = y + (o.h ? (R() - .5) * o.h : 0); pData[j + 2] = Math.cos(a) * v; pData[j + 3] = Math.sin(a) * v; pData[j + 4] = time + (o.delay || 0) + R() * (o.over || 0); pData[j + 5] = (o.life || 1.6) * (.5 + R() * .7); pData[j + 6] = o.drag == null ? 1.6 : o.drag; pData[j + 7] = o.g || 0; pData[j + 8] = cc[0] * b; pData[j + 9] = cc[1] * b; pData[j + 10] = cc[2] * b; pData[j + 11] = o.al || 1; pData[j + 12] = (o.s || 10) * (.45 + R() * .9); pData[j + 13] = o.k || 0; pData[j + 14] = o.wob || 0; pData[j + 15] = R(); pDirty[0] = Math.min(pDirty[0], pHead); pDirty[1] = Math.max(pDirty[1], pHead); pHead = (pHead + 1) % QUAL[q].parts; if (pHead === 0) { sendParts(); } } }
    function sendParts() { if (pDirty[1] < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, pBuf); gl.bufferSubData(gl.ARRAY_BUFFER, pDirty[0] * 64, pData, pDirty[0] * 16, (pDirty[1] - pDirty[0] + 1) * 16); pDirty = [1e9, -1]; }
    // a stroke of light: points [[x,y],...], drawn on over .grow seconds, gone after .life. f(age): moves, scales or bends it
    function stroke(pts, o) { const s = Object.assign({ pts, age: -(o.delay || 0), w: 14, life: 1.4, grow: .5, c: [1, 1, 1], gain: 1, fade: .5, taper: 1, tail: 0 }, o); strokes.push(s); if (strokes.length > 90) strokes.shift(); return s; }
    function lineVerts() { lN = 0; const max = 5200 * 6; let j = 0; const D = lData;
      for (const s of strokes) { if (s.age < 0) continue; const k = s.grow ? ease(s.age / s.grow) : 1, n = s.pts.length, f = s.f ? s.f(s.age) : null, al = s.gain * (1 - sst(s.life * (1 - s.fade), s.life, s.age)), lim = k * (n - 1), t0 = s.tail ? Math.max(0, (s.age / s.life * 1.5 - .3) * (n - 1)) : 0; let px = 0, py = 0, pnx = 0, pny = 0, pa = 0, pw = 0, has = false;
        for (let i = 0; i < n; i++) { if (i > lim + 1 || lN + 6 > max) break; const A = s.pts[Math.max(0, i - 1)], B = s.pts[Math.min(n - 1, i + 1)]; let P = s.pts[i], x = P[0], y = P[1]; if (i > lim) { const q0 = s.pts[i - 1], u = lim - (i - 1); x = lp(q0[0], x, u); y = lp(q0[1], y, u); } let dx = B[0] - A[0], dy = B[1] - A[1]; if (f) { const q1 = f(x, y, i / (n - 1)); x = q1[0]; y = q1[1]; const a1 = f(A[0], A[1], 0), b1 = f(B[0], B[1], 0); dx = b1[0] - a1[0]; dy = b1[1] - a1[1]; } const L = Math.hypot(dx, dy) || 1, u = i / (n - 1), W2 = s.w * (s.taper ? .35 + .65 * Math.sin(Math.PI * cl(u * .9 + .08, 0, 1)) : 1), nx = -dy / L * W2, ny = dx / L * W2, a = al * (i < t0 ? 0 : 1);
          if (has && P[2] !== 1) { const v = [[px - pnx, py - pny, -1, pa], [px + pnx, py + pny, 1, pa], [x + nx, y + ny, 1, a], [px - pnx, py - pny, -1, pa], [x + nx, y + ny, 1, a], [x - nx, y - ny, -1, a]]; for (const e of v) { D[j] = e[0]; D[j + 1] = e[1]; D[j + 2] = e[2]; D[j + 3] = u; D[j + 4] = 0; D[j + 5] = s.c[0]; D[j + 6] = s.c[1]; D[j + 7] = s.c[2]; D[j + 8] = e[3]; j += 9; } lN += 6; } px = x; py = y; pnx = nx; pny = ny; pa = a; has = true; } } }
    /* one frame */
    function tick(dt) {
      time += dt; for (const s of shapes) s.age += dt; for (let i = shapes.length - 1; i >= 0; i--) if (shapes[i].age > shapes[i].d) shapes.splice(i, 1); for (const s of strokes) s.age += dt; for (let i = strokes.length - 1; i >= 0; i--) if (strokes[i].age > strokes[i].life) strokes.splice(i, 1);
      // the night comes and goes slowly, so the whole screen never flickers
      const nr = dt * (st.nightTo > st.night ? 2.6 : .5); st.night += cl(st.nightTo - st.night, -nr, nr); st.cam = lp(st.cam, st.camTo, Math.min(1, dt * 5)); }
    function frame(dt) {
      tick(dt); if (!ok) { FLAT.frame(dt, { shapes, strokes, stains, st, painting }); return; }
      size(); tune(dt); const V = K.view, z = 1 + st.cam, cx = (V.x0 + V.x1) / 2, cy = (V.y0 + V.y1) / 2, vw = (V.x1 - V.x0) / z, vh = (V.y1 - V.y0) / z, view = [cx - vw / 2, cy - vh / 2, vw, vh], asp = vw / vh; gl.disable(gl.BLEND); let P;
      // ink
      if (tex.vel0) { const sdt = Math.min(dt, .033), pv = [1 / tex.vel0.w, 1 / tex.vel0.h]; P = prog.splat; for (const s of splats.splice(0, 10)) { const x = (s[0] - view[0]) / vw, y = 1 - (s[1] - view[1]) / vh; if (!use(P)) break; F(P, 'p', x, y); F(P, 'asp', asp); F(P, 'r', s[5]); to(tex.vel1); S(P, 's', tex.vel0, 0); F(P, 'c', s[2] / vw, -s[3] / vh, 0); full(); swap('vel'); to(tex.dye1); S(P, 's', tex.dye0, 0); F(P, 'c', ...s[4]); full(); swap('dye'); }
        P = prog.adv; use(P); F(P, 'dt', sdt); to(tex.vel1); S(P, 's', tex.vel0, 0); S(P, 'vel', tex.vel0, 1); F(P, 'k', Math.pow(.3, sdt)); full(); swap('vel');
        P = prog.div; use(P); to(tex.div); S(P, 'vel', tex.vel0, 0); F(P, 'px', ...pv); full(); P = prog.prs; use(P); S(P, 'd', tex.div, 1); F(P, 'px', ...pv); for (let i = 0; i < (q > 1 ? 14 : 8); i++) { to(tex.prs1); S(P, 's', tex.prs0, 0); full(); swap('prs'); }
        P = prog.grd; use(P); to(tex.vel1); S(P, 's', tex.prs0, 0); S(P, 'vel', tex.vel0, 1); F(P, 'px', ...pv); F(P, 't', time); full(); swap('vel');
        P = prog.adv; use(P); F(P, 'dt', sdt); to(tex.dye1); S(P, 's', tex.dye0, 0); S(P, 'vel', tex.vel0, 1); F(P, 'k', Math.pow(.56, sdt)); full(); swap('dye'); } else splats.length = 0;
      // stains go into a picture that is kept
      if (st.wipe) { st.wipe = 0; to(tex.stain); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); stainAll = []; }
      if (stains.length) { gl.enable(gl.BLEND); gl.blendEquationSeparate(gl.FUNC_ADD, gl.MAX); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); P = prog.stain; use(P); to(tex.stain); const v0 = [V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0]; F(P, 'view', ...v0); for (const s of stains.splice(0, 12)) { stainAll.push(s); if (stainAll.length > 500) stainAll.shift(); F(P, 'p', s[0], s[1]); F(P, 'r', s[2]); F(P, 'c', ...s[3]); F(P, 'a', s[4]); F(P, 'sd', s[5]); full(); } gl.blendEquation(gl.FUNC_ADD); }
      // shapes, lines and particles, together in one bright picture
      to(tex.fx); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const loud = shapes.length;
      shapes.forEach((s, i) => { if (s.age < 0) return; P = prog['s_' + s.kind]; if (!P || !use(P)) return; const hush = loud - i > 3 ? .45 : 1; F(P, 'view', ...view); F(P, 'P', s.x, s.y); F(P, 'A', s.age); F(P, 'D', s.d); F(P, 'Z', s.z); F(P, 'sd', s.sd); F(P, 't', time); F(P, 'gn', s.gain * hush); F(P, 'cut', s.cut); for (let c = 0; c < 5; c++) F(P, 'c' + c, ...s.p[c]); const p2 = s.p2 || s.p; F(P, 'b1', ...p2[1]); F(P, 'b2', ...p2[2]); full(); });
      lineVerts(); if (lN) { P = prog.line; if (use(P)) { F(P, 'view', ...view); gl.bindVertexArray(lVao); gl.bindBuffer(gl.ARRAY_BUFFER, lBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, lData, 0, lN * 9); gl.drawArrays(gl.TRIANGLES, 0, lN); } }
      sendParts(); P = prog.part; if (use(P)) { gl.bindVertexArray(pVao); F(P, 'view', ...view); F(P, 't', time); F(P, 'sz', tex.fx.h / vh); gl.drawArrays(gl.POINTS, 0, QUAL[q].parts); }
      gl.disable(gl.BLEND);
      // glow: smaller and smaller, then back up
      const B = QUAL[q].bloom; P = prog.down; use(P); for (let i = 0; i < B; i++) { const s = i ? tex['g' + (i - 1)] : tex.fx; to(tex['g' + i]); S(P, 's', s, 0); F(P, 'px', .75 / s.w, .75 / s.h); F(P, 'th', i ? 0 : .5); full(); } P = prog.up; use(P); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = B - 1; i > 0; i--) { const s = tex['g' + i]; to(tex['g' + (i - 1)]); S(P, 's', s, 0); F(P, 'px', 1 / s.w, 1 / s.h); F(P, 'k', .85); full(); } gl.disable(gl.BLEND);
      P = prog.mix; use(P); to(tex.mix); S(P, 'sPaint', tex.paint, 0); S(P, 'sStain', tex.stain, 1); S(P, 'sDye', tex.dye0 || tex.stain, 2); S(P, 'sFx', tex.fx, 3); S(P, 'sGlow', tex.g0, 4); F(P, 'view', ...view); F(P, 't', time); F(P, 'night', st.night); F(P, 'nc', ...st.nightC); F(P, 'live', st.live); F(P, 'aur', st.aur); F(P, 'sun', st.sun); F(P, 'master', st.master); F(P, 'hasInk', tex.dye0 ? 1 : 0); F(P, 'sPx', 1 / tex.stain.w); full();
      // the limiter, then the screen
      const lim = st.gentle ? .9 : 1.8; P = prog.small; use(P); to(tex.cur); S(P, 's', tex.mix, 0); full(); P = prog.limit; use(P); to(tex.lim1); S(P, 's', tex.cur, 0); S(P, 'p', tex.lim0, 1); F(P, 'up', lim * dt); F(P, 'dn', lim * .9 * dt); F(P, 'dt', dt); F(P, 'first', firstLim ? 1 : 0); firstLim = false; full(); swap('lim');
      P = prog.out; use(P); to(null); S(P, 's', tex.mix, 0); S(P, 'cur', tex.cur, 1); S(P, 'lim', tex.lim0, 2); F(P, 'view', V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); F(P, 't', time); const n = Math.min(10, words.length); F(P, 'nw', n); F(P, 'soft', st.soft || 0); const wa = new Float32Array(40); for (let i = 0; i < n; i++) wa.set(words[i], i * 4); if (P.u.wd) gl.uniform4fv(P.u.wd, wa); full();
    }
    // quality follows how long frames really take: down quickly when it struggles, up only after a long smooth spell
    let auto = true, lastNow = 0; function tune() { const n = performance.now(), ms = n - lastNow; lastNow = n; if (ms > 250 || !auto) return; frameMs = lp(frameMs, ms, .06); slowT = frameMs > 23 ? slowT + ms : 0; fastT = frameMs < 17.5 ? fastT + ms : 0; if (slowT > 1400 && q > 0) { setQ(q - 1); changedAt = n; slowT = 0; } else if (fastT > 14000 && q < 2 && n - changedAt > 40000) { setQ(q + 1); changedAt = n; fastT = 0; } }
    function setQ(n) { if (n === q) return; q = n; pHead = 0; if (pData) { pData.fill(0); pDirty = [0, PN - 1]; } if (ok) size(true); }
    return { init, frame, tick, shape, parts, stroke, splat, stain, setPaint, st, words, get ok() { return ok; }, get q() { return q; }, setQ, set auto(v) { auto = v; }, get ms() { return frameMs; }, wipe() { st.wipe = 1; stains.length = 0; stainAll = []; }, clear() { shapes.length = strokes.length = splats.length = 0; if (pData) { pData.fill(0); pDirty = [0, PN - 1]; } }, shapes, strokes, get canvas() { return cv2; }, bad: () => { const o = {}; for (const n in prog) { use(prog[n]); if (prog[n].bad) o[n] = prog[n].bad; } return o; }, get gl() { return gl; }, get time() { return time; } };
  })();
