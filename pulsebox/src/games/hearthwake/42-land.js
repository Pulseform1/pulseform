  /* ---------- the land. A height, a slope and a colour for every point are baked once from the hex map (and again, in small
     patches, when a town grows or a wood is cut). One shared square of ground is then drawn many times and lifted into place ---------- */
  const LD = { mg: 3.6, cs: 6, cpu: null, cw: 0, ch: 0, cpp: 9, dirty: new Set(), sees: null, seeing: false };
  const GL_LAND = `
    uniform sampler2D tHex, tFlow, tUse;
    vec2 warp(vec2 p) { return p + vec2(gn(p * .62 + 3.1), gn(p * .62 + vec2(9.2, 4.7))) * .27 + vec2(gn(p * 1.7 + 7.), gn(p * 1.7 + vec2(2., 13.))) * .12 + vec2(gn(p * 4.6 + 1.), gn(p * 4.6 + vec2(5., 8.))) * .032; }
    vec4 hexD(ivec2 h) { return onMap(h) ? floor(texelFetch(tHex, h, 0) * 255. + .5) : vec4(6., 0., 0., 0.); }
    float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a, q = p - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
    float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
    vec2 cornerOf(int k) { return k == 0 ? vec2(.8660254, -.5) : k == 1 ? vec2(0., -1.) : k == 2 ? vec2(-.8660254, -.5) : k == 3 ? vec2(-.8660254, .5) : k == 4 ? vec2(0., 1.) : vec2(.8660254, .5); }
    // how far the nearest river is, and how much water it carries: rivers run along the edges between hexes
    vec2 river(vec2 q, ivec2 h0) {
      vec2 c = q - hexMid(h0); vec4 F = hexTex(tFlow, h0); float best = 9., fl = 0.; ivec2 n[6]; vec4 G[6]; for (int d = 0; d < 6; d++) { n[d] = hexBy(h0, d); G[d] = hexTex(tFlow, n[d]); }
      float e[6]; e[0] = F.r; e[1] = F.g; e[2] = F.b; e[3] = G[3].r; e[4] = G[4].g; e[5] = G[5].b; float s[6]; s[0] = G[0].b; s[1] = G[2].r; s[2] = G[3].g; s[3] = G[4].b; s[4] = G[4].r; s[5] = G[5].g;
      for (int d = 0; d < 6; d++) { if (e[d] > 0.) { float r = seg(c, cornerOf((d + 5) % 6), cornerOf(d)) - e[d] * .05; best = smin(best, r, .22); fl = max(fl, e[d]); } if (s[d] > 0.) { vec2 k = cornerOf(d); float r = seg(c, k, k * 2.) - s[d] * .05; best = smin(best, r, .22); fl = max(fl, s[d]); } }
      return vec2(best, fl);
    }`;
  /* Mountains have a crest that runs from each peak to the next one beside it, and fall away from it; hills are soft mounds */
  const FS_HEIGHT = GL_LAND + `
    varying vec2 vUv;
    void main() {
      vec2 p = uRect.xy + vUv / uRect.zw, q = warp(p); ivec2 h0 = hexAt(q); float W = 0., L = 0., hl = 0., mo = 0., du = 0., tw = 0., so = 0., fl = 0., ma = 0., oas = 0., crest = 9., tall = 0., tws = 0., hf = 0.;
      vec2 qm = q + vec2(gn(p * 2.3 + 31.), gn(p * 2.3 + 47.)) * .13 + vec2(gn(p * 5.5 + 3.), gn(p * 5.5 + 4.)) * .05;
      for (int k = 0; k < 7; k++) {
        ivec2 h = k == 0 ? h0 : hexBy(h0, k - 1); vec4 d = hexD(h); vec4 u = floor(hexTex(tUse, h) * 255. + .5); vec2 m = hexMid(h); float r = length(q - m), w = max(0., 1. - r / 1.62); w *= w * w; W += w; bool twn = u.r > .5;
        if (d.r < 4.5) {
          L += w; if (d.g > .5 && d.g < 1.5) { float g = exp(-r * r * 1.9) * (.82 + .36 * rnd(h)); hl += g; vec2 o = vec2(rnd(h + 70) - .5, rnd(h + 90) - .5); hl += .34 * exp(-dot(q - m - o, q - m - o) * 7.) * (twn ? 0. : 1.); hf += w; }
          if (d.g > 1.5) { mo += w; float a = .84 + .42 * rnd(h + 7), rr = length(qm - m), c = rr; for (int e = 0; e < 6; e++) { if (hexD(hexBy(h, e)).g > 1.5 && hexD(hexBy(h, e)).r < 4.5) c = min(c, seg(qm, m, m + dirOf(e) * .8660254) + .10 * smoothstep(0., .8, rr)); } float wt = exp(-rr * 3.); tall += a * wt; tws += wt; crest = min(crest, c); }
          if (d.r > 1.5 && d.r < 2.5) du += w; if (d.b > 2.5 && d.b < 3.5) ma += w; if (twn) tw += w; else if (u.g > .5) so += w; if (d.b > 3.5) oas = max(oas, smoothstep(.5, .12, length(p - m + vec2(.16, -.12))));
        } else fl += w * (d.r < 5.5 ? -.30 : d.r > 6.5 ? -.26 : -1.15);
      }
      L /= W; mo /= W; du /= W; tw /= W; so /= W; ma /= W; hf /= W; float bed = L < .999 ? fl / max(1e-4, W * (1. - L)) : -.3; bed += fbm(p * .8 + 40., 3) * .12;
      float n1 = gn(p * .42 + 11.), n2 = fbm(p * 1.4, 3), base = .125 + n1 * .035 + n2 * .03, on = smoothstep(.5, .66, L), M = smoothstep(.02, .7, mo), ft = smoothstep(.3, .72, tw), calm = max(ft, smoothstep(.3, .7, so) * .6);
      base = mix(base, .024 + n2 * .05 + gn(p * 3.7) * .045, smoothstep(.3, .8, ma)); { vec2 dd = p * mat2(.83, .55, -.55, .83); float sd = dd.x * 3.1 + gn(p * .7) * 2.6 + gn(p * 1.9) * .6, t = fract(sd * .5); float cr = t < .72 ? t / .72 : (1. - t) / .28; base += du * (1. - calm) * (.012 + cr * cr * .075 * (.6 + .5 * gn(p * .5 + 3.))); }
      // the land comes up slowly from the water, so there is room for a beach
      base *= .22 + .78 * smoothstep(.52, .97, L); float hill = min(hl, 1.25) * (.27 + .05 * n1) + hl * (ridge(p * 1.5 + 3., 3) - .35) * .13 * (1. - calm * .9) + hl * n2 * .05 * (1. - calm);
      float mt = 0.; if (crest < 3.) { float a = tall / max(tws, 1e-4), f = clamp(1. - crest / 1.0, 0., 1.), g = ridge(p * 1.15 + 20., 5), g2 = ridge(p * 2.9 + 8., 4); mt = a * (pow(f, 1.28) * 1.18 + smoothstep(.55, 1., f) * .16); mt += (g - .42) * .50 * f * (1.15 - f * .55) + (g2 - .4) * .09 * f; mt = max(mt, 0.) * smoothstep(.0, .16, f); }
      float h = mix(bed, base, smoothstep(.2, .7, L)); h += on * hill * (1. - M * .75) + smoothstep(.46, .7, L) * mt; h = mix(h, .13 + smoothstep(.1, .8, hf) * .235, ft * on); h = mix(h, -.10, oas);
      vec2 rv = river(q, h0); float wd = .024 + rv.y * .036, bank = 1. - smoothstep(wd * .5, wd + .19 + M * .2, rv.x); h *= mix(1., .42 + .58 * smoothstep(wd, .62, rv.x), smoothstep(.0, .05, h) * (1. - M) * (1. - ft)); h = mix(h, min(h, -.10), bank * bank * (3. - 2. * bank) * smoothstep(.36, .6, L));
      float wet = max(1. - smoothstep(.05, .62, rv.x), oas); gl_FragColor = vec4(h, wet, L, M);
    }`;
  const FS_NORMAL = `
    uniform sampler2D tH; varying vec2 vUv; float hh(vec2 p) { return max(texture2D(tH, wuv(p)).r, -.02); }
    void main() {
      vec2 p = uRect.xy + vUv / uRect.zw; float e = 1. / (uRect.z * float(textureSize(tH, 0).x)); float raw = texture2D(tH, vUv).r, h = hh(p); float l = texture2D(tH, wuv(p - vec2(e, 0.))).r, r = texture2D(tH, wuv(p + vec2(e, 0.))).r, u = texture2D(tH, wuv(p - vec2(0., e))).r, d = texture2D(tH, wuv(p + vec2(0., e))).r; vec3 n = normalize(vec3(l - r, 2. * e, u - d));
      float ao = 0., cv = 0.; for (int i = 0; i < 10; i++) { float a = float(i) * .6283 + rnd(ivec2(gl_FragCoord.xy)) * .6; vec2 v = vec2(cos(a), sin(a)); float m = 0.; for (int k = 1; k <= 4; k++) { float s = .05 * float(k * k); m = max(m, (hh(p + v * s) - h) / (s + .02)); } ao += atan(max(m, 0.)) * .6366; cv += hh(p + v * .1) - h; }
      gl_FragColor = vec4(n.xz * .5 + .5, clamp(1. - ao * .1 * 1.25, 0., 1.), clamp(.5 - cv * 1.6, 0., 1.));
    }`;
  /* the painting of the land. OUT picks what is written: 0 the colour, 1 which grain lies on it (grass, rock, sand, earth) */
  const fsPaint = out => GL_LAND + `
    uniform sampler2D tH, tN; varying vec2 vUv;
    vec3 C(int c) { return vec3(float(c >> 16), float(c >> 8 & 255), float(c & 255)) / 255.; }
    void main() {
      vec2 p = uRect.xy + vUv / uRect.zw, q = warp(p); vec4 H = texture2D(tH, vUv), nn = texture2D(tN, vUv); float h = H.r; vec2 nx = nn.rg * 2. - 1.; float ny = sqrt(max(0., 1. - dot(nx, nx))), slope = 1. - ny; ivec2 h0 = hexAt(q);
      float n1 = gn(p * .33 + 2.), n2 = fbm(p * 1.1 + 6., 3), n3 = fbm(p * 4.2, 3), n4 = gn(p * 13.); float W = 0., we[5]; for (int i = 0; i < 5; i++) we[i] = 0.; float wood = 0., rain = 0., mar = 0., oas = 0., town = 0., tone = 0.; vec3 pave = vec3(0.), useC = vec3(0.); float useA = 0., soil = 0., rocky = 0.;
      for (int k = 0; k < 7; k++) {
        ivec2 hx = k == 0 ? h0 : hexBy(h0, k - 1); vec4 d = hexD(hx), u = floor(hexTex(tUse, hx) * 255. + .5); if (d.r > 4.5) continue; vec2 m = hexMid(hx); float r = length(q - m), w = max(0., 1. - r / 1.5); w *= w * w; int T = int(d.r + .5); float wt = w * (1. + .75 * gn(p * 2.6 + float(T) * 9.)); wt = max(wt, 0.); wt *= wt; we[T] += wt; W += w;
        if (d.b > .5 && d.b < 1.5) wood += w; else if (d.b > 1.5 && d.b < 2.5) rain += w; else if (d.b > 2.5 && d.b < 3.5) mar += w; else if (d.b > 3.5) oas = max(oas, smoothstep(1.15, .3, length(p - m) + n3 * .12)); if (u.r > .5) { town += w; pave += w * (u.b < .5 ? C(0xa8916c) : u.b < 1.5 ? C(0xa39c90) : u.b < 2.5 ? C(0xcdb48c) : C(0xb9b2a4)); }
        if (u.g > .5 && k == 0) { int I = int(u.g + .5); vec2 c = q - m; float ed = max(abs(c.x), abs(c.x) * .5 + abs(c.y) * .866), in1 = smoothstep(.84, .7, ed + n3 * .05), a = rnd(hx) * 3.14; vec2 g = mat2(cos(a), sin(a), -sin(a), cos(a)) * (p - m);
          if (I == 1) { useC = C(0x8f7444); useA = in1 * .75; soil = in1; } else if (I == 5 || I == 6 || I == 14) { useC = I == 6 ? C(0xb9b0a0) : C(0x8d7a62); useA = smoothstep(.62, .3, length(p - m) + n3 * .15) * .8; soil = useA; } else if (I == 3) { useC = C(0x9aa654); useA = in1 * .3; } else if (I == 11) { useC = C(0x8f9a4a); useA = in1 * .45; soil = in1 * .3; } else if (I == 15) { useC = C(0x86b04a); useA = in1 * .6; } else if (I == 13) { useC = C(0xb09a72); useA = smoothstep(.5, .25, length(p - m) + n3 * .1) * .85; soil = useA; } }
      }
      float S = we[0] + we[1] + we[2] + we[3] + we[4] + 1e-5; W = max(W, 1e-4); wood /= W; rain /= W; mar /= W; town /= W; pave /= max(town * W, 1e-4);
      vec3 mead = mix(C(0x5d8a3c), C(0x7c9d48), smoothstep(-.4, .5, n2 + n1 * .5)); mead = mix(mead, C(0x467a38), smoothstep(.05, .6, -n1 + n3 * .3) * .6); mead = mix(mead, C(0x9fa956), smoothstep(.35, .8, n2 - n1 * .3) * .5); mead = mix(mead, C(0x5f9a52), smoothstep(.3, .7, gn(p * .9 + 60.)) * .4);
      vec3 step1 = mix(C(0xb5964a), C(0xcfb166), smoothstep(-.5, .5, n2)); step1 = mix(step1, C(0x97964a), smoothstep(-.1, .6, n1 + n3 * .35) * .7); step1 = mix(step1, C(0xbd8443), smoothstep(.3, .7, -n1 + n2 * .4) * .45);
      vec3 dune = mix(C(0xd6aa66), C(0xe6c583), smoothstep(-.4, .5, n2 + (nn.a - .5) * 1.2)); dune = mix(dune, C(0xc98c50), smoothstep(.2, .7, n1) * .5); vec3 moor = mix(C(0x7d7a55), C(0x928a62), smoothstep(-.4, .5, n2)); moor = mix(moor, C(0x8c6a86), smoothstep(.12, .55, n1 * .6 + n3 * .55) * .6); moor = mix(moor, C(0x5d6447), smoothstep(.2, .7, -n1) * .5);
      vec3 ice = mix(C(0xe6eef5), C(0xc4d7e8), smoothstep(-.3, .6, n2)); vec3 c = (mead * we[0] + step1 * we[1] + dune * we[2] + moor * we[3] + ice * we[4]) / S; float dw = we[2] / S, iw = we[4] / S, mw = we[3] / S, gw = (we[0] + we[1]) / S; if (S < 2e-5) c = C(0xcdbb8a);
      c = mix(c, C(0x5c9a3c), smoothstep(.15, .95, H.g) * (1. - iw) * (.32 + dw * .5) * smoothstep(.02, .1, h)); c = mix(c, mix(C(0x47662f), C(0x5b7a37), n3 * .5 + .5), smoothstep(.25, .75, wood) * (.72 - mw * .2)); c = mix(c, C(0x3c6a35), smoothstep(.25, .75, rain) * .75); c = mix(c, mix(C(0x5b6f3c), C(0x7d8049), n3 * .5 + .5), smoothstep(.25, .75, mar) * .8); c = mix(c, C(0x5fa040), oas * .9);
      // bare rock where it is steep, with layers in it; snow on what is high and not too steep
      vec3 rk = mix(C(0x7c7268), C(0x9f9484), smoothstep(-.5, .6, n2 + (nn.a - .5) * 1.8)); rk = mix(rk, C(0x8a7a5e), smoothstep(.1, .6, n1) * .5); rk = mix(rk, C(0x6f7a56), smoothstep(.35, .1, slope) * smoothstep(.75, .35, h) * .6); rk = mix(rk, mix(C(0xb0764a), C(0xd09a62), n3 * .5 + .5), dw); rk = mix(rk, C(0x74777f), mw * .7); rk = mix(rk, C(0x9fb0c2), iw * .8); rk *= .9 + .16 * sin(h * 34. + n2 * 4. + p.x * .6); float hm = H.a; rocky = smoothstep(.17, .36, slope + n3 * .08 + hm * .12) * smoothstep(.0, .06, h) * (1. - dw * .55 * (1. - hm)) * (1. - smoothstep(.45, .8, H.g) * (1. - smoothstep(.1, .5, hm))); c = mix(c, rk, rocky);
      float snow = smoothstep(.0, .2, h - (.92 - iw * .75 - mw * .34 + dw * .5) + n3 * .12 + (nn.a - .5) * .22) * smoothstep(.74, .46, slope - n3 * .06) * smoothstep(.3, .8, hm + iw); c = mix(c, mix(C(0xd5e2f0), C(0xf8fbff), smoothstep(.3, .7, nn.a + n3 * .2)), snow);
      c = mix(c, mix(C(0xb8a473), C(0x8c8a55), n3 * .5 + .5), smoothstep(.70, .93, H.g + n3 * .05) * smoothstep(.09, .02, h) * (1. - iw)); float bc = smoothstep(.082, .045, h + n3 * .018) * smoothstep(.42, .2, slope) * (1. - smoothstep(.1, .5, H.g) * .65) * (1. - mar * .8); c = mix(c, mix(C(0xead7a2), C(0xdcc188), n2 * .5 + .5), bc * (1. - iw)); vec3 bedC = mix(C(0xd9c795), C(0x7d9a86), smoothstep(-.04, -.32, h)); bedC = mix(bedC, C(0x4d6f78), smoothstep(-.3, -.8, h)); bedC = mix(bedC, C(0x8f8460), smoothstep(.3, .8, H.g) * .8); c = mix(c, bedC * (.92 + n3 * .14), smoothstep(.012, -.02, h));
      c = mix(c, useC * (.9 + n3 * .22), useA * smoothstep(.0, .03, h)); float tf = smoothstep(.34, .66, town + n3 * .10 + n2 * .06); tf *= 1. - .55 * smoothstep(.18, .5, n3 * .6 + n2 * .7); c = mix(c, C(0x7f9a4e), town * .35 * (1. - dw)); c = mix(c, pave * (.90 + n3 * .20 + n4 * .06), tf * smoothstep(.0, .03, h));
      // roads: from the middle of a tile to the middle of the next one that has a road
      vec4 u0; ivec2 hr = hexAt(p); u0 = floor(hexTex(tUse, hr) * 255. + .5); float road = 0.; if (u0.a > .5) { vec2 m = hexMid(hr), pr = p + vec2(gn(p * 1.9 + 3.), gn(p * 1.9 + 8.)) * .1; float dm = 9.; for (int d = 0; d < 6; d++) { ivec2 b = hexBy(hr, d); if (hexTex(tUse, b).a > .001) dm = min(dm, seg(pr, m, m + dirOf(d) * .9)); } road = smoothstep(.085, .05, dm + n3 * .014) * smoothstep(.0, .03, h); vec3 rc = u0.a > 1.5 ? C(0xa9a294) : C(0xc4a679); c = mix(c, rc * (.94 + n3 * .14), road * .92); c *= 1. - .16 * smoothstep(.13, .085, dm) * (1. - road); }
      c *= .90 + .2 * nn.a; c *= 1. + n4 * .025;
      ${out ? 'float g = gw + mw * .7 + oas, sa = dw + bc; float rr = max(rocky, soil * .15); float so2 = max(tf, road); vec4 o = vec4(g + soil * .5, 0., sa, 0.) * (1. - rr) * (1. - so2) + vec4(0., rr, 0., 0.) * (1. - so2) + vec4(0., 0., 0., so2); o *= 1. - snow * .8; if (h < 0.) o = vec4(0., 0., .7, 0.); gl_FragColor = clamp(o, 0., 1.);' : 'gl_FragColor = vec4(clamp(c, 0., 1.), 1.);'}
    }`;
  // where mountains keep the sun out: walk from each point toward the sun and see what stands in the way
  const FS_SUNV = `uniform sampler2D tH; uniform vec3 uSunD; varying vec2 vUv;
    void main() { vec2 p = uRect.xy + vUv / uRect.zw; float h = max(texture2D(tH, vUv).r, 0.) + .012, el = uSunD.y / max(.001, length(uSunD.xz)), o = 0.; vec2 d = normalize(uSunD.xz); float s = .06; for (int i = 0; i < 26; i++) { float k = max(texture2D(tH, wuv(p + d * s)).r, 0.); o = max(o, (k - h - el * s) / (.03 + s * .10)); s += .05 + s * .085; } gl_FragColor = vec4(vec3(1. - clamp(o, 0., 1.)), 1.); }`;
  // what has been uncovered (r), what is in sight now (g), what cannot open yet (b)
  const FS_VIS = `uniform sampler2D tSee; varying vec2 vUv; void main() { vec2 p = uRect.xy + vUv / uRect.zw; ivec2 h0 = hexAt(p); float a = 0., b = 0., c = 0.; for (int k = 0; k < 7; k++) { ivec2 h = k == 0 ? h0 : hexBy(h0, k - 1); vec4 d = onMap(h) ? texelFetch(tSee, h, 0) : vec4(0., 0., 1., 0.); float r = length(p - hexMid(h)); a = max(a, d.r * smoothstep(1.62, .72, r)); b = max(b, d.g * smoothstep(1.5, .7, r)); c = max(c, d.b * smoothstep(1.42, .92, r)); } gl_FragColor = vec4(a, b, c, 1.); }`;
  // tiles of noise: ripples (rg), soft clouds (b), fine grain (a); and the grains laid over the ground close up
  const GL_WRAP = `float gp(vec2 p, int per) { vec2 f0 = floor(p), f = p - f0, u = f * f * f * (f * (f * 6. - 15.) + 10.); ivec2 i = ivec2(f0); ivec2 a = ((i % per) + per) % per, b = (a + 1) % per; return 1.55 * mix(mix(gd(a, f), gd(ivec2(b.x, a.y), f - vec2(1., 0.)), u.x), mix(gd(ivec2(a.x, b.y), f - vec2(0., 1.)), gd(b, f - vec2(1., 1.)), u.x), u.y); }
    float fp(vec2 p, int per, int o) { float s = 0., a = .5; for (int i = 0; i < o; i++) { s += gp(p, per) * a; p = p * 2. + 0.; per *= 2; a *= .5; } return s; }
    float gq(vec2 p, ivec2 per) { vec2 f0 = floor(p), f = p - f0, u = f * f * f * (f * (f * 6. - 15.) + 10.); ivec2 i = ivec2(f0); ivec2 a = ((i % per) + per) % per, b = (a + 1) % per; return 1.55 * mix(mix(gd(a, f), gd(ivec2(b.x, a.y), f - vec2(1., 0.)), u.x), mix(gd(ivec2(a.x, b.y), f - vec2(0., 1.)), gd(b, f - vec2(1., 1.)), u.x), u.y); }
    vec2 cell(vec2 p, int per, out float id) { ivec2 i = ivec2(floor(p)); float a = 9., b = 9.; id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { ivec2 c = i + ivec2(x, y), w = ((c % per) + per) % per; vec2 o = vec2(rnd(w), rnd(w + 511)); float d = length(vec2(c) + .12 + o * .76 - p); if (d < a) { b = a; a = d; id = rnd(w + 97); } else if (d < b) b = d; } return vec2(a, b); }`;
  const FS_NOISE = GL_WRAP + `varying vec2 vUv; float rip(vec2 u) { return fp(u * 9., 9, 3) + .5 * (1. - abs(gp(u * 14., 14))); } void main() { float e = 1. / 512.; float c = rip(vUv), dx = rip(vUv + vec2(e, 0.)) - c, dy = rip(vUv + vec2(0., e)) - c; float b = fp(vUv * 4., 4, 5) * .9 + .5, bi = 0., a = .5; { vec2 p = vUv * 5.; int per = 5; for (int i = 0; i < 5; i++) { bi += (1. - abs(gp(p, per))) * a; p *= 2.; per *= 2; a *= .5; } } gl_FragColor = vec4(clamp(vec2(dx, dy) * 9. * .5 + .5, 0., 1.), clamp(b, 0., 1.), clamp(bi * 1.02 - .1, 0., 1.)); }`;
  const FS_DET = GL_WRAP + `varying vec2 vUv; void main() { vec2 u = vUv; float id, k;
    float g = 0.; { vec2 w = u + vec2(gp(u * 7., 7), gp(u * 7. + 3., 7)) * .02; g = max(g, gq(vec2(w.x, w.y) * vec2(150., 34.), ivec2(150, 34))); g = max(g, gq(vec2(w.x + w.y, w.y - w.x) * vec2(110., 26.), ivec2(110, 26)) * .9); g = max(g, gq(vec2(w.x - w.y, w.y + w.x) * vec2(105., 24.) + 7., ivec2(105, 24)) * .9); g = .30 + g * .62 + .16 * fp(u * 9., 9, 4) + .10 * gp(u * 31., 31); }
    float r = 0.; { float a = .55; vec2 p = u * 7.; int per = 7; for (int i = 0; i < 5; i++) { r += (1. - abs(gp(p, per))) * a; p *= 2.; per *= 2; a *= .5; } vec2 c = cell(u * 11. + gp(u * 9., 9) * .5, 11, id); r = r * .75 + .3 * smoothstep(.0, .16, c.y - c.x) - .02; }
    float s = .5 + .36 * sin((u.y * 44. + gp(u * 5., 5) * 1.6 + gp(u * 11., 11) * .5) * 6.2831) * (.6 + .4 * gp(u * 7. + 2., 7)) + gp(u * 120., 120) * .09;
    vec2 c = cell(u * 30., 30, id); k = smoothstep(.03, .22, c.y - c.x) * (.62 + .38 * id) * (1. - c.x * .35) + gp(u * 60., 60) * .06; gl_FragColor = vec4(clamp(vec4(g, r, s, k), 0., 1.)); }`;

  /* ---------- the ground as it is drawn: land, sea and rivers in one go, with borders, ranges and the grid painted on ---------- */
  const VS_GROUND = GL_HEX + `attribute vec2 off; uniform sampler2D tH, tVis; uniform float uCs; varying vec3 vP; void main() { vec2 p = off + position.xy * uCs; float h = max(texture2D(tH, wuv(p)).r, 0.) * smoothstep(.02, .5, texture2D(tVis, wuv(p)).r); vP = vec3(p.x, h, p.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
  const FS_GROUND = q => GL_HEX + GL_LIGHT + `
    uniform sampler2D tH, tN, tA, tW, tDet, tOwn, tPaint; uniform float uGrid, uWash; uniform vec4 uHover, uSel; uniform vec3 uSelC; varying vec3 vP;
    float side(vec2 c, int d) { return .8660254 - dot(c, dirOf(d)); }
    void main() {
      vec2 p = vP.xz, uv = wuv(p); vec4 vis = texture2D(tVis, uv); if (vis.r < .015) { gl_FragColor = vec4(finish(uSkyC * vec3(.02, .022, .05), vP), 1.); return; }
      vec4 H = texture2D(tH, uv), nn = texture2D(tN, uv); float h = H.r; vec2 nx = nn.rg * 2. - 1.; vec3 N = vec3(nx.x, sqrt(max(.02, 1. - dot(nx, nx))), nx.y); vec3 alb = texture2D(tA, uv).rgb; vec3 V = normalize(uCam - vP); vec3 col; float near = 1. - uZoom;
      if (h > 0.) {
        ${q.det ? `vec4 w = texture2D(tW, uv); vec4 de = texture2D(tDet, p * .27); float ws = w.x + w.y + w.z + w.w; if (w.w > .05) de.a = texture2D(tDet, p * .93).a * .8 + .16; if (w.y > .08) { float yy = vP.y * .9; vec2 an = abs(N.xz) + .001; an /= an.x + an.y; de.g = mix(de.g, texture2D(tDet, vec2(p.y * .33, yy)).g * an.x + texture2D(tDet, vec2(p.x * .33, yy)).g * an.y, smoothstep(.95, .72, N.y)); de.g = mix(de.g, .5 + (de.g - .5) * 1.5, .7); } float l = dot(de, w) / max(ws, .05); float k = clamp(ws, 0., 1.) * (.35 + .65 * near + w.y * .3) * (1. - .55 * w.w * uZoom); alb *= mix(1., .62 + .76 * l, k * .82); alb = mix(alb, alb * vec3(1.05, 1.03, .92), (l - .5) * k * .6);` : ''}
        ${q.det > 1 ? `if (near > .05) { float e = .018; float lx = dot(texture2D(tDet, (p + vec2(e, 0.)) * .27), w), ly = dot(texture2D(tDet, (p + vec2(0., e)) * .27), w), l0 = dot(de, w); N = normalize(N + vec3(l0 - lx, 0., l0 - ly) * .55 * near * (1. + w.y)); float n2 = smoothstep(.62, 1., near); if (n2 > 0.) { float fi = dot(texture2D(tDet, p.yx * .83 + .37), w) / max(ws, .05); alb *= mix(1., .72 + .56 * fi, n2 * .7 * k); } }` : ''}
        alb *= alb; alb *= mix(1., .62, smoothstep(.045, .0, h)); float sun = sunAt(vP, N); col = lit(alb, vP, N, nn.b, sun);
      } else {
        float d = -h, rv = smoothstep(.35, .8, H.g); vec2 a = texture2D(tNoise, p * .17 + uT * vec2(.011, .006)).rg - .5, b = texture2D(tNoise, p * .41 + uT * vec2(-.013, .010)).rg - .5; vec2 rp = (a + b) * mix(.30, .16, uZoom); vec3 n = normalize(vec3(rp.x, 1., rp.y));
        vec3 bed = texture2D(tA, uv + rp * .0016).rgb; bed *= bed; vec3 tint = mix(vec3(.055, .37, .40), vec3(.010, .085, .21), smoothstep(.05, .75, d)); tint = mix(tint, vec3(.018, .19, .27), rv * .8); float inland = smoothstep(.72, .9, H.b), murky = 1. - exp(-d * mix(7., 24., max(rv, inland))); float sun = sunAt(vP, vec3(0., 1., 0.)); vec3 body = mix(bed * exp(-d * vec3(9., 3.2, 2.2)), tint * .72, murky);
        col = body * (uSunC * max(uSunD.y, 0.) * sun * .8 + uSkyC * .85) + body * lampAt(p) * .5; float fr = .03 + .5 * pow(1. - max(dot(n, V), 0.), 4.); col = mix(col, uSkyC * 1.05 + uSunC * .06, fr); vec3 R = normalize(uSunD + V); float sp = pow(max(dot(n, R), 0.), 420.) * 1.5 + pow(max(dot(n, R), 0.), 60.) * .05; col += uSunC * sp * sun * (1. - rv * .6); col += lampAt(p + rp * .6) * .10 * (1. + 2. * max(rp.y + .1, 0.));
        float fo = texture2D(tNoise, p * .33 + uT * .004).a, s = d / .13; float ln = fract(s * .8 + uT * .10 + fo * .55), foam = smoothstep(.80, .97, ln) * smoothstep(1.35, .2, s) * smoothstep(.35, .62, fo) * (1. - rv) + smoothstep(.024, .0, d) * (.25 + .6 * fo) * (1. - rv * .55); foam *= 1. - smoothstep(.72, .9, H.b); col = mix(col, (uSunC * .26 * sun + uSkyC * .62) * 1.15, clamp(foam, 0., 1.) * .8);
      }
      /* what is painted on the map: whose land it is, places to pick, the grid */
      ivec2 hx = hexAt(p); vec2 c = p - hexMid(hx); vec4 own = hexTex(tOwn, hx), pt = hexTex(tPaint, hx); int e1 = 0, e2 = 0; float s1 = 9., s2 = 9.; for (int d = 0; d < 6; d++) { float s = side(c, d); if (s < s1) { s2 = s1; e2 = e1; s1 = s; e1 = d; } else if (s < s2) { s2 = s; e2 = d; } }
      vec3 up = uSunC * max(uSunD.y, 0.) * .32 + uSkyC * .55 + .10 + .25 * uNight; float seen = smoothstep(.4, .9, vis.r);
      if (own.a > .004) { ivec2 b1 = hexBy(hx, e1), b2 = hexBy(hx, e2); float o1 = abs(hexTex(tOwn, b1).a - own.a), o2 = abs(hexTex(tOwn, b2).a - own.a); float a1 = o1 > .002 ? s1 : 9., a2 = o2 > .002 ? s2 : 9., m = min(a1, a2); vec3 oc = own.rgb * own.rgb; float wd = mix(.052, .11, uZoom); float ln = smoothstep(wd + .02, wd, m) * smoothstep(-.01, .008, m); float gl = smoothstep(.52, .0, m); col = mix(col, oc * up * 1.25, (gl * gl * .42 + uWash * .34) * seen); col = mix(col, oc * (up * 1.5 + .22), ln * .92 * seen); col = mix(col, col * .55, smoothstep(.03, .0, abs(m - wd - .035)) * .4 * seen); }
      if (pt.a > .004) { ivec2 b1 = hexBy(hx, e1), b2 = hexBy(hx, e2); float d1 = hexTex(tPaint, b1).a > .004 ? 9. : s1, d2 = hexTex(tPaint, b2).a > .004 ? 9. : s2, m = min(d1, d2); vec3 pc = pt.rgb * pt.rgb; float edge = smoothstep(.075, .045, m), inn = smoothstep(.5, .0, s1); col = mix(col, pc * (up + .3), pt.a * (.26 + .22 * inn)); col = mix(col, pc * 1.5 + .06, edge * .95 * min(1., pt.a * 1.6)); }
      float gr = smoothstep(.024, .010, s1) * uGrid; col = mix(col, col * .55 + vec3(.05) * up, gr * .55 * seen);
      { vec2 hv = p - uHover.xy; float r = length(hv); if (uHover.z > 0. && r < 1.2) { ivec2 hh = hexAt(uHover.xy); if (hh == hx) { float ed = smoothstep(.07, .045, s1) * smoothstep(.0, .012, s1); col = mix(col, vec3(1.25, 1.1, .75) * (.45 + up * .5), ed * uHover.z); col += vec3(.05, .045, .03) * uHover.z * smoothstep(.5, .0, s1); } } }
      if (uSel.w > 0.) { vec2 sv = p - uSel.xy; float r = length(sv), a = atan(sv.y, sv.x); if (r < .9) { float rg = smoothstep(.030, .010, abs(r - uSel.z)), ds = smoothstep(.25, .45, .5 + .5 * sin(a * 10. + uT * 1.6)); col = mix(col, uSelC * (.6 + up * .6), rg * (.3 + .7 * ds) * uSel.w); col += uSelC * .10 * uSel.w * smoothstep(uSel.z + .05, .0, r); } }
      col = recall(col, smoothstep(.25, .85, vis.g)); gl_FragColor = vec4(finish(col * smoothstep(.0, .45, vis.r), vP), 1.);
    }`;

  /* ---------- the Murk: a slow sea of fog over everything nobody has lit yet, gold where it meets the light ---------- */
  const GL_FOG = `
    // height of the heaped fog, 0 to 1: big slow rolls, smaller ones on their backs
    float heap(vec2 p) { vec2 w = texture2D(tNoise, p * .012 + uT * .0006).rg - .5; vec2 q = p + w * 5.; float a = texture2D(tNoise, q * .019 + uT * vec2(.0011, .0006)).a, b = texture2D(tNoise, q * .047 - uT * vec2(.0017, -.0011)).a; return a * .66 + b * .34; }`;
  const VS_MURK = GL_HEX + `attribute vec2 off; uniform float uCs, uLay; uniform sampler2D tVis, tNoise; varying vec3 vP; varying float vT;` + GL_FOG + `
    void main() { vec2 p = off + position.xy * uCs; vec4 v = texture2D(tVis, wuv(p)); float n = heap(p), m = 1. - v.r; float y = (.06 + n * n * 1.35) * smoothstep(.05, .8, m) * (.7 + .3 * v.b) + uLay * .09; y = max(y, .05); vT = n; vP = vec3(p.x, y, p.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
  const FS_MURK = GL_HEX + GL_LIGHT + `uniform float uLay, uLays; varying vec3 vP; varying float vT;` + GL_FOG + `
    float nz(vec2 p) { return heap(p) * .84 + texture2D(tNoise, p * .13 + uT * vec2(.003, .002)).a * .16; }
    void main() {
      vec2 p = vP.xz; vec4 v = texture2D(tVis, wuv(p)); float m = 1. - v.r; if (m < .02) discard; float n = nz(p), e = .12, nx = nz(p + vec2(e, 0.)), ny = nz(p + vec2(0., e)); vec3 N = normalize(vec3((n - nx) * 1.9, e * 1.15, (n - ny) * 1.9));
      float wisp = texture2D(tNoise, p * .21 + uT * vec2(-.006, .004)).a, a = smoothstep(.22, .74, m + (n - .5) * .7 + (wisp - .5) * .5 * (1. - m * .7) - uLay * .16 * (1. - m)); a *= mix(1., smoothstep(.40, .74, n), step(.5, uLay)); if (a < .01) discard; float d = max(dot(N, uSunD), 0.), t = smoothstep(.25, .8, n);
      vec3 deep = mix(vec3(.0035, .006, .020), vec3(.040, .066, .165), t * t); deep = mix(deep, mix(vec3(.002, .003, .012), vec3(.018, .024, .082), t * t), v.b); vec3 c = deep * (uSkyC * 2.2 + .3) + mix(vec3(.23, .27, .42), vec3(.08, .09, .20), v.b) * uSunC * d * t * t * t * .95;
      float rim = smoothstep(.0, .3, 1. - m) * smoothstep(1., .35, 1. - m); vec3 gold = mix(vec3(1., .38, .08), vec3(1., .70, .34), t); c = mix(c, c * .6 + gold * (.08 + 1.15 * t * t * t + .35 * wisp * wisp) * (.75 + .8 * uNight), rim * .9); c += lampAt(p) * .32 * (.3 + t);
      float vein = pow(1. - abs(texture2D(tNoise, p * .034 + uT * .0007).b * 2. - 1.), 9.); c += vec3(.05, .08, .36) * vein * v.b * (.20 + .2 * sin(uT * .4 + p.x * .3)); gl_FragColor = vec4(finish(c, vP), a * (uLay > .5 ? .5 : 1.));
    }`;

  function initLand() {
    const M = S.map, Q = QUAL[X.q], G = LD.mg, x0 = -G - SQ3 / 2, z0 = -G - 1, wx = (MW + .5) * SQ3 + G * 2, wz = (MH - 1) * 1.5 + 2 + G * 2, max = X.r.capabilities.maxTextureSize, ppu = Math.min(Q.ppu, max / wx, 4096 / wx), w = Math.round(wx * ppu), h = Math.round(wz * ppu);
    freeLand(); LD.ppu = ppu; LD.x0 = x0; LD.z0 = z0; LD.wx = wx; LD.wz = wz; U.uRect.value.set(x0, z0, 1 / wx, 1 / wz); U.uMap.value.set(MW, MH); U.uSeed.value = S.seed % 65521;
    const hf = { type: T3.HalfFloatType }, dt = () => { const t = new T3.DataTexture(new Uint8Array(MN * 4), MW, MH, T3.RGBAFormat); t.minFilter = t.magFilter = T3.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }; LD.hex = dt(); LD.flow = dt(); LD.use = dt(); LD.see = dt(); LD.own = dt(); LD.paint = dt();
    LD.rtH = target(w, h, hf); LD.rtN = target(w, h); LD.rtA = target(w, h, { generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter }); LD.rtW = target(w, h, { generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter }); LD.rtS = target(Math.min(w, 1100), Math.min(w, 1100) * wz / wx); LD.rtV = target(wx * 6, wz * 6); LD.rtL = target(wx * 7, wz * 7);
    for (const t of [LD.rtA, LD.rtN]) t.texture.anisotropy = Math.min(4, X.r.capabilities.getMaxAnisotropy()); if (!LD.rtNo) { const rp = { wrapS: T3.RepeatWrapping, wrapT: T3.RepeatWrapping, generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter }; LD.rtNo = target(512, 512, rp); LD.rtDe = target(1024, 1024, rp); LD.rtDe.texture.anisotropy = 4; pass(bake(FS_NOISE), LD.rtNo); pass(bake(FS_DET), LD.rtDe); }
    const set = (k, t) => { U[k].value = t.texture || t; }; set('tHex', LD.hex); set('tFlow', LD.flow); set('tUse', LD.use); set('tOwn', LD.own); set('tPaint', LD.paint); set('tH', LD.rtH); set('tN', LD.rtN); set('tA', LD.rtA); set('tW', LD.rtW); set('tVis', LD.rtV); set('tLit', LD.rtL); set('tSunV', LD.rtS); set('tNoise', LD.rtNo); set('tDet', LD.rtDe);
    if (!LD.mH) { LD.mH = bake(FS_HEIGHT); LD.mN = bake(FS_NORMAL); LD.mA = bake(fsPaint(0)); LD.mW = bake(fsPaint(1)); LD.mS = bake(FS_SUNV); LD.uSee = { value: null }; LD.mV = bake(FS_VIS, { tSee: LD.uSee }); } LD.uSee.value = LD.see;
    { const f = LD.flow.image.data; f.fill(0); for (const R of M.rivers) for (let i = 0; i < R.length - 1; i++) { const e = cornerNext(R[i]).find(q => q[0] === R[i + 1]); if (!e) continue; let a = e[1], d = dirTo(e[1], e[2]); if (d > 2) { a = e[2]; d -= 3; } f[a * 4 + d] = Math.max(f[a * 4 + d], 70 + Math.min(185, i * 12)); } LD.flow.needsUpdate = true; }
    for (let t = 0; t < MN; t++) landTile(t); LD.hex.needsUpdate = LD.use.needsUpdate = true; bakeAll(); meshLand(); LD.sees = new Float32Array(MN * 3); seeAll(true); paintOwners(); SKY.dirty = true; LD.dirty.clear();
  }
  function freeLand() { for (const k of ['rtH', 'rtN', 'rtA', 'rtW', 'rtS', 'rtV', 'rtL', 'hex', 'flow', 'use', 'see', 'own', 'paint']) if (LD[k]) { LD[k].dispose(); LD[k] = null; } if (LD.gm) { X.scene.remove(LD.gm); for (const m of LD.mk) X.scene.remove(m); for (const g of LD.geo) g.dispose(); LD.gm = null; } }
  const styleOf = r => ['timber', 'stone', 'clay'].indexOf(FACS[S.realms[r].fac].style);
  // the few numbers about a tile that the painting of the land needs
  function landTile(t) { const M = S.map, a = LD.hex.image.data, b = LD.use.image.data, i = t * 4; a[i] = M.terr[t]; a[i + 1] = M.rel[t]; a[i + 2] = M.cov[t]; a[i + 3] = M.nat[t]; const town = S.ward[t] && !isWater(M.terr[t]), r = realmAt(t); b[i] = town ? S.ward[t] : S.vil[t] >= 0 ? 9 : 0; b[i + 1] = S.imp[t]; b[i + 2] = r >= 0 ? styleOf(r) : 0; b[i + 3] = S.road[t] ? (S.age > 1 ? 2 : 1) : 0; }
  // the land changed on these tiles: paint them again at the next frame
  function touchLand(...ts) { for (const t of ts) if (t >= 0) LD.dirty.add(t); }
  function bakeAll() { pass(LD.mH, LD.rtH); pass(LD.mN, LD.rtN); pass(LD.mA, LD.rtA); pass(LD.mW, LD.rtW); readLand(); }
  function bakeSome() {
    if (!LD.dirty.size) return false; const L = [...LD.dirty]; LD.dirty.clear(); for (const t of L) landTile(t); LD.hex.needsUpdate = LD.use.needsUpdate = true; const done = new Set(), P = LD.ppu, W1 = LD.rtH.width, H1 = LD.rtH.height;
    for (const t of L) { if (done.has(t)) continue; let ax = 1e9, az = 1e9, bx = -1e9, bz = -1e9; const st = [t]; done.add(t); while (st.length) { const a = st.pop(), x = hexX(a), z = hexZ(a); ax = Math.min(ax, x); bx = Math.max(bx, x); az = Math.min(az, z); bz = Math.max(bz, z); for (const b of L) if (!done.has(b) && hexDist(a, b) < 5) { done.add(b); st.push(b); } }
      const box = m => { const x = Math.max(0, Math.floor((ax - m - LD.x0) * P)), y = Math.max(0, Math.floor((az - m - LD.z0) * P)), x2 = Math.min(W1, Math.ceil((bx + m - LD.x0) * P)), y2 = Math.min(H1, Math.ceil((bz + m - LD.z0) * P)); return [x, y, x2 - x, y2 - y]; }; const a = box(2), b = box(3); pass(LD.mH, LD.rtH, a); pass(LD.mN, LD.rtN, b); pass(LD.mA, LD.rtA, b); pass(LD.mW, LD.rtW, b); readLand(b); }
    SKY.dirty = true; X.dirtySh = true; return true;
  }
  /* the heights also come back to the script, so houses and people know where the ground is */
  function readLand(box) {
    const gl = X.gl, r = X.r, W1 = LD.rtH.width, H1 = LD.rtH.height; if (!LD.cpu || LD.cw !== W1 || LD.ch !== H1) { LD.cw = W1; LD.ch = H1; LD.cpu = new Float32Array(W1 * H1); LD.wetC = new Uint8Array(W1 * H1); } const [x, y, w, h] = box || [0, 0, W1, H1]; if (w < 1 || h < 1) return; const b = new Float32Array(w * h * 4), old = r.getRenderTarget(); r.setRenderTarget(LD.rtH); gl.readPixels(x, y, w, h, gl.RGBA, gl.FLOAT, b); r.setRenderTarget(old);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (y + j) * W1 + x + i, q = (j * w + i) * 4; LD.cpu[k] = b[q]; LD.wetC[k] = b[q + 1] * 255; }
  }
  function rawY(x, z) { if (!LD.cpu) return 0; const u = (x - LD.x0) * LD.ppu - .5, v = (z - LD.z0) * LD.ppu - .5, i = cl(Math.floor(u), 0, LD.cw - 2), j = cl(Math.floor(v), 0, LD.ch - 2), a = cl(u - i, 0, 1), b = cl(v - j, 0, 1), k = j * LD.cw + i, H = LD.cpu; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + LD.cw] * (1 - a) + H[k + LD.cw + 1] * a) * b; }
  const groundY = (x, z) => Math.max(0, rawY(x, z));
  const wetAt = (x, z) => { const i = cl(Math.round((x - LD.x0) * LD.ppu), 0, LD.cw - 1), j = cl(Math.round((z - LD.z0) * LD.ppu), 0, LD.ch - 1); return LD.wetC[j * LD.cw + i] / 255; };

  /* ---------- the squares of ground ---------- */
  function meshLand() {
    const Q = QUAL[X.q], cs = LD.cs, nx = Math.ceil(LD.wx / cs), nz = Math.ceil(LD.wz / cs); LD.nx = nx; LD.nz = nz; LD.geo = [];
    const patch = n => { const g = new T3.InstancedBufferGeometry(), v = new Float32Array((n + 1) * (n + 1) * 3), ix = new (n > 254 ? Uint32Array : Uint16Array)(n * n * 6); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const k = (j * (n + 1) + i) * 3; v[k] = i / n; v[k + 1] = j / n; } let q = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if ((i + j) & 1) { ix[q++] = a; ix[q++] = c; ix[q++] = b; ix[q++] = b; ix[q++] = c; ix[q++] = d; } else { ix[q++] = a; ix[q++] = c; ix[q++] = d; ix[q++] = a; ix[q++] = d; ix[q++] = b; } } g.setAttribute('position', new T3.BufferAttribute(v, 3)); g.setIndex(new T3.BufferAttribute(ix, 1)); return g; };
    const inst = g => { const a = new T3.InstancedBufferAttribute(new Float32Array(nx * nz * 2), 2); a.setUsage(T3.DynamicDrawUsage); g.setAttribute('off', a); g.instanceCount = 0; LD.geo.push(g); return g; }; LD.gg = Q.seg.map(s => inst(patch(Math.round(s * cs)))); LD.gk = Q.seg.map(s => inst(patch(Math.max(6, Math.round(s * cs * .45)))));
    const cs1 = { uCs: { value: cs } }; LD.gmat = shader(VS_GROUND, FS_GROUND(Q), cs1); LD.gm = new T3.Mesh(LD.gg[0], LD.gmat); LD.gm.frustumCulled = false; LD.gm.matrixAutoUpdate = false; LD.gm.renderOrder = 0; X.scene.add(LD.gm);
    LD.mk = []; for (let i = 0; i < Q.murk; i++) { const m = new T3.Mesh(LD.gk[0], shader(VS_MURK, FS_MURK, { uCs: cs1.uCs, uLay: { value: i }, uLays: { value: Q.murk } }, { transparent: true, depthWrite: i === 0 })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 50 + i; X.scene.add(m); LD.mk.push(m); }
  }
  // which squares are in view, and how finely to draw them
  function cullLand() {
    const C = X.cam, f = X.fr || (X.fr = new T3.Frustum()), cs = LD.cs, b = X.bx || (X.bx = new T3.Box3()), lod = CAM.d < 12 ? 0 : CAM.d < 24 ? 1 : 2, g = LD.gg[lod], k = LD.gk[lod], A = g.attributes.off.array, B = k.attributes.off.array; let n = 0, m = 0; f.setFromProjectionMatrix(X.vpm);
    for (let j = 0; j < LD.nz; j++) for (let i = 0; i < LD.nx; i++) { const x = LD.x0 + i * cs, z = LD.z0 + j * cs; b.min.set(x, 0, z); b.max.set(x + cs, 1.7, z + cs); if (!f.intersectsBox(b)) continue; const u = LD.cover ? LD.cover[j * LD.nx + i] : 3; if (u & 1) { A[n * 2] = x; A[n * 2 + 1] = z; n++; } if (u & 2) { B[m * 2] = x; B[m * 2 + 1] = z; m++; } }
    g.attributes.off.needsUpdate = k.attributes.off.needsUpdate = true; g.instanceCount = n; k.instanceCount = m; LD.gm.geometry = g; for (const q of LD.mk) { q.geometry = k; q.visible = m > 0; }
  }

  /* ---------- what the player can see. Each tile eases toward what it should be, so fog melts instead of switching ---------- */
  function seeAll(now) { const R = S.realms[VIEW()], d = LD.see.image.data, s = LD.sees; for (let t = 0; t < MN; t++) { const a = R.seen[t] || LD.all ? 1 : 0, b = R.vis[t] || LD.all ? 1 : 0, c = deepMurk(t) && !LD.all ? 1 : 0; if (now) { s[t * 3] = a; s[t * 3 + 1] = b; s[t * 3 + 2] = c; d[t * 4] = a * 255; d[t * 4 + 1] = b * 255; d[t * 4 + 2] = c * 255; } } LD.see.needsUpdate = true; LD.seeing = true; coverage(); if (now) { pass(LD.mV, LD.rtV); LD.seeing = false; } }
  // squares with nothing uncovered need no ground, squares with no fog need no Murk
  function coverage() { const c = LD.cover = new Uint8Array(LD.nx * LD.nz), R = S.realms[VIEW()]; for (let j = 0; j < LD.nz; j++) for (let i = 0; i < LD.nx; i++) c[j * LD.nx + i] = 0; const put = (x, z, v) => { const i = Math.floor((x - LD.x0) / LD.cs), j = Math.floor((z - LD.z0) / LD.cs); if (i >= 0 && j >= 0 && i < LD.nx && j < LD.nz) c[j * LD.nx + i] |= v; }; for (let t = 0; t < MN; t++) { const x = hexX(t), z = hexZ(t), s = R.seen[t] || LD.all, v = s ? 1 : 2; for (const [a, b] of [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4], [1, 1], [-1, 1], [1, -1], [-1, -1]]) put(x + a, z + b, v); } for (let j = 0; j < LD.nz; j++) for (let i = 0; i < LD.nx; i++) if (!i || !j || i > LD.nx - 2 || j > LD.nz - 2) c[j * LD.nx + i] |= 2; }
  function seeStep(dt) {
    if (!LD.seeing) return false; const R = S.realms[VIEW()], d = LD.see.image.data, s = LD.sees; let on = false; const ka = dt * 1.5, kb = dt * 3;
    for (let t = 0; t < MN; t++) { const a = R.seen[t] || LD.all ? 1 : 0, b = R.vis[t] || LD.all ? 1 : 0, c = deepMurk(t) && !LD.all ? 1 : 0, i = t * 3; const mv = (k, to, v) => { const q = s[i + k]; if (q === to) return; s[i + k] = q < to ? Math.min(to, q + v) : Math.max(to, q - v); d[t * 4 + k] = sm(s[i + k]) * 255; on = true; }; if (!(LD.hold && LD.hold.has(t))) { mv(0, a, ka); mv(1, b, kb); } mv(2, c, dt * .5); }
    LD.see.needsUpdate = true; pass(LD.mV, LD.rtV); if (!on && !(LD.hold && LD.hold.size)) LD.seeing = false; return true;
  }
  // whose land is whose, in colour, for the border lines
  function paintOwners() { const d = LD.own.image.data, R = S.realms[VIEW()]; for (let t = 0; t < MN; t++) { const r = realmAt(t), i = t * 4; if (r < 0 || !(R.seen[t] || LD.all)) { d[i + 3] = 0; continue; } const c = hexC(FACS[S.realms[r].fac].c), k = S.dark[t] ? .45 : 1; d[i] = c[0] * 255 * k; d[i + 1] = c[1] * 255 * k; d[i + 2] = c[2] * 255 * k; d[i + 3] = 40 + r * 20; } LD.own.needsUpdate = true; }
  // colours laid on tiles: where a unit can go, where a ward would do well. L: Map of tile -> [colour, strength]
  function paintTiles(L) { const d = LD.paint.image.data; d.fill(0); if (L) for (const [t, [c, a]] of L) { const q = hexC(c), i = t * 4; d[i] = q[0] * 255; d[i + 1] = q[1] * 255; d[i + 2] = q[2] * 255; d[i + 3] = Math.max(2, a * 255); } LD.paint.needsUpdate = true; }

  /* ---------- lamps: every fire in the world as a soft round glow in one small picture of the map ---------- */
  function lampsInit() { const g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const n = 900; LD.la = new T3.InstancedBufferAttribute(new Float32Array(n * 3), 3); LD.lc = new T3.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('at', LD.la); g.setAttribute('co', LD.lc); LD.lg = g; const m = new T3.Mesh(g, shader('uniform vec4 uRect; attribute vec3 at, co; varying vec2 vQ; varying vec3 vC; void main() { vQ = position.xy; vC = co; vec2 p = (at.xy + position.xy * at.z - uRect.xy) * uRect.zw; gl_Position = vec4(p * 2. - 1., 0., 1.); }', 'varying vec2 vQ; varying vec3 vC; void main() { float r = length(vQ), f = max(0., 1. - r); gl_FragColor = vec4(vC * (f * f * .75 + f * f * f * f * .6), 1.); }', {}, { transparent: true, depthTest: false, depthWrite: false, blending: T3.AdditiveBlending })); m.frustumCulled = false; LD.ls = new T3.Scene(); LD.ls.add(m); }
  function drawLamps(L) { if (!LD.lg) lampsInit(); const a = LD.la.array, c = LD.lc.array, n = Math.min(900, L.length); for (let i = 0; i < n; i++) { const q = L[i]; a[i * 3] = q[0]; a[i * 3 + 1] = q[1]; a[i * 3 + 2] = q[2]; c[i * 3] = q[3] * .42; c[i * 3 + 1] = q[4] * .42; c[i * 3 + 2] = q[5] * .42; } LD.la.needsUpdate = LD.lc.needsUpdate = true; LD.lg.instanceCount = n; const r = X.r, old = r.getRenderTarget(); r.setRenderTarget(LD.rtL); r.setClearColor(0, 1); r.clear(true, false, false); if (n) r.render(LD.ls, X.fsc); r.setRenderTarget(old); r.setClearColor(0x0b0e22, 1); }
  const sunPass = () => pass(LD.mS, LD.rtS);
