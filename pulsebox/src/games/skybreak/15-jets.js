/* ---------- 15-jets: jet models, paint, engine glow, cockpits ----------
   Every jet is modelled on a real-world fighter or attack jet (JT_DES): lofted fuselage cross-sections, intake ducts that blend
   into the body, airfoil-thick wings with separate flaperons, fins, stabilators and canards, petal nozzles, bubble or framed
   canopies with a seat inside, tip rails with missiles. Parts are flat triangle arrays merged per material and cached per jet + lod:
     lod 0/1: paint (canvas atlas + bump map; control surfaces and swing wings animate through morph targets), trim (vertex colours),
              canopy glass, glow (one additive shader mesh: afterburner plume + shock diamonds, nozzle heat, nav lights)  = 4 draw calls
     lod 2:   one vertex-coloured body + the glow mesh = 2 draw calls
   Extra meshes only while needed: shield bubble (on hits), lightning aura (that cosmetic).
   Jets face −Z, +X is the right wing, +Y up. Recipes are in fractions of look.len (and of the half span for wings and tails). */
const JT = { geo: new Map(), tex: new Map(), det: new Map(), mat: new Map(), thumbs: new Map(), env: null, glowMat: null, shieldGeo: null, w: null, w2: null };
const JT_LIGHT = { red: [1, .16, .12], green: [.2, 1, .35], white: [1, 1, 1], form: [.55, 1, .45] };
// fog helpers for the shader materials (same maths as three.js fog)
const JT_FOG_PARS = `
#ifdef USE_FOG
uniform vec3 fogColor; varying float vFd;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear; uniform float fogFar;
#endif
#endif
float fxFog() {
#ifdef USE_FOG
#ifdef FOG_EXP2
  return 1.0 - exp(-fogDensity * fogDensity * vFd * vFd);
#else
  return smoothstep(fogNear, fogFar, vFd);
#endif
#else
  return 0.0;
#endif
}`;
const JT_FOG_V = `
#ifdef USE_FOG
varying float vFd;
#endif`;
/* ---------- the 24 designs ----------
   f: fuselage stations [s (0 nose → 1 tail), half width, top, bottom, centre y, exponent top, exponent bottom, chine, tunnel]
   c: canopy [s0, s1, height above the spine, half width, 'b' bubble | 'f' framed | 't' tandem, gold tint]
   d: ducts / nacelles / pods, mirrored when x > 0: k [s, x, y, half width, half height, exponent], o open front, sp splitter, cn shock cone
   w: wing { y, d dihedral (deg, number or per segment), s [x (of half span), le s, te s], t thickness, h hinge, a aileron span, r tip rails, tt tip tanks, sw swing }
   v: fins [{ x, y, c cant, s [h (of len), le, te], r rudder span, all-moving }], hs: stabilators, cn: canards (same as wings, all-moving)
   nz: nozzles [{ x, y, s exit, r, l length, k 'p' petals | 's' serrated | 'r' rectangular | 'c' cold (no flame) }]
   vf: ventral fins [x, y, s0, s1, h, cant], bm: nose boom length, sc: factory scheme, ex: extra stores */
const JT_DES = {
  // Hawk-type advanced trainer
  j0: { sc: 'trainer', f: [[0, .003, .003, .003, -.014], [.05, .022, .02, .02, -.009], [.13, .036, .034, .03, -.004], [.25, .045, .05, .038, 0], [.42, .048, .054, .042, 0], [.62, .043, .048, .04, 0], [.85, .03, .033, .028, .004], [1, .022, .022, .02, .006]],
    c: [.12, .41, .046, .03, 't'], d: [{ k: [[.3, .044, .012, .013, .022, 2.6], [.4, .048, .006, .015, .025, 2.4], [.56, .03, 0, .01, .02, 2]], o: 1 }],
    w: { y: -.036, d: 3, s: [[0, .36, .66], [.16, .38, .66], [1, .58, .7]], t: .08, h: .76, a: [.55, .95] },
    v: [{ x: 0, s: [[0, .7, .97], [.19, .9, .99]], t: .07, r: [.03, .16] }], hs: { y: .004, d: 8, s: [[.1, .84, .98], [.44, .92, .99]], t: .06 },
    nz: [{ x: 0, y: .004, s: 1, r: .026, l: .05, k: 'c' }], vf: [[.018, -.03, .82, .95, .03, 40]], ex: 'ctr' },
  // F-86 Sabre: 1950s swept wing, nose intake
  j1: { sc: 'metal', f: [[0, .034, .03, .03, -.004], [.03, .04, .037, .037, -.002], [.18, .05, .05, .046, 0], [.4, .052, .05, .048, 0], [.7, .04, .04, .04, .004], [.95, .026, .026, .026, .008], [1, .024, .024, .024, .008]],
    c: [.14, .34, .042, .03, 'f'], o: 1,
    w: { y: -.022, d: 3, s: [[0, .3, .58], [.14, .32, .58], [1, .6, .69]], t: .08, h: .78, a: [.55, .95] },
    v: [{ x: 0, s: [[0, .74, .97], [.19, .9, 1]], t: .07, r: [.03, .17] }], hs: { y: .026, d: 10, s: [[.06, .86, .98], [.36, .94, 1]], t: .06 },
    nz: [{ x: 0, y: .008, s: 1.01, r: .022, l: .03, k: 'c' }] },
  // F-4 Phantom II: long nose, splitter-plate intakes, cranked outer wings, anhedral tail
  j2: { sc: 'sea', f: [[0, .003, .003, .003, -.009], [.06, .02, .02, .02, -.007], [.15, .031, .031, .029, -.003], [.25, .035, .042, .033, 0], [.4, .037, .05, .036, 0], [.6, .036, .05, .04, 0], [.78, .03, .04, .03, .006], [.9, .018, .032, .012, .014], [1, .006, .014, .006, .022]],
    c: [.15, .38, .04, .028, 't'], d: [{ k: [[.25, .046, -.004, .011, .033, 3.4], [.4, .051, -.006, .016, .034, 3], [.6, .05, -.01, .022, .032, 2.6], [.76, .036, -.016, .024, .026, 2.2], [.83, .033, -.018, .022, .022, 2]], o: 1, sp: 1 }],
    w: { y: -.03, d: [0, 0, 12], s: [[0, .4, .72], [.14, .42, .72], [.66, .6, .745], [1, .66, .75]], t: .06, h: .78, a: [.3, .64] },
    v: [{ x: 0, s: [[0, .66, .93], [.17, .87, .97]], t: .06, r: [.02, .15] }], hs: { y: .016, d: -23, s: [[.03, .87, 1], [.34, .95, 1]], t: .05 },
    nz: [{ x: .033, y: -.018, s: .84, r: .021, l: .05, k: 'p' }] },
  // F-16: chin intake, blended strakes, bubble canopy
  j3: { sc: 'grey2', f: [[0, .002, .002, .002, -.005], [.06, .022, .022, .022, -.003], [.14, .033, .034, .03, 0], [.22, .036, .04, .034, 0], [.36, .04, .046, .035, 0], [.52, .045, .05, .04, 0], [.75, .042, .045, .04, 0], [.9, .036, .035, .036, 0], [1, .03, .03, .03, 0]],
    c: [.12, .33, .036, .026, 'b'], d: [{ k: [[.27, 0, -.054, .027, .017, 2.8], [.36, 0, -.05, .03, .02, 3], [.5, 0, -.036, .026, .02, 2.6], [.64, 0, -.018, .014, .014, 2]], o: 1 }],
    w: { y: -.006, d: 0, s: [[0, .3, .8], [.12, .45, .8], [.2, .5, .8], [1, .73, .84]], t: .045, h: .75, a: [.2, .62], r: 1 },
    v: [{ x: 0, s: [[0, .68, .95], [.2, .87, .97]], t: .05, r: [.02, .17] }], hs: { y: 0, d: -8, s: [[.2, .82, 1], [.56, .93, 1]], t: .04 },
    nz: [{ x: 0, y: 0, s: 1.03, r: .032, l: .07, k: 'p' }], vf: [[.03, -.028, .78, .9, .028, 30]] },
  // F-104 Starfighter: needle fuselage, tiny thin wings, T-tail, tip tanks
  j4: { sc: 'metal', f: [[0, .002, .002, .002, 0], [.08, .013, .013, .013, 0], [.18, .023, .025, .021, 0], [.3, .029, .031, .027, 0], [.5, .031, .033, .029, 0], [.8, .029, .031, .029, .002], [.95, .025, .025, .025, .002], [1, .023, .023, .023, .002]],
    c: [.19, .32, .026, .019, 'f'], d: [{ k: [[.34, .033, 0, .008, .016, 2.2], [.42, .035, 0, .01, .018, 2.2], [.58, .026, 0, .008, .014, 2]], o: 1, cn: 1 }],
    w: { y: -.004, d: -10, s: [[0, .44, .62], [.15, .44, .62], [1, .53, .605]], t: .034, h: .8, a: [.4, .9], tt: 1 },
    v: [{ x: 0, s: [[0, .7, .95], [.16, .84, .955]], t: .05, r: [.02, .14] }], hs: { y: 'T', d: -2, s: [[0, .83, .96], [.42, .9, .965]], t: .04 },
    nz: [{ x: 0, y: .002, s: 1.01, r: .022, l: .04, k: 'p' }], vf: [[0, -.03, .72, .86, .03, 0]], bm: .07 },
  // MiG-29: nacelles under big strakes, twin fins
  j5: { sc: 'fulcrum', f: [[0, .002, .002, .002, -.007], [.07, .018, .018, .018, -.007], [.16, .027, .03, .025, -.004], [.27, .031, .04, .027, 0], [.4, .036, .042, .022, .004], [.55, .055, .03, .016, .005, 2.6, 4], [.85, .05, .022, .016, .005, 2.6, 4], [.97, .02, .015, .012, .004]],
    c: [.15, .3, .034, .024, 'b'], d: [{ k: [[.3, .042, -.03, .016, .016, 5], [.4, .046, -.031, .02, .022, 3.4], [.6, .05, -.02, .024, .025, 2.4], [.85, .048, -.012, .024, .023, 2.1], [.96, .047, -.01, .022, .022, 2]], o: 1 }],
    w: { y: -.004, d: -2, s: [[0, .27, .8], [.14, .42, .8], [.25, .52, .8], [1, .78, .86]], t: .045, h: .76, a: [.45, .9] },
    v: [{ x: .05, y: .002, c: 7, s: [[0, .67, .92], [.17, .86, .95]], t: .05, r: [.02, .15] }], hs: { y: -.012, d: -3, s: [[.14, .85, 1.01], [.47, .94, 1.01]], t: .04 },
    nz: [{ x: .047, y: -.01, s: 1, r: .021, l: .05, k: 'p' }] },
  // F-35: chunky chined body, caret intakes, diamond wing, canted fins, serrated nozzle
  j6: { sc: 'stealth', f: [[0, .002, .002, .002, -.004], [.06, .02, .016, .014, -.004, 2, 2, .5], [.15, .034, .028, .022, -.002, 2.2, 2.6, .6], [.25, .044, .04, .03, 0, 2.4, 3, .5], [.4, .062, .046, .035, 0, 2.6, 3.2, .3], [.6, .064, .044, .036, 0, 2.6, 3, .2], [.8, .05, .036, .032, 0, 2.4, 2.6, 0], [.95, .038, .03, .03, 0]],
    c: [.12, .33, .036, .027, 'b', 1], d: [{ k: [[.24, .05, 0, .015, .03, 3.6], [.34, .056, -.002, .018, .032, 3], [.5, .042, -.004, .014, .025, 2.4]], o: 1 }],
    w: { y: -.004, d: 0, s: [[0, .4, .85], [.2, .45, .82], [1, .67, .8]], t: .045, h: .8, a: [.25, .9] },
    v: [{ x: .045, y: .028, c: 25, s: [[0, .72, .9], [.14, .86, .94]], t: .05, r: [.02, .12] }], hs: { y: -.004, d: 0, s: [[.14, .86, 1], [.5, .95, .99]], t: .04 },
    nz: [{ x: 0, y: 0, s: 1.01, r: .036, l: .07, k: 's' }] },
  // Gripen: canard delta, side intakes, tall fin
  j7: { sc: 'gripen', f: [[0, .002, .002, .002, -.004], [.07, .018, .018, .018, -.004], [.16, .028, .03, .026, -.002], [.3, .034, .044, .032, 0], [.5, .036, .046, .034, 0], [.75, .034, .04, .034, 0], [.95, .028, .03, .028, 0]],
    c: [.13, .3, .034, .025, 'b'], d: [{ k: [[.27, .039, -.004, .012, .025, 2.8], [.38, .042, -.004, .014, .026, 2.6], [.56, .03, -.002, .01, .02, 2]], o: 1 }],
    w: { y: -.012, d: 0, s: [[0, .48, .92], [.15, .5, .92], [1, .8, .89]], t: .04, h: .8, a: [.2, .95], r: 1 },
    cn: { y: .014, d: 6, s: [[.12, .32, .43], [.42, .39, .44]], t: .04 },
    v: [{ x: 0, s: [[0, .62, .92], [.21, .86, .95]], t: .05, r: [.02, .18] }], nz: [{ x: 0, y: 0, s: .99, r: .029, l: .05, k: 'p' }] },
  // Su-27 / Su-33 family: huge strakes, tunnel between nacelles, canards, tail stinger
  j8: { sc: 'flanker', f: [[0, .002, .002, .002, -.009], [.07, .017, .017, .017, -.008], [.16, .026, .028, .024, -.004], [.25, .03, .04, .026, 0], [.36, .04, .04, .02, .004], [.5, .06, .024, .012, .006, 2.6, 4], [.8, .048, .02, .012, .006, 2.6, 4], [.94, .02, .016, .012, .006], [1.05, .008, .01, .008, .006]],
    c: [.15, .31, .036, .024, 'b'], d: [{ k: [[.32, .042, -.027, .018, .018, 5], [.42, .048, -.027, .022, .025, 3.2], [.6, .052, -.018, .024, .027, 2.4], [.85, .05, -.01, .024, .025, 2.1], [.95, .05, -.008, .022, .022, 2]], o: 1 }],
    cn: { y: .012, d: 0, s: [[.1, .32, .38], [.3, .36, .39]], t: .04 },
    w: { y: -.004, d: -2, s: [[0, .28, .8], [.14, .4, .8], [.22, .5, .8], [1, .77, .83]], t: .045, h: .76, a: [.45, .92], r: 1 },
    v: [{ x: .052, y: .014, c: 0, s: [[0, .68, .9], [.16, .85, .93]], t: .05, r: [.02, .14] }], hs: { y: -.008, d: 0, s: [[.14, .84, 1], [.45, .94, 1]], t: .04 },
    nz: [{ x: .05, y: -.008, s: 1.01, r: .022, l: .06, k: 'p' }], vf: [[.05, -.03, .76, .88, .03, 10]] },
  // MiG-21: nose intake with shock cone, tailed delta, big swept fin
  j9: { sc: 'arctic', f: [[0, .024, .024, .024, 0], [.05, .028, .028, .028, 0], [.2, .034, .04, .032, 0], [.35, .036, .049, .032, 0], [.6, .035, .045, .032, 0], [.85, .03, .035, .03, 0], [1, .026, .026, .026, 0]],
    c: [.15, .3, .03, .022, 'f'], o: 1, nc: 1,
    w: { y: -.004, d: -2, s: [[0, .42, .84], [.18, .45, .84], [1, .76, .84]], t: .04, h: .82, a: [.45, .95] },
    v: [{ x: 0, s: [[0, .62, .92], [.2, .86, .97]], t: .05, r: [.02, .15] }], hs: { y: 0, d: 0, s: [[.12, .84, .96], [.42, .92, .97]], t: .04 },
    nz: [{ x: 0, y: 0, s: 1.01, r: .025, l: .04, k: 'p' }], vf: [[0, -.032, .78, .9, .028, 0]], bm: .05 },
  // A-10: straight thick wing, podded engines, twin fins on the tailplane tips
  j10: { sc: 'lizard', f: [[0, .006, .006, .006, -.004], [.03, .03, .028, .028, -.004], [.1, .042, .045, .04, 0], [.3, .045, .05, .045, 0], [.55, .04, .04, .045, 0], [.8, .025, .03, .03, .01], [1, .012, .016, .012, .016]],
    c: [.07, .22, .04, .03, 'b'], d: [{ k: [[.5, .056, .074, .03, .03, 2], [.54, .057, .074, .033, .033, 2], [.66, .057, .074, .031, .031, 2], [.73, .056, .074, .024, .024, 2]], o: 1, fan: 1 }],
    w: { y: -.036, d: [0, 7], s: [[0, .36, .56], [.34, .37, .56], [1, .43, .53]], t: .12, h: .76, a: [.6, .97] },
    v: [{ x: .21, y: -.004, c: 0, s: [[-.06, .85, .96], [.13, .86, .95]], t: .06, r: [-.04, .11] }], hs: { y: .004, d: 0, s: [[.04, .85, .98], [.4, .86, .97]], t: .06 },
    nz: [{ x: .056, y: .074, s: .74, r: .02, l: .02, k: 'c' }], ex: 'a10' },
  // Mirage 2000: tailless delta, half-cone intakes
  j11: { sc: 'mirage', f: [[0, .002, .002, .002, -.004], [.08, .016, .016, .016, -.004], [.16, .024, .026, .022, -.002], [.3, .03, .04, .03, 0], [.5, .034, .042, .032, 0], [.75, .032, .036, .032, 0], [.95, .026, .026, .026, 0]],
    c: [.14, .3, .03, .021, 'f'], d: [{ k: [[.3, .033, 0, .012, .021, 2.2], [.38, .037, 0, .013, .024, 2.2], [.56, .03, 0, .01, .02, 2]], o: 1, cn: 1 }],
    w: { y: -.006, d: 0, s: [[0, .4, .95], [.12, .42, .95], [1, .87, .95]], t: .035, h: .86, a: [.15, .95] },
    v: [{ x: 0, s: [[0, .6, .9], [.17, .84, .94]], t: .05, r: [.02, .15] }], nz: [{ x: 0, y: 0, s: 1, r: .026, l: .06, k: 'p' }], bm: .04 },
  // J-20-style stealth interceptor: long chined body, canards, delta, canted all-moving fins
  j12: { sc: 'black', f: [[0, .002, .002, .002, -.003], [.07, .018, .014, .012, -.003, 2, 2, .6], [.17, .03, .028, .02, -.002, 2.2, 2.6, .6], [.3, .04, .036, .026, 0, 2.4, 3, .4], [.5, .06, .034, .028, 0, 2.8, 3.2, .2], [.75, .055, .03, .028, 0, 2.6, 3, .1], [.92, .045, .025, .025, 0]],
    c: [.12, .29, .03, .022, 'b', 1], d: [{ k: [[.26, .045, -.002, .014, .026, 3.6], [.36, .05, -.004, .016, .028, 3], [.55, .045, -.006, .018, .024, 2.4], [.88, .022, 0, .018, .018, 2]], o: 1 }],
    cn: { y: .012, d: 8, s: [[.08, .3, .4], [.3, .37, .41]], t: .04 },
    w: { y: -.002, d: 0, s: [[0, .45, .88], [.15, .5, .88], [1, .8, .86]], t: .04, h: .8, a: [.2, .9] },
    v: [{ x: .04, y: .02, c: 20, s: [[0, .76, .9], [.12, .86, .93]], t: .04, all: 1 }], vf: [[.04, -.02, .78, .9, .028, 30]],
    nz: [{ x: .022, y: 0, s: .95, r: .019, l: .05, k: 's' }] },
  // A-4 Skyhawk: short, humped spine, little delta, cruciform tail
  j13: { sc: 'navy', f: [[0, .003, .003, .003, -.01], [.06, .022, .022, .022, -.008], [.16, .032, .034, .03, -.004], [.3, .04, .05, .036, 0], [.5, .042, .058, .04, 0], [.75, .034, .04, .032, 0], [.95, .022, .024, .02, .004]],
    c: [.13, .3, .036, .025, 'f'], d: [{ k: [[.3, .044, .004, .012, .023, 2.2], [.38, .045, .004, .013, .024, 2.2], [.55, .03, 0, .01, .02, 2]], o: 1 }],
    w: { y: -.036, d: 0, s: [[0, .36, .78], [.15, .38, .78], [1, .62, .76]], t: .06, h: .78, a: [.55, .95] },
    v: [{ x: 0, s: [[0, .66, .94], [.21, .88, .96]], t: .06, r: [.02, .18] }], hs: { y: .046, d: 0, s: [[0, .84, .97], [.38, .92, .98]], t: .05 },
    nz: [{ x: 0, y: .002, s: .97, r: .02, l: .04, k: 'c' }] },
  // F-15: big box intakes, high wing, twin vertical fins
  j14: { sc: 'eagle', f: [[0, .002, .002, .002, -.004], [.07, .018, .018, .018, -.004], [.16, .027, .03, .024, -.002], [.26, .032, .04, .028, 0], [.4, .04, .045, .03, 0], [.6, .06, .03, .03, 0, 2.8, 3.5], [.85, .055, .025, .03, 0, 2.8, 3], [.95, .045, .02, .025, 0]],
    c: [.13, .3, .036, .024, 'b'], d: [{ k: [[.27, .05, -.006, .018, .034, 5], [.38, .055, -.008, .02, .034, 4], [.6, .046, -.008, .022, .028, 2.6], [.9, .033, -.004, .022, .022, 2], [.95, .033, -.004, .021, .021, 2]], o: 1 }],
    w: { y: .016, d: -1, s: [[0, .4, .8], [.15, .43, .8], [1, .76, .87]], t: .04, h: .78, a: [.5, .9] },
    v: [{ x: .05, y: .022, c: 2, s: [[0, .7, .92], [.15, .84, .94]], t: .05, r: [.02, .13] }], hs: { y: 0, d: 0, s: [[.15, .84, 1.02], [.5, .95, 1.01]], t: .04 },
    nz: [{ x: .033, y: -.004, s: .99, r: .022, l: .06, k: 'p' }], ex: 'belly' },
  // Harrier: shoulder wing with anhedral, huge intakes, vectoring nozzles
  j15: { sc: 'olive', f: [[0, .003, .003, .003, -.013], [.06, .02, .02, .02, -.01], [.15, .03, .035, .028, -.004], [.3, .05, .05, .045, 0], [.5, .055, .05, .05, 0], [.7, .035, .04, .035, .004], [.9, .02, .026, .02, .01], [1, .012, .016, .01, .012]],
    c: [.11, .29, .042, .028, 'b'], d: [{ k: [[.21, .05, .006, .019, .034, 2.2], [.3, .058, .002, .022, .038, 2.2], [.45, .056, -.004, .021, .035, 2.2], [.56, .04, -.004, .012, .026, 2]], o: 1 }],
    w: { y: .046, d: -12, s: [[0, .32, .6], [.15, .34, .6], [1, .55, .64]], t: .07, h: .78, a: [.55, .9] },
    v: [{ x: 0, s: [[0, .7, .92], [.17, .86, .95]], t: .06, r: [.02, .15] }], hs: { y: .02, d: -14, s: [[.03, .86, .97], [.4, .93, .98]], t: .05 },
    nz: [{ x: .066, y: -.028, s: .58, r: .019, l: .05, k: 'p' }, { x: .066, y: -.026, s: .42, r: .017, l: .045, k: 'n' }], ex: 'harrier' },
  // F-14: nacelles with a flat pancake between, swing wings with a glove, twin fins
  j16: { sc: 'navy', f: [[0, .002, .002, .002, -.006], [.07, .018, .018, .018, -.006], [.17, .027, .03, .025, -.002], [.27, .032, .042, .026, 0], [.4, .06, .03, .02, .002, 2.6, 4], [.7, .078, .02, .015, .004, 2.6, 4], [.9, .06, .016, .012, .004, 2.6, 4], [1, .03, .01, .008, .004]],
    c: [.14, .37, .038, .024, 't'], d: [{ k: [[.3, .06, -.012, .02, .03, 5], [.4, .07, -.014, .024, .032, 4], [.6, .07, -.012, .026, .03, 2.6], [.9, .068, -.01, .025, .025, 2.1], [.95, .068, -.01, .024, .024, 2]], o: 1 }],
    w: { y: .006, d: 0, s: [[.22, .47, .62], [1, .6, .68]], t: .05, h: .8, gl: [[0, .27, .76], [.12, .36, .72], [.22, .45, .72]], sw: [.22, .53, 48] },
    v: [{ x: .066, y: .014, c: 8, s: [[0, .68, .9], [.15, .84, .93]], t: .05, r: [.02, .13] }], hs: { y: -.006, d: 0, s: [[.17, .83, 1], [.42, .95, 1]], t: .04 },
    nz: [{ x: .068, y: -.01, s: 1, r: .023, l: .06, k: 'p' }] },
  // Rafale: canard delta, low intakes, twin engines
  j17: { sc: 'rafale', f: [[0, .002, .002, .002, -.004], [.07, .016, .016, .016, -.004], [.17, .026, .028, .024, -.002], [.3, .036, .042, .03, 0], [.5, .046, .044, .036, 0], [.75, .046, .036, .034, 0], [.94, .04, .026, .026, 0]],
    c: [.13, .3, .034, .024, 'b'], d: [{ k: [[.3, .04, -.018, .015, .021, 2.2], [.38, .044, -.017, .017, .023, 2.4], [.56, .034, -.01, .013, .02, 2]], o: 1 }],
    cn: { y: .006, d: 0, s: [[.1, .3, .42], [.38, .38, .43]], t: .04 },
    w: { y: -.008, d: 0, s: [[0, .45, .9], [.15, .48, .9], [1, .8, .88]], t: .04, h: .8, a: [.2, .95], r: 1 },
    v: [{ x: 0, s: [[0, .64, .9], [.18, .84, .94]], t: .05, r: [.02, .16] }], nz: [{ x: .022, y: 0, s: .97, r: .021, l: .05, k: 'p' }] },
  // Tornado: shoulder swing wing, very tall fin, anhedral tailerons
  j18: { sc: 'desert', f: [[0, .002, .002, .002, -.006], [.07, .018, .018, .018, -.006], [.15, .026, .028, .024, -.003], [.26, .034, .042, .03, 0], [.45, .05, .045, .04, 0], [.75, .045, .04, .036, 0], [.94, .04, .03, .028, .002]],
    c: [.13, .36, .036, .024, 't'], d: [{ k: [[.28, .045, 0, .016, .033, 4.5], [.4, .048, -.002, .018, .034, 3.5], [.6, .035, -.004, .016, .028, 2.4]], o: 1, sp: 1 }],
    w: { y: .03, d: 0, s: [[.2, .46, .58], [1, .58, .64]], t: .05, h: .8, gl: [[0, .34, .66], [.12, .4, .66], [.2, .44, .66]], sw: [.2, .5, 42] },
    v: [{ x: 0, s: [[0, .58, .94], [.22, .82, .96]], t: .05, r: [.03, .19] }], hs: { y: -.004, d: -10, s: [[.1, .82, .99], [.42, .92, .99]], t: .04 },
    nz: [{ x: .022, y: 0, s: .97, r: .02, l: .05, k: 'p' }] },
  // F/A-18: huge strakes to the windscreen, canted fins set forward, carrier jet
  j19: { sc: 'hornet', f: [[0, .002, .002, .002, -.004], [.07, .018, .018, .018, -.004], [.16, .026, .03, .024, -.002], [.27, .032, .04, .03, 0], [.4, .044, .04, .034, 0], [.6, .05, .034, .034, 0, 2.6, 2.6], [.85, .046, .028, .03, 0], [.95, .042, .024, .024, 0]],
    c: [.12, .31, .036, .025, 'b'], d: [{ k: [[.33, .042, -.025, .014, .023, 3], [.43, .045, -.025, .016, .026, 2.6], [.6, .035, -.016, .014, .022, 2.2], [.9, .024, -.004, .02, .02, 2]], o: 1 }],
    w: { y: -.002, d: 0, s: [[0, .2, .78], [.1, .34, .78], [.18, .5, .78], [1, .67, .77]], t: .045, h: .76, a: [.55, .9], r: 1 },
    v: [{ x: .045, y: .02, c: 20, s: [[0, .6, .8], [.16, .76, .84]], t: .05, r: [.02, .14] }], hs: { y: -.004, d: 0, s: [[.16, .82, .98], [.45, .92, .97]], t: .04 },
    nz: [{ x: .024, y: -.004, s: .95, r: .02, l: .05, k: 'p' }], ex: 'hook' },
  // Typhoon: canard delta, chin intake, single fin
  j20: { sc: 'typhoon', f: [[0, .002, .002, .002, -.004], [.07, .017, .017, .017, -.004], [.17, .026, .03, .024, -.002], [.3, .034, .044, .03, 0], [.5, .045, .044, .038, 0], [.75, .046, .036, .034, 0], [.94, .04, .026, .026, 0]],
    c: [.13, .31, .036, .024, 'b'], d: [{ k: [[.28, 0, -.05, .034, .019, 3.4], [.38, 0, -.046, .036, .022, 3], [.55, 0, -.03, .03, .02, 2.4], [.66, 0, -.016, .02, .016, 2]], o: 1 }],
    cn: { y: .004, d: 0, s: [[.08, .19, .26], [.3, .245, .275]], t: .04 },
    w: { y: -.014, d: 0, s: [[0, .45, .92], [.14, .48, .92], [1, .84, .9]], t: .04, h: .82, a: [.2, .95] },
    v: [{ x: 0, s: [[0, .62, .9], [.2, .84, .93]], t: .05, r: [.02, .17] }], nz: [{ x: .022, y: 0, s: .97, r: .021, l: .05, k: 'p' }], ex: 'pods' },
  // Su-57: flat lifting body, angled intakes, small canted all-moving fins
  j21: { sc: 'felon', f: [[0, .002, .002, .002, -.004], [.07, .018, .014, .012, -.004, 2, 2, .5], [.17, .03, .028, .02, -.002, 2.2, 2.6, .6], [.3, .04, .036, .022, 0, 2.4, 3, .4], [.45, .07, .024, .014, .004, 3, 4, .2], [.8, .06, .02, .014, .004, 3, 4], [.95, .03, .016, .012, .004], [1.04, .01, .01, .008, .004]],
    c: [.13, .3, .032, .024, 'b', 1], d: [{ k: [[.3, .05, -.022, .018, .02, 4], [.4, .056, -.022, .022, .026, 3], [.6, .06, -.016, .024, .026, 2.4], [.9, .058, -.01, .023, .023, 2.1], [.95, .058, -.01, .022, .022, 2]], o: 1 }],
    w: { y: -.004, d: 0, s: [[0, .26, .8], [.14, .36, .8], [.2, .46, .8], [1, .76, .84]], t: .04, h: .78, a: [.45, .92] },
    v: [{ x: .06, y: .012, c: 22, s: [[0, .7, .88], [.12, .84, .92]], t: .04, all: 1 }], hs: { y: -.006, d: 0, s: [[.16, .84, 1], [.45, .94, 1]], t: .04 },
    nz: [{ x: .058, y: -.01, s: 1, r: .022, l: .06, k: 'p' }] },
  // MiG-25: enormous box intakes, high anhedral wing, twin fins, big nozzles
  j22: { sc: 'foxbat', f: [[0, .002, .002, .002, -.004], [.06, .016, .016, .016, -.004], [.14, .022, .026, .02, -.002], [.22, .024, .032, .022, 0], [.4, .04, .03, .03, 0, 2.8, 2.8], [.7, .05, .03, .03, 0, 2.8, 2.8], [.9, .05, .026, .026, 0, 2.8, 2.8], [.96, .048, .024, .024, 0]],
    c: [.12, .24, .026, .02, 'f'], d: [{ k: [[.24, .045, -.004, .022, .036, 6], [.4, .05, -.006, .024, .036, 4.5], [.7, .045, -.004, .026, .03, 3], [.92, .028, -.002, .026, .026, 2.2], [.96, .028, 0, .025, .025, 2]], o: 1 }],
    w: { y: .022, d: -5, s: [[0, .4, .78], [.15, .43, .78], [1, .7, .82]], t: .045, h: .78, a: [.5, .95] },
    v: [{ x: .05, y: .02, c: 8, s: [[0, .66, .9], [.15, .82, .92]], t: .05, r: [.02, .13] }], hs: { y: -.004, d: 0, s: [[.14, .84, 1], [.42, .93, 1]], t: .04 },
    nz: [{ x: .028, y: 0, s: 1, r: .025, l: .06, k: 'p' }], vf: [[.04, -.03, .76, .9, .03, 15]] },
  // F-22: chined nose, caret intakes, diamond wing, canted fins, 2D thrust-vectoring nozzles
  j23: { sc: 'raptor', f: [[0, .002, .002, .002, -.003], [.07, .018, .014, .012, -.003, 2, 2, .6], [.17, .032, .028, .02, -.002, 2.2, 2.6, .6], [.3, .042, .038, .026, 0, 2.6, 3, .4], [.45, .06, .036, .03, 0, 3, 3.2, .25], [.7, .062, .032, .03, 0, 3, 3, .15], [.9, .054, .026, .026, 0, 3, 3], [.97, .05, .02, .02, 0, 3, 3]],
    c: [.12, .32, .034, .025, 'b', 1], d: [{ k: [[.28, .05, -.006, .016, .03, 4], [.38, .056, -.008, .018, .032, 3.5], [.55, .05, -.006, .018, .028, 2.6], [.9, .03, 0, .024, .016, 4]], o: 1 }],
    w: { y: -.004, d: 0, s: [[0, .42, .87], [.15, .46, .84], [1, .73, .79]], t: .04, h: .8, a: [.3, .9] },
    v: [{ x: .05, y: .02, c: 28, s: [[0, .72, .9], [.14, .86, .93]], t: .045, r: [.02, .12] }], hs: { y: -.004, d: 0, s: [[.15, .86, 1.03], [.5, .97, 1.02]], t: .04 },
    nz: [{ x: .03, y: 0, s: .99, r: .02, l: .06, k: 'r' }] },
};
function jtC(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }
function jtArr(c) { return [c.r, c.g, c.b]; }
/* ---------- geometry helpers: a "part" is { p: [xyz...], n: [xyz...], role, c: [r,g,b], mv: [motions], mirror } ---------- */
function jtFromGeo(geo, mtx, role, c, o) {
  if (mtx) geo.applyMatrix4(mtx);
  let g = geo.index ? geo.toNonIndexed() : geo;
  if (o && o.flat) g.computeVertexNormals(); else if (!g.attributes.normal) g.computeVertexNormals();
  const pt = { p: Array.from(g.attributes.position.array), n: Array.from(g.attributes.normal.array), role, c: c || [1, 1, 1], mv: [], mirror: !!(o && o.mirror) };
  geo.dispose(); if (g !== geo) g.dispose();
  return pt;
}
function jtMtx(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ')), new THREE.Vector3(sx, sy, sz));
}
// transform a part (positions, normals, motion hinges) by a Matrix4
function jtXf(pt, m) {
  const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
  for (let i = 0; i < pt.p.length; i += 3) {
    v.set(pt.p[i], pt.p[i + 1], pt.p[i + 2]).applyMatrix4(m); pt.p[i] = v.x; pt.p[i + 1] = v.y; pt.p[i + 2] = v.z;
    v.set(pt.n[i], pt.n[i + 1], pt.n[i + 2]).applyMatrix3(nm).normalize(); pt.n[i] = v.x; pt.n[i + 1] = v.y; pt.n[i + 2] = v.z;
  }
  for (const mv of pt.mv) { mv.P = new THREE.Vector3(...mv.P).applyMatrix4(m).toArray(); mv.A = new THREE.Vector3(...mv.A).transformDirection(m).toArray(); }
  if (pt.ol) pt.ol = pt.ol.map(q => new THREE.Vector3(...q).applyMatrix4(m).toArray());
  return pt;
}
// a closed surface swept through rings of points (all rings the same length); caps optional; normals made to face outward
function jtTube(rings, role, c, o = {}) {
  const M = rings[0].length, K = rings.length, pos = [], idx = [];
  for (const r of rings) for (const p of r) pos.push(p[0], p[1], p[2]);
  const wrap = o.open ? M - 1 : M;
  for (let i = 0; i < K - 1; i++) for (let j = 0; j < wrap; j++) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, a + M, b, b, a + M, b + M); }
  const cap = (ri) => { const r = rings[ri], c0 = [0, 0, 0]; r.forEach(p => { c0[0] += p[0] / M; c0[1] += p[1] / M; c0[2] += p[2] / M; }); const ci = pos.length / 3; pos.push(...c0); for (let j = 0; j < M; j++) idx.push(ci, ri * M + j, ri * M + (j + 1) % M); return ci; };
  const caps = [];
  if (o.capA) caps.push([cap(0), 0]); if (o.capB) caps.push([cap(K - 1), K - 1]);
  // orientation: cone volume from the centroid must be positive
  let cx = 0, cy = 0, cz = 0; const nv = K * M; for (let i = 0; i < nv; i++) { cx += pos[i * 3] / nv; cy += pos[i * 3 + 1] / nv; cz += pos[i * 3 + 2] / nv; }
  let vol = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, d = idx[i + 2] * 3;
    const ax = pos[a] - cx, ay = pos[a + 1] - cy, az = pos[a + 2] - cz, bx = pos[b] - cx, by = pos[b + 1] - cy, bz = pos[b + 2] - cz, dx = pos[d] - cx, dy = pos[d + 1] - cy, dz = pos[d + 2] - cz;
    vol += ax * (by * dz - bz * dy) - ay * (bx * dz - bz * dx) + az * (bx * dy - by * dx);
  }
  if ((vol < 0) !== !!o.flip) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return jtFromGeo(g, null, role, c, o);
}
// a flat polygon facing direction nz (+1 / -1 along z) from a ring
function jtDisc(ring, role, c, face = -1) {
  const M = ring.length, pos = [], c0 = [0, 0, 0]; ring.forEach(p => { c0[0] += p[0] / M; c0[1] += p[1] / M; c0[2] += p[2] / M; });
  for (let j = 0; j < M; j++) { const a = ring[j], b = ring[(j + 1) % M]; const ux = a[0] - c0[0], uy = a[1] - c0[1], vx = b[0] - c0[0], vy = b[1] - c0[1]; if ((ux * vy - uy * vx) * face < 0) pos.push(...c0, ...a, ...b); else pos.push(...c0, ...b, ...a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return jtFromGeo(g, null, role, c);
}
// monotone cubic interpolation of each column of keyed rows [[s, a, b, ...], ...]
function jtMono(rows, defs) {
  const n = rows.length, cols = defs.length, S = rows.map(r => r[0]);
  const V = defs.map((d, ci) => rows.map(r => r[ci + 1] !== undefined ? r[ci + 1] : d));
  const T = V.map(v => {
    const d = []; for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / (S[i + 1] - S[i] || 1));
    const m = []; for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
    for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b; if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
    return m;
  });
  return s => {
    let i = 0; while (i < n - 2 && s > S[i + 1]) i++;
    const h = S[i + 1] - S[i] || 1, t = cl((s - S[i]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
    const out = new Array(cols);
    for (let c = 0; c < cols; c++) { const v = V[c], m = T[c]; out[c] = (2 * t3 - 3 * t2 + 1) * v[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * v[i + 1] + (t3 - t2) * h * m[i + 1]; }
    return out;
  };
}
// a point of a superellipse cross-section (top / bottom halves with their own height and exponent, chine at the waist, belly tunnel)
function jtSec(q, a) {
  const c = Math.cos(a), s = Math.sin(a), up = s >= 0, n = up ? q.nt : q.nb, e = 2 / n;
  let x = q.w * Math.sign(c) * Math.pow(Math.abs(c), e) * (1 + q.ch * Math.pow(1 - Math.abs(s), 8));
  let y = q.yc + (up ? q.ht : -q.hb) * Math.pow(Math.abs(s), e);
  if (!up && q.tun) y += q.tun * q.hb * Math.pow(Math.max(0, 1 - Math.abs(x) / (q.w * .8)), 2);
  return [x + (q.x || 0), y];
}
/* ---------- dimensions + shape functions shared by every lod and by the paint painter ---------- */
function jtDims(jet) {
  const R = JT_DES[jet.id] || JT_DES.j3, L = jet.look.len, S = jet.look.span, semi = S / 2;
  const fm = jtMono(R.f, [.03, .03, .03, 0, 2.2, 2.2, 0, 0]), f0 = R.f[0][0], f1 = R.f[R.f.length - 1][0];
  const prof = s => { const v = fm(cl(s, f0, f1)); return { w: v[0] * L, ht: v[1] * L * 1.2, hb: v[2] * L * 1.2, yc: v[3] * L, nt: v[4], nb: v[5], ch: v[6], tun: v[7], x: 0 }; };
  const ducts = (R.d || []).map(d => { const m = jtMono(d.k.map(r => [r[0], r[1], r[2], r[3], r[4], r[5]]), [0, 0, .02, .02, 2]); return { d, s0: d.k[0][0], s1: d.k[d.k.length - 1][0], at: s => { const v = m(s); return { x: v[0] * L, yc: v[1] * L, w: v[2] * L, ht: v[3] * L, hb: v[3] * L, nt: v[4], nb: v[4], ch: 0, tun: 0 }; } }; });
  const Z = s => -L / 2 + s * L;
  // height of the top surface at station s, lateral offset x (fuselage or a duct)
  const topQ = (q, ax) => ax >= q.w ? -1e9 : q.yc + q.ht * Math.pow(1 - Math.pow(ax / q.w, q.nt), 1 / q.nt);
  const topAt = (s, x) => { let y = topQ(prof(s), Math.abs(x)); for (const du of ducts) if (s >= du.s0 && s <= du.s1) { const q = du.at(s); y = Math.max(y, topQ(q, Math.abs(Math.abs(x) - q.x))); } return y; };
  const finTop = (R.v || []).reduce((m, f) => Math.max(m, (f.y !== undefined ? f.y : .05) + f.s[f.s.length - 1][0]), .06) * L;
  const X = Math.max(semi + .7, .1 * L), y0 = -.12 * L, y1 = finTop + .06 * L;
  return { jet, R, L, S, semi, prof, ducts, Z, topAt, f0, f1, dom: { z0: -L * .54, dz: L * 1.1, x: X, y0, dy: y1 - y0 } };
}
// one airfoil surface (wing, fin, tailplane) between span stations x0..x1 and chord fractions c0..c1, in its own frame:
// x along the span, z chordwise, y thickness (+ shear for dihedral). secs [[xf, le s, te s]], xs = metres per xf unit
function jtSurf(D, secs, xs, o) {
  const L = D.L, tr = o.t || .05, lod = o.lod, dih = o.d || 0, cap = .009 * L;
  const lin = xf => { let i = 0; while (i < secs.length - 2 && xf > secs[i + 1][0]) i++; const a = secs[i], b = secs[i + 1], k = (xf - a[0]) / ((b[0] - a[0]) || 1); return [lp(a[1], b[1], k), lp(a[2], b[2], k)]; };
  const yOf = xf => { let y = 0; for (let i = 0; i < secs.length - 1; i++) { const a = secs[i][0], b = secs[i + 1][0], d = Array.isArray(dih) ? (dih[i] || 0) : dih; if (xf > a) y += (Math.min(xf, b) - a) * xs * Math.tan(d * DEG); } return y; };
  const x0 = o.x0 !== undefined ? o.x0 : secs[0][0], x1 = o.x1 !== undefined ? o.x1 : secs[secs.length - 1][0], c0 = o.c0 || 0, c1 = o.c1 !== undefined ? o.c1 : 1;
  const sub = lod === 0 ? 2 : 1, xsList = [x0];
  const brk = secs.map(s => s[0]).filter(v => v > x0 + 1e-4 && v < x1 - 1e-4).concat([x1]);
  let prev = x0; for (const b of brk) { for (let k = 1; k <= sub; k++) { const v = lp(prev, b, k / sub); if (k < sub && (b - prev) * xs < L * .08) continue; xsList.push(v); } prev = b; }
  const CG = lod === 0 ? [0, .025, .08, .18, .32, .5, .7, .86, 1] : lod === 1 ? [0, .07, .28, .6, 1] : [0, .3, 1];
  const cs = [c0].concat(CG.filter(c => c > c0 + .01 && c < c1 - .01), [c1]);
  const naca = c => 5 * (.2969 * Math.sqrt(c) - .126 * c - .3516 * c * c + .2843 * c * c * c - .1036 * c * c * c * c);
  const rings = [], olA = [], olB = [];
  for (const xf of xsList) {
    const [le, te] = lin(xf), zl = D.Z(le), ch = (te - le) * L, y = yOf(xf), x = xf * xs, th = Math.min(tr * ch, cap * 2);
    const top = [], bot = [];
    for (const c of cs) { const h = naca(c) * th * .5; top.push([x, y + h, zl + c * ch]); bot.push([x, y - h, zl + c * ch]); }
    const ring = top.concat([top[top.length - 1]], bot.slice().reverse(), [bot[0]]);
    rings.push(ring); olA.push([x, y, zl + c0 * ch]); olB.push([x, y, zl + c1 * ch]);
  }
  const pt = jtTube(rings, o.role || 'main', o.col || null, { capA: o.capA, capB: o.capB !== false });
  pt.ol = olA.concat(olB.reverse()); pt.olk = o.olk || 'w';
  pt.lin = lin; pt.yOf = yOf;
  return pt;
}
// a nozzle: titanium shroud, petals, dark liner, flame holder
function jtNozzle(parts, info, D, n, lod) {
  const L = D.L, r = n.r * L, ze = D.Z(n.s), zr = ze - n.l * L, M = lod === 0 ? 18 : lod === 1 ? 10 : 8, x = n.x * L, y = n.y * L;
  const rect = n.k === 'r', ring = (rad, z, pet) => { const out = []; for (let j = 0; j < M; j++) { const a = j / M * TAU, c = Math.cos(a), s = Math.sin(a); let rr2 = rad; if (pet && lod < 2) rr2 *= j % 2 ? .955 : 1; let px, py; if (rect) { const e = 2 / 6; px = rr2 * 1.3 * Math.sign(c) * Math.pow(Math.abs(c), e); py = rr2 * .72 * Math.sign(s) * Math.pow(Math.abs(s), e); } else { px = rr2 * c; py = rr2 * s; } out.push([x + px, y + py, z - (n.k === 's' && pet && lod < 2 && j % 2 ? .012 * L : 0)]); } return out; };
  const shroud = jtArr(jtC('#3c3f43')), petal = jtArr(jtC(n.k === 'c' || n.k === 'n' ? '#3a3a3a' : '#6a625a')), liner = jtArr(jtC('#16130f'));
  if (lod === 2) { parts.push(jtTube([ring(r * 1.04, zr), ring(r, ze), ring(r * .8, ze)], 'trim', petal, { capB: true })); }
  else {
    const pk = n.k === 'p' || n.k === 's' || n.k === 'r';
    parts.push(jtTube([ring(r * 1.05, zr), ring(r * 1.04, lp(zr, ze, .45))], 'trim', shroud, {}));
    parts.push(jtTube([ring(r * 1.04, lp(zr, ze, .45)), ring(pk ? r * .97 : r, ze, pk), ring(r * .84, ze + .001, pk)], 'trim', petal, {}));
    parts.push(jtTube([ring(r * .84, ze + .001), ring(r * .8, ze - n.l * L * .7)], 'trim', liner, { capB: true, flip: true }));
    if (lod === 0 && n.k !== 'n') { const g = new THREE.TorusGeometry(r * .5, r * .05, 4, 12); parts.push(jtFromGeo(g, jtMtx(x, y, ze - n.l * L * .55), 'trim', jtArr(jtC('#2a2420')))); }
  }
  if (n.k !== 'n') { info.nozzles.push([x, y, ze]); info.nozR.push(rect ? r * .85 : r * .8); }
}
// an air-to-air missile on a rail or pylon
function jtMissile(parts, x, y, z, len, r, lod) {
  const W = jtArr(jtC('#d7dadc')), M = lod === 0 ? 8 : 6, ring = (rad, zz) => { const o = []; for (let j = 0; j < M; j++) { const a = j / M * TAU; o.push([x + Math.cos(a) * rad, y + Math.sin(a) * rad, zz]); } return o; };
  parts.push(jtTube([ring(r * .08, z - len / 2), ring(r * .7, z - len * .42), ring(r, z - len * .3), ring(r, z + len / 2)], 'trim', W, { capA: true, capB: true }));
  if (lod === 0) {
    for (const [zz, s] of [[z + len * .42, 1], [z - len * .28, .55]]) for (const rot of [PI / 4, -PI / 4]) parts.push(jtFromGeo(new THREE.BoxGeometry(r * 5 * s, r * .25, len * .1 * s), jtMtx(x, y, zz, 0, 0, rot), 'trim', W));
  }
}
/* ---------- the model builder ---------- */
function jtBuild(jet, lod) {
  const D = jtDims(jet), R = D.R, L = D.L, S = D.S, semi = D.semi, Z = D.Z, parts = [];
  const add = p => { parts.push(p); return p; };
  const DARK = jtArr(jtC('#121417')), TRIM = jtArr(jtC('#3a3f47')), NOZ = jtArr(jtC('#5a5f66')), SEAT = jtArr(jtC('#2a2c2e'));
  const info = { D, lights: [], nozzles: [], nozR: [], guns: [], pylons: [], tips: [], fins: [], ducts: [] };
  const M = lod === 0 ? 22 : lod === 1 ? 12 : 8, K = lod === 0 ? 30 : lod === 1 ? 16 : 9;
  // fuselage
  {
    const rings = [];
    for (let i = 0; i <= K; i++) {
      const u = i / K, s = lp(D.f0, D.f1, R.o ? u : Math.pow(u, 1.25)), q = D.prof(s), z = Z(s), ring = [];
      for (let j = 0; j < M; j++) { const p = jtSec(q, j / M * TAU); ring.push([p[0], p[1], z]); }
      rings.push(ring);
    }
    add(jtTube(rings, 'main', null, { capA: !R.o, capB: true }));
    if (R.o) {
      const q = D.prof(D.f0), z = Z(D.f0) + .02 * L, ring = []; for (let j = 0; j < M; j++) { const p = jtSec(Object.assign({}, q, { w: q.w * .9, ht: q.ht * .9, hb: q.hb * .9 }), j / M * TAU); ring.push([p[0], p[1], z]); }
      add(jtDisc(ring, 'trim', DARK, -1));
      if (R.nc && lod < 2) { const rc = Math.min(q.w, q.ht) * .62, cr = []; for (let k = 0; k <= 3; k++) { const rk = rc * Math.pow(k / 3, .8), zk = Z(D.f0) - .04 * L + k / 3 * .07 * L, ri = []; for (let j = 0; j < 10; j++) { const a = j / 10 * TAU; ri.push([Math.cos(a) * Math.max(rk, .01), q.yc + Math.sin(a) * Math.max(rk, .01), zk]); } cr.push(ri); } add(jtTube(cr, 'trim', NOZ, { capB: true })); }
    }
  }
  // ducts, nacelles, engine pods
  for (const du of D.ducts) {
    const d = du.d, Kd = lod === 0 ? 10 : lod === 1 ? 6 : 3, Md = lod === 0 ? 14 : lod === 1 ? 9 : 6, rings = [], mir = d.k[0][1] > 0;
    const rk = (d.rk || 0) * L, rake = (y, q, s) => rk * (y - q.yc) / Math.max(.01, q.ht) * Math.max(0, 1 - (s - du.s0) / .07);
    const dring = (s, k, dz) => { const q = du.at(s), z = Z(s) + (dz || 0), ring = []; for (let j = 0; j < Md; j++) { const p = jtSec(Object.assign({}, q, { w: q.w * k, ht: q.ht * k, hb: q.hb * k }), j / Md * TAU); ring.push([p[0], p[1], z + rake(p[1], q, s)]); } return ring; };
    for (let i = 0; i <= Kd; i++) rings.push(dring(lp(du.s0, du.s1, i / Kd), 1));
    const pt = add(jtTube(rings, 'main', null, { capB: true })); pt.mirror = mir;
    const q0 = du.at(du.s0), zc = Z(du.s0) + .03 * L;
    const lip = add(jtTube([dring(du.s0, .9, .002 * L), dring(du.s0, .84, .03 * L)], 'trim', DARK, { flip: true })); lip.mirror = mir;
    const cp = add(jtDisc(dring(du.s0, .84, .03 * L), 'trim', DARK, -1)); cp.mirror = mir;
    if (lod < 2) { const lr = add(jtTube([dring(du.s0, 1.0, 0), dring(du.s0, .9, .002 * L)], 'main', null, {})); lr.mirror = mir; }
    info.ducts.push({ s: du.s0, x: q0.x, y: q0.yc, h: q0.ht, w: q0.w });
    if (lod < 2) {
      if (d.sp) { const sp = jtFromGeo(new THREE.BoxGeometry(.03 * L * .15, q0.ht * 2.2, .1 * L), jtMtx(q0.x - q0.w - .005 * L, q0.yc, Z(du.s0) + .045 * L), 'main'); sp.mirror = mir; add(sp); }
      if (d.cn) { const rc = Math.min(q0.w, q0.ht) * .7, cr = []; for (let k = 0; k <= 3; k++) { const rk = Math.max(.01, rc * Math.pow(k / 3, .8)), zk = Z(du.s0) - .025 * L + k / 3 * .05 * L, ri = []; for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; ri.push([q0.x - q0.w * .3 + Math.cos(a) * rk * .9, q0.yc + Math.sin(a) * rk, zk]); } cr.push(ri); } const c2 = add(jtTube(cr, 'trim', NOZ, { capB: true })); c2.mirror = mir; }
      if (d.fan) { const g = new THREE.ConeGeometry(q0.w * .35, .03 * L, 10); const sp = jtFromGeo(g, jtMtx(q0.x, q0.yc, zc - .008 * L, -PI / 2, 0, 0), 'trim', NOZ); sp.mirror = mir; add(sp);
        const py = jtFromGeo(new THREE.BoxGeometry(.012 * L, q0.yc - q0.ht * .6, .1 * L), jtMtx(q0.x - q0.w * .2, (q0.yc - q0.ht * .6) / 2 + .01 * L, Z(du.s0 + .08)), 'main'); py.mirror = mir; add(py); }
    }
  }
  // canopy: lofted glass, frame bows, seat(s) and a dark cockpit tub
  {
    const [s0, s1, hc0, wc0, ty, gold] = R.c, h = hc0 * L * (ty === 'b' ? 1.22 : 1.1), wc = wc0 * L * 1.08, pk = ty === 't' ? .22 : ty === 'f' ? .3 : .34;
    const hp = u => u < pk ? Math.pow(Math.sin(u / pk * PI / 2), .7) : ty === 't' ? (u < .78 ? 1 - .06 * (u - pk) : Math.pow(Math.cos((u - .78) / .22 * PI / 2), .6) * .95) : Math.pow(Math.cos((u - pk) / (1 - pk) * PI / 2), .75);
    const wp = u => .55 + .45 * Math.pow(Math.min(1, u / pk), .5) - (u > pk ? .25 * Math.pow((u - pk) / (1 - pk), 2) : 0);
    const Kc = lod === 0 ? 13 : lod === 1 ? 8 : 5, Mc = lod === 0 ? 12 : lod === 1 ? 8 : 5;
    const base = s => D.prof(s).yc + D.prof(s).ht - .3 * h;
    const cring = (u, k = 1, dy = 0) => { const s = lp(s0, s1, u), z = Z(s), yb = base(s), H = .3 * h + h * hp(u), W = Math.min(wc * wp(u), D.prof(s).w * .92), r = []; for (let j = 0; j <= Mc; j++) { const a = j / Mc * PI; r.push([Math.cos(a) * W * k, yb + (H * Math.pow(Math.sin(a), .75)) * k + dy, z]); } return r; };
    const rings = []; for (let i = 0; i <= Kc; i++) rings.push(cring(i / Kc));
    add(jtTube(rings, 'glass', null, { capA: true, capB: true }));
    info.eyeY = base(lp(s0, s1, pk)) + .3 * h + h * .62; info.eyeZ = Z(lp(s0, s1, pk));
    info.can = { s0, s1, h, wc, pk, ty, gold: !!gold };
    if (lod < 2) {
      const bows = ty === 'f' ? [.012, pk, .62] : ty === 't' ? [.012, pk, .52, .56] : [.012, gold ? .985 : .97];
      const FR = jtArr(jtC('#2b2e33'));
      for (const u of bows) { const d2 = .008; add(jtTube([cring(Math.max(0, u - d2), 1.035, .004 * L), cring(Math.min(1, u + d2), 1.035, .004 * L)], 'trim', FR, { capA: true, capB: true })); }
      // cockpit tub, seat(s) with headrest
      const k = L / 16, seats = ty === 't' ? [pk + .08, .62] : [pk + .12];
      add(jtFromGeo(new THREE.BoxGeometry(wc * 1.5, .02 * L, (s1 - s0) * L * .8), jtMtx(0, base(lp(s0, s1, .5)) + .28 * h, Z(lp(s0, s1, .5))), 'trim', DARK));
      for (const u of seats) {
        const zs = Z(lp(s0, s1, u)), yb = base(lp(s0, s1, u)) + .3 * h, hh = h * .78;
        add(jtFromGeo(new THREE.BoxGeometry(.5 * k, hh, .28 * k), jtMtx(0, yb + hh / 2, zs + .25 * k), 'trim', SEAT));
        add(jtFromGeo(new THREE.BoxGeometry(.36 * k, hh * .28, .3 * k), jtMtx(0, yb + hh * .86, zs + .12 * k), 'trim', jtArr(jtC('#1a1b1d'))));
        if (lod === 0) add(jtFromGeo(new THREE.BoxGeometry(.18 * k, .06 * k, .06 * k), jtMtx(0, yb + hh * 1.02, zs + .05 * k), 'trim', jtArr(jtC('#e0b020'))));
      }
    }
  }
  // wings
  {
    const w = R.w, wy = w.y * L, h = w.h || .78, a = w.a || [.5, .9];
    const mk = (secs, o) => { const p = jtSurf(D, secs, semi, Object.assign({ t: w.t, d: w.d, lod, capB: true }, o)); jtXf(p, jtMtx(0, wy, 0)); p.mirror = true; return add(p); };
    let tipSecs = w.s;
    if (w.sw) {
      const [px, ps, mx] = w.sw;
      mk(w.gl, { capB: false });
      const outer = mk(w.s, {});
      for (let i = 1; i <= 3; i++) outer.mv.push({ key: 's' + i, P: [px * semi, wy, Z(ps)], A: [0, 1, 0], ang: -mx * DEG * i / 3, mode: 'sym' });
      info.swing = true; info.swPiv = [px * semi, Z(ps)];
    } else if (lod === 2) mk(w.s, {});
    else {
      const xr = w.s[0][0];
      mk(w.s, { c1: h });
      for (const [x0, x1, mv] of [[xr, a[0], 0], [a[0], a[1], 1], [a[1], 1, 0]]) {
        if (x1 - x0 < .02) continue;
        const p = mk(w.s, { c0: h, x0, x1, capA: true, capB: true });
        if (mv) { const l0 = p.lin(x0), l1 = p.lin(x1), z0 = Z(lp(l0[0], l0[1], h)), z1 = Z(lp(l1[0], l1[1], h)); p.mv.push({ key: 'bank', P: [x0 * semi, wy + p.yOf(x0), z0], A: [(x1 - x0) * semi, p.yOf(x1) - p.yOf(x0), z1 - z0], ang: -.32, mode: 'anti' }); }
      }
    }
    // tip: rails + missiles, tip tanks, pods
    const ref = jtSurf(D, tipSecs, semi, { t: w.t, d: w.d, lod: 2 }), lt = ref.lin(1), ytip = wy + ref.yOf(1), ztip = Z((lt[0] + lt[1]) / 2);
    let tipX = semi;
    if (w.r && lod < 2 && !w.sw) {
      const rl = (lt[1] - lt[0]) * L * .9, rail = jtFromGeo(new THREE.BoxGeometry(.06 * L * .25, .05 * L * .25, rl), jtMtx(semi + .05, ytip, ztip), 'trim', TRIM); rail.mirror = true; add(rail);
      const ms = []; jtMissile(ms, semi + .06, ytip + .01 * L * .4, ztip - .02 * L, Math.min(3, .19 * L), .0085 * L, lod); ms.forEach(p => { p.mirror = true; add(p); });
      tipX = semi + .12;
    }
    if (w.tt && lod < 2) { const tl = .26 * L, tr = .02 * L, rr2 = [], Mt = lod === 0 ? 10 : 7; for (const [k, rk] of [[0, .05], [.12, .7], [.4, 1], [.75, .9], [1, .15]]) { const ri = []; for (let j = 0; j < Mt; j++) { const an = j / Mt * TAU; ri.push([semi + Math.cos(an) * tr * rk, ytip + Math.sin(an) * tr * rk, ztip - tl * .45 + k * tl]); } rr2.push(ri); } const tt = add(jtTube(rr2, 'main', null, { capA: true, capB: true })); tt.mirror = true; tipX = semi + tr; }
    if (R.ex === 'pods' && lod < 2) { const pd = jtFromGeo(new THREE.CylinderGeometry(.008 * L, .008 * L, .09 * L, 8), jtMtx(semi + .05, ytip, ztip, PI / 2, 0, 0), 'trim', TRIM); pd.mirror = true; add(pd); tipX = semi + .1; }
    if (info.swing) { const spread = cl(1, 0, 1); tipX = semi * spread; }
    info.tips = [[-tipX, ytip, ztip], [tipX, ytip, ztip]];
    info.wingLin = { lin: ref.lin, semi, x0: w.sw ? w.gl[0][0] : w.s[0][0] };
    info.wingRef = { x: semi * .62, z: Z(lp(ref.lin(.62)[0], ref.lin(.62)[1], .45)), y: wy };
    // underwing stores (hangar / close up only)
    if (lod === 0) {
      const sta = R.ex === 'a10' ? [.45, .62, .8] : semi > .4 * L ? [.4, .62] : [.45];
      for (const xf of sta) {
        const l = ref.lin(xf), zz = Z(lp(l[0], l[1], .4)), yy = wy + ref.yOf(xf) - .012 * L, pl = (l[1] - l[0]) * L * .55;
        const py = jtFromGeo(new THREE.BoxGeometry(.006 * L, .022 * L, pl), jtMtx(xf * semi, yy, zz), 'trim', TRIM); py.mirror = true; add(py);
        const ms = []; jtMissile(ms, xf * semi, yy - .022 * L, zz - .01 * L, Math.min(3.6, .21 * L), .0095 * L, lod); ms.forEach(p => { p.mirror = true; add(p); });
        info.pylons.push([xf * semi, yy - .022 * L, zz]);
      }
    }
    if (!info.pylons.length) { const l = ref.lin(.45); info.pylons.push([.45 * semi, wy - .03 * L, Z(lp(l[0], l[1], .4))]); }
    info.pylons = info.pylons.flatMap(p => [[-p[0], p[1], p[2]], p]);
    // gear fairings for the attack jet
    if (R.ex === 'a10') for (const xf of [.3]) { const l = ref.lin(xf), g = new THREE.CylinderGeometry(.03 * L, .03 * L, (l[1] - l[0]) * L * .9, lod === 2 ? 6 : 10); const gp = jtFromGeo(g, jtMtx(xf * semi, wy - .02 * L, Z(lp(l[0], l[1], .45)), PI / 2, 0, 0, 1, 1, .8), 'main'); gp.mirror = true; add(gp); }
  }
  // fins
  for (const f of R.v || []) {
    const hm = f.s[f.s.length - 1][0], sr = (f.s[0][1] + f.s[0][2]) / 2, fx = f.x * L, fy = f.y !== undefined ? f.y * L : D.topAt(sr, 0) - .004 * L;
    const mF = jtMtx(fx, fy, 0, 0, 0, PI / 2 - (f.c || 0) * DEG), mir = f.x > 0, hh = .72;
    const mk = o => { const p = jtSurf(D, f.s, L, Object.assign({ t: f.t, lod, olk: 'f', capA: true, capB: true }, o)); p.mirror = mir; return p; };
    if (lod === 2 || f.all) { const p = mk({}); if (f.all) { const l = p.lin(0); p.mv.push({ key: 'bank', P: [0, 0, Z(lp(l[0], l[1], .45))], A: [1, 0, 0], ang: .2, mode: 'anti' }); } jtXf(p, mF); add(p); }
    else {
      const r = f.r || [.1 * hm, .8 * hm], h0 = f.s[0][0];
      jtXf(add(mk({ c1: hh })), mF);
      for (const [x0, x1, mv] of [[h0, r[0], 0], [r[0], r[1], 1], [r[1], hm, 0]]) {
        if (x1 - x0 < .004) continue;
        const p = mk({ c0: hh, x0, x1 });
        if (mv) { const l0 = p.lin(x0), l1 = p.lin(x1); p.mv.push({ key: 'bank', P: [x0 * L, 0, Z(lp(l0[0], l0[1], hh))], A: [(x1 - x0) * L, 0, Z(lp(l1[0], l1[1], hh)) - Z(lp(l0[0], l0[1], hh))], ang: .25, mode: 'anti' }); }
        jtXf(p, mF); add(p);
      }
    }
    const lt = f.s[f.s.length - 1], top = new THREE.Vector3(hm * L, 0, Z((lt[1] + lt[2]) / 2)).applyMatrix4(mF);
    info.fins.push({ z0: Z(f.s[0][1]), z1: Z(f.s[0][2]), zt0: Z(lt[1]), zt1: Z(lt[2]), y0: fy, y1: top.y, x: fx, c: f.c || 0 });
    info.finTop = top.toArray();
  }
  // stabilators and canards (all-moving)
  for (const [key, sgn] of [['hs', 1], ['cn', -1]]) {
    const t = R[key]; if (!t) continue;
    const fin = info.fins[0], yy = t.y === 'T' ? fin.y1 - .004 * L : t.y * L;
    const p = jtSurf(D, t.s, semi, { t: t.t, d: t.d, lod, capA: true, capB: true });
    const l = p.lin(t.s[0][0]), pz = Z(lp(l[0], l[1], .4));
    p.mv.push({ key: 'pitch', P: [0, 0, pz], A: [1, 0, 0], ang: -.28 * sgn, mode: 'sym' });
    if (key === 'hs') p.mv.push({ key: 'bank', P: [0, 0, pz], A: [1, 0, 0], ang: .14, mode: 'anti' });
    jtXf(p, jtMtx(0, yy, 0)); p.mirror = true; add(p);
  }
  // ventral fins
  if (lod < 2) for (const v of R.vf || []) {
    const [vx, vy, a0, a1, vh, vc] = v, p = jtSurf(D, [[0, a0, a1], [vh, lp(a0, a1, .45), a1]], L, { t: .06, lod, olk: 'f', capA: true, capB: true });
    jtXf(p, jtMtx(vx * L, vy * L, 0, 0, 0, -(PI / 2 - (vc || 0) * DEG))); p.mirror = vx > 0; add(p);
  }
  // nozzles
  for (const n of R.nz) { const before = parts.length; jtNozzle(parts, info, D, n, lod); if (n.x > 0) { for (let i = before; i < parts.length; i++) parts[i].mirror = true; const k = info.nozzles.length; if (n.k !== 'n') { info.nozzles.push([-info.nozzles[k - 1][0], info.nozzles[k - 1][1], info.nozzles[k - 1][2]]); info.nozR.push(info.nozR[k - 1]); } } }
  // details: pitot boom, antennas, gun ports, hook, 30 mm gun for the attack jet
  const nq = D.prof(D.f0);
  if (R.bm && lod < 2) add(jtFromGeo(new THREE.CylinderGeometry(.0015 * L, .004 * L, R.bm * L, 6), jtMtx(0, nq.yc, Z(D.f0) - R.bm * L / 2, PI / 2, 0, 0), 'trim', TRIM));
  if (lod < 2) {
    const sa = Math.min(.95, R.c[1] + .1), ya = D.topAt(sa, 0);
    add(jtFromGeo(new THREE.BoxGeometry(.0025 * L, .011 * L, .018 * L), jtMtx(0, ya + .004 * L, Z(sa), -.4, 0, 0), 'trim', TRIM));
    const sb = .45, yb = D.prof(sb).yc - D.prof(sb).hb;
    add(jtFromGeo(new THREE.BoxGeometry(.0025 * L, .01 * L, .016 * L), jtMtx(0, yb - .004 * L, Z(sb), .4, 0, 0), 'trim', TRIM));
    if (R.ex === 'hook') add(jtFromGeo(new THREE.BoxGeometry(.004 * L, .006 * L, .1 * L), jtMtx(0, D.prof(.9).yc - D.prof(.9).hb - .002 * L, Z(.9), -.15, 0, 0), 'trim', jtArr(jtC('#202326'))));
    if (R.ex === 'a10') for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; add(jtFromGeo(new THREE.CylinderGeometry(.0018 * L, .0018 * L, .05 * L, 5), jtMtx(Math.cos(a) * .004 * L, nq.yc - .012 * L + Math.sin(a) * .004 * L, Z(0) - .02 * L, PI / 2, 0, 0), 'trim', DARK)); }
  }
  const gs = Math.max(.16, R.c[0] + .04), gp = D.prof(gs);
  info.guns.push([-gp.w * .9, gp.yc - gp.hb * .1, Z(gs)], [gp.w * .9, gp.yc - gp.hb * .1, Z(gs)]);
  if ((jet.guns || 2) > 2) info.guns.push([0, nq.yc - .012 * L, Z(D.f0) - .02 * L]);
  // lights: wingtip nav lights, fin and belly strobes, green formation strips
  const tl = info.tips;
  info.lights.push({ p: [tl[0][0] - .08, tl[0][1], tl[0][2]], c: JT_LIGHT.red, k: 3 }, { p: [tl[1][0] + .08, tl[1][1], tl[1][2]], c: JT_LIGHT.green, k: 3 });
  const ft = info.finTop || [0, info.eyeY + .3, Z(.9)];
  info.lights.push({ p: [ft[0], ft[1] + .06, ft[2]], c: JT_LIGHT.white, k: 4 }, { p: [0, D.prof(.5).yc - D.prof(.5).hb - .05, Z(.5)], c: JT_LIGHT.white, k: 4 });
  if (lod < 2) { const sf = .26, q = D.prof(sf); for (const sx of [-1, 1]) info.lights.push({ p: [sx * (q.w + .03), q.yc + q.ht * .2, Z(sf)], c: JT_LIGHT.form, k: 3, s: .22 }); }
  info.belly = D.prof(.5).yc - D.prof(.5).hb;
  return { parts, info, D };
}
/* ---------- merging parts into geometry (atlas UVs, vertex colours, morph targets) ----------
   paint atlas (512 × 768): rows 0-288 top view, 288-480 underside, 480-624 right side, 624-768 left side; u runs nose → tail */
const JT_TW = 512, JT_TH = 768;
function jtRow(dom, reg, x, y) {
  if (reg === 0) return 288 * cl((x + dom.x) / (2 * dom.x), 0, 1);
  if (reg === 1) return 288 + 192 * cl((x + dom.x) / (2 * dom.x), 0, 1);
  return (reg === 2 ? 480 : 624) + 144 * (1 - cl((y - dom.y0) / dom.dy, 0, 1));
}
function jtMirrorPart(pt) {
  const p = pt.p.slice(), n = pt.n.slice();
  for (let i = 0; i < p.length; i += 3) { p[i] = -p[i]; n[i] = -n[i]; }
  for (let i = 0; i < p.length; i += 9) for (let e = 0; e < 3; e++) { let t = p[i + 3 + e]; p[i + 3 + e] = p[i + 6 + e]; p[i + 6 + e] = t; t = n[i + 3 + e]; n[i + 3 + e] = n[i + 6 + e]; n[i + 6 + e] = t; }
  const mv = pt.mv.map(m => ({ key: m.key, P: [-m.P[0], m.P[1], m.P[2]], A: [m.A[0], -m.A[1], -m.A[2]], ang: m.mode === 'anti' ? -m.ang : m.ang, mode: m.mode }));
  return { p, n, role: pt.role, c: pt.c, mv, mirror: false };
}
function jtMerge(parts, o) {
  const list = []; for (const p of parts) { list.push(p); if (p.mirror) list.push(jtMirrorPart(p)); }
  let nv = 0; for (const p of list) nv += p.p.length / 3;
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), col = o.colors ? new Float32Array(nv * 3) : null, uv = o.uv ? new Float32Array(nv * 2) : null;
  const keys = o.morph ? o.morph : [], morph = keys.map(() => new Float32Array(nv * 3));
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), ax = new THREE.Vector3();
  let off = 0;
  for (const pt of list) {
    const n = pt.p.length / 3;
    pos.set(pt.p, off * 3); nrm.set(pt.n, off * 3);
    if (col) for (let i = 0; i < n; i++) col.set(o.colors(pt, nrm[(off + i) * 3 + 1]), (off + i) * 3);
    for (const m of pt.mv) {
      const ki = keys.indexOf(m.key);
      if (ki < 0) { if (o.bake && o.bake[m.key]) { ax.set(...m.A).normalize(); q.setFromAxisAngle(ax, m.ang * o.bake[m.key]); for (let i = 0; i < n; i++) { const j = (off + i) * 3; v.set(pos[j] - m.P[0], pos[j + 1] - m.P[1], pos[j + 2] - m.P[2]).applyQuaternion(q); pos[j] = v.x + m.P[0]; pos[j + 1] = v.y + m.P[1]; pos[j + 2] = v.z + m.P[2]; } } continue; }
      ax.set(...m.A).normalize(); q.setFromAxisAngle(ax, m.ang); const arr = morph[ki];
      for (let i = 0; i < n; i++) { const j = (off + i) * 3; v.set(pt.p[i * 3] - m.P[0], pt.p[i * 3 + 1] - m.P[1], pt.p[i * 3 + 2] - m.P[2]).applyQuaternion(q); arr[j] += v.x + m.P[0] - pt.p[i * 3]; arr[j + 1] += v.y + m.P[1] - pt.p[i * 3 + 1]; arr[j + 2] += v.z + m.P[2] - pt.p[i * 3 + 2]; }
    }
    if (uv) {
      const d = o.uv;
      for (let t = 0; t < n; t += 3) {
        const a = (off + t) * 3;
        const fx = nrm[a] + nrm[a + 3] + nrm[a + 6], fy = nrm[a + 1] + nrm[a + 4] + nrm[a + 7], fz = nrm[a + 2] + nrm[a + 5] + nrm[a + 8], fl = Math.hypot(fx, fy, fz) || 1;
        const ny = fy / fl, reg = ny > .55 ? 0 : ny < -.55 ? 1 : fx >= 0 ? 2 : 3;
        for (let e = 0; e < 3; e++) { const j = a + e * 3, w = (off + t + e) * 2; uv[w] = (pos[j + 2] - d.z0) / d.dz; uv[w + 1] = 1 - jtRow(d, reg, pos[j], pos[j + 1]) / JT_TH; }
      }
    }
    off += n;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (morph.length) { g.morphAttributes.position = morph.map(a => new THREE.BufferAttribute(a, 3)); g.morphTargetsRelative = true; }
  g.computeBoundingSphere(); if (morph.length) g.boundingSphere.radius *= 1.1;
  return g;
}
/* ---------- the glow mesh: afterburner plume + core with shock diamonds, hot nozzle face, nav lights, underglow, halo ----------
   kinds: 0 outer plume, 1 core, 2 heat bloom (billboard), 3 nav light, 4 strobe, 5 underglow, 6 halo, 7 nozzle face */
const JT_GLOW_VS = JT_FOG_V + `
uniform float uThr, uBoost, uT, uFx, uPh;
attribute vec3 aDir; attribute vec2 aUv; attribute float aK; attribute vec3 aCol;
varying vec2 vUv; varying float vK, vA, vRim; varying vec3 vCol;
void main() {
  vUv = aUv; vK = aK; vCol = aCol; vA = 1.0; vRim = 1.0;
  vec4 mv;
  if (aK < 1.5) {
    float t = aUv.y, r = length(aDir.xy), fl = 1.0 + .06 * sin(uT * 53.0 + uPh * 7.0 + aUv.x * 6.283) + .05 * sin(uT * 23.0 + uPh * 3.0);
    float core = step(.5, aK);
    float len = r * mix(.9 + 2.6 * uThr, 6.0 + 6.5 * uThr, uBoost) * fl * mix(1.0, .62, core);
    float rad = core > .5 ? pow(max(0.0, 1.0 - t), .9) * .78 : (1.0 + .28 * uBoost * sin(min(t * 1.6, 1.0) * 3.1416)) * pow(max(0.0, 1.0 - t), .5);
    vec3 p = position + vec3(aDir.xy * rad, t * len);
    mv = modelViewMatrix * vec4(p, 1.0);
    vec3 nv = normalize(normalMatrix * vec3(aDir.xy, 0.0)); vRim = abs(dot(nv, normalize(-mv.xyz)));
    vA = core > .5 ? (.04 + .32 * uThr) * (1.0 - uBoost) + uBoost : .02 + .12 * uThr + .7 * uBoost;
  } else if (aK < 4.5) {
    mv = modelViewMatrix * vec4(position, 1.0);
    float sz = aDir.z;
    if (aK < 2.5) { sz *= .45 + .35 * uThr + 1.5 * uBoost; vA = .08 + .25 * uThr + .6 * uBoost; }
    else { sz *= max(1.0, -mv.z / 140.0); if (aK > 3.5) vA = step(fract(uT * .9 + uPh), .07); }
    mv.xy += aDir.xy * sz;
  } else if (aK > 6.5) {
    mv = modelViewMatrix * vec4(position + aDir, 1.0);
  } else {
    if ((aK < 5.5 && abs(uFx - 1.0) > .1) || (aK > 5.5 && abs(uFx - 2.0) > .1)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    mv = modelViewMatrix * vec4(position + aDir, 1.0);
    vA = aK < 5.5 ? .55 + .2 * sin(uT * 3.0 + uPh) : .8 + .2 * sin(uT * 2.0);
  }
  gl_Position = projectionMatrix * mv;
#ifdef USE_FOG
  vFd = -mv.z;
#endif
}`;
const JT_GLOW_FS = JT_FOG_PARS + `
uniform vec3 uCol; uniform float uBoost, uThr, uT;
varying vec2 vUv; varying float vK, vA, vRim; varying vec3 vCol;
void main() {
  vec3 col; float a = vA;
  vec3 orange = vec3(1.0, .45, .14);
  if (vK < .5) {
    float t = vUv.y;
    vec3 ab = mix(mix(uCol, vec3(1.0, .9, .75), .35), orange, smoothstep(.08, .6, t));
    col = mix(uCol * .9, ab, uBoost);
    a *= pow(1.0 - t, 1.25) * (.3 + .7 * smoothstep(.0, .7, vRim));
  } else if (vK < 1.5) {
    float t = vUv.y;
    float dm = pow(.5 + .5 * cos(t * 34.0 - .4), 7.0) * uBoost * smoothstep(.02, .1, t) * (1.0 - t);
    col = mix(uCol, vec3(1.0), .45 + .55 * dm) * (1.0 + dm);
    a *= pow(1.0 - t, 1.7) * (.35 + .65 * smoothstep(.0, .5, vRim)) + dm * 1.4;
  } else if (vK < 6.5) {
    vec2 q = vUv * 2.0 - 1.0; float d = length(q);
    if (vK < 2.5) { a *= exp(-d * d * 5.0); col = mix(mix(uCol, orange, .4 * uBoost), vec3(1.0), exp(-d * d * 30.0) * .7); }
    else if (vK < 4.5) { a *= exp(-d * d * 6.0); col = mix(vCol, vec3(1.0), exp(-d * d * 30.0) * .8); }
    else if (vK < 5.5) { a *= pow(max(0.0, 1.0 - d), 1.6) * .8; col = uCol; }
    else { float r = (d - .78) / .07; a *= exp(-r * r) + .25 * exp(-r * r * .08) * step(d, 1.0); col = vec3(1.0, .86, .45); }
  } else {
    vec2 q = vUv * 2.0 - 1.0; float d = length(q), an = atan(q.y, q.x);
    float heat = .22 + .3 * uThr + .9 * uBoost;
    float holder = .75 + .25 * smoothstep(.3, .9, abs(sin(an * 6.0))) * step(.45, d);
    col = mix(vec3(.85, .22, .05), mix(mix(uCol, orange, .3), vec3(1.0, .95, .85), .5), clamp(uBoost * .85 + uThr * .2, 0.0, 1.0));
    a = smoothstep(1.0, .75, d) * heat * holder * (.55 + .45 * exp(-d * d * 4.0));
  }
  a *= 1.0 - fxFog();
  if (a < .003) discard;
  gl_FragColor = vec4(col, a);
}`;
function jtGlowGeo(info, D, lod) {
  const P = [], Dd = [], U = [], Kk = [], C = [], I = [];
  const vtx = (p, d, uv, k, c) => { P.push(...p); Dd.push(...d); U.push(...uv); Kk.push(k); C.push(...(c || [1, 1, 1])); return Kk.length - 1; };
  const segs = lod === 0 ? 12 : lod === 1 ? 8 : 5, ts = lod === 2 ? [0, .35, 1] : lod === 1 ? [0, .15, .4, .7, 1] : [0, .1, .25, .45, .7, 1];
  const q = (p, s, k, c) => { const b = Kk.length; vtx(p, [-1, -1, s], [0, 0], k, c); vtx(p, [1, -1, s], [1, 0], k, c); vtx(p, [1, 1, s], [1, 1], k, c); vtx(p, [-1, 1, s], [0, 1], k, c); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  info.nozzles.forEach((nz, ni) => {
    const r = info.nozR[ni] || .5;
    for (const kind of lod === 2 ? [0] : [0, 1]) {
      const base = Kk.length;
      for (let ti = 0; ti < ts.length; ti++) for (let j = 0; j <= segs; j++) { const a = j / segs * TAU; vtx(nz, [Math.cos(a) * r, Math.sin(a) * r, 0], [j / segs, ts[ti]], kind); }
      for (let ti = 0; ti < ts.length - 1; ti++) for (let j = 0; j < segs; j++) { const a = base + ti * (segs + 1) + j, b = a + segs + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    // hot nozzle face (flat, just inside the exit) + heat bloom
    const b = Kk.length, f = r * 1.05;
    for (const [u, w] of [[0, 0], [1, 0], [1, 1], [0, 1]]) vtx([nz[0], nz[1], nz[2] - .05], [(u * 2 - 1) * f, (w * 2 - 1) * f, 0], [u, w], 7);
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    if (lod < 2) q([nz[0], nz[1], nz[2] + r * .6], r * 1.6, 2);
  });
  for (const l of info.lights) q(l.p, (lod === 2 ? .5 : .26) * (l.s || 1), l.k, l.c);
  const flat = (c, sx, sz, k) => { const b = Kk.length; for (const [u, w] of [[0, 0], [1, 0], [1, 1], [0, 1]]) vtx(c, [(u * 2 - 1) * sx, 0, (w * 2 - 1) * sz], [u, w], k); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  flat([0, info.belly - .45, 0], D.S * .42, D.L * .5, 5);
  flat([0, info.eyeY + 1.5, info.eyeZ + .3], 1.8, 1.8, 6);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aDir', new THREE.Float32BufferAttribute(Dd, 3)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('aK', new THREE.Float32BufferAttribute(Kk, 1)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, D.L * .3), Math.max(D.L, D.S) * 1.3);
  return g;
}
function jtGlowMat() {
  if (!JT.glowMat) JT.glowMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uThr: { value: .5 }, uBoost: { value: 0 }, uT: { value: 0 }, uFx: { value: 0 }, uPh: { value: 0 }, uCol: { value: new THREE.Color('#5cc8ff') } }, THREE.UniformsLib.fog),
    vertexShader: JT_GLOW_VS, fragmentShader: JT_GLOW_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, side: THREE.DoubleSide,
  });
  const m = JT.glowMat.clone(); m.uniforms.uCol.value = new THREE.Color('#5cc8ff'); m.uniforms.uPh.value = R() * 10; return m;
}
/* ---------- paint schemes ----------
   b top colour, u underside, pat pattern, p pattern colours, gl gloss 0..1, met metallic, mk markings ('hi' colour, 'lo' low-visibility, 'show'),
   acc squadron colour (fin stripe), rd radome */
const JT_SCH = {
  trainer: { b: '#ecedeb', u: '#ecedeb', pat: 'trainer', p: ['#c4161c', '#1b2a4a'], gl: .55, mk: 'hi', acc: '#c4161c' },
  metal: { b: '#b6bcc2', u: '#b6bcc2', pat: 'metal', p: ['#a5abb1', '#cbd0d4', '#959ba1'], met: 1, gl: .5, mk: 'hi', acc: '#e3b51d' },
  sea: { b: '#9c8761', u: '#c6c9c2', pat: 'blots', p: ['#5a6644', '#3f4a36'], mk: 'hi', acc: '#c8102e', rd: '#3a3c3a' },
  grey2: { b: '#7f8994', u: '#a2abb4', pat: 'two', p: ['#949ea8'], mk: 'lo', acc: '#3a4048' },
  fulcrum: { b: '#a2adb1', u: '#bccbd2', pat: 'two', p: ['#7f8e94'], mk: 'hi', acc: '#c23b22', rd: '#e6e8e6' },
  stealth: { b: '#62676d', u: '#5d6268', pat: 'stealth', p: ['#565b61', '#72777d'], mk: 'lo', gl: .25 },
  gripen: { b: '#8b9198', u: '#9ba2a9', pat: 'solid', mk: 'lo', acc: '#4b525a' },
  flanker: { b: '#bccbd5', u: '#cbd8e0', pat: 'blots', p: ['#6e92af', '#4f6f8c'], mk: 'hi', acc: '#1d4fa0', rd: '#dfe4e6' },
  arctic: { b: '#dde2e5', u: '#dde2e5', pat: 'blots', p: ['#9ba7b1', '#b9c2c9'], mk: 'hi', acc: '#c8102e', rd: '#596059' },
  lizard: { b: '#4d5c3e', u: '#4d5c3e', pat: 'blots', p: ['#2f3a2c', '#5f6863'], mk: 'lo', acc: '#2b2f2b' },
  mirage: { b: '#71819a', u: '#a8b3be', pat: 'two', p: ['#8a99aa'], mk: 'hi', acc: '#1d4fa0' },
  black: { b: '#34383d', u: '#3a3e44', pat: 'stealth', p: ['#2a2d31', '#43484e'], mk: 'lo', gl: .3 },
  navy: { b: '#9aa2a8', u: '#dfe1e2', pat: 'solid', mk: 'hi', acc: '#1d3b8a' },
  eagle: { b: '#7c8894', u: '#9aa5b0', pat: 'two', p: ['#97a2ac'], mk: 'lo', acc: '#3a4048' },
  olive: { b: '#4b5539', u: '#5b646d', pat: 'blots', p: ['#5b646d'], mk: 'lo', acc: '#2b2f2b' },
  rafale: { b: '#6c7279', u: '#7a8087', pat: 'solid', mk: 'lo', acc: '#3a4048' },
  desert: { b: '#c9a98c', u: '#c9a98c', pat: 'solid', mk: 'lo', acc: '#7a5a44' },
  hornet: { b: '#8a949d', u: '#a9b1b7', pat: 'two', p: ['#7b858e'], mk: 'lo', acc: '#3a4048' },
  typhoon: { b: '#8f979e', u: '#9fa7ae', pat: 'solid', mk: 'lo', acc: '#4b525a' },
  felon: { b: '#7e96a9', u: '#b6c7d3', pat: 'splinter', p: ['#5a7389', '#a2b6c5', '#46596a'], mk: 'hi', acc: '#1d4fa0' },
  foxbat: { b: '#a6acb1', u: '#a6acb1', pat: 'metal', p: ['#9aa0a5', '#b3b8bc', '#8f959a'], met: .55, mk: 'hi', acc: '#c8102e' },
  raptor: { b: '#7c828a', u: '#7c828a', pat: 'two', p: ['#686e75'], mk: 'lo', gl: .3, acc: '#4b525a' },
};
function jtScheme(jet, paint) {
  const R = JT_DES[jet.id] || JT_DES.j3, c = paint.c || [], k = paint.kind;
  if (k === 'factory') return JT_SCH[R.sc] || JT_SCH.grey2;
  if (k === 'camo') return paint.id === 'p1' ? { b: c[0], u: c[0], pat: 'blots', p: [c[2], c[1]], mk: 'hi', acc: '#c8102e' } : paint.id === 'p2' ? { b: c[0], u: '#d8cfb8', pat: 'blots', p: [c[1], c[2]], mk: 'lo', acc: '#7d6640' } : { b: c[0], u: '#9aa0a0', pat: 'blots', p: [c[1], c[2]], mk: 'lo', acc: '#2b2f2b' };
  if (paint.id === 'p4') return { b: c[0], u: '#a9b0b6', pat: 'two', p: ['#7b848c'], mk: 'lo', acc: c[1] };
  if (paint.id === 'p7') return { b: c[0], u: c[0], pat: 'demo', p: [c[1], '#d9b44a'], gl: .75, mk: 'show' };
  if (k === 'stripe') return { b: '#f1f2f3', u: '#f1f2f3', pat: 'show', p: [c[1], '#1d3b8a'], gl: .75, mk: 'show' };
  if (k === 'shark') return { b: '#8a949b', u: '#aab2b8', pat: 'two', p: ['#6f7980'], mk: 'lo', shark: 1, acc: '#b0121b' };
  if (k === 'splinter') return { b: c[1], u: '#9aa1a8', pat: 'splinter', p: [c[0], c[2], '#525962'], mk: 'lo', acc: '#1c2026' };
  if (k === 'fade') return { b: c[0], u: c[1], pat: 'fade', p: [c[0], c[1]], gl: .7, mk: 'show' };
  if (k === 'checker') return { b: '#8a929a', u: '#a7aeb5', pat: 'checker', p: [c[0], c[1]], mk: 'lo', acc: c[1] };
  if (k === 'tiger') return { b: c[0], u: '#e9e3d4', pat: 'tiger', p: [c[1], '#f2eee4'], gl: .55, mk: 'show' };
  if (k === 'digital') return { b: c[0], u: '#e6f1f6', pat: 'digital', p: [c[1], c[2], '#3d7fb2'], mk: 'lo', acc: '#2a5f8f' };
  if (k === 'carbon') return { b: c[0], u: c[0], pat: 'carbon', p: [c[1]], mk: 'lo', gl: .4 };
  if (k === 'chrome') return { b: c[0], u: c[0], pat: 'metal', p: [c[1], c[0], c[1]], met: 1, chrome: 1, gl: .9, mk: 'show' };
  if (k === 'nebula') return { b: c[0], u: c[0], pat: 'nebula', p: c.slice(1), gl: .6, mk: 'show' };
  return { b: c[0] || '#888888', u: c[0] || '#888888', pat: 'solid', mk: 'lo' };
}
function jtEnv() {
  if (JT.env) return JT.env;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#3d6fb0'); g.addColorStop(.38, '#a9cdf0'); g.addColorStop(.5, '#f4f7fb'); g.addColorStop(.53, '#8c8577'); g.addColorStop(1, '#2e2b27');
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(70, 28, 9, 0, TAU); x.fill();
  for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.ellipse(R() * 256, 40 + R() * 18, 18 + R() * 20, 4 + R() * 4, 0, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding;
  try { const pm = new THREE.PMREMGenerator(G.r); JT.env = pm.fromEquirectangular(t).texture; pm.dispose(); } catch (e) { JT.env = t; }
  return JT.env;
}
// atlas drawing helpers: regions 0 top, 1 underside, 2 right side, 3 left side
function jtAtlas(x, D) {
  const d = D.dom, sx = JT_TW / d.dz, PX = z => (z - d.z0) * sx;
  const REG = [[0, 0, JT_TW, 288], [0, 288, JT_TW, 192], [0, 480, JT_TW, 144], [0, 624, JT_TW, 144]];
  const P = (r, a, b) => r < 2 ? [PX(b), jtRow(d, r, a, 0)] : [PX(a), jtRow(d, r, 0, b)];
  const scl = r => [sx, r === 0 ? 288 / (2 * d.x) : r === 1 ? 192 / (2 * d.x) : 144 / d.dy];
  const clip = (r, fn) => { x.save(); x.beginPath(); x.rect(...REG[r]); x.clip(); fn(); x.restore(); };
  const poly = (r, pts) => { x.beginPath(); pts.forEach((q, i) => { const p = P(r, q[0], q[1]); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); x.closePath(); };
  return { d, PX, P, REG, scl, clip, poly };
}
// paint-independent detail for one jet: panel lines, rivets, access doors, gear doors (black on transparent)
function jtLines(jet, info, D) {
  if (JT.det.has(jet.id)) return JT.det.get(jet.id);
  const cv = document.createElement('canvas'); cv.width = JT_TW; cv.height = JT_TH; const x = cv.getContext('2d'), A = jtAtlas(x, D), L = D.L, Z = D.Z, r = rng(hash32('ln' + jet.id));
  x.lineWidth = .9; x.strokeStyle = 'rgba(0,0,0,.8)';
  const seg = (rg, a0, b0, a1, b1, dash) => { const p = A.P(rg, a0, b0), q = A.P(rg, a1, b1); x.setLineDash(dash || []); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); };
  // outlines of every lifting surface and control surface
  for (const o of info.ols) {
    if (o.k === 'w') for (const rg of [0, 1]) A.clip(rg, () => { A.poly(rg, o.pts.map(q => [q[0], q[2]])); x.stroke(); });
    else for (const rg of [2, 3]) A.clip(rg, () => { A.poly(rg, o.pts.map(q => [q[2], q[1]])); x.stroke(); });
  }
  // fuselage frames and longerons
  const frames = [.08]; for (let s = .16 + r() * .03; s < .96; s += .06 + r() * .04) frames.push(s);
  for (const s of frames) {
    const q = D.prof(s), z = Z(s), w = q.w * (s > .3 ? 1.25 : 1);
    for (const rg of [0, 1]) A.clip(rg, () => seg(rg, -w, z, w, z));
    for (const rg of [2, 3]) A.clip(rg, () => seg(rg, z, q.yc - q.hb, z, q.yc + q.ht));
  }
  for (const rg of [0, 1]) A.clip(rg, () => { for (const sx of [-1, 1]) { x.beginPath(); for (let s = .1; s <= .96; s += .02) { const q = D.prof(s), p = A.P(rg, sx * q.w * .55, Z(s)); s === .1 ? x.moveTo(p[0], p[1]) : x.lineTo(p[0], p[1]); } x.setLineDash([]); x.stroke(); } });
  for (const rg of [2, 3]) A.clip(rg, () => { for (const k of [.45, -.5]) { x.beginPath(); for (let s = .1; s <= .96; s += .02) { const q = D.prof(s), p = A.P(rg, Z(s), q.yc + (k > 0 ? q.ht : q.hb) * k); s === .1 ? x.moveTo(p[0], p[1]) : x.lineTo(p[0], p[1]); } x.stroke(); } });
  // access panels with fastener dots
  for (let i = 0; i < 12; i++) {
    const s = .14 + r() * .78, q = D.prof(s), rg = 2 + (i % 2), z = Z(s), hw = (.012 + r() * .02) * L, y = q.yc + (r() - .5) * (q.ht + q.hb) * .7, hh = (.008 + r() * .012) * L;
    A.clip(rg, () => { const p = A.P(rg, z - hw, y + hh), p2 = A.P(rg, z + hw, y - hh); x.setLineDash([]); x.strokeRect(p[0], p[1], p2[0] - p[0], p2[1] - p[1]); x.fillStyle = 'rgba(0,0,0,.7)'; for (let k = 0; k < 4; k++) x.fillRect(p[0] + (k % 2) * (p2[0] - p[0]) - .5 + (k % 2 ? -1 : 1), p[1] + (k > 1 ? p2[1] - p[1] - 1 : 1), 1, 1); });
    const rt = i % 2 ? 0 : 1, xx = (r() - .5) * q.w;
    A.clip(rt, () => { const p = A.P(rt, xx - hh, z - hw), p2 = A.P(rt, xx + hh, z + hw); x.strokeRect(p[0], p2[1] > p[1] ? p[1] : p2[1], p2[0] - p[0], Math.abs(p2[1] - p[1])); });
  }
  // landing gear doors on the underside
  A.clip(1, () => {
    const q = D.prof(.22); x.setLineDash([]); A.poly(1, [[-q.w * .35, Z(.15)], [q.w * .35, Z(.15)], [q.w * .35, Z(.27)], [-q.w * .35, Z(.27)]]); x.stroke(); seg(1, 0, Z(.15), 0, Z(.27));
    const wr = info.wingRef; for (const sx of [-1, 1]) { const q2 = D.prof(.5); A.poly(1, [[sx * q2.w * .9, Z(.44)], [sx * (q2.w * .9 + .06 * L), Z(.44)], [sx * (q2.w * .9 + .06 * L), Z(.56)], [sx * q2.w * .9, Z(.56)]]); x.stroke(); if (wr) { A.poly(1, [[sx * wr.x * .5, wr.z - .03 * L], [sx * wr.x * .8, wr.z - .03 * L], [sx * wr.x * .8, wr.z + .01 * L], [sx * wr.x * .5, wr.z + .01 * L]]); x.stroke(); } }
  });
  // rivet rows along the frames and the wing spars
  x.fillStyle = 'rgba(0,0,0,.45)';
  for (const s of frames) { const q = D.prof(s); for (const rg of [2, 3]) A.clip(rg, () => { for (let y = q.yc - q.hb; y < q.yc + q.ht; y += .06 * L * .5) { const p = A.P(rg, Z(s) + .006 * L, y); x.fillRect(p[0], p[1], 1, 1); } }); }
  if (info.wingLin) {
    const { lin, semi, x0 } = info.wingLin;
    for (const f of [.12, .62]) for (const sx of [-1, 1]) for (const rg of [0, 1]) A.clip(rg, () => { for (let xf = x0 + .02; xf < 1; xf += .025) { const l = lin(xf), p = A.P(rg, sx * xf * semi, Z(lp(l[0], l[1], f))); x.fillRect(p[0], p[1], 1, 1); } });
    for (const sx of [-1, 1]) A.clip(0, () => { x.setLineDash([3, 2]); x.beginPath(); for (let xf = .45; xf <= .98; xf += .05) { const l = lin(xf), p = A.P(0, sx * xf * semi, Z(lp(l[0], l[1], .1))); xf === .45 ? x.moveTo(p[0], p[1]) : x.lineTo(p[0], p[1]); } x.stroke(); x.setLineDash([]); });
  }
  const bump = document.createElement('canvas'); bump.width = JT_TW / 2; bump.height = JT_TH / 2; const bx = bump.getContext('2d');
  bx.fillStyle = '#9a9a9a'; bx.fillRect(0, 0, bump.width, bump.height); bx.globalAlpha = .8; bx.drawImage(cv, 0, 0, bump.width, bump.height);
  const bt = new THREE.CanvasTexture(bump); bt.anisotropy = 4;
  const out = { cv, bump: bt }; JT.det.set(jet.id, out); return out;
}
// the paint texture for one jet + paint
function jtPaintTex(jet, paint, info, D) {
  const key = jet.id + '|' + paint.id; if (JT.tex.has(key)) return JT.tex.get(key);
  const cv = document.createElement('canvas'); cv.width = JT_TW; cv.height = JT_TH; const x = cv.getContext('2d'), A = jtAtlas(x, D), L = D.L, Z = D.Z, r = rng(hash32(key));
  const sc = jtScheme(jet, paint), P = sc.p || [], semi = D.semi, num = JETS.indexOf(jet), lo = sc.mk === 'lo';
  // base: top colour, underside colour, sides counter-shaded below the waist
  x.fillStyle = sc.b; x.fillRect(0, 0, JT_TW, JT_TH);
  x.fillStyle = sc.u; x.fillRect(...A.REG[1]);
  const waist = s => D.prof(s).yc - D.prof(s).hb * .25;
  if (sc.u !== sc.b) for (const rg of [2, 3]) A.clip(rg, () => { x.fillStyle = sc.u; x.beginPath(); for (let s = -.05; s <= 1.06; s += .02) { const p = A.P(rg, Z(s), waist(cl(s, 0, 1)) + Math.sin(s * 37) * .004 * L); s < -.04 ? x.moveTo(p[0], p[1]) : x.lineTo(p[0], p[1]); } x.lineTo(JT_TW, 900); x.lineTo(0, 900); x.closePath(); x.fill(); });
  const wrap = sc.u === sc.b, regs = wrap ? [0, 1, 2, 3] : [0, 2, 3];
  // world-space blob clusters, the same pattern on every view
  const blot = (cols, n, rmin, rmax) => {
    const bl = []; for (let i = 0; i < n; i++) bl.push({ z: (r() - .5) * 1.1 * L, a: (r() - .5) * 2 * A.d.x, y: A.d.y0 + r() * A.d.dy, rad: (rmin + r() * (rmax - rmin)) * L, c: cols[i % cols.length], k: [r(), r(), r(), r(), r(), r()] });
    for (const rg of regs) A.clip(rg, () => { const [kx, ky] = A.scl(rg); for (const b of bl) { x.fillStyle = b.c; for (let j = 0; j < 3; j++) { const p = rg < 2 ? A.P(rg, b.a + (b.k[j] - .5) * b.rad * 1.4, b.z + (b.k[j + 3] - .5) * b.rad * 2) : A.P(rg, b.z + (b.k[j + 3] - .5) * b.rad * 2, b.y + (b.k[j] - .5) * b.rad); x.beginPath(); x.ellipse(p[0], p[1], b.rad * kx * (.6 + b.k[j] * .5), b.rad * ky * (.45 + b.k[j + 3] * .4), b.k[j] * 3, 0, TAU); x.fill(); } } });
  };
  if (sc.pat === 'blots') blot(P, 46, .05, .1);
  else if (sc.pat === 'two') blot(P, 14, .07, .13);
  else if (sc.pat === 'splinter') {
    const sp = []; for (let i = 0; i < 70; i++) { const z = (r() - .5) * 1.1 * L, a = (r() - .5) * 2 * A.d.x, y = A.d.y0 + r() * A.d.dy, s = (.06 + r() * .1) * L, pts = []; for (let j = 0; j < 4; j++) pts.push([r() - .5, r() - .5]); sp.push({ z, a, y, s, pts, c: P[i % P.length] }); }
    for (const rg of regs) A.clip(rg, () => { for (const b of sp) { x.fillStyle = b.c; A.poly(rg, b.pts.map(q => rg < 2 ? [b.a + q[0] * b.s, b.z + q[1] * b.s * 1.6] : [b.z + q[1] * b.s * 1.6, b.y + q[0] * b.s * .6])); x.fill(); } });
  } else if (sc.pat === 'digital') {
    for (const rg of regs) A.clip(rg, () => { const [kx, ky] = A.scl(rg), cs = .18 * L / 16, pw = Math.max(2, cs * kx), ph = Math.max(2, cs * ky); const R2 = A.REG[rg]; for (let px = 0; px < R2[2]; px += pw) for (let py = R2[1]; py < R2[1] + R2[3]; py += ph) { const v = noise2(px * .035 + rg * 9, py * .035) + (r() - .5) * .25; if (v > .12) { x.fillStyle = P[v > .38 ? 1 : 0]; x.fillRect(px, py, pw + .5, ph + .5); } else if (v < -.42) { x.fillStyle = P[2]; x.fillRect(px, py, pw + .5, ph + .5); } } });
  } else if (sc.pat === 'metal') {
    for (let rg = 0; rg < 4; rg++) A.clip(rg, () => { const R2 = A.REG[rg]; for (let px = 0; px < R2[2]; px += 14 + r() * 18) { const w = 14 + r() * 20; for (let py = R2[1]; py < R2[1] + R2[3]; py += 10 + r() * 16) { x.fillStyle = P[Math.floor(r() * P.length)]; x.globalAlpha = .35 + r() * .35; x.fillRect(px, py, w, 10 + r() * 16); } } x.globalAlpha = 1; });
    if (sc.chrome) for (let rg = 0; rg < 4; rg++) A.clip(rg, () => { const R2 = A.REG[rg], g = x.createLinearGradient(0, R2[1], 0, R2[1] + R2[3]); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(.5, 'rgba(0,0,0,.12)'); g.addColorStop(1, 'rgba(255,255,255,.25)'); x.fillStyle = g; x.fillRect(...R2); });
  } else if (sc.pat === 'stealth') {
    for (let rg = 0; rg < 4; rg++) A.clip(rg, () => { const R2 = A.REG[rg]; for (let i = 0; i < 60; i++) { x.fillStyle = P[i % 2]; x.globalAlpha = .25; x.fillRect(R2[0] + r() * R2[2], R2[1] + r() * R2[3], 10 + r() * 40, 6 + r() * 20); } x.globalAlpha = 1; });
  } else if (sc.pat === 'fade') {
    const g = x.createLinearGradient(0, 0, JT_TW, 0); g.addColorStop(.1, P[0]); g.addColorStop(.85, P[1]); x.fillStyle = g; x.fillRect(0, 0, JT_TW, JT_TH);
    for (let rg = 0; rg < 4; rg++) A.clip(rg, () => { x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 3; x.beginPath(); for (let s = 0; s <= 1; s += .1) { const p = rg < 2 ? A.P(rg, 0, Z(s)) : A.P(rg, Z(s), D.prof(s).yc); const o = (s * 10 % 2 ? 1 : -1) * 6; s ? x.lineTo(p[0], p[1] + o) : x.moveTo(p[0], p[1] + o); } x.stroke(); });
  } else if (sc.pat === 'tiger') {
    for (const rg of regs) A.clip(rg, () => { x.fillStyle = P[0]; const R2 = A.REG[rg]; for (let i = 0; i < 30; i++) { const cx = r() * JT_TW, w = 4 + r() * 6; x.beginPath(); x.moveTo(cx, R2[1]); for (let yy = 0; yy <= R2[3]; yy += 12) x.lineTo(cx + Math.sin(yy * .06 + i) * 9 + (r() - .5) * 4, R2[1] + yy); for (let yy = R2[3]; yy >= 0; yy -= 12) x.lineTo(cx + w * (1 - Math.abs(yy / R2[3] - .5)) + Math.sin(yy * .06 + i) * 9, R2[1] + yy); x.fill(); } });
  } else if (sc.pat === 'carbon') {
    for (let rg = 0; rg < 4; rg++) A.clip(rg, () => { const R2 = A.REG[rg]; x.globalAlpha = .35; for (let i = 0; i < R2[2]; i += 4) for (let j = R2[1]; j < R2[1] + R2[3]; j += 4) { x.fillStyle = ((i + j) / 4) % 2 ? P[0] : sc.b; x.fillRect(i, j, 4, 2); } x.globalAlpha = 1; });
  } else if (sc.pat === 'nebula') {
    for (let i = 0; i < 30; i++) { const cx = r() * JT_TW, cy = r() * JT_TH, rad = 20 + r() * 70, g = x.createRadialGradient(cx, cy, 0, cx, cy, rad), col = new THREE.Color(P[i % P.length]); g.addColorStop(0, `rgba(${col.r * 255 | 0},${col.g * 255 | 0},${col.b * 255 | 0},.4)`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, JT_TW, JT_TH); }
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${.3 + r() * .7})`; x.fillRect(r() * JT_TW, r() * JT_TH, 1, 1); }
  }
  // liveries
  const fins = info.fins, finRect = (f, y0k = 0) => [[f.z0, lp(f.y0, f.y1, y0k)], [f.z1, lp(f.y0, f.y1, y0k)], [f.zt1, f.y1 + .01 * L], [f.zt0, f.y1 + .01 * L]];
  if (sc.pat === 'trainer' || sc.pat === 'show' || sc.pat === 'demo') {
    const c1 = P[0], c2 = P[1];
    for (let rg = 0; rg < 4; rg++) A.clip(rg, () => {
      x.fillStyle = c1;
      if (sc.pat === 'trainer') {
        x.fillRect(0, A.REG[rg][1], A.PX(Z(.12)), A.REG[rg][3]);
        if (rg < 2) for (const sx of [-1, 1]) { A.poly(rg, [[sx * semi * .8, Z(0)], [sx * semi * 1.2, Z(0)], [sx * semi * 1.2, Z(1.1)], [sx * semi * .8, Z(1.1)]]); x.fill(); }
        else { for (const f of fins) { A.poly(rg, finRect(f, .55).map(q => [q[0], q[1]])); x.fill(); } x.fillStyle = c2; x.beginPath(); for (let s = .12; s <= .95; s += .02) { const p = A.P(rg, Z(s), D.prof(s).yc + D.prof(s).ht * .1); s === .12 ? x.moveTo(p[0], p[1]) : x.lineTo(p[0], p[1]); } for (let s = .95; s >= .12; s -= .02) { const p = A.P(rg, Z(s), D.prof(s).yc - D.prof(s).hb * .1); x.lineTo(p[0], p[1]); } x.fill(); }
      } else if (sc.pat === 'show') {
        if (rg < 2) for (const sx of [-1, 1]) { x.fillStyle = c1; A.poly(rg, [[0, Z(.05)], [sx * semi * 1.2, Z(.55)], [sx * semi * 1.2, Z(.68)], [0, Z(.2)]]); x.fill(); x.fillStyle = c2; A.poly(rg, [[0, Z(.22)], [sx * semi * 1.2, Z(.7)], [sx * semi * 1.2, Z(.76)], [0, Z(.3)]]); x.fill(); }
        else { x.fillStyle = c1; x.beginPath(); for (let s = 0; s <= 1.05; s += .025) { const q = D.prof(cl(s, 0, 1)), p = A.P(rg, Z(s), q.yc - q.hb * .6 + q.ht * 1.4 * s); s ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } for (let s = 1.05; s >= 0; s -= .025) { const q = D.prof(cl(s, 0, 1)), p = A.P(rg, Z(s), q.yc - q.hb * .9 + q.ht * 1.4 * s); x.lineTo(p[0], p[1]); } x.fill(); x.fillStyle = c2; for (const f of fins) { A.poly(rg, finRect(f, .6)); x.fill(); } }
      } else {
        x.strokeStyle = c2; x.lineWidth = 3; if (rg >= 2) { x.beginPath(); for (let s = .02; s <= 1; s += .02) { const q = D.prof(s), p = A.P(rg, Z(s), q.yc); s < .03 ? x.moveTo(p[0], p[1]) : x.lineTo(p[0], p[1]); } x.stroke(); x.fillStyle = c1; for (const f of fins) { A.poly(rg, finRect(f, .45)); x.fill(); } }
        else for (const sx of [-1, 1]) { x.fillStyle = c1; A.poly(rg, [[sx * semi * .3, Z(.35)], [sx * semi * 1.2, Z(.6)], [sx * semi * 1.2, Z(.66)], [sx * semi * .3, Z(.42)]]); x.fill(); }
      }
    });
  }
  if (sc.pat === 'checker') for (const rg of [2, 3]) A.clip(rg, () => { const s2 = Math.max(4, .022 * L * A.scl(rg)[0]); x.save(); for (const f of fins) A.poly(rg, finRect(f, .5)); x.clip(); for (let i = 0; i < JT_TW / s2; i++) for (let j = 0; j < 160 / s2; j++) { x.fillStyle = P[(i + j) % 2]; x.fillRect(i * s2, A.REG[rg][1] + j * s2, s2, s2); } x.restore(); for (let i = 0; i < 2; i++) for (let j = 0; j < 30; j++) { x.fillStyle = P[(i + j) % 2]; const p = A.P(rg, Z(.13) + i * s2 / A.scl(rg)[0], 0); x.fillRect(p[0], A.REG[rg][1] + j * s2, s2, s2); } });
  if (sc.rd) for (let rg = 0; rg < 4; rg++) A.clip(rg, () => { x.fillStyle = sc.rd; x.fillRect(0, A.REG[rg][1], A.PX(Z(.085)), A.REG[rg][3]); });
  // anti-glare panel ahead of the canopy, walkways at the wing roots
  if (sc.pat !== 'stealth' && sc.pat !== 'carbon') A.clip(0, () => { const cs = info.can.s0, q = D.prof(cs); x.fillStyle = 'rgba(28,30,32,.82)'; A.poly(0, [[0, Z(cs - .09)], [q.w * .7, Z(cs + .01)], [-q.w * .7, Z(cs + .01)]]); x.fill(); });
  // panel lines and detail
  const det = jtLines(jet, info, D);
  x.globalAlpha = sc.pat === 'stealth' || new THREE.Color(sc.b).getHSL({}).l < .3 ? .2 : sc.met ? .22 : .26; x.drawImage(det.cv, 0, 0); x.globalAlpha = 1;
  if (sc.pat === 'stealth') { x.globalAlpha = .25; x.filter = 'invert(1)'; try { x.drawImage(det.cv, 1, 0); } catch (e) { /* no filter support */ } x.filter = 'none'; x.globalAlpha = 1; }
  // weathering: grime, streaks running aft, exhaust staining
  const wk = sc.mk === 'show' ? .4 : sc.met ? .6 : 1;
  for (let i = 0; i < 90 * wk; i++) { const cx = r() * JT_TW, cy = r() * JT_TH, rad = 6 + r() * 26, g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, `rgba(30,28,24,${.05 + r() * .06})`); g.addColorStop(1, 'rgba(30,28,24,0)'); x.fillStyle = g; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }
  x.strokeStyle = 'rgba(25,22,18,.06)'; x.lineWidth = 1.5; for (let i = 0; i < 160 * wk; i++) { const cx = r() * JT_TW, cy = r() * JT_TH; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 8 + r() * 30, cy + (r() - .5) * 2); x.stroke(); }
  for (let rg = 0; rg < 4; rg++) A.clip(rg, () => { const zn = Math.max(...info.nozzles.map(n => n[2]), Z(.9)), za = zn - .22 * L, g = x.createLinearGradient(A.PX(za), 0, A.PX(zn), 0); g.addColorStop(0, 'rgba(36,28,20,0)'); g.addColorStop(.7, 'rgba(36,28,20,.28)'); g.addColorStop(1, 'rgba(24,18,12,.6)'); x.fillStyle = g; x.fillRect(A.PX(za), A.REG[rg][1], A.PX(zn + .05 * L) - A.PX(za), A.REG[rg][3]); });
  for (const gn of info.guns) { const rg = gn[0] >= 0 ? 2 : 3; A.clip(rg, () => { const p = A.P(rg, gn[2], gn[1]), g = x.createRadialGradient(p[0] + 8, p[1], 0, p[0] + 8, p[1], 16); g.addColorStop(0, 'rgba(20,18,16,.55)'); g.addColorStop(1, 'rgba(20,18,16,0)'); x.fillStyle = g; x.fillRect(p[0] - 10, p[1] - 16, 40, 32); x.fillStyle = '#111'; x.fillRect(p[0] - 2, p[1] - 1.5, 5, 3); }); }
  // markings: fictional roundels, tail codes, fin stripe, modex, warning chevrons, rescue and ejection-seat triangles
  if (sc.pat !== 'nebula') {
    const rc = lo ? ['#4b535b', '#7f878f', '#636b73', '#7f878f'] : ['#1f2f57', '#f2f2ef', '#3f8fd2', '#f2c230'];
    const roundel = (cx, cy, rx, ry) => { [[1, rc[0]], [.78, rc[1]], [.6, rc[2]]].forEach(([k, c]) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, rx * k, ry * k, 0, 0, TAU); x.fill(); }); x.fillStyle = rc[3]; x.beginPath(); x.moveTo(cx, cy - ry * .4); x.lineTo(cx + rx * .22, cy); x.lineTo(cx, cy + ry * .4); x.lineTo(cx - rx * .22, cy); x.fill(); };
    const wr = info.wingRef, rr0 = Math.min(.045 * L, semi * .16);
    if (sc.mk !== 'show' || true) {
      if (wr) { A.clip(0, () => { const p = A.P(0, -wr.x, wr.z), [kx, ky] = A.scl(0); roundel(p[0], p[1], rr0 * kx, rr0 * ky); }); A.clip(1, () => { const p = A.P(1, wr.x, wr.z), [kx, ky] = A.scl(1); roundel(p[0], p[1], rr0 * kx, rr0 * ky); }); }
      const sr = .58, qr = D.prof(sr); for (const rg of [2, 3]) A.clip(rg, () => { const p = A.P(rg, Z(sr), qr.yc + qr.ht * .1), [kx, ky] = A.scl(rg), rad = Math.min(qr.ht, .03 * L) * .9; roundel(p[0], p[1], rad * kx, rad * ky); });
    }
    const letters = 'ABCDEGHKMNRSTVW', code = letters[num % letters.length] + letters[(num * 7 + 3) % letters.length], serial = String(100 + num * 37 % 900);
    const tc = lo ? '#4a5159' : sc.mk === 'show' ? '#ffffff' : '#1a1c1f';
    for (const f of fins) for (const rg of [2, 3]) A.clip(rg, () => {
      const [kx, ky] = A.scl(rg), fh = (f.y1 - f.y0), zc = lp((f.z0 + f.z1) / 2, (f.zt0 + f.zt1) / 2, .4), yc = f.y0 + fh * .42;
      if (sc.mk !== 'show') { x.fillStyle = lo ? '#5a626a' : sc.acc || '#c8102e'; A.poly(rg, [[lp(f.z0, f.zt0, .82), f.y0 + fh * .82], [lp(f.z1, f.zt1, .82), f.y0 + fh * .82], [f.zt1, f.y1 + .02 * L], [f.zt0, f.y1 + .02 * L]]); x.fill(); }
      const p = A.P(rg, zc, yc), th = Math.max(7, fh * .3 * ky);
      x.save(); x.translate(p[0], p[1]); if (rg === 2) x.scale(-1, 1);
      x.fillStyle = tc; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `bold ${th | 0}px Arial, sans-serif`; x.fillText(code, 0, 0);
      x.font = `bold ${Math.max(5, th * .38) | 0}px Arial, sans-serif`; x.fillText(serial, 0, th * .75); x.restore();
    });
    // nose number (navy style) and canopy-side ejection warning triangle
    for (const rg of [2, 3]) A.clip(rg, () => {
      const sn = info.can.s0 - .03, qn = D.prof(sn), p = A.P(rg, Z(sn), qn.yc - qn.hb * .15), [kx, ky] = A.scl(rg);
      x.save(); x.translate(p[0], p[1]); if (rg === 2) x.scale(-1, 1); x.fillStyle = lo ? '#4f565e' : sc.mk === 'show' ? 'rgba(255,255,255,.9)' : '#1a1c1f'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = `bold ${Math.max(6, qn.hb * .9 * ky) | 0}px Arial, sans-serif`; x.fillText(String(num + 1).padStart(2, '0') + (num % 3), 0, 0); x.restore();
      const pc = A.P(rg, Z(info.can.s0 + .03), D.prof(info.can.s0).yc + D.prof(info.can.s0).ht * .5);
      x.fillStyle = lo ? '#6b5050' : '#d21f1f'; x.beginPath(); x.moveTo(pc[0], pc[1] - 4); x.lineTo(pc[0] + 4, pc[1] + 3); x.lineTo(pc[0] - 4, pc[1] + 3); x.fill();
      for (const du of info.ducts) { if (du.x < 0) continue; const pi = A.P(rg, Z(du.s + .025), du.y + du.h * .4); x.fillStyle = lo ? '#6b5050' : '#d21f1f'; x.beginPath(); x.moveTo(pi[0] - 5, pi[1] - 3); x.lineTo(pi[0] + 5, pi[1] - 3); x.lineTo(pi[0], pi[1] + 4); x.fill(); }
    });
    // walkway outlines on the wing roots
    if (wr) A.clip(0, () => { x.strokeStyle = lo ? 'rgba(60,64,70,.6)' : 'rgba(20,20,20,.55)'; x.lineWidth = 1; x.setLineDash([4, 2]); for (const sx of [-1, 1]) { const q = D.prof(.5); A.poly(0, [[sx * q.w * 1.05, wr.z - .05 * L], [sx * (q.w * 1.05 + .07 * L), wr.z - .04 * L], [sx * (q.w * 1.05 + .07 * L), wr.z + .03 * L], [sx * q.w * 1.05, wr.z + .03 * L]]); x.stroke(); } x.setLineDash([]); });
  }
  if (sc.shark) for (const rg of [2, 3]) A.clip(rg, () => {
    const s0 = .03, q = D.prof(.1), [kx, ky] = A.scl(rg), zx = A.PX(Z(s0)), zy = A.P(rg, 0, q.yc - q.hb * .1)[1], w = .14 * L * kx, h = q.hb * 1.3 * ky;
    x.save(); x.translate(zx, zy); if (rg === 3) { x.translate(w, 0); x.scale(-1, 1); }
    x.fillStyle = '#9e1219'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(w * .55, -h * .1, w, -h * .2); x.quadraticCurveTo(w * .7, h * .5, w * .3, h * .8); x.quadraticCurveTo(w * .05, h * .5, 0, 0); x.fill();
    x.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { const t0 = .08 + i * .12, tx = w * t0, ty = -h * .1 * t0; x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx + w * .05, ty + h * .32); x.lineTo(tx + w * .1, ty); x.fill(); }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(w * 1.02, -h * .45, Math.max(2, h * .14), 0, TAU); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(w * 1.0, -h * .45, Math.max(1, h * .08), 0, TAU); x.fill();
    x.restore();
  });
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  JT.tex.set(key, t); return t;
}
function jtPaintMat(jet, paint, info, D) {
  const key = jet.id + '|' + paint.id; if (JT.mat.has(key)) return JT.mat.get(key);
  const sc = jtScheme(jet, paint), map = jtPaintTex(jet, paint, info, D), det = jtLines(jet, info, D), gl = sc.gl || 0;
  const o = { map, bumpMap: det.bump, bumpScale: .35, roughness: lp(.66, .28, gl), metalness: sc.met ? (sc.chrome ? 1 : .55 + .35 * sc.met) : .12, envMap: jtEnv(), envMapIntensity: .35 + gl * .6 + (sc.met ? .5 : 0), morphTargets: true };
  if (sc.chrome) Object.assign(o, { roughness: .16, envMapIntensity: 1.3 });
  if (sc.pat === 'nebula') Object.assign(o, { emissive: new THREE.Color(1, 1, 1), emissiveMap: map, emissiveIntensity: .2 });
  const m = new THREE.MeshStandardMaterial(o); JT.mat.set(key, m); return m;
}
function jtShared(key, make) { let m = JT.mat.get(key); if (!m) { m = make(); JT.mat.set(key, m); } return m; }
// canopy glass: tinted, reflective, more opaque at grazing angles (fresnel) so the seat shows through from above
function jtGlass(gold) {
  return jtShared(gold ? 'glassGold' : 'glass', () => {
    const m = new THREE.MeshStandardMaterial({ color: jtC(gold ? '#a07a30' : '#2c4a62'), roughness: .04, metalness: .5, envMap: jtEnv(), envMapIntensity: 1.6, transparent: true, opacity: .32, depthWrite: false });
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  float jtF = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.5);\n  gl_FragColor.a = mix(opacity, 1.0, jtF * .85);'); };
    return m;
  });
}
/* ---------- makeJet ---------- */
function jtGeoSet(jet, lod, paint) {
  const key = jet.id + '|' + lod + (lod === 2 ? '|' + paint.id : '');
  let set = JT.geo.get(key); if (set) return set;
  const { parts, info, D } = jtBuild(jet, lod);
  info.ols = [];
  for (const p of parts) if (p.ol) { info.ols.push({ k: p.olk, pts: p.ol }); if (p.mirror) info.ols.push({ k: p.olk, pts: p.ol.map(q => [-q[0], q[1], q[2]]) }); }
  if (lod === 2) {
    const sc = jtScheme(jet, paint), m0 = jtArr(jtC(sc.b)), m1 = jtArr(jtC(sc.u)), gl = jtArr(jtC(info.can.gold ? '#4a3a1c' : '#18242f'));
    const body = jtMerge(parts, { colors: (pt, ny) => pt.role === 'main' ? (ny < -.3 ? m1 : m0) : pt.role === 'glass' ? gl : pt.c, bake: { s1: 0, s2: .5, s3: .5 } });
    set = { info, D, body, glow: jtGlowGeo(info, D, 2) };
  } else {
    const keys = ['bank', 'pitch']; if (info.swing) keys.push('s1', 's2', 's3');
    set = { info, D, paint: jtMerge(parts.filter(p => p.role === 'main'), { uv: D.dom, morph: keys }), trim: jtMerge(parts.filter(p => p.role === 'trim'), { colors: pt => pt.c }),
      glass: jtMerge(parts.filter(p => p.role === 'glass'), {}), glow: jtGlowGeo(info, D, lod), keys };
  }
  JT.geo.set(key, set); return set;
}
function makeJet(jetId, look, lod = 1) {
  const jet = JETBY[jetId] || JETS[0]; look = look || {}; lod = cl(lod | 0, 0, 2);
  const paint = COSBY.paint[look.paint] || PAINTS[0], eng = COSBY.engine[look.engine] || ENGINES[0], fx = COSBY.fx[look.fx] || EFFECTS[0];
  const set = jtGeoSet(jet, lod, paint), info = set.info, D = set.D, grp = new THREE.Group(); grp.name = 'jet-' + jet.id;
  const sh = !!(G.q && G.q.shadow) && lod < 2;
  let paintMesh = null;
  if (lod === 2) {
    const m = jtShared('lod2', () => new THREE.MeshLambertMaterial({ vertexColors: true }));
    grp.add(new THREE.Mesh(set.body, m));
  } else {
    if (!set.info.ols.done) { jtLines(jet, info, D); set.info.ols.done = true; }
    paintMesh = new THREE.Mesh(set.paint, jtPaintMat(jet, paint, info, D)); paintMesh.castShadow = sh; paintMesh.receiveShadow = sh; grp.add(paintMesh);
    const trim = new THREE.Mesh(set.trim, jtShared('trim', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .55, envMap: jtEnv(), envMapIntensity: .55 }))); trim.castShadow = sh; grp.add(trim);
    const gm = new THREE.Mesh(set.glass, jtGlass(info.can.gold)); gm.renderOrder = 3; grp.add(gm);
  }
  const gm = jtGlowMat(), glow = new THREE.Mesh(set.glow, gm); glow.renderOrder = 7; grp.add(glow);
  if (eng.c !== 'rainbow') gm.uniforms.uCol.value.set(eng.c);
  gm.uniforms.uFx.value = fx.kind === 'glow' ? 1 : fx.kind === 'halo' ? 2 : 0;
  const V = a => new THREE.Vector3(a[0], a[1], a[2]);
  const ud = grp.userData;
  Object.assign(ud, { jet: jet.id, lod, len: D.L, span: D.S, nozzles: info.nozzles.map(V), tips: info.tips.map(V), guns: info.guns.map(V), pylons: info.pylons.map(V), eyeY: info.eyeY, eyeZ: info.eyeZ,
    look: { paint: paint.id, engine: eng.id, trail: look.trail, cockpit: look.cockpit, fx: fx.id }, fxKind: fx.kind, engCol: eng.c, _glow: glow, _paint: paintMesh, _keys: set.keys || [],
    _st: { lt: -1, bank: 0, pitch: 0, sweep: 0, boost: 0, wasBoost: false, smT: 0, shield: null, tr: null, lit: null, litT: 0, spawned: false, sparkT: 0 } });
  ud.setFx = s => jtSetFx(grp, s || {});
  return grp;
}
const JT_SHIELD_VS = `varying vec3 vN; varying vec3 vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const JT_SHIELD_FS = `uniform vec3 uCol; uniform float uA, uT; varying vec3 vN; varying vec3 vV;
void main() { float f = pow(1.0 - abs(dot(vN, vV)), 2.2); float h = .6 + .4 * sin(vN.y * 40.0 + uT * 8.0) * sin(vN.x * 40.0 - uT * 5.0); gl_FragColor = vec4(uCol * (1.0 + h * .5), (f * .9 + .07) * uA); }`;
function jtSetFx(grp, s) {
  const ud = grp.userData, st = ud._st, gm = ud._glow.material, u = gm.uniforms, t = s.t !== undefined ? s.t : G.t;
  const dt = st.lt < 0 ? 0 : cl(t - st.lt, 0, .1); st.lt = t;
  const thr = cl(s.thr !== undefined ? s.thr : .5, 0, 1), boost = !!s.boost, dd = dt || .016;
  st.boost = damp(st.boost, boost ? 1 : 0, boost ? 9 : 4, dd);
  u.uThr.value = thr; u.uBoost.value = st.boost; u.uT.value = t;
  if (ud.engCol === 'rainbow') u.uCol.value.setHSL((t * .25) % 1, 1, .6);
  st.bank = damp(st.bank, cl(s.bank || 0, -1, 1), 9, dd);
  st.pitch = damp(st.pitch, cl(s.pitch || 0, -1, 1), 8, dd);
  const pm = ud._paint;
  if (pm && pm.morphTargetInfluences) {
    const mi = pm.morphTargetInfluences, K = ud._keys;
    mi[0] = st.bank; mi[1] = st.pitch;
    if (K.length > 2) {
      const sp = s.spd, target = cl(sp === undefined ? thr * .75 + st.boost * .4 - .1 : sp <= 1.5 ? (sp - .55) / .35 : (sp - 110) / 90, 0, 1);
      st.sweep = damp(st.sweep, target, 1.5, dd);
      const f = st.sweep * 3, i = Math.min(2, Math.floor(f)), fr = f - i;
      mi[2] = i === 0 ? fr : i === 1 ? 1 - fr : 0;
      mi[3] = i === 1 ? fr : i === 2 ? 1 - fr : 0;
      mi[4] = i === 2 ? fr : 0;
    }
  }
  const needWorld = (s.dmg > .5) || ud.fxKind === 'vortex' || ud.fxKind === 'sparks' || ud.fxKind === 'ring' || ud.fxKind === 'lightning';
  if (needWorld && dt > 0 && grp.parent) grp.updateWorldMatrix(true, false);
  const W = p => (JT.w || (JT.w = new THREE.Vector3())).copy(p).applyMatrix4(grp.matrixWorld);
  const fxOk = typeof FX !== 'undefined' && FX.ready && dt > 0 && grp.parent;
  // damage smoke, darker and faster as damage grows; small fires near the end
  const dmg = s.dmg || 0;
  if (fxOk && dmg > .5) {
    st.smT -= dt;
    if (st.smT <= 0) {
      const k = (dmg - .5) * 2; st.smT = lp(.16, .05, k) / Math.max(.4, FX.qk);
      const src = R() < .6 ? ud.nozzles[Math.floor(R() * ud.nozzles.length)] : (JT.w2 || (JT.w2 = new THREE.Vector3())).set(ud.tips[R() < .5 ? 0 : 1].x * .4, 0, ud.len * .05);
      const p = W(src); fxSmoke(p, 3 + 3 * k, k > .3);
      if (dmg > .8 && R() < .5 && FX.sys && FX.sys.fire) fxAdd(FX.sys.fire, p.x, p.y, p.z, 0, 0, 0, .3, 1, 2.2, 1, .5, .15, .8, { drag: 1 });
    }
  }
  // shield bubble (made on the first hit)
  const hit = Math.max(s.shieldHit || 0, s.inv ? .3 + .2 * Math.sin(t * 9) : 0);
  if (hit > .01 && !st.shield) {
    if (!JT.shieldGeo) JT.shieldGeo = new THREE.SphereGeometry(1, 24, 16);
    const m = new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color('#5fd2ff') }, uA: { value: 0 }, uT: { value: 0 } }, vertexShader: JT_SHIELD_VS, fragmentShader: JT_SHIELD_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    st.shield = new THREE.Mesh(JT.shieldGeo, m); st.shield.scale.set(Math.max(ud.span * .58, ud.len * .3), ud.len * .22, ud.len * .6); st.shield.renderOrder = 8; grp.add(st.shield);
  }
  if (st.shield) { st.shield.visible = hit > .01; st.shield.material.uniforms.uA.value = hit * (.4 + .6 * cl(s.shield !== undefined ? s.shield : 1, 0, 1)); st.shield.material.uniforms.uT.value = t; }
  // cosmetic effects
  const fk = ud.fxKind, rising = boost && !st.wasBoost; st.wasBoost = boost;
  if (fxOk) {
    if (fk === 'vortex') {
      if (!st.tr) st.tr = [trailMake('vortex', '#ffffff', .35), trailMake('vortex', '#ffffff', .35)];
      const on = Math.abs(st.bank) > .3 || st.boost > .5;
      st.tr.forEach((h, i) => trailPush(h, W(ud.tips[i]), on));
    } else if ((fk === 'sparks' || fk === 'ring') && (rising || !st.spawned)) {
      const c = ud.engCol === 'rainbow' ? 'rainbow' : ud.engCol;
      for (const n of ud.nozzles) { const p = W(n); if (fk === 'sparks') fxBurst(p, 14, c, 28); else { fxShockRing(p, ud.span * 1.3, c); fxFlash(p, ud.span * .5, c); } }
    } else if (fk === 'lightning') {
      st.litT -= dt;
      if (st.litT <= 0) { st.litT = .06; jtLightning(grp, st); }
      if (R() < dt * 1.2) fxBurst(W((JT.w2 || (JT.w2 = new THREE.Vector3())).set(rr(-.5, .5) * ud.span, rr(-1, 1), rr(-.5, .5) * ud.len)), 6, '#a8e6ff', 14);
    }
    st.spawned = true;
  }
}
// lightning aura: jagged arcs rebuilt ~16 times a second as thin crossed quads (visible from any side)
function jtLightning(grp, st) {
  const ud = grp.userData, NQ = 4 * 6 * 2;
  if (!st.lit) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NQ * 6 * 3), 3));
    st.lit = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    st.lit.frustumCulled = false; st.lit.renderOrder = 8; grp.add(st.lit);
  }
  const p = st.lit.geometry.attributes.position.array; let o = 0;
  const on = R() < .8; st.lit.visible = on;
  const quad = (ax, ay, az, bx, by, bz, ox, oy, oz) => { for (const [x, y, z] of [[ax - ox, ay - oy, az - oz], [bx - ox, by - oy, bz - oz], [bx + ox, by + oy, bz + oz], [ax - ox, ay - oy, az - oz], [bx + ox, by + oy, bz + oz], [ax + ox, ay + oy, az + oz]]) { p[o++] = x; p[o++] = y; p[o++] = z; } };
  for (let b = 0; b < 4 && on; b++) {
    let x = rr(-.5, .5) * ud.span, y = rr(-.5, 1.2), z = rr(-.45, .45) * ud.len; const w = rr(.12, .22);
    for (let s = 0; s < 6; s++) { const nx = x + rr(-1.4, 1.4), ny = y + rr(-.9, .9), nz = z + rr(-1.4, 1.4); quad(x, y, z, nx, ny, nz, 0, w, 0); quad(x, y, z, nx, ny, nz, w, 0, 0); x = nx; y = ny; z = nz; }
  }
  while (o < p.length) p[o++] = 0;
  st.lit.geometry.attributes.position.needsUpdate = true;
}
function disposeJet(g) {
  if (!g) return;
  if (g.parent) g.parent.remove(g);
  const ud = g.userData, st = ud && ud._st;
  if (st) {
    if (st.tr) st.tr.forEach(trailKill);
    if (st.shield) st.shield.material.dispose();
    if (st.lit) { st.lit.geometry.dispose(); st.lit.material.dispose(); }
    st.tr = null; st.shield = null; st.lit = null;
  }
  if (ud && ud._glow) ud._glow.material.dispose();
  if (ud) ud.setFx = () => {};
}
/* ---------- menu thumbnails: rendered once with the main renderer into a small render target ---------- */
function jetThumb(jetId, look) {
  look = look || {}; const key = jetId + '|' + (look.paint || 'p0') + '|' + (look.engine || 'e0');
  if (JT.thumbs.has(key)) return JT.thumbs.get(key);
  const Wd = 320, Ht = 180, cv = document.createElement('canvas'); cv.width = Wd; cv.height = Ht;
  let url = '';
  try {
    if (!G.r) throw new Error('no renderer');
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, Wd / Ht, .5, 400);
    sc.add(new THREE.HemisphereLight(0xdfeaff, 0x40464f, .9)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(4, 8, 3); sc.add(dl);
    const j = makeJet(jetId, look, 0); sc.add(j); j.userData.setFx({ thr: .6, t: 1, bank: 0 });
    const L = j.userData.len, Sp = j.userData.span, d = Math.max(L, Sp) * 1.5;
    cam.position.set(d * .62, d * .42, -d * .62); cam.lookAt(0, -L * .03, L * .04);
    const rt = new THREE.WebGLRenderTarget(Wd, Ht, { samples: 4 }); rt.texture.encoding = THREE.sRGBEncoding;
    const prevRT = G.r.getRenderTarget(), prevC = G.r.getClearColor(new THREE.Color()), prevA = G.r.getClearAlpha();
    G.r.setRenderTarget(rt); G.r.setClearColor(0x000000, 0); G.r.clear(); G.r.render(sc, cam);
    const px = new Uint8Array(Wd * Ht * 4); G.r.readRenderTargetPixels(rt, 0, 0, Wd, Ht, px);
    G.r.setRenderTarget(prevRT); G.r.setClearColor(prevC, prevA);
    const x = cv.getContext('2d'), im = x.createImageData(Wd, Ht);
    for (let y = 0; y < Ht; y++) im.data.set(px.subarray((Ht - 1 - y) * Wd * 4, (Ht - y) * Wd * 4), y * Wd * 4);
    x.putImageData(im, 0, 0); url = cv.toDataURL('image/png');
    disposeJet(j); rt.dispose();
  } catch (e) {
    // fallback: a clean top-view silhouette from the recipe
    const jet = JETBY[jetId] || JETS[0], D = jtDims(jet), x = cv.getContext('2d'), s = Math.min(Wd / (D.S + 2), Ht / (D.L + 2)) * .9;
    x.translate(Wd / 2, Ht / 2); x.scale(s, s); x.fillStyle = jet.look.col[0]; x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 1 / s;
    x.beginPath(); for (let i = 0; i <= 20; i++) { const sv = i / 20; x.lineTo(D.prof(sv).w, D.Z(sv)); } for (let i = 20; i >= 0; i--) { const sv = i / 20; x.lineTo(-D.prof(sv).w, D.Z(sv)); } x.fill();
    const ws = D.R.w.sw ? D.R.w.gl.concat(D.R.w.s) : D.R.w.s;
    for (const sx of [-1, 1]) { x.beginPath(); ws.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](sx * q[0] * D.semi, D.Z(q[1]))); ws.slice().reverse().forEach(q => x.lineTo(sx * q[0] * D.semi, D.Z(q[2]))); x.closePath(); x.fill(); x.stroke(); }
    url = cv.toDataURL('image/png');
  }
  JT.thumbs.set(key, url); return url;
}
/* ---------- the first-person cockpit (attached to the camera; eye at the origin, looking down −z) ----------
   Draw calls: the static shell (glare shield, canopy arch, sills, HUD frame, bezels: one vertex-coloured mesh), the bent
   instrument panel (one CanvasTexture: a static layer baked once + MFDs, readouts and warning lights redrawn ≤ 15 Hz),
   the standby attitude ball, the throttle grip, the side-stick and the HUD combiner (shader symbology + a small text canvas). */
const JT_HUD_FS = `
uniform vec3 uCol; uniform float uP, uR, uFx, uFy, uHd, uLock, uT, uMode, uBri, uLad; uniform vec4 uBx;
uniform sampler2D uTx, uAt;
varying vec2 vUv; varying vec3 vE;
const float D = 57.29578;
float lineA(float d, float fw, float w) { return 1.0 - smoothstep(w * fw, (w + 1.0) * fw, abs(d)); }
float seg(vec2 p, vec2 a, vec2 b, float fw, float w) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return lineA(length(pa - ba * h), fw, w); }
float atl(float idx, vec2 lp) {
  if (lp.x < 0.0 || lp.x > 1.0 || lp.y < 0.0 || lp.y > 1.0) return 0.0;
  float cx = mod(idx, 8.0), cy = floor(idx / 8.0);
  return texture2D(uAt, vec2((cx + lp.x) / 8.0, 1.0 - (cy + 1.0 - lp.y) / 8.0)).a;
}
void main() {
  vec3 d = normalize(vE);
  float bx = atan(d.x, -d.z) * D, by = atan(d.y, -d.z) * D;
  float fw = max(fwidth(by), 1e-4), a = 0.0;
  if (uMode < 0.5) {
    /* level frame: undo the roll, then the pitch (three.js YXZ order) */
    float cr = cos(uR), sr = sin(uR), cp = cos(uP), sp = sin(uP);
    vec3 r1 = vec3(d.x * cr - d.y * sr, d.x * sr + d.y * cr, d.z);
    vec3 L = vec3(r1.x, r1.y * cp - r1.z * sp, r1.y * sp + r1.z * cp);
    float el = asin(clamp(L.y, -1.0, 1.0)) * D, az = atan(L.x, -L.z) * D, ax = abs(az * cos(el / D)), fe = max(fwidth(el), 1e-4);
    float k = floor(el / 5.0 + 0.5), de = el - k * 5.0, sk = k < 0.0 ? -1.0 : 1.0;
    float lad = uLad * (1.0 - step(abs(abs(bx) - uBx.x), uBx.z) * step(abs(by - uBx.y), uBx.w));
    if (abs(k) < 0.5) a += lineA(de, fe, 0.9) * step(1.6, ax) * step(ax, 16.0) * lad;
    else if (abs(k) < 18.5) {
      float g0 = 2.2, g1 = 6.6, dash = k < 0.0 ? step(0.42, fract(ax * 0.9)) : 1.0;
      a += lineA(de, fe, 0.75) * step(g0, ax) * step(ax, g1) * dash * lad;
      a += lineA(ax - g1, fe, 0.75) * step(-1.0, de * sk) * step(de * sk, 0.0) * lad;
      float lx = (ax - g1 - 0.45) / 2.4; if (az < 0.0) lx = 1.0 - lx;
      a += atl(8.0 + abs(k), vec2(lx, (de + 0.6) / 1.2)) * lad;
    }
    /* flight path marker */
    vec2 p = vec2(bx - uFx, by - uFy);
    a += lineA(length(p) - 0.62, fw, 0.8);
    a += seg(p, vec2(0.62, 0.0), vec2(1.75, 0.0), fw, 0.8) + seg(p, vec2(-0.62, 0.0), vec2(-1.75, 0.0), fw, 0.8) + seg(p, vec2(0.0, 0.62), vec2(0.0, 1.2), fw, 0.8);
    /* waterline mark (W) on the boresight */
    vec2 w = vec2(bx, by);
    a += seg(w, vec2(-1.6, 0.0), vec2(-0.8, 0.0), fw, 0.7) + seg(w, vec2(-0.8, 0.0), vec2(-0.4, -0.55), fw, 0.7) + seg(w, vec2(-0.4, -0.55), vec2(0.0, 0.0), fw, 0.7);
    a += seg(w, vec2(1.6, 0.0), vec2(0.8, 0.0), fw, 0.7) + seg(w, vec2(0.8, 0.0), vec2(0.4, -0.55), fw, 0.7) + seg(w, vec2(0.4, -0.55), vec2(0.0, 0.0), fw, 0.7);
    /* heading tape */
    float hy = 5.0, hd = uHd + bx * 1.4;
    if (abs(bx) < 7.5 && by > hy - 0.1 && by < hy + 2.6) {
      float n5 = floor(hd / 5.0 + 0.5), dh = (hd - n5 * 5.0) / 1.4, lg = mod(n5, 2.0) < 0.5 ? 1.0 : 0.55;
      a += lineA(dh, fw, 0.7) * step(hy, by) * step(by, hy + 0.7 * lg);
      float n10 = floor(hd / 10.0 + 0.5), dx = (hd - n10 * 10.0) / 1.4;
      a += atl(27.0 + mod(n10 + 72.0, 36.0), vec2((dx + 1.15) / 2.3, (by - hy - 1.0) / 1.15));
    }
    a += seg(w, vec2(0.0, hy - 0.15), vec2(-0.4, hy - 0.75), fw, 0.7) + seg(w, vec2(0.0, hy - 0.15), vec2(0.4, hy - 0.75), fw, 0.7);
    /* missile lock circle */
    if (uLock > 0.02) { float lr = 6.0 - 4.0 * uLock; a += lineA(length(w) - lr, fw, 0.9) * (uLock > 0.99 ? 0.6 + 0.4 * step(0.0, sin(uT * 18.0)) : 1.0); }
  } else {
    /* reflector gunsight: a ring of diamonds and a centre pipper */
    vec2 w = vec2(bx, by); float r = length(w), an = atan(w.y, w.x);
    a += lineA(r - 4.2, fw, 0.8) * step(0.5, fract(an * 3.8197 + 0.25));
    a += step(r, 0.32);
    a += seg(w, vec2(-1.4, 0.0), vec2(-0.6, 0.0), fw, 0.7) + seg(w, vec2(1.4, 0.0), vec2(0.6, 0.0), fw, 0.7) + seg(w, vec2(0.0, -1.4), vec2(0.0, -0.6), fw, 0.7);
  }
  a += texture2D(uTx, vUv).a;
  float s = clamp(a, 0.0, 1.0);
  gl_FragColor = vec4(uCol * uBri * (1.0 + 0.25 * s), s * 0.92 + 0.035);
}`;
const JT_PFD_FS = `
uniform sampler2D uOv, uAt; uniform float uP, uR, uDim, uRound;
varying vec2 vUv;
const float D = 57.29578;
float lineA(float d, float fw, float w) { return 1.0 - smoothstep(w * fw, (w + 1.0) * fw, abs(d)); }
float atl(float idx, vec2 lp) {
  if (lp.x < 0.0 || lp.x > 1.0 || lp.y < 0.0 || lp.y > 1.0) return 0.0;
  float cx = mod(idx, 8.0), cy = floor(idx / 8.0);
  return texture2D(uAt, vec2((cx + lp.x) / 8.0, 1.0 - (cy + 1.0 - lp.y) / 8.0)).a;
}
void main() {
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * 256.0;
  vec2 d = uRound > 0.5 ? (px - vec2(128.0, 128.0)) : (px - vec2(128.0, 110.0)); d.y = -d.y;
  if (uRound > 0.5 && length(d) > 117.0) discard;
  float fw = max(fwidth(px.x), 1e-3), cr = cos(uR), sr = sin(uR), K = uRound > 0.5 ? 2.6 : 3.4;
  vec2 q = vec2(d.x * cr - d.y * sr, d.x * sr + d.y * cr);
  float e = q.y / K + uP * D;
  vec3 sky = uRound > 0.5 ? mix(vec3(0.16, 0.42, 0.78), vec3(0.34, 0.62, 0.92), clamp(e / 35.0, 0.0, 1.0)) : mix(vec3(0.05, 0.36, 0.82), vec3(0.18, 0.52, 0.95), clamp(e / 30.0, 0.0, 1.0));
  vec3 gnd = uRound > 0.5 ? vec3(0.36, 0.22, 0.10) : mix(vec3(0.55, 0.33, 0.12), vec3(0.42, 0.24, 0.08), clamp(-e / 30.0, 0.0, 1.0));
  vec3 col = e > 0.0 ? sky : gnd;
  float a = lineA(e * K, fw, 0.9);
  float n = floor(e / 2.5 + 0.5), de = (e - n * 2.5) * K, len = mod(n, 4.0) < 0.5 ? 24.0 : (mod(n, 2.0) < 0.5 ? 12.0 : 6.0);
  if (uRound > 0.5) len = mod(n, 4.0) < 0.5 ? 18.0 : (mod(n, 2.0) < 0.5 ? 9.0 : 0.0);
  if (abs(n) > 0.5 && abs(n) < 36.5 && abs(e - uP * D) < 30.0) a += lineA(de, fw, 0.7) * step(abs(q.x), len);
  float m = floor(e / 10.0 + 0.5);
  if (abs(m) > 0.5 && abs(m) < 9.5 && uRound < 0.5) { float lx = (abs(q.x) - 27.0) / 17.0; if (q.x < 0.0) lx = 1.0 - lx; a += atl(abs(m) - 1.0, vec2(lx, ((e - m * 10.0) * K + 5.0) / 10.0)); }
  float rp = uRound > 0.5 ? 92.0 : 54.0;
  float tri = step(rp - 8.0, q.y) * step(q.y, rp) * step(abs(q.x), (rp - q.y) * 0.62);
  col = mix(col, vec3(1.0), clamp(a, 0.0, 1.0));
  col = mix(col, uRound > 0.5 ? vec3(1.0, 0.55, 0.1) : vec3(1.0), tri);
  vec4 ov = texture2D(uOv, vUv);
  col = mix(col, ov.rgb, ov.a);
  gl_FragColor = vec4(col * uDim, 1.0);
}`;
/* ---------- cockpit (first person) ----------
   Three flight decks, chosen from the aircraft: a modern fighter glass cockpit (head-up display, primary flight display, two
   multi-function displays, up-front control strip, gear handle and lights, caution panel, standby display), a two-pilot airliner /
   freighter flight deck (wide windscreen with posts, glareshield with the mode control panel, captain + first officer PFD and
   navigation displays, centre engine display, gear lever, overhead panel edge, yoke and thrust levers), and a classic round-gauge
   panel for aerobatic, propeller and classic aircraft (six-pack, tachometer, G-meter, small engine gauges, needles that move every
   frame, and a reflector gunsight in classic jets). The attitude displays and the head-up display are shaders, so they follow the
   aircraft every frame; the text/tape layers are canvases redrawn round-robin (each at most 15 times a second). The cockpit
   cosmetic only tints the panel paint and the backlighting. */
const JT_CK_TINT = {
  c0: { panel: '#3a4047', dark: '#1c2024', silk: '#e8ecef', back: '#fff1d6' },
  c1: { panel: '#1f2327', dark: '#121417', silk: '#d7ddd8', back: '#aef7a2' },
  c2: { panel: '#3d3a35', dark: '#1d1b18', silk: '#efe6d6', back: '#ffb45e' },
  c3: { panel: '#2e2c2d', dark: '#161515', silk: '#e8e2e2', back: '#ff6a55' },
  c4: { panel: '#8f979e', dark: '#4b5258', silk: '#ffffff', back: '#ffffff' },
  c5: { panel: '#4c5f6d', dark: '#26323b', silk: '#f2f6f8', back: '#f4f8ff' },
};
const JTCK = { cache: new Map(), atlas: null, map: null, mapKey: '', V: null, needleGeo: null };
const jtN = (v, d) => (typeof v === 'number' && isFinite(v)) ? v : d;
const jtCkCol = h => new THREE.Color(h).convertSRGBToLinear();
function jtCkMtx(x, y, z, rx, ry, rz) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(1, 1, 1)); }
// geometry accumulator: everything static and untextured goes into one vertex-coloured mesh
function jtCkAcc() { return { p: [], n: [], c: [] }; }
function jtCkPush(A, geo, m, col) {
  const g = geo.index ? geo.toNonIndexed() : geo; if (m) g.applyMatrix4(m); g.computeVertexNormals();
  const P = g.attributes.position.array, N = g.attributes.normal.array, c = typeof col === 'string' ? jtCkCol(col) : col;
  for (let i = 0; i < P.length; i++) { A.p.push(P[i]); A.n.push(N[i]); }
  for (let i = 0; i < P.length / 3; i++) A.c.push(c.r, c.g, c.b);
  if (g !== geo) g.dispose(); geo.dispose();
}
function jtCkBox(A, w, h, d, x, y, z, rx, ry, rz, col) { jtCkPush(A, new THREE.BoxGeometry(w, h, d), jtCkMtx(x, y, z, rx, ry, rz), col); }
function jtCkCyl(A, r0, r1, h, seg, x, y, z, rx, ry, rz, col) { jtCkPush(A, new THREE.CylinderGeometry(r0, r1, h, seg), jtCkMtx(x, y, z, rx, ry, rz), col); }
// a grid of points (rows × columns) → triangles
function jtCkSheet(A, rows, col) {
  const pos = [];
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < rows[i].length - 1; j++) {
    const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j + 1], d = rows[i + 1][j];
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); jtCkPush(A, g, null, col);
}
// a rectangular beam along a polyline (w across, h along the up hint)
function jtCkBeam(A, pts, w, h, up, col) {
  const U = new THREE.Vector3(...(up || [0, 0, 1])), T = new THREE.Vector3(), Sd = new THREE.Vector3(), N = new THREE.Vector3(), rings = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    Sd.crossVectors(T, U).normalize(); N.crossVectors(Sd, T).normalize(); const p = pts[i];
    rings.push([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([i1, j1]) => [p[0] + Sd.x * w * i1 / 2 + N.x * h * j1 / 2, p[1] + Sd.y * w * i1 / 2 + N.y * h * j1 / 2, p[2] + Sd.z * w * i1 / 2 + N.z * h * j1 / 2]));
  }
  jtCkSheet(A, rings, col);
}
function jtCkMesh(A, mat) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(A.c, 3));
  return new THREE.Mesh(g, mat);
}
// panel surface mapping: canvas pixel (u, v) → cockpit point. A flat centre section and two wings angled toward the pilot.
function jtCkPt(L, u, v, out) {
  const s = L.s, ct = Math.cos(L.tilt), st = Math.sin(L.tilt), uc = u - L.W / 2, half = L.W / 2 - L.hinge, vy = -v * s * ct, vz = v * s * st;
  if (Math.abs(uc) <= half) return out.set(L.x0 + uc * s, L.top + vy, L.z0 + vz);
  const sg = Math.sign(uc), du = (Math.abs(uc) - half) * s;
  return out.set(L.x0 + sg * (half * s + du * Math.cos(L.wing)), L.top + vy, L.z0 + vz + du * Math.sin(L.wing));
}
function jtCkPanelGeo(L) {
  const cuts = [0, L.hinge, L.W - L.hinge, L.W].filter((u, i, a) => i === 0 || u > a[i - 1]), pos = [], uv = [], V = new THREE.Vector3();
  for (let i = 0; i < cuts.length - 1; i++) {
    const q = [[cuts[i], 0], [cuts[i + 1], 0], [cuts[i + 1], L.H], [cuts[i], L.H]];
    for (const j of [0, 3, 1, 1, 3, 2]) { const [qu, qv] = q[j]; jtCkPt(L, qu, qv, V); pos.push(V.x, V.y, V.z); uv.push(qu / L.W, 1 - qv / L.H); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}
// a quad on the panel (canvas px rect), lifted off the surface, with a uv sub-rect of its own texture
function jtCkQuadGeo(L, r, uvr, lift, g0) {
  const V = new THREE.Vector3(), c = [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]].map(([u, v]) => jtCkPt(L, u, v, V).clone());
  const n = new THREE.Vector3().subVectors(c[1], c[0]).cross(new THREE.Vector3().subVectors(c[3], c[0])).normalize().multiplyScalar(-(lift || .002));
  const u0 = uvr ? uvr[0] : 0, v0 = uvr ? uvr[1] : 0, u1 = uvr ? uvr[2] : 1, v1 = uvr ? uvr[3] : 1;
  const P = [c[0], c[3], c[1], c[1], c[3], c[2]], UV = [[u0, v1], [u0, v0], [u1, v1], [u1, v1], [u0, v0], [u1, v0]], pos = g0 ? g0.pos : [], uv = g0 ? g0.uv : [];
  P.forEach((p, i) => { pos.push(p.x + n.x, p.y + n.y, p.z + n.z); uv.push(UV[i][0], UV[i][1]); });
  if (g0) return g0;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
// panel layouts (canvas px). s = metres per px; x0 = where the panel centre sits left/right of the eye
const JT_CK_L = {
  fighter: { W: 2048, H: 512, s: .00078, hinge: 560, wing: .5, top: -.262, z0: -.8, tilt: .1, x0: 0,
    disp: { mfdL: [588, 70, 236, 236], pfd: [894, 66, 260, 260], mfdR: [1224, 70, 236, 236] },
    aux: { ufc: [884, 8, 280, 50], mw: [404, 22, 134, 40], gear: [380, 200, 150, 76], ann: [1514, 22, 236, 118], isfd: [1784, 40, 132, 132] } },
  airliner: { W: 2048, H: 384, s: .00125, hinge: 0, wing: 0, top: -.325, z0: -.95, tilt: .14, x0: .62,
    disp: { pfd: [326, 34, 182, 182], nd: [532, 34, 182, 182], eicas: [933, 30, 182, 190], nd2: [1334, 34, 182, 182], pfd2: [1540, 34, 182, 182] },
    aux: { gear: [1150, 40, 126, 64], ann: [1144, 120, 140, 60], isfd: [774, 46, 120, 120] } },
  gauge: { W: 2048, H: 512, s: .0005, hinge: 0, wing: 0, top: -.215, z0: -.65, tilt: .12, x0: 0,
    disp: { adi: [828, 36, 184, 184] },
    aux: { ann: [1490, 112, 236, 60], gear: [1500, 330, 150, 76] } },
};
// aux canvas regions (512×256): which part of the shared lights/strips canvas each panel quad shows
const JT_CK_AUX = { mw: [0, 0, 160, 48], gear: [0, 56, 160, 80], ann: [176, 0, 336, 128], ufc: [0, 144, 320, 48], isfd: [336, 136, 120, 120], mcp: [0, 264, 512, 56] };
function jtCkUv(r) { return [r[0] / 512, 1 - (r[1] + r[3]) / 320, (r[0] + r[2]) / 512, 1 - r[1] / 320]; }
function jtCkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function jtCkTex(cv, srgb) { const t = new THREE.CanvasTexture(cv); if (srgb !== false) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
// label atlas for the shader displays: 10..90 (PFD), 5..90 (HUD ladder), 00..35 (heading)
function jtCkAtlas() {
  if (JTCK.atlas) return JTCK.atlas;
  const cv = jtCkCanvas(512, 256), x = cv.getContext('2d'), lab = [];
  for (let i = 1; i <= 9; i++) lab.push(String(i * 10));
  for (let i = 1; i <= 18; i++) lab.push(String(i * 5));
  for (let i = 0; i < 36; i++) lab.push(String(i).padStart(2, '0'));
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 25px Arial, Helvetica, sans-serif';
  lab.forEach((t, i) => x.fillText(t, (i % 8) * 64 + 32, Math.floor(i / 8) * 32 + 17));
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; JTCK.atlas = t; return t;
}
function jtCkType(jetId) {
  let id = jetId;
  if (!id && typeof PLAY !== 'undefined' && PLAY && PLAY.me && PLAY.me.jet) id = PLAY.me.jet.id;
  const J = (typeof JETBY !== 'undefined' && id && JETBY[id]) || null, cat = J && J.cat, eng = J && (J.eng || (J.look && J.look.engKind)) || 'ab';
  const lay = cat === 'airliner' || cat === 'cargo' ? 'airliner' : cat === 'aerobatic' || cat === 'classic' || eng === 'prop' ? 'gauge' : 'fighter';
  return { J, cat: cat || 'fighter', eng, lay, jet: eng !== 'prop' && eng !== 'turboprop', prop: eng === 'prop' || eng === 'turboprop', armed: J ? (J.armed !== undefined ? !!J.armed : !cat || !/airliner|cargo|aerobatic/.test(cat)) : true,
    hover: !!(J && J.hover), neng: Math.max(1, Math.min(4, (J && J.look && J.look.eng) || (cat === 'airliner' || cat === 'cargo' ? 2 : 1))), bi: !!(J && J.look && /bi/.test(J.look.wing || '')), col: (J && J.look && J.look.col && J.look.col[0]) || '#c9ced3' };
}
// ---------- static panel painting (once per layout + tint) ----------
function jtCkPainter(W, H, T) {
  const cv = jtCkCanvas(W, H), x = cv.getContext('2d'), ev = jtCkCanvas(W / 2, H / 2), e = ev.getContext('2d');
  e.scale(.5, .5); e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  const base = new THREE.Color(T.panel), sh = k => '#' + base.clone().multiplyScalar(k).getHexString();
  const P = {
    cv, ev, x, e, sh,
    base() {
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, sh(.82)); g.addColorStop(.18, sh(1)); g.addColorStop(1, sh(.92)); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (let i = 0; i < W * H / 220; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.03)'; x.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    },
    plate(a, b, w, h, k) {
      x.fillStyle = sh(k || 1.04); x.fillRect(a, b, w, h); x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 2; x.strokeRect(a + 1, b + 1, w - 2, h - 2);
      x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 1; x.beginPath(); x.moveTo(a + 3, b + h - 3); x.lineTo(a + 3, b + 3); x.lineTo(a + w - 3, b + 3); x.stroke();
      for (const [px, py] of [[a + 8, b + 8], [a + w - 8, b + 8], [a + 8, b + h - 8], [a + w - 8, b + h - 8]]) P.screw(px, py);
    },
    screw(px, py) { x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.arc(px, py, 3.2, 0, TAU); x.fill(); x.fillStyle = sh(1.25); x.beginPath(); x.arc(px - .4, py - .4, 2.4, 0, TAU); x.fill(); x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px - 2, py + 1); x.lineTo(px + 2, py - 1); x.stroke(); },
    rr(a, b, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); },
    bezel(r, osb, lbls) {
      const [a, b, w, h] = r, m = 22; P.rr(a - m, b - m, w + m * 2, h + m * 2, 12); x.fillStyle = '#17191c'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = 1.5; x.stroke();
      P.rr(a - 4, b - 4, w + 8, h + 8, 4); x.fillStyle = '#050607'; x.fill();
      if (!osb) return;
      for (let i = 0; i < 5; i++) {
        const t = (i + .5) / 5;
        for (const [bx, by, bw, bh] of [[a + t * w - 9, b - m + 3, 18, 12], [a + t * w - 9, b + h + m - 15, 18, 12], [a - m + 3, b + t * h - 7, 12, 14], [a + w + m - 15, b + t * h - 7, 12, 14]]) {
          x.fillStyle = '#2d3136'; x.fillRect(bx, by, bw, bh); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(bx, by, bw, 1.5); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(bx, by + bh - 1.5, bw, 1.5);
        }
      }
      if (lbls) { P.lbl(lbls[0], a - m - 2, b - m - 10, 11, 'left'); P.lbl(lbls[1], a + w + m + 2, b - m - 10, 11, 'right'); }
    },
    lbl(t, lx, ly, size, align, col) {
      for (const c of [x, e]) { c.font = 'bold ' + (size || 11) + 'px Arial, Helvetica, sans-serif'; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillStyle = c === x ? (col || T.silk) : T.back; c.fillText(t, lx, ly); }
    },
    knob(kx, ky, r, lb) {
      x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.arc(kx + 2, ky + 3, r + 2, 0, TAU); x.fill();
      const g = x.createRadialGradient(kx - r * .35, ky - r * .35, 1, kx, ky, r); g.addColorStop(0, '#6a7078'); g.addColorStop(1, '#101215'); x.fillStyle = g; x.beginPath(); x.arc(kx, ky, r, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 1; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; x.beginPath(); x.moveTo(kx + Math.cos(a) * r * .8, ky + Math.sin(a) * r * .8); x.lineTo(kx + Math.cos(a) * r, ky + Math.sin(a) * r); x.stroke(); }
      x.fillStyle = '#e6e6e6'; x.fillRect(kx - 1.2, ky - r + 2, 2.4, r * .55); if (lb) P.lbl(lb, kx, ky + r + 9, 10);
    },
    tog(tx, ty, lb, guard) {
      x.fillStyle = '#0c0d0f'; x.beginPath(); x.arc(tx, ty, 6, 0, TAU); x.fill(); x.strokeStyle = sh(1.4); x.lineWidth = 1.5; x.stroke();
      const g = x.createLinearGradient(tx - 2, 0, tx + 2, 0); g.addColorStop(0, '#9aa1a8'); g.addColorStop(.5, '#eef1f3'); g.addColorStop(1, '#7d848b'); x.fillStyle = g; x.fillRect(tx - 2, ty - 14, 4, 13); x.beginPath(); x.arc(tx, ty - 14, 3, 0, TAU); x.fill();
      if (guard) { x.strokeStyle = '#b3261e'; x.lineWidth = 3; x.strokeRect(tx - 9, ty - 20, 18, 26); for (let i = 0; i < 3; i++) { x.fillStyle = i % 2 ? '#f2d21b' : '#111'; x.fillRect(tx - 9 + i * 6, ty + 6, 6, 3); } }
      if (lb) P.lbl(lb, tx, ty + 15, 9);
    },
    // round dial face: ticks/labels between angles a0..a1 (radians, 0 = up, clockwise), arcs [[v0, v1, colour]]
    dial(cx, cy, r, o) {
      x.fillStyle = '#060708'; x.beginPath(); x.arc(cx, cy, r + 10, 0, TAU); x.fill(); x.strokeStyle = '#2c3035'; x.lineWidth = 4; x.stroke();
      const g = x.createRadialGradient(cx, cy - r * .3, r * .1, cx, cy, r); g.addColorStop(0, '#1a1c1f'); g.addColorStop(1, '#0b0c0d'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
      const A = v => o.a0 + (o.a1 - o.a0) * (v - o.v0) / (o.v1 - o.v0);
      for (const [v0, v1, c, rr] of (o.arcs || [])) { x.strokeStyle = c; x.lineWidth = rr || 6; x.beginPath(); x.arc(cx, cy, r * .86, A(v0) - PI / 2, A(v1) - PI / 2); x.stroke(); }
      for (const c of [x, e]) {
        c.strokeStyle = c === x ? '#f2f2f2' : T.back; c.fillStyle = c.strokeStyle;
        for (let v = o.v0; v <= o.v1 + 1e-6; v += o.minor) { const a = A(v), big = Math.abs(v / o.major - Math.round(v / o.major)) < 1e-6; c.lineWidth = big ? 2.6 : 1.4; const r0 = r * (big ? .74 : .82); c.beginPath(); c.moveTo(cx + Math.sin(a) * r0, cy - Math.cos(a) * r0); c.lineTo(cx + Math.sin(a) * r * .95, cy - Math.cos(a) * r * .95); c.stroke(); }
        c.font = 'bold ' + Math.round(r * .2) + 'px Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        for (let v = o.v0; v <= o.v1 + 1e-6; v += o.label) { if (o.skip && o.skip(v)) continue; const a = A(v); c.fillText(o.fmt ? o.fmt(v) : String(v), cx + Math.sin(a) * r * .56, cy - Math.cos(a) * r * .56); }
        c.font = 'bold ' + Math.round(r * .13) + 'px Arial, Helvetica, sans-serif'; if (o.name) c.fillText(o.name, cx, cy + r * (o.nameY || .32)); if (o.unit) c.fillText(o.unit, cx, cy - r * .3);
      }
      x.fillStyle = 'rgba(255,255,255,.05)'; x.beginPath(); x.ellipse(cx - r * .2, cy - r * .45, r * .55, r * .25, -.4, 0, TAU); x.fill();
      P.screw(cx - r - 4, cy - r - 4); P.screw(cx + r + 4, cy - r - 4); P.screw(cx - r - 4, cy + r + 4); P.screw(cx + r + 4, cy + r + 4);
    },
  };
  return P;
}
function jtCkPaintFighter(L, T, ty) {
  const P = jtCkPainter(L.W, L.H, T), x = P.x, D = L.disp, A = L.aux;
  P.base();
  // sub-panels: left wing, centre, right wing, lower centre console
  P.plate(8, 6, 548, 500, 1.02); P.plate(568, 4, 912, 330, 1.05); P.plate(1492, 6, 548, 500, 1.02); P.plate(568, 344, 912, 160, .98);
  P.bezel(D.mfdL, true, ['ENG', 'FCS']); P.bezel(D.pfd, true, ['PFD', 'HSI']); P.bezel(D.mfdR, true, ['TSD', 'RDR']);
  // up-front control strip under the head-up display, keypad around it
  P.rr(A.ufc[0] - 8, A.ufc[1] - 4, A.ufc[2] + 16, A.ufc[3] + 8, 4); x.fillStyle = '#111316'; x.fill();
  // aux quads sit in dark wells
  for (const k of ['mw', 'gear', 'ann', 'isfd']) { const r = A[k]; P.rr(r[0] - 6, r[1] - 6, r[2] + 12, r[3] + 12, 5); x.fillStyle = '#0d0f11'; x.fill(); }
  P.lbl('MASTER', A.mw[0] + A.mw[2] / 2, A.mw[1] - 14, 10); P.lbl('LANDING GEAR', A.gear[0] + A.gear[2] / 2, A.gear[1] - 14, 10); P.lbl('CAUTION PANEL', A.ann[0] + A.ann[2] / 2, A.ann[1] + A.ann[3] + 16, 10); P.lbl('STBY', A.isfd[0] + A.isfd[2] / 2, A.isfd[1] + A.isfd[3] + 16, 10);
  // gear handle slot (the handle itself is a 3D part)
  x.fillStyle = '#0b0c0e'; x.fillRect(318, 170, 26, 150); x.strokeStyle = '#d8b31b'; x.lineWidth = 2; x.strokeRect(312, 164, 38, 162); P.lbl('UP', 300, 178, 10, 'right'); P.lbl('DN', 300, 312, 10, 'right'); P.lbl('LG', 331, 344, 11);
  // left wing switches and knobs
  const tl = ['MASTER', 'NAV', 'LDG', 'TAXI', 'ANTI-COLL']; tl.forEach((t, i) => P.tog(48 + i * 52, 112, t, i === 0));
  ['FUEL', 'ENG', 'HYD'].forEach((t, i) => P.knob(70 + i * 90, 210, 16, t));
  ['PITOT', 'ANTI ICE', 'START'].forEach((t, i) => P.tog(56 + i * 70, 300, t, i === 2));
  P.knob(220, 410, 20, 'HUD BRT'); P.knob(120, 410, 14, 'CONSOLE'); P.knob(440, 410, 14, 'FLOOD');
  P.lbl(ty.armed ? 'MASTER ARM' : 'SMOKE', 48, 82, 9);
  // right wing
  ['IFF', 'TCN', 'ILS', 'DL'].forEach((t, i) => P.tog(1540 + i * 56, 236, t));
  P.knob(1800, 236, 15, 'BARO'); P.knob(1880, 236, 15, 'RADAR ALT');
  // standby clock
  P.dial(1640, 380, 48, { v0: 0, v1: 60, a0: 0, a1: TAU * 59 / 60, minor: 5, major: 15, label: 15, fmt: v => v ? String(v / 5) : '12', skip: v => v === 60 });
  ['COMM 1', 'COMM 2', 'VOL'].forEach((t, i) => P.knob(1780 + i * 80, 400, 15, t));
  // lower centre: keypad / data entry
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const kx = 760 + c * 58, ky = 372 + r * 40; x.fillStyle = '#26292e'; P.rr(kx, ky, 44, 28, 4); x.fill(); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(kx + 2, ky + 1, 40, 2); P.lbl('1234567890ABCDEFGH'[r * 6 + c], kx + 22, ky + 14, 12); }
  P.knob(640, 400, 18, 'SYM'); P.knob(1400, 400, 18, 'DAY/NT');
  return P;
}
function jtCkPaintAirliner(L, T, ty) {
  const P = jtCkPainter(L.W, L.H, T), x = P.x, D = L.disp, A = L.aux;
  P.base();
  P.plate(8, 6, 740, 372, 1.03); P.plate(758, 6, 532, 372, 1.05); P.plate(1300, 6, 740, 372, 1.03);
  for (const k of ['pfd', 'nd', 'eicas', 'nd2', 'pfd2']) P.bezel(D[k], false);
  for (const k of ['gear', 'ann', 'isfd']) { const r = A[k]; P.rr(r[0] - 6, r[1] - 6, r[2] + 12, r[3] + 12, 5); x.fillStyle = '#0d0f11'; x.fill(); }
  // gear lever slot
  x.fillStyle = '#0b0c0e'; x.fillRect(1206, 196, 20, 150); x.strokeStyle = '#e8e8e8'; x.lineWidth = 2; x.strokeRect(1200, 190, 32, 162); P.lbl('UP', 1244, 202, 10, 'left'); P.lbl('DOWN', 1244, 340, 10, 'left'); P.lbl('GEAR', A.gear[0] + A.gear[2] / 2, A.gear[1] - 12, 10);
  P.lbl('GND PROX', A.ann[0] + A.ann[2] / 2, A.ann[1] + A.ann[3] + 12, 9);
  // captain side: clock, brake pressure, knobs
  P.dial(140, 120, 50, { v0: 0, v1: 60, a0: 0, a1: TAU * 59 / 60, minor: 5, major: 15, label: 15, fmt: v => v ? String(v / 5) : '12', skip: v => v === 60 });
  ['BRT', 'MAP', 'CTR'].forEach((t, i) => P.knob(80 + i * 70, 260, 14, t)); P.tog(260, 120, 'FLT DIR'); P.tog(310, 120, 'AUTOBRK');
  P.dial(1830, 120, 50, { v0: 0, v1: 4, a0: -2.2, a1: 2.2, minor: .5, major: 1, label: 1, name: 'BRAKE', nameY: .55, unit: 'PSI x1000' });
  ['BRT', 'MAP', 'CTR'].forEach((t, i) => P.knob(1760 + i * 70, 260, 14, t));
  P.lbl('ISFD', A.isfd[0] + A.isfd[2] / 2, A.isfd[1] + A.isfd[3] + 14, 10);
  // lower: autobrake selector and flaps placard
  P.knob(900, 300, 20, 'AUTO BRAKE'); P.knob(1080, 300, 16, 'N1 SET');
  P.lbl('FLAPS  1-5 230 · 15 200 · 30 175 · 40 162', 1024, 360, 10);
  return P;
}
// round gauges for the classic panel: [key, cx, cy, r, dial options]
function jtCkGauges(ty) {
  const kt = ty.jet ? 700 : ty.cat === 'aerobatic' ? 260 : 220, rpm = ty.jet ? 110 : 35;
  return [
    ['asi', 700, 128, 84, { v0: 0, v1: kt, a0: .3, a1: 5.9, minor: kt / 28, major: kt / 7, label: kt / 7, fmt: v => String(Math.round(v)), skip: v => v > kt - 1, name: 'KNOTS', nameY: .38, arcs: [[kt * .22, kt * .7, '#2eb84a'], [kt * .7, kt * .9, '#e8c21c'], [kt * .9, kt, '#d9322a']] }],
    ['alt', 1140, 128, 84, { v0: 0, v1: 10, a0: 0, a1: TAU * .999, minor: .2, major: 1, label: 1, skip: v => v > 9.5, name: 'ALT', nameY: .36, unit: 'FT x100' }],
    ['rpm', 1360, 128, 74, ty.jet ? { v0: 0, v1: 110, a0: -2.4, a1: 2.4, minor: 5, major: 10, label: 20, name: '% RPM', arcs: [[60, 100, '#2eb84a'], [100, 110, '#d9322a']] } : { v0: 0, v1: rpm, a0: -2.4, a1: 2.4, minor: 1, major: 5, label: 5, name: 'RPM x100', arcs: [[20, 27, '#2eb84a'], [27, 30, '#e8c21c'], [30, 35, '#d9322a']] }],
    ['tc', 700, 330, 84, { v0: -1, v1: 1, a0: -1.2, a1: 1.2, minor: 1, major: 1, label: 9, name: 'TURN COORDINATOR', nameY: .62, fmt: () => '' }],
    ['hdg', 920, 330, 84, null],
    ['vsi', 1140, 330, 84, { v0: -2, v1: 2, a0: -1.44 * PI, a1: .44 * PI, minor: .1, major: .5, label: .5, fmt: v => String(Math.abs(v)), name: 'VERT SPEED', nameY: .5, unit: 'x1000 FPM' }],
    ['g', 1360, 330, 74, { v0: -5, v1: 10, a0: -2.5, a1: 2.5, minor: 1, major: 5, label: 5, name: 'G', arcs: [[-5, -3, '#d9322a'], [8, 10, '#d9322a']] }],
    ['oil', 330, 110, 48, { v0: 0, v1: 1, a0: -1.2, a1: 1.2, minor: .25, major: .5, label: 2, name: ty.jet ? 'EGT' : 'OIL T', arcs: [[.3, .75, '#2eb84a'], [.85, 1, '#d9322a']] }],
    ['oilp', 460, 110, 48, { v0: 0, v1: 1, a0: -1.2, a1: 1.2, minor: .25, major: .5, label: 2, name: 'OIL P', arcs: [[.35, .8, '#2eb84a']] }],
    ['fuelL', 330, 250, 48, { v0: 0, v1: 1, a0: -1.2, a1: 1.2, minor: .25, major: .5, label: 2, name: 'FUEL L', arcs: [[0, .12, '#d9322a']] }],
    ['fuelR', 460, 250, 48, { v0: 0, v1: 1, a0: -1.2, a1: 1.2, minor: .25, major: .5, label: 2, name: 'FUEL R', arcs: [[0, .12, '#d9322a']] }],
    ['mp', 395, 390, 52, ty.jet ? { v0: 0, v1: 1, a0: -2.2, a1: 2.2, minor: .1, major: .5, label: 2, name: 'NOZZLE' } : { v0: 10, v1: 35, a0: -2.2, a1: 2.2, minor: 1, major: 5, label: 5, name: 'MAN PRESS', arcs: [[15, 30, '#2eb84a']] }],
  ];
}
function jtCkPaintGauge(L, T, ty) {
  const P = jtCkPainter(L.W, L.H, T), x = P.x;
  P.base();
  P.plate(250, 30, 1540, 460, 1.03);
  for (const [k, cx, cy, r, o] of jtCkGauges(ty)) {
    if (k === 'hdg') { x.fillStyle = '#060708'; x.beginPath(); x.arc(cx, cy, r + 10, 0, TAU); x.fill(); x.strokeStyle = '#2c3035'; x.lineWidth = 4; x.stroke(); P.lbl('HDG', cx, cy + r + 18, 10); continue; }
    if (o) P.dial(cx, cy, r, o);
    if (k === 'vsi') P.lbl('UP', cx - r * .55, cy - r * .32, 10);
  }
  // attitude indicator well (the display is a shader quad)
  x.fillStyle = '#060708'; x.beginPath(); x.arc(920, 128, 102, 0, TAU); x.fill(); x.strokeStyle = '#2c3035'; x.lineWidth = 4; x.stroke();
  const A = L.aux; for (const k of ['ann', 'gear']) { const r = A[k]; P.rr(r[0] - 6, r[1] - 6, r[2] + 12, r[3] + 12, 5); x.fillStyle = '#0d0f11'; x.fill(); }
  // switches, magneto key, throttle placards
  ['BAT', 'ALT', 'FUEL PUMP', 'BCN', 'STROBE', 'NAV', ty.cat === 'aerobatic' ? 'SMOKE' : 'LDG'].forEach((t, i) => P.tog(1520 + i * 38, 262, t, t === 'SMOKE'));
  P.knob(1800, 410, 22, ty.prop ? 'MAGS' : 'START'); P.knob(1700, 410, 14, 'TRIM'); P.knob(1600, 410, 14, 'PANEL');
  P.lbl(ty.prop ? 'MAX G +10 / -10 · VNE 220 KT' : 'MAX G +7.3 · VNE 650 KT', 1024, 470, 11);
  return P;
}
// ---------- per-cockpit shared resources (cached by layout + tint) ----------
function jtCkRes(lay, ckId, ty) {
  const key = lay + '|' + ckId + '|' + (lay === 'gauge' ? (ty.jet ? 'j' : 'p') + ty.cat : '') + '|' + (lay === 'fighter' ? ty.armed : '');
  let R = JTCK.cache.get(key); if (R) return R;
  const T = JT_CK_TINT[ckId] || JT_CK_TINT.c0, L = JT_CK_L[lay];
  const P = lay === 'airliner' ? jtCkPaintAirliner(L, T, ty) : lay === 'gauge' ? jtCkPaintGauge(L, T, ty) : jtCkPaintFighter(L, T, ty);
  const map = jtCkTex(P.cv), emi = jtCkTex(P.ev);
  R = { T, L,
    panel: new THREE.MeshStandardMaterial({ map, emissive: new THREE.Color('#ffffff'), emissiveMap: emi, emissiveIntensity: .1, roughness: .82, metalness: .05 }),
    frame: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: .08, side: THREE.DoubleSide, emissive: new THREE.Color(0) }),
    shiny: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .35, side: THREE.DoubleSide }),
    dyn: {} };
  const dyn = (name, w, h) => { const cv = jtCkCanvas(w, h), tex = jtCkTex(cv); R.dyn[name] = { cv, x: cv.getContext('2d'), tex }; return R.dyn[name]; };
  dyn('aux', 512, 320);
  R.auxMat = new THREE.MeshBasicMaterial({ map: R.dyn.aux.tex, toneMapped: false });
  const vs = 'varying vec2 vUv; varying vec3 vE; void main(){ vUv = uv; vec4 e = modelViewMatrix * vec4(position, 1.0); vE = e.xyz; gl_Position = projectionMatrix * e; }';
  const atlas = jtCkAtlas();
  const pfdMat = (ov, round) => new THREE.ShaderMaterial({ uniforms: { uOv: { value: ov.tex }, uAt: { value: atlas }, uP: { value: 0 }, uR: { value: 0 }, uDim: { value: 1 }, uRound: { value: round ? 1 : 0 } }, vertexShader: vs, fragmentShader: JT_PFD_FS, toneMapped: false, extensions: { derivatives: true } });
  if (lay === 'gauge') { const ov = dyn('adi', 256, 256); R.pfd = [pfdMat(ov, true)]; jtCkAdiFace(ov.x); ov.tex.needsUpdate = true; }
  else {
    R.pfd = [pfdMat(dyn('pfd', 256, 256), false)];
    if (lay === 'airliner') R.pfd.push(pfdMat(dyn('pfd2', 256, 256), false));
    for (const k of lay === 'airliner' ? ['nd', 'eicas', 'nd2'] : ['mfdL', 'mfdR']) { const d = dyn(k, 256, 256); R[k] = new THREE.MeshBasicMaterial({ map: d.tex, toneMapped: false }); }
  }
  dyn('hud', 384, 384);
  R.hud = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(.42, 1, .55) }, uP: { value: 0 }, uR: { value: 0 }, uFx: { value: 0 }, uFy: { value: -3 }, uHd: { value: 0 }, uLock: { value: 0 }, uT: { value: 0 }, uMode: { value: lay === 'gauge' ? 1 : 0 }, uBri: { value: 1 }, uLad: { value: 1 }, uBx: { value: new THREE.Vector4(7.2, -1.2, 2.6, 1.6) }, uTx: { value: R.dyn.hud.tex }, uAt: { value: atlas } },
    vertexShader: vs, fragmentShader: JT_HUD_FS, transparent: true, depthWrite: false, toneMapped: false, extensions: { derivatives: true } });
  R.black = new THREE.MeshStandardMaterial({ color: jtCkCol('#121416'), roughness: .6, metalness: .2 });
  R.needle = new THREE.MeshBasicMaterial({ color: '#f4f4f0', toneMapped: false });
  JTCK.cache.set(key, R);
  return R;
}
// the classic attitude indicator's fixed parts: orange aircraft symbol, bank index, bezel (drawn once)
function jtCkAdiFace(x) {
  x.clearRect(0, 0, 256, 256);
  x.fillStyle = '#060708'; x.beginPath(); x.rect(0, 0, 256, 256); x.arc(128, 128, 112, 0, TAU, true); x.fill('evenodd');
  x.strokeStyle = '#f2f2f2'; x.lineWidth = 3;
  for (const a of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) { const r = a * DEG, l = a % 30 === 0 ? 16 : 9; x.beginPath(); x.moveTo(128 + Math.sin(r) * 110, 128 - Math.cos(r) * 110); x.lineTo(128 + Math.sin(r) * (110 - l), 128 - Math.cos(r) * (110 - l)); x.stroke(); }
  x.fillStyle = '#ff8a1c'; x.strokeStyle = '#2a1a08'; x.lineWidth = 2;
  x.beginPath(); x.moveTo(52, 132); x.lineTo(104, 132); x.lineTo(118, 146); x.lineTo(128, 136); x.lineTo(138, 146); x.lineTo(152, 132); x.lineTo(204, 132); x.lineTo(204, 140); x.lineTo(156, 140); x.lineTo(138, 158); x.lineTo(128, 148); x.lineTo(118, 158); x.lineTo(100, 140); x.lineTo(52, 140); x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.arc(128, 134, 5, 0, TAU); x.fill();
  x.beginPath(); x.moveTo(128, 20); x.lineTo(120, 6); x.lineTo(136, 6); x.closePath(); x.fill();
  const g = x.createRadialGradient(128, 128, 90, 128, 128, 116); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 116, 0, TAU); x.fill();
}
// ---------- builders ----------
function jtCkGlare(A, L, col, depth, rise, lip) {
  const V = new THREE.Vector3(), V2 = new THREE.Vector3(), rows = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24 * L.W, p = jtCkPt(L, u, 0, V).clone(), q = jtCkPt(L, Math.min(L.W, u + 4), 0, V2).clone().sub(jtCkPt(L, Math.max(0, u - 4), 0, V));
    q.y = 0; q.normalize(); const F = new THREE.Vector3(q.z, 0, -q.x); if (F.z > 0) F.negate();
    const at = (f, y) => [p.x + F.x * f, p.y + y, p.z + F.z * f];
    rows.push([at(-lip, -.03), at(-lip - .004, .006), at(-lip + .01, rise), at(depth * .5, rise + .004), at(depth, rise - .01), at(depth + .02, -.03)]);
  }
  const T = rows[0].map((_, j) => rows.map(r => r[j]));
  jtCkSheet(A, T, col);
}
function jtCkBuildFighter(grp, R, ty) {
  const L = R.L, T = R.T, A = jtCkAcc(), frame = jtCkCol(new THREE.Color(T.panel).multiplyScalar(.55).getStyle()), glare = jtCkCol('#16181b'), black = jtCkCol('#0e1012');
  jtCkGlare(A, L, glare, .26, .03, .035);
  // canopy: windscreen bow (the sides are what you see), sills and side consoles
  const arch = []; for (let i = 0; i <= 14; i++) { const th = (i / 14 * 2 - 1) * 1.25, k = (Math.cos(th) - Math.cos(1.25)) / (1 - Math.cos(1.25)); arch.push([.8 * Math.sin(th) / Math.sin(1.25), -.3 + .98 * k, -1.06 + .5 * k]); }
  jtCkBeam(A, arch, .022, .042, [0, 0, 1], frame);
  for (const sg of [-1, 1]) {
    jtCkBeam(A, [[sg * .8, -.3, -1.06], [sg * .82, -.32, -.5], [sg * .83, -.33, .3]], .07, .05, [0, 1, 0], frame);
    jtCkBox(A, .26, .05, 1.2, sg * .68, -.6, -.2, 0, 0, sg * .06, jtCkCol(T.panel));
    // rear-view mirror on the bow
    const k = .74, th = sg * Math.acos(k * (1 - Math.cos(1.25)) + Math.cos(1.25)), mx = .8 * Math.sin(th) / Math.sin(1.25), my = -.3 + .98 * k, mz = -1.06 + .5 * k;
    jtCkBox(A, .02, .02, .03, mx * .985, my - .02, mz + .02, 0, 0, 0, black); jtCkBox(A, .1, .032, .008, mx * .96, my - .035, mz + .035, .3, -sg * .45, 0, black); jtCkBox(A, .092, .025, .002, mx * .96, my - .035, mz + .04, .3, -sg * .45, 0, jtCkCol('#8fa3b5'));
  }
  // head-up display: housing on the glare shield, side posts, top bar
  const hx = .15, gz = -.74, gy0 = -.235, gy1 = .105;
  jtCkBox(A, .26, .045, .14, 0, gy0 - .005, gz - .04, 0, 0, 0, black);
  for (const sg of [-1, 1]) jtCkBeam(A, [[sg * hx, gy0, gz], [sg * hx, gy1, gz - .01]], .012, .014, [0, 0, 1], black);
  jtCkBeam(A, [[-hx, gy1, gz - .01], [hx, gy1, gz - .01]], .014, .01, [0, 1, 0], black);
  grp.add(jtCkMesh(A, R.frame));
  const hud = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2 - .012, gy1 - gy0 - .006), R.hud); hud.position.set(0, (gy0 + gy1) / 2, gz); hud.renderOrder = 9; grp.add(hud);
  grp.userData.hudBox = [-hx + .006, gy0 + .003, hx - .006, gy1 - .003, -gz];
  // throttle (left console) and side-stick (right console)
  const tA = jtCkAcc(); jtCkBox(tA, .016, .07, .016, 0, .035, 0, 0, 0, 0, '#5d636a'); jtCkBox(tA, .05, .045, .075, -.005, .085, -.01, .2, 0, 0, '#16181a'); jtCkCyl(tA, .006, .006, .01, 8, .01, .11, -.03, 1.2, 0, 0, '#b52a1d');
  const lever = jtCkMesh(tA, R.shiny); grp.add(lever);
  const sA = jtCkAcc(); jtCkCyl(sA, .02, .028, .03, 10, 0, .012, 0, 0, 0, 0, '#16181a'); jtCkCyl(sA, .018, .02, .1, 10, 0, .075, 0, -.25, 0, 0, '#16181a'); jtCkPush(sA, new THREE.SphereGeometry(.022, 10, 6), jtCkMtx(0, .125, -.012), '#16181a'); jtCkBox(sA, .012, .006, .012, 0, .145, -.012, 0, 0, 0, '#b52a1d');
  const stick = jtCkMesh(sA, R.shiny); stick.position.set(.7, -.5, -.52); grp.add(stick);
  // gear handle: a wheel-shaped knob on a lever in the slot
  const gA = jtCkAcc(), V = new THREE.Vector3(); jtCkBox(gA, .007, .007, .03, 0, 0, .015, 0, 0, 0, '#c9ced3'); jtCkCyl(gA, .013, .013, .009, 12, 0, 0, .033, PI / 2, 0, 0, '#e9ecef'); jtCkCyl(gA, .005, .005, .011, 8, 0, 0, .033, PI / 2, 0, 0, '#c4261c');
  const gear = jtCkMesh(gA, R.shiny); jtCkPt(L, 331, 180, V); gear.position.copy(V); gear.rotation.x = -L.tilt; grp.add(gear);
  grp.userData.gearP = [jtCkPt(L, 331, 184, new THREE.Vector3()), jtCkPt(L, 331, 306, new THREE.Vector3())];
  Object.assign(grp.userData, { lever, stick, gear });
}
function jtCkBuildAirliner(grp, R, ty) {
  const L = R.L, T = R.T, A = jtCkAcc(), frame = jtCkCol(new THREE.Color(T.panel).multiplyScalar(.6).getStyle()), glare = jtCkCol('#1b1d20'), black = jtCkCol('#111315');
  // glareshield: a deep hood whose front face carries the mode control panel and the master lights
  const gx0 = -.62, gx1 = 1.9, gyT = -.222, gyB = -.305, gzF = -.80, gzB = -1.06;
  jtCkSheet(A, [[[gx0, gyT, gzF], [gx1, gyT, gzF]], [[gx0, gyT + .012, gzF - .12], [gx1, gyT + .012, gzF - .12]], [[gx0, gyT - .02, gzB], [gx1, gyT - .02, gzB]]].map(r => r), glare);
  jtCkSheet(A, [[[gx0, gyB, gzF], [gx1, gyB, gzF]], [[gx0, gyT, gzF], [gx1, gyT, gzF]]], jtCkCol(T.dark));
  jtCkSheet(A, [[[gx0, gyB, gzF], [gx1, gyB, gzF]], [[gx0, gyB - .01, L.z0 + .01], [gx1, gyB - .01, L.z0 + .01]]], glare);
  // windscreen posts, header, side window frame
  const hy = .37, hz = -.68, post = (px, w) => jtCkBeam(A, [[px, gyT - .02, gzB + .02], [px, (gyT + hy) / 2, (gzB + hz) / 2 - .02], [px, hy, hz]], w, .07, [0, 0, 1], frame);
  post(-.5, .07); post(.62, .11); post(1.74, .07);
  jtCkBeam(A, [[-.62, hy, hz], [1.9, hy, hz]], .05, .05, [0, 1, 0], frame);
  jtCkBeam(A, [[-.5, gyT - .02, gzB + .02], [-.66, -.21, -.6], [-.74, -.2, -.1]], .05, .04, [0, 1, 0], jtCkCol(T.dark));
  jtCkBeam(A, [[-.5, hy, hz], [-.68, hy + .02, -.35], [-.74, hy + .04, -.05]], .08, .06, [0, 1, 0], frame);
  jtCkBeam(A, [[-.68, -.19, -.42], [-.69, hy + .02, -.42]], .05, .05, [1, 0, 0], frame);
  // overhead panel edge above the header: a sloped panel with rows of switches
  const oy = (t) => hy + .03 + .3 * t, oz = (t) => hz + .02 + .3 * t;
  jtCkSheet(A, [[[-.6, oy(0), oz(0)], [1.88, oy(0), oz(0)]], [[-.6, oy(1), oz(1)], [1.88, oy(1), oz(1)]]], jtCkCol(T.panel));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 34; i++) { if (i % 6 === 5) continue; const t = .06 + r * .07, xx = -.52 + i * .07 + (r % 2) * .02; jtCkBox(A, .009, .004, .012, xx, oy(t) - .004, oz(t), .78, 0, 0, (i + r) % 7 === 0 ? jtCkCol('#b9bcbf') : black); }
  // mode control panel housing on the glareshield face
  jtCkBox(A, .86, .07, .03, .6, (gyT + gyB) / 2, gzF + .012, 0, 0, 0, jtCkCol(new THREE.Color(T.panel).multiplyScalar(.9).getStyle()));
  jtCkBox(A, .2, .05, .02, -.3, (gyT + gyB) / 2, gzF + .008, 0, 0, 0, black);
  // head-up guidance combiner (captain): hung from the ceiling on an arm
  const hx = .11, gz = -.6, gy0 = -.17, gy1 = .07;
  jtCkBeam(A, [[0, hy - .02, hz + .04], [0, gy1 + .06, gz + .02], [0, gy1 + .012, gz]], .03, .02, [1, 0, 0], black);
  jtCkBeam(A, [[-hx, gy1, gz], [hx, gy1, gz]], .014, .016, [0, 1, 0], black);
  for (const sg of [-1, 1]) jtCkBeam(A, [[sg * hx, gy1, gz], [sg * hx, gy0, gz]], .008, .01, [0, 0, 1], black);
  grp.add(jtCkMesh(A, R.frame));
  const hud = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2 - .01, gy1 - gy0), R.hud); hud.position.set(0, (gy0 + gy1) / 2, gz); hud.renderOrder = 9; grp.add(hud);
  grp.userData.hudBox = [-hx + .005, gy0, hx - .005, gy1, -gz];
  // yoke (column + horns) in front of the captain
  const yA = jtCkAcc();
  jtCkCyl(yA, .022, .026, .5, 10, 0, -.26, 0, 0, 0, 0, '#1b1d20');
  jtCkBox(yA, .2, .05, .04, 0, 0, 0, 0, 0, 0, '#1b1d20'); jtCkBox(yA, .07, .035, .012, 0, .0, .022, 0, 0, 0, '#3a3f45');
  for (const sg of [-1, 1]) { jtCkBeam(yA, [[sg * .1, 0, 0], [sg * .16, .02, 0], [sg * .175, .08, 0], [sg * .16, .12, 0]], .036, .042, [0, 0, 1], jtCkCol('#16181a')); jtCkBox(yA, .02, .012, .012, sg * .17, .1, .02, 0, 0, 0, '#b52a1d'); }
  const yoke = jtCkMesh(yA, R.shiny); yoke.position.set(0, -.395, -.5); grp.add(yoke);
  // thrust levers on the centre pedestal
  const tA = jtCkAcc(); for (let i = 0; i < ty.neng; i++) { const xx = (i - (ty.neng - 1) / 2) * .045; jtCkBox(tA, .01, .11, .01, xx, -.055, 0, 0, 0, 0, '#4a4f55'); jtCkBox(tA, .034, .02, .028, xx, 0, 0, 0, 0, 0, '#202326'); }
  const lever = jtCkMesh(tA, R.shiny); lever.position.set(.62, -.37, -.56); grp.add(lever);
  const gA = jtCkAcc(), V = new THREE.Vector3(); jtCkBox(gA, .01, .01, .05, 0, 0, .025, 0, 0, 0, '#c9ced3'); jtCkCyl(gA, .022, .022, .016, 12, 0, 0, .055, PI / 2, 0, 0, '#f2f2f2');
  const gear = jtCkMesh(gA, R.shiny); jtCkPt(L, 1216, 200, V); gear.position.copy(V); gear.rotation.x = -L.tilt; grp.add(gear);
  grp.userData.gearP = [jtCkPt(L, 1216, 204, new THREE.Vector3()), jtCkPt(L, 1216, 336, new THREE.Vector3())];
  Object.assign(grp.userData, { lever, yoke, gear });
}
function jtCkBuildGauge(grp, R, ty) {
  const L = R.L, T = R.T, A = jtCkAcc(), frame = jtCkCol(new THREE.Color(T.panel).multiplyScalar(.6).getStyle()), glare = jtCkCol('#17191b'), black = jtCkCol('#0e1012');
  jtCkGlare(A, L, glare, .12, .025, .03);
  // nose / engine cowling ahead of the windscreen, in the aircraft's main colour
  const cc = jtCkCol(ty.col), rows = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10, z = -.82 - t * 2.5, w = .5 - t * t * .1, top = -.265 - t * .2 - t * t * .1, hh = .3; rows.push([-1.35, -1.05, -.75, -.45, -.15, .15, .45, .75, 1.05, 1.35].map(a => [Math.sin(a) * w, top - (1 - Math.cos(a)) * hh, z])); }
  jtCkSheet(A, rows, cc);
  if (ty.prop) jtCkPush(A, new THREE.ConeGeometry(.16, .4, 12), jtCkMtx(0, -.62, -3.5, -PI / 2, 0, 0), '#d8dadc');
  // canopy bow and sills
  const arch = []; for (let i = 0; i <= 14; i++) { const th = (i / 14 * 2 - 1) * 1.3, k = (Math.cos(th) - Math.cos(1.3)) / (1 - Math.cos(1.3)); arch.push([.56 * Math.sin(th) / Math.sin(1.3), -.26 + .9 * k, -.92 + .45 * k]); }
  jtCkBeam(A, arch, .022, .04, [0, 0, 1], frame);
  for (const sg of [-1, 1]) { jtCkBeam(A, [[sg * .56, -.26, -.92], [sg * .6, -.3, -.4], [sg * .6, -.3, .3]], .06, .05, [0, 1, 0], frame); jtCkBox(A, .1, .3, 1.2, sg * .6, -.5, -.3, 0, 0, 0, jtCkCol(T.panel)); }
  if (ty.bi) {
    // biplane: the upper wing and its centre-section struts overhead
    jtCkBox(A, 8, .06, 1.1, 0, .62, -1.35, .05, 0, 0, cc);
    for (const sg of [-1, 1]) jtCkBeam(A, [[sg * .3, -.3, -1.3], [sg * .32, .6, -1.25]], .03, .05, [0, 0, 1], frame);
  }
  if (ty.jet) {
    // classic reflector gunsight on the coaming
    const hx = .075, gz = -.66, gy0 = -.12, gy1 = .07;
    jtCkBox(A, .13, .1, .13, 0, -.18, -.71, 0, 0, 0, black); jtCkBox(A, .15, .012, .012, 0, gy1, gz, 0, 0, 0, black);
    for (const sg of [-1, 1]) jtCkBeam(A, [[sg * hx, gy0, gz], [sg * hx, gy1, gz]], .008, .01, [0, 0, 1], black);
    const hud = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2, gy1 - gy0), R.hud); hud.position.set(0, (gy0 + gy1) / 2, gz); hud.renderOrder = 9; grp.add(hud);
    grp.userData.hudBox = [-hx, gy0, hx, gy1, -gz];
  }
  grp.add(jtCkMesh(A, R.frame));
  // propeller disc: a faint, spinning blur ahead of the nose
  if (ty.prop) {
    if (!JTCK.propTex) {
      const cv = jtCkCanvas(256, 256), x = cv.getContext('2d');
      const g = x.createRadialGradient(128, 128, 6, 128, 128, 127); g.addColorStop(0, 'rgba(20,20,20,0)'); g.addColorStop(.2, 'rgba(30,30,30,.32)'); g.addColorStop(.9, 'rgba(34,34,34,.22)'); g.addColorStop(.95, 'rgba(235,200,60,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 127, 0, TAU); x.fill();
      for (let b = 0; b < 3; b++) for (let j = 0; j < 8; j++) { const a0 = b * TAU / 3 + j * .05; x.fillStyle = 'rgba(25,25,25,' + (.12 - j * .014) + ')'; x.beginPath(); x.moveTo(128, 128); x.arc(128, 128, 122, a0, a0 + .09); x.closePath(); x.fill(); }
      JTCK.propTex = new THREE.CanvasTexture(cv);
    }
    const pm = new THREE.MeshBasicMaterial({ map: JTCK.propTex, transparent: true, opacity: .5, depthWrite: false });
    const prop = new THREE.Mesh(new THREE.CircleGeometry(1.15, 32), pm); prop.position.set(0, -.62, -3.4); grp.add(prop); grp.userData.prop = prop;
  }
  // needles: one shared geometry (pivot at the origin, pointing +Y), each on a pivot that faces the panel
  if (!JTCK.needleGeo) { const s = new THREE.Shape(); s.moveTo(-.06, -.18); s.lineTo(.06, -.18); s.lineTo(.035, .7); s.lineTo(0, 1); s.lineTo(-.035, .7); s.closePath(); JTCK.needleGeo = new THREE.ShapeGeometry(s); }
  const nd = {}, V = new THREE.Vector3(), mk = (cx, cy, len, w, mat) => { const pv = new THREE.Object3D(); jtCkPt(L, cx, cy, V); pv.position.copy(V); pv.rotation.x = -L.tilt; pv.translateZ(.004); const m = new THREE.Mesh(JTCK.needleGeo, mat || R.needle); m.scale.set(len * w, len, 1); pv.add(m); grp.add(pv); return m; };
  for (const [k, cx, cy, r] of jtCkGauges(ty)) {
    if (k === 'alt') { nd.alt = mk(cx, cy, r * L.s * .85, 1); nd.alt2 = mk(cx, cy, r * L.s * .55, 1.6); }
    else if (k === 'tc') { const pv = new THREE.Object3D(); jtCkPt(L, cx, cy, V); pv.position.copy(V); pv.rotation.x = -L.tilt; pv.translateZ(.004); const bar = new THREE.Mesh(new THREE.PlaneGeometry(r * L.s * 1.2, r * L.s * .07), R.needle); const fin = new THREE.Mesh(new THREE.PlaneGeometry(r * L.s * .07, r * L.s * .22), R.needle); fin.position.y = r * L.s * .1; bar.add(fin); const dot = new THREE.Mesh(new THREE.CircleGeometry(r * L.s * .08, 12), R.needle); bar.add(dot); pv.add(bar); grp.add(pv); nd.tc = bar; }
    else if (k === 'hdg') {
      if (!JTCK.dgTex) {
        const cv = jtCkCanvas(256, 256), x = cv.getContext('2d'); x.fillStyle = '#0b0c0d'; x.beginPath(); x.arc(128, 128, 127, 0, TAU); x.fill();
        x.strokeStyle = '#f2f2f2'; x.fillStyle = '#f2f2f2'; x.textAlign = 'center'; x.textBaseline = 'middle';
        for (let i = 0; i < 72; i++) { const a = i * 5 * DEG, l = i % 2 ? 8 : 16; x.lineWidth = i % 2 ? 1.5 : 3; x.beginPath(); x.moveTo(128 + Math.sin(a) * 124, 128 - Math.cos(a) * 124); x.lineTo(128 + Math.sin(a) * (124 - l), 128 - Math.cos(a) * (124 - l)); x.stroke(); }
        for (let i = 0; i < 12; i++) { const a = i * 30 * DEG; x.save(); x.translate(128 + Math.sin(a) * 90, 128 - Math.cos(a) * 90); x.rotate(a); x.font = 'bold ' + (i % 3 === 0 ? 30 : 22) + 'px Arial, sans-serif'; x.fillText(i % 3 === 0 ? 'NESW'[i / 3] : String(i * 3), 0, 0); x.restore(); }
        JTCK.dgTex = new THREE.CanvasTexture(cv);
      }
      const pv = new THREE.Object3D(); jtCkPt(L, cx, cy, V); pv.position.copy(V); pv.rotation.x = -L.tilt; pv.translateZ(.002);
      const card = new THREE.Mesh(new THREE.CircleGeometry(r * L.s, 40), R.card || (R.card = new THREE.MeshBasicMaterial({ map: JTCK.dgTex, toneMapped: false }))); pv.add(card); grp.add(pv); nd.hdg = card;
      const lub = new THREE.Mesh(JTCK.needleGeo, new THREE.MeshBasicMaterial({ color: '#ff8a1c', toneMapped: false })); lub.scale.set(r * L.s * .3, r * L.s * .5, 1); lub.position.set(0, r * L.s * .25, .003); pv.add(lub);
    } else nd[k] = mk(cx, cy, r * L.s * (r > 60 ? .82 : .78), r > 60 ? 1 : 1.3);
  }
  grp.userData.nd = nd;
  // stick between the knees, throttle / propeller / mixture levers on the left
  const sA = jtCkAcc(); jtCkCyl(sA, .014, .02, .36, 8, 0, .18, 0, 0, 0, 0, '#16181a'); jtCkCyl(sA, .02, .02, .08, 8, 0, .38, 0, 0, 0, 0, '#2a2d31'); jtCkBox(sA, .012, .01, .012, 0, .425, -.008, 0, 0, 0, '#b52a1d');
  const stick = jtCkMesh(sA, R.shiny); stick.position.set(0, -.78, -.42); grp.add(stick);
  const tA = jtCkAcc(); [['#121416', 0], ['#2147a8', .04], ['#b3261e', .08]].slice(0, ty.prop ? 3 : 1).forEach(([c, xx]) => { jtCkBox(tA, .01, .1, .01, xx, -.05, 0, 0, 0, 0, '#9ca3aa'); jtCkPush(tA, new THREE.SphereGeometry(.018, 10, 6), jtCkMtx(xx, 0, 0), c); });
  const lever = jtCkMesh(tA, R.shiny); lever.scale.setScalar(.6); lever.position.set(-.5, -.42, -.56); grp.add(lever);
  Object.assign(grp.userData, { stick, lever });
}
function makeCockpit(cockpitId, jetId) {
  const ckId = JT_CK_TINT[cockpitId] ? cockpitId : 'c0', ty = jtCkType(jetId), lay = ty.lay, R = jtCkRes(lay, ckId, ty), L = R.L;
  const grp = new THREE.Group(); grp.name = 'cockpit';
  const inner = new THREE.Group(); inner.scale.setScalar(1.25); grp.add(inner);
  // the panel face
  const panel = new THREE.Mesh(jtCkPanelGeo(L), R.panel); inner.add(panel);
  // displays and the lights/strips quads
  const pfds = [], ud = { R, ty, lay, pfds, mfd: [], t0: -1, nextT: 0, rr: 0, pr: 0, pp: 0, ph: 0, pt: -1, sx: 0, sy: 0, n2: .3, gearK: 0, smooth: {}, trn: 0 };
  Object.assign(grp.userData, ud);
  if (lay === 'gauge') { const m = new THREE.Mesh(jtCkQuadGeo(L, L.disp.adi), R.pfd[0]); inner.add(m); pfds.push(m); }
  else {
    pfds.push(new THREE.Mesh(jtCkQuadGeo(L, L.disp.pfd), R.pfd[0])); inner.add(pfds[0]);
    if (lay === 'airliner') { const m = new THREE.Mesh(jtCkQuadGeo(L, L.disp.pfd2), R.pfd[1]); inner.add(m); pfds.push(m); }
    for (const k of lay === 'airliner' ? ['nd', 'eicas', 'nd2'] : ['mfdL', 'mfdR']) inner.add(new THREE.Mesh(jtCkQuadGeo(L, L.disp[k]), R[k]));
  }
  const ag = { pos: [], uv: [] };
  for (const k in L.aux) jtCkQuadGeo(L, L.aux[k], jtCkUv(JT_CK_AUX[k]), .0025, ag);
  if (lay === 'airliner') {
    // MCP strip and master lights on the glareshield face (not on the panel)
    const add = (x0, x1, y0, y1, z, r) => { const uv = jtCkUv(r), P = [[x0, y1], [x0, y0], [x1, y1], [x1, y1], [x0, y0], [x1, y0]], U = [[uv[0], uv[3]], [uv[0], uv[1]], [uv[2], uv[3]], [uv[2], uv[3]], [uv[0], uv[1]], [uv[2], uv[1]]]; P.forEach((p, i) => { ag.pos.push(p[0], p[1], z); ag.uv.push(U[i][0], U[i][1]); }); };
    add(.2, 1.0, -.28, -.248, -.768, JT_CK_AUX.mcp); add(-.38, -.22, -.284, -.244, -.768, JT_CK_AUX.mw);
  }
  const auxG = new THREE.BufferGeometry(); auxG.setAttribute('position', new THREE.Float32BufferAttribute(ag.pos, 3)); auxG.setAttribute('uv', new THREE.Float32BufferAttribute(ag.uv, 2));
  inner.add(new THREE.Mesh(auxG, R.auxMat));
  if (lay === 'airliner') jtCkBuildAirliner(grp, R, ty); else if (lay === 'gauge') jtCkBuildGauge(grp, R, ty); else jtCkBuildFighter(grp, R, ty);
  // builders add to grp: move their parts into the scaled group
  for (const o of grp.children.slice()) if (o !== inner) inner.add(o);
  grp.traverse(o => { o.frustumCulled = false; });
  grp.userData.def = (typeof COSBY !== 'undefined' && COSBY.cockpit && COSBY.cockpit[ckId]) || null;
  // draw every surface once so nothing is blank on the first frame
  const s0 = { t: 0 }; for (const k in R.dyn) jtCkDraw(grp, k, s0);
  return grp;
}
// ---------- live state ----------
function jtCkNight() {
  const W = typeof WORLD !== 'undefined' && WORLD ? WORLD : null, tm = W && W.time;
  if (tm === 'night') return 1; if (tm === 'dusk' || tm === 'dawn') return .45;
  if (!tm && typeof G !== 'undefined' && G.sunDir) return cl(-G.sunDir.y * 4 + .3, 0, 1);
  return 0;
}
// derived values every surface uses (units: knots, feet, feet per minute)
function jtCkVals(ck, s) {
  const u = ck.userData, t = jtN(s.t, performance.now() / 1000), spd = Math.max(0, jtN(s.spd, 0)), alt = jtN(s.alt, 0), vs = jtN(s.vs, 0), pitch = jtN(s.pitch, 0);
  let aoa = s.aoa; if (typeof aoa !== 'number' || !isFinite(aoa)) aoa = spd > 25 ? cl(pitch / DEG - Math.asin(cl(vs / spd, -1, 1)) / DEG, -6, 22) : 2;
  return { t, spd, alt, vs, pitch, roll: jtN(s.roll, 0), head: jtN(s.heading, 0), kt: spd * 1.94384, ft: alt * 3.28084, fpm: vs * 196.85, hdg: ((-jtN(s.heading, 0) / DEG) % 360 + 360) % 360,
    thr: cl(jtN(s.thr, 0), 0, 1), ab: !!(s.boosting || s.ab || (s.boost === true)), boost: cl(typeof s.boost === 'number' ? s.boost : 0, 0, 1), hp: cl(jtN(s.hp, 1), 0, 1), heat: cl(jtN(s.heat, 0), 0, 1),
    gear: cl(jtN(s.gear, u.ty.lay === 'gauge' && !u.ty.jet ? 1 : 0), 0, 1), flaps: cl(jtN(s.flaps, 0), 0, 1), hover: cl(jtN(s.hover, 0), 0, 1), g: jtN(s.g, 1), aoa, warn: s.warn || '', lock: cl(jtN(s.lock, 0), 0, 1),
    darts: jtN(s.darts, 0), dartsMax: jtN(s.dartsMax, 0), mach: spd / 340, fuel: cl(jtN(s.fuel, .68), 0, 1), n2: u.n2 };
}
const jtF = (x, px, w) => { x.font = (w || 'bold') + ' ' + px + 'px Arial, Helvetica, sans-serif'; };
function jtCkDraw(ck, k, s) {
  const u = ck.userData, d = u.R.dyn[k]; if (!d) return;
  const v = jtCkVals(ck, s), x = d.x;
  x.textBaseline = 'middle';
  if (k === 'aux') jtCkDrawAux(u, x, v);
  else if (k === 'pfd' || k === 'pfd2') jtCkDrawPfd(u, x, v, k === 'pfd2');
  else if (k === 'mfdL') jtCkDrawEng(u, x, v);
  else if (k === 'mfdR' || k === 'nd' || k === 'nd2') jtCkDrawMap(u, x, v, k !== 'mfdR');
  else if (k === 'eicas') jtCkDrawEicas(u, x, v);
  else if (k === 'hud') jtCkDrawHud(u, x, v);
  else return;
  d.tex.needsUpdate = true;
}
function jtCkLight(x, r, col, on, txt, sz) {
  const [a, b, w, h] = r;
  x.fillStyle = on ? col : '#16191c'; x.fillRect(a, b, w, h);
  if (on) { const g = x.createRadialGradient(a + w / 2, b + h / 2, 2, a + w / 2, b + h / 2, w * .7); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(a, b, w, h); }
  x.strokeStyle = on ? 'rgba(0,0,0,.5)' : '#30353b'; x.lineWidth = 2; x.strokeRect(a + 1, b + 1, w - 2, h - 2);
  x.fillStyle = on ? 'rgba(20,10,0,.92)' : '#4b5259'; jtF(x, sz || 11); x.textAlign = 'center';
  const ln = txt.split('\n'); ln.forEach((l, i) => x.fillText(l, a + w / 2, b + h / 2 + (i - (ln.length - 1) / 2) * (sz || 11) + 1));
}
const JT_ANN = {
  fighter: [['PULL UP', 'ground', 'r'], ['STALL', 'stall', 'r'], ['MISSILE', 'missile', 'r'], ['LOCK', 'lock', 'a'], ['ENGINE', 'dmg', 'a'], ['HYD', 'dmg2', 'a'], ['FUEL LOW', 'fuel', 'a'], ['GEAR', 'gear', 'r'],
    ['SINK RATE', 'sink', 'a'], ['GUN HOT', 'heat', 'a'], ['A/B', 'ab', 'g'], ['HOVER', 'hover', 'g'], ['FLAPS', 'flaps', 'g'], ['OXY LOW', '', 'a'], ['ANTI ICE', '', 'g'], ['IFF', '', 'a']],
  airliner: [['PULL UP', 'ground', 'r'], ['BELOW G/S', 'sink', 'a'], ['STALL', 'stall', 'r'], ['GEAR', 'gear', 'r']],
  gauge: [['STALL', 'stall', 'r'], ['PULL UP', 'ground', 'r'], ['GEAR', 'gear', 'r'], ['LOW FUEL', 'fuel', 'a'], ['OIL PRESS', 'dmg', 'a'], ['SMOKE', 'ab', 'g']],
};
function jtCkFlags(v, ty) {
  const w = v.warn;
  return { ground: w === 'ground', stall: w === 'stall', missile: w === 'missile', lock: w === 'lock' || w === 'missile', dmg: w === 'damage' || v.hp < .3, dmg2: v.hp < .45 && v.hp < 1, fuel: v.fuel < .12, gear: w === 'gear' || (v.gear > .02 && v.gear < .98),
    sink: w === 'sink', heat: v.heat > .85, ab: v.ab, hover: v.hover > .5, flaps: v.flaps > .05 };
}
function jtCkDrawAux(u, x, v) {
  const R = JT_CK_AUX, ty = u.ty, f = jtCkFlags(v, ty), blink = Math.floor(v.t * 3) % 2 === 0, w = v.warn;
  x.fillStyle = '#0b0c0e'; x.fillRect(0, 0, 512, 320);
  const warnOn = /ground|stall|missile|gear/.test(w) || v.hp < .2, cautOn = /lock|sink|damage/.test(w) || f.fuel || f.heat || v.hp < .45;
  jtCkLight(x, [2, 2, 76, 44], '#ff3326', warnOn && blink, 'MASTER\nWARN', 12); jtCkLight(x, [82, 2, 76, 44], '#ffb21e', cautOn, 'MASTER\nCAUTION', 12);
  // landing gear: three greens, red while travelling, and the flap position
  const gd = v.gear >= .98, tr = v.gear > .02 && v.gear < .98;
  x.fillStyle = '#0b0c0e'; x.fillRect(0, 56, 160, 80);
  for (const [lx, ly, t] of [[60, 58, 'NOSE'], [12, 96, 'LEFT'], [108, 96, 'RIGHT']]) jtCkLight(x, [lx, ly, 42, 30], gd ? '#3cff5a' : '#ff3326', gd || tr, t, 10);
  jtF(x, 10); x.textAlign = 'center'; x.fillStyle = tr || w === 'gear' ? (blink ? '#ff3326' : '#5a2020') : '#4b5259'; x.fillText(w === 'gear' ? 'GEAR!' : 'TRANSIT', 80, 104);
  x.fillStyle = '#9aa3ab'; x.fillText('FLAPS ' + Math.round(v.flaps * 30), 80, 126);
  // caution panel
  const ann = JT_ANN[u.lay], cols = u.lay === 'fighter' ? 4 : u.lay === 'gauge' ? 3 : 2, rows = Math.ceil(ann.length / cols), cw = 336 / cols, chh = 128 / rows;
  x.fillStyle = '#0b0c0e'; x.fillRect(176, 0, 336, 128);
  ann.forEach(([t, k, c], i) => { const on = k && f[k], col = c === 'r' ? '#ff3326' : c === 'a' ? '#ffb21e' : '#3cff5a'; jtCkLight(x, [176 + (i % cols) * cw + 2, Math.floor(i / cols) * chh + 2, cw - 4, chh - 4], col, on && (c !== 'r' || blink || k === 'gear'), t, u.lay === 'airliner' ? 13 : 11); });
  // up-front control strip (fighter)
  x.fillStyle = '#05140c'; x.fillRect(0, 144, 320, 48); x.fillStyle = '#7dff9b'; jtF(x, 15, 'bold'); x.textAlign = 'left';
  x.font = 'bold 15px "Courier New", monospace';
  x.fillText('UHF 251.00   TCN 077X', 8, 158); x.fillText('ALT ' + String(Math.round(v.ft)).padStart(5, ' ') + '  HDG ' + String(Math.round(v.hdg) % 360).padStart(3, '0') + '  M' + v.mach.toFixed(2).slice(1), 8, 180);
  // standby attitude display
  jtCkIsfd(x, 336, 136, 120, v);
  // mode control panel (airliner glareshield): windows with the current speed / heading / altitude / vertical speed
  x.fillStyle = '#3a4046'; x.fillRect(0, 264, 512, 56);
  const box = (bx, lbl, val) => { x.fillStyle = '#e8ecef'; jtF(x, 10); x.textAlign = 'center'; x.fillText(lbl, bx + 44, 274); x.fillStyle = '#080808'; x.fillRect(bx, 282, 88, 30); x.fillStyle = '#ff9d2e'; x.font = 'bold 20px "Courier New", monospace'; x.fillText(val, bx + 44, 298); };
  box(14, 'IAS', String(Math.round(v.kt / 5) * 5)); box(132, 'HDG', String(Math.round(v.hdg) % 360).padStart(3, '0')); box(250, 'ALTITUDE', String(Math.max(0, Math.round(v.ft / 100) * 100))); box(380, 'V/S', (v.fpm >= 0 ? '+' : '-') + String(Math.round(Math.abs(v.fpm) / 100) * 100));
}
function jtCkIsfd(x, ox, oy, S, v) {
  x.save(); x.translate(ox, oy); x.fillStyle = '#000'; x.fillRect(0, 0, S, S);
  x.save(); x.beginPath(); x.rect(26, 14, S - 52, S - 34); x.clip(); x.translate(S / 2, S / 2 - 4); x.rotate(v.roll); const py = v.pitch / DEG * 1.6;
  x.fillStyle = '#1f6fd1'; x.fillRect(-120, -240 + py, 240, 240); x.fillStyle = '#8a5526'; x.fillRect(-120, py, 240, 240); x.fillStyle = '#fff'; x.fillRect(-120, py - 1, 240, 2);
  for (let i = -3; i <= 3; i++) if (i) x.fillRect(-(i % 2 ? 6 : 12), py - i * 16 - .5, i % 2 ? 12 : 24, 1);
  x.restore();
  x.fillStyle = '#ffd400'; x.fillRect(S / 2 - 22, S / 2 - 5, 16, 3); x.fillRect(S / 2 + 6, S / 2 - 5, 16, 3); x.fillRect(S / 2 - 2, S / 2 - 6, 4, 4);
  x.fillStyle = '#fff'; x.font = 'bold 11px Arial, sans-serif'; x.textAlign = 'center'; x.fillText(String(Math.round(v.kt)), 13, S / 2 - 4); x.fillText(String(Math.round(v.ft / 10) * 10).slice(0, 5), S - 13, S / 2 - 4);
  x.font = 'bold 10px Arial, sans-serif'; x.fillText(String(Math.round(v.hdg) % 360).padStart(3, '0'), S / 2, S - 9);
  x.restore();
}
function jtCkDrawPfd(u, x, v, fo) {
  const W = 256, cx = 128, cy = 110;
  x.clearRect(0, 0, W, W);
  // opaque black everywhere except the attitude window (rounded rect)
  x.fillStyle = '#05070a'; x.beginPath(); x.rect(0, 0, W, W);
  const ax = cx - 58, ay = cy - 58, aw = 116, ah = 116, r = 10;
  x.moveTo(ax + r, ay); x.lineTo(ax + aw - r, ay); x.quadraticCurveTo(ax + aw, ay, ax + aw, ay + r); x.lineTo(ax + aw, ay + ah - r); x.quadraticCurveTo(ax + aw, ay + ah, ax + aw - r, ay + ah); x.lineTo(ax + r, ay + ah); x.quadraticCurveTo(ax, ay + ah, ax, ay + ah - r); x.lineTo(ax, ay + r); x.quadraticCurveTo(ax, ay, ax + r, ay);
  x.fill('evenodd');
  // bank scale
  x.strokeStyle = '#fff'; x.lineWidth = 2;
  for (const a of [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60]) { const rr = a * DEG, l = Math.abs(a) % 30 === 0 ? 9 : 5; x.beginPath(); x.moveTo(cx + Math.sin(rr) * 56, cy - Math.cos(rr) * 56); x.lineTo(cx + Math.sin(rr) * (56 + l), cy - Math.cos(rr) * (56 + l)); x.stroke(); }
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(cx, cy - 56); x.lineTo(cx - 5, cy - 64); x.lineTo(cx + 5, cy - 64); x.closePath(); x.fill();
  // aircraft symbol
  x.fillStyle = '#000'; x.fillRect(cx - 46, cy - 3, 30, 7); x.fillRect(cx + 16, cy - 3, 30, 7); x.fillRect(cx - 4, cy - 4, 8, 8);
  x.strokeStyle = '#ffd400'; x.lineWidth = 2; x.strokeRect(cx - 45, cy - 2, 28, 5); x.strokeRect(cx + 17, cy - 2, 28, 5); x.strokeRect(cx - 3, cy - 3, 6, 6);
  // speed tape (knots)
  const tape = (tx, tw, val, per, step, lbl, fmt) => {
    x.fillStyle = '#3a4048'; x.fillRect(tx, 44, tw, 132); x.save(); x.beginPath(); x.rect(tx, 44, tw, 132); x.clip();
    x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineWidth = 1.5; jtF(x, 11); x.textAlign = tx < cx ? 'right' : 'left';
    const base = Math.floor(val / step) * step;
    for (let n = -8; n <= 8; n++) { const vv = base + n * step, yy = cy - (vv - val) * per; if (yy < 36 || yy > 184) continue; const big = Math.round(vv / step) % 2 === 0; x.beginPath(); if (tx < cx) { x.moveTo(tx + tw - 7, yy); x.lineTo(tx + tw, yy); } else { x.moveTo(tx, yy); x.lineTo(tx + 7, yy); } x.stroke(); if (big && vv >= 0) x.fillText(fmt(vv), tx < cx ? tx + tw - 10 : tx + 10, yy); }
    x.restore();
    // readout box
    x.fillStyle = '#000'; x.strokeStyle = '#fff'; x.lineWidth = 1.5; const bw = tw + 6, bx = tx < cx ? tx - 2 : tx - 4; x.fillRect(bx, cy - 11, bw, 22); x.strokeRect(bx, cy - 11, bw, 22);
    x.fillStyle = '#fff'; jtF(x, 15); x.textAlign = 'center'; x.fillText(lbl, bx + bw / 2, cy + 1);
  };
  tape(16, 44, v.kt, 1.9, 10, String(Math.round(v.kt)), n => String(n));
  tape(196, 46, v.ft, .19, 100, String(Math.round(v.ft / 10) * 10), n => String(n));
  // vertical speed
  x.fillStyle = '#3a4048'; x.fillRect(244, 60, 10, 100); x.strokeStyle = '#fff'; x.lineWidth = 2; const vk = cl(v.fpm / 2000, -1, 1); x.beginPath(); x.moveTo(256, cy); x.lineTo(246, cy - Math.sign(vk) * Math.sqrt(Math.abs(vk)) * 48); x.stroke();
  // selected / mode annunciations (flight mode annunciator)
  jtF(x, 10); x.textAlign = 'center'; x.fillStyle = '#3cff5a';
  const fma = u.lay === 'airliner' ? ['SPD', v.gear > .5 ? 'LOC' : 'HDG SEL', v.gear > .5 ? 'G/S' : 'ALT'] : [v.ab ? 'A/B' : 'MIL', v.hover > .5 ? 'HOVER' : 'NAV', u.ty.armed ? 'A-A' : 'FLT'];
  fma.forEach((t, i) => { x.fillText(t, 66 + i * 62, 12); }); x.strokeStyle = '#555c63'; x.lineWidth = 1; x.beginPath(); x.moveTo(97, 4); x.lineTo(97, 20); x.moveTo(159, 4); x.lineTo(159, 20); x.stroke();
  // mach, G, radio altitude
  x.fillStyle = '#fff'; jtF(x, 11); x.textAlign = 'left'; x.fillText((v.mach >= 1 ? 'M' + v.mach.toFixed(2) : '.' + Math.round(v.mach * 1000).toString().padStart(3, '0')), 16, 188);
  if (u.lay !== 'airliner') { x.fillText('G ' + v.g.toFixed(1), 16, 30); }
  x.textAlign = 'right'; x.fillStyle = v.ft < 1000 ? '#ffb21e' : '#3cff5a'; if (v.ft < 2500) x.fillText('RA ' + Math.round(v.ft), 244, 188);
  // heading arc
  x.save(); x.beginPath(); x.rect(0, 190, W, 66); x.clip();
  x.fillStyle = '#1a1e23'; x.beginPath(); x.arc(cx, 296, 98, 0, TAU); x.fill(); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineWidth = 1.5; jtF(x, 11); x.textAlign = 'center';
  for (let h = 0; h < 360; h += 5) { const a = (h - v.hdg) * DEG; if (Math.abs(Math.sin(a / 2)) > .55) continue; const l = h % 10 ? 5 : 9; x.beginPath(); x.moveTo(cx + Math.sin(a) * 98, 296 - Math.cos(a) * 98); x.lineTo(cx + Math.sin(a) * (98 - l), 296 - Math.cos(a) * (98 - l)); x.stroke(); if (h % 30 === 0) { x.save(); x.translate(cx + Math.sin(a) * 80, 296 - Math.cos(a) * 80); x.rotate(a); x.fillText(String(h / 10), 0, 0); x.restore(); } }
  x.restore();
  x.fillStyle = '#000'; x.strokeStyle = '#fff'; x.fillRect(cx - 18, 186, 36, 16); x.strokeRect(cx - 18, 186, 36, 16); x.fillStyle = '#fff'; jtF(x, 13); x.fillText(String(Math.round(v.hdg) % 360).padStart(3, '0'), cx, 195);
  x.fillStyle = '#ff5bd6'; jtF(x, 10); x.textAlign = 'right'; x.fillText(fo ? 'F/O' : (u.lay === 'airliner' ? 'CAPT' : ''), 250, 250);
  // warnings across the attitude window
  const wt = { ground: 'PULL UP', stall: 'STALL', sink: 'SINK RATE', gear: 'GEAR', missile: 'MISSILE' }[v.warn];
  if (wt && Math.floor(v.t * 3) % 2 === 0) { x.fillStyle = v.warn === 'sink' ? '#ffb21e' : '#ff3326'; jtF(x, 16); x.textAlign = 'center'; x.fillText(wt, cx, cy + 40); }
}
function jtCkDrawEng(u, x, v) {
  const W = 256, ty = u.ty, n2 = u.n2;
  x.fillStyle = '#05070a'; x.fillRect(0, 0, W, W);
  const C = '#e8ecef', G = '#3cff5a';
  jtF(x, 10); x.textAlign = 'center'; x.fillStyle = '#8fd0ff'; ['ENG', 'FUEL', 'HYD', 'SMS', 'FCS'].forEach((t, i) => x.fillText(t, 26 + i * 51, 9));
  const ne = Math.min(2, ty.neng), egt = 380 + n2 * 420 + (v.ab ? 110 : 0) + (1 - v.hp) * 60, noz = v.ab ? 70 + 25 * v.boost : cl(12 - v.thr * 10, 0, 100), ff = Math.round((900 + v.thr * v.thr * 7000 + (v.ab ? 24000 : 0)) / 10) * 10;
  for (let e = 0; e < ne; e++) {
    const ox = ne === 1 ? 128 : 74 + e * 108;
    const arc = (cy, val, max, lbl, red, txt) => {
      const a0 = PI * .75, a1 = PI * 2.1, k = cl(val / max, 0, 1);
      x.strokeStyle = '#59616b'; x.lineWidth = 3; x.beginPath(); x.arc(ox, cy, 30, a0, a1); x.stroke();
      x.strokeStyle = '#ff3326'; x.beginPath(); x.arc(ox, cy, 30, a0 + (a1 - a0) * red, a1); x.stroke();
      x.strokeStyle = C; x.lineWidth = 3; x.beginPath(); x.moveTo(ox, cy); x.lineTo(ox + Math.cos(a0 + (a1 - a0) * k) * 28, cy + Math.sin(a0 + (a1 - a0) * k) * 28); x.stroke();
      x.fillStyle = '#000'; x.strokeStyle = C; x.lineWidth = 1; x.fillRect(ox + 2, cy + 4, 40, 15); x.strokeRect(ox + 2, cy + 4, 40, 15); x.fillStyle = C; jtF(x, 12); x.textAlign = 'right'; x.fillText(txt, ox + 40, cy + 12);
      jtF(x, 9); x.textAlign = 'center'; x.fillStyle = '#9aa3ab'; x.fillText(lbl, ox - 14, cy + 22);
    };
    arc(52, n2 * 100, 110, ty.prop ? 'TQ %' : 'RPM %', .94, (n2 * 100).toFixed(0));
    arc(122, egt, 1000, ty.prop ? 'ITT' : 'EGT', .92, String(Math.round(egt)));
  }
  x.textAlign = 'left'; jtF(x, 11); x.fillStyle = C;
  x.fillText('FF ' + ff + ' PPH', 12, 168); x.fillText('NOZ ' + Math.round(noz) + '%', 12, 184); x.fillText('OIL 42 PSI', 140, 168); x.fillText('HYD 3000', 140, 184);
  // fuel and afterburner tank bars
  const bar = (by, k, lbl, col) => { x.fillStyle = '#9aa3ab'; x.fillText(lbl, 12, by + 5); x.fillStyle = '#20262c'; x.fillRect(64, by, 180, 10); x.fillStyle = col; x.fillRect(64, by, 180 * k, 10); };
  bar(196, v.fuel, 'FUEL', v.fuel < .15 ? '#ffb21e' : G); if (ty.jet && u.lay === 'fighter') bar(212, v.boost, 'A/B', '#ffb21e');
  // gear / stores line
  x.fillStyle = v.gear >= .98 ? G : v.gear > .02 ? '#ff3326' : '#9aa3ab'; x.fillText(v.gear >= .98 ? 'GEAR DN' : v.gear > .02 ? 'GEAR TRANSIT' : 'GEAR UP', 12, 234);
  x.textAlign = 'right';
  if (ty.armed) { x.fillStyle = C; x.fillText('MSL ' + v.darts + '/' + v.dartsMax + '  GUN ' + (v.heat > .85 ? 'HOT' : 'RDY'), 248, 234); }
  else if (ty.hover) { x.fillStyle = v.hover > .5 ? G : C; x.fillText('NOZ ' + Math.round(v.hover * 90) + '°', 248, 234); }
  if (ty.hover && ty.armed) { x.fillStyle = v.hover > .5 ? G : '#9aa3ab'; x.fillText('VTOL ' + Math.round(v.hover * 90) + '°', 248, 250); }
}
// moving map (heading up): terrain relief from groundY, runways, pads, rescue sites, other aircraft
function jtCkMapImg() {
  const W = typeof WORLD !== 'undefined' && WORLD ? WORLD : null; if (!W || typeof groundY !== 'function') return null;
  const key = W.id + '|' + W.seed + '|' + W.size; if (JTCK.mapKey === key && JTCK.map) return JTCK.map;
  const N = 128, size = W.size || 5000, cv = jtCkCanvas(N, N), x = cv.getContext('2d'), img = x.createImageData(N, N), h = new Float32Array(N * N), wl = W.water;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let y = 0; try { y = groundY((i + .5) / N * size - size / 2, (j + .5) / N * size - size / 2); } catch (e) { y = 0; } h[j * N + i] = isFinite(y) ? y : 0; }
  let hmax = 1; for (let i = 0; i < h.length; i++) hmax = Math.max(hmax, h[i]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, y = h[k], o = k * 4, water = wl !== null && wl !== undefined && y <= wl + 3;
    const dx = h[j * N + Math.min(N - 1, i + 1)] - h[j * N + Math.max(0, i - 1)], dz = h[Math.min(N - 1, j + 1) * N + i] - h[Math.max(0, j - 1) * N + i], sh = cl(1 - (dx + dz) / (size / N) * .35, .55, 1.35);
    let r, g, b;
    if (water) { r = 14; g = 52; b = 96; } else { const t = cl(y / Math.max(300, hmax), 0, 1); if (t < .35) { r = 62 + t * 120; g = 92 + t * 60; b = 52; } else if (t < .75) { r = 110 + (t - .35) * 120; g = 98 + (t - .35) * 40; b = 68 + (t - .35) * 60; } else { const q = (t - .75) * 4; r = 160 + q * 80; g = 150 + q * 90; b = 130 + q * 110; } r *= sh; g *= sh; b *= sh; }
    img.data[o] = cl(r, 0, 255); img.data[o + 1] = cl(g, 0, 255); img.data[o + 2] = cl(b, 0, 255); img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0); JTCK.map = cv; JTCK.mapKey = key; JTCK.mapSize = size;
  return cv;
}
function jtCkDrawMap(u, x, v, nd) {
  const W = 256, cx = 128, cy = nd ? 214 : 160, me = typeof PLAY !== 'undefined' && PLAY && PLAY.me ? PLAY.me : null, pos = me && me.pos ? me.pos : (typeof G !== 'undefined' && G.cam ? G.cam.position : { x: 0, z: 0 });
  const rng = nd ? 4630 : 3700, R = nd ? 180 : 120, k = R / rng, hd = v.hdg * DEG;
  x.fillStyle = '#020406'; x.fillRect(0, 0, W, W);
  x.save(); x.beginPath(); if (nd) x.arc(cx, cy, R, PI, TAU); else x.rect(0, 16, W, 224); x.clip(); x.fillStyle = '#0a1620'; x.fillRect(0, 0, W, W);
  const img = jtCkMapImg(), WD = typeof WORLD !== 'undefined' && WORLD ? WORLD : null;
  x.translate(cx, cy); x.rotate(-hd); x.scale(k, k); x.translate(-pos.x, -pos.z);
  if (img) { const sz = JTCK.mapSize; x.globalAlpha = .85; x.imageSmoothingEnabled = true; x.drawImage(img, -sz / 2, -sz / 2, sz, sz); x.globalAlpha = 1; }
  if (WD) {
    x.fillStyle = '#f2f2f2'; for (const r of WD.runways || []) { if (!r || !r.p) continue; x.save(); x.translate(r.p.x, r.p.z); x.rotate(-(r.yaw || 0)); x.fillRect(-(r.w || 45) * 1.5, -(r.len || 2000) / 2, (r.w || 45) * 3, r.len || 2000); x.restore(); }
    x.strokeStyle = '#3ce1ff'; x.lineWidth = 2 / k; for (const r of WD.rescues || []) { if (!r || !r.p) continue; x.beginPath(); x.moveTo(r.p.x, r.p.z - 9 / k); x.lineTo(r.p.x + 7 / k, r.p.z); x.lineTo(r.p.x, r.p.z + 9 / k); x.lineTo(r.p.x - 7 / k, r.p.z); x.closePath(); x.stroke(); }
    x.strokeStyle = '#ff5bd6'; for (const p of WD.pads || []) { if (!p || !p.p) continue; x.beginPath(); x.arc(p.p.x, p.p.z, 6 / k, 0, TAU); x.stroke(); }
  }
  if (typeof PLAY !== 'undefined' && PLAY && PLAY.crafts) for (const c of PLAY.crafts) {
    if (c === me || !c.alive || !c.pos) continue; const friend = me && me.team >= 0 && c.team === me.team;
    x.fillStyle = friend ? '#3ce1ff' : '#ff4b3a'; x.beginPath(); x.arc(c.pos.x, c.pos.z, 5 / k, 0, TAU); x.fill();
    if (me && me.lock && me.lock.tgt === c) { x.strokeStyle = '#ffd400'; x.lineWidth = 2 / k; x.strokeRect(c.pos.x - 9 / k, c.pos.z - 9 / k, 18 / k, 18 / k); }
  }
  x.restore();
  // range rings / compass
  x.strokeStyle = 'rgba(255,255,255,.55)'; x.fillStyle = '#fff'; x.lineWidth = 1.2; jtF(x, 10); x.textAlign = 'center';
  if (nd) {
    x.beginPath(); x.arc(cx, cy, R, PI * 1.1, PI * 1.9); x.stroke();
    for (let h = 0; h < 360; h += 5) { const a = (h - v.hdg) * DEG; if (Math.abs(a) > 1.3 && Math.abs(a - TAU) > 1.3 && Math.abs(a + TAU) > 1.3) continue; const l = h % 10 ? 5 : 10; x.beginPath(); x.moveTo(cx + Math.sin(a) * R, cy - Math.cos(a) * R); x.lineTo(cx + Math.sin(a) * (R - l), cy - Math.cos(a) * (R - l)); x.stroke(); if (h % 30 === 0) { x.save(); x.translate(cx + Math.sin(a) * (R - 18), cy - Math.cos(a) * (R - 18)); x.rotate(a); x.fillText(String(h / 10), 0, 0); x.restore(); } }
    x.setLineDash([4, 4]); x.beginPath(); x.arc(cx, cy, R / 2, PI * 1.15, PI * 1.85); x.stroke(); x.setLineDash([]); x.fillText((rng / 1852 / 2).toFixed(1), cx - R / 2 * .7 - 6, cy - R / 2 * .7);
    x.strokeStyle = '#ff5bd6'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx, cy - R); x.stroke();
    x.fillStyle = '#3cff5a'; x.textAlign = 'left'; x.fillText('GS ' + Math.round(v.kt), 6, 12); x.fillText('TAS ' + Math.round(v.kt * 1.02), 6, 26); x.fillStyle = '#ff5bd6'; x.textAlign = 'right'; x.fillText('MAP', 250, 12);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillRect(cx - 18, 2, 36, 18); x.fillStyle = '#000'; jtF(x, 13); x.fillText(String(Math.round(v.hdg) % 360).padStart(3, '0'), cx, 11);
  } else {
    for (const f of [1 / 3, 2 / 3, 1]) { x.beginPath(); x.arc(cx, cy, R * f, 0, TAU); x.stroke(); }
    x.fillStyle = '#8fd0ff'; ['TSD', 'RDR', 'MAP', 'DCLT', 'SWAP'].forEach((t, i) => x.fillText(t, 26 + i * 51, 9));
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText((rng / 1852).toFixed(1) + ' NM', 6, 30); x.textAlign = 'right'; x.fillText(String(Math.round(v.hdg) % 360).padStart(3, '0') + '°', 250, 30);
    x.textAlign = 'center'; x.fillText('N', cx + Math.sin(-hd) * (R + 10) * .0 + Math.sin(-hd) * 110, cy - Math.cos(-hd) * 110);
  }
  // own ship
  x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, cy - 9); x.lineTo(cx + 6, cy + 7); x.lineTo(cx, cy + 3); x.lineTo(cx - 6, cy + 7); x.closePath(); x.fill(); x.stroke();
}
function jtCkDrawEicas(u, x, v) {
  const W = 256, ty = u.ty, n1 = u.n2 * 100, ne = Math.max(2, ty.neng), C = '#e8ecef';
  x.fillStyle = '#05070a'; x.fillRect(0, 0, W, W);
  const dial = (ox, oy, r, val, max, red, txt) => {
    const a0 = PI, a1 = PI * 2.05, k = cl(val / max, 0, 1);
    x.fillStyle = '#4b5259'; x.beginPath(); x.moveTo(ox, oy); x.arc(ox, oy, r, a0, a0 + (a1 - a0) * k); x.closePath(); x.fill();
    x.strokeStyle = C; x.lineWidth = 2; x.beginPath(); x.arc(ox, oy, r, a0, a1); x.stroke(); x.strokeStyle = '#ff3326'; x.beginPath(); x.arc(ox, oy, r, a0 + (a1 - a0) * red, a1); x.stroke();
    x.strokeStyle = C; x.lineWidth = 2.5; x.beginPath(); x.moveTo(ox, oy); x.lineTo(ox + Math.cos(a0 + (a1 - a0) * k) * r, oy + Math.sin(a0 + (a1 - a0) * k) * r); x.stroke();
    x.fillStyle = '#000'; x.strokeStyle = C; x.lineWidth = 1; x.fillRect(ox - 2, oy - r * .55 - 8, r + 4, 15); x.strokeRect(ox - 2, oy - r * .55 - 8, r + 4, 15); x.fillStyle = C; jtF(x, 11); x.textAlign = 'right'; x.fillText(txt, ox + r, oy - r * .55);
  };
  const sp = ne > 2 ? 56 : 86, r = ne > 2 ? 22 : 30, x0 = 128 - sp * (ne - 1) / 2;
  for (let e = 0; e < ne; e++) { const ox = x0 + e * sp; dial(ox, 60, r, n1 * (1 + (e % 2 ? .004 : 0)), 110, .95, n1.toFixed(1)); const egt = 380 + u.n2 * 480; dial(ox, 128, r * .85, egt, 1000, .93, String(Math.round(egt))); }
  jtF(x, 10); x.fillStyle = '#3ce1ff'; x.textAlign = 'center'; x.fillText('N1', 128, 74); x.fillText('EGT', 128, 140);
  x.fillStyle = C; x.textAlign = 'left'; jtF(x, 11);
  const ff = (1.2 + u.n2 * u.n2 * 5.5).toFixed(1); x.fillText('FF ' + ff + ' x1000', 8, 162);
  x.fillText('FUEL ' + (v.fuel * 48.6).toFixed(1), 8, 178);
  // flaps / gear on the right
  x.fillStyle = C; x.fillText('FLAPS', 168, 162); x.strokeStyle = C; x.strokeRect(214, 154, 10, 34); x.fillStyle = '#3cff5a'; x.fillRect(215, 155, 8, 32 * v.flaps); x.fillStyle = C; x.fillText(String(Math.round(v.flaps * 30)), 230, 178);
  const gd = v.gear >= .98, tr = v.gear > .02 && v.gear < .98;
  for (let i = 0; i < 3; i++) { const bx = 8 + i * 42; x.strokeStyle = gd ? '#3cff5a' : tr ? '#ffb21e' : C; x.lineWidth = 1.5; x.strokeRect(bx, 190, 38, 16); x.fillStyle = x.strokeStyle; jtF(x, 10); x.textAlign = 'center'; x.fillText(gd ? 'DOWN' : tr ? '' : 'UP', bx + 19, 199); if (tr) { for (let j = 0; j < 5; j++) x.fillRect(bx + 3 + j * 7, 192, 3, 12); } }
  // alert messages
  const msg = []; if (v.warn === 'ground') msg.push(['PULL UP', '#ff3326']); if (v.warn === 'stall') msg.push(['STALL', '#ff3326']); if (v.warn === 'gear') msg.push(['CONFIG GEAR', '#ff3326']); if (v.warn === 'sink') msg.push(['SINK RATE', '#ffb21e']);
  if (v.hp < .45) msg.push(['ENG FAIL', '#ffb21e']); if (v.fuel < .12) msg.push(['FUEL QTY LOW', '#ffb21e']);
  jtF(x, 12); x.textAlign = 'left'; msg.slice(0, 3).forEach(([t, c], i) => { x.fillStyle = c; x.fillText(t, 140, 214 + i * 14); });
  x.fillStyle = '#9aa3ab'; jtF(x, 10); x.fillText('TAT +' + Math.round(14 - v.ft / 1000 * 2), 8, 230); x.fillText(v.gear > .5 ? 'TO/GA' : 'CRZ', 8, 244);
}
// head-up display text: speed / altitude boxes with small scales, mach, G, warnings, mode, stores
function jtCkDrawHud(u, x, v) {
  const W = 384, box = u.hudBox; x.clearRect(0, 0, W, W); if (!box) return;
  const [x0, y0, x1, y1, gz] = box, P = (bx, by) => [(gz * Math.tan(bx * DEG) - x0) / (x1 - x0) * W, (y1 - gz * Math.tan(by * DEG)) / (y1 - y0) * W];
  x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 2; x.textBaseline = 'middle';
  const blink = Math.floor(v.t * 3) % 2 === 0;
  if (u.lay === 'gauge') {
    const [a, b] = P(0, -6); jtF(x, 20); x.textAlign = 'center'; x.fillText(String(Math.round(v.kt)), a, b + 4);
    return;
  }
  const air = u.lay === 'airliner', big = air ? 26 : 21, ex = air ? 6.2 : 7.2, [sx, sy] = P(-ex, -1.2), [ax, ay] = P(ex, -1.2), bw = air ? 80 : 64, bh = air ? 34 : 28;
  const tick = (tx, ty, val, per, step, left) => { x.lineWidth = 2; for (let n = -4; n <= 4; n++) { const vv = Math.floor(val / step) * step + n * step, yy = ty - (vv - val) * per; if (Math.abs(yy - ty) < 22 || Math.abs(yy - ty) > 80) continue; x.beginPath(); x.moveTo(tx, yy); x.lineTo(tx + (left ? -12 : 12) * (Math.round(vv / step) % 2 ? .6 : 1), yy); x.stroke(); } };
  x.lineWidth = 2.5; x.strokeRect(sx - bw / 2, sy - bh / 2, bw, bh); x.strokeRect(ax - bw * .6, ay - bh / 2, bw * 1.2, bh);
  jtF(x, big); x.textAlign = 'center'; x.fillText(String(Math.round(v.kt)), sx, sy + 2); x.fillText(String(Math.round(v.ft / 10) * 10), ax, ay + 2);
  tick(sx + bw / 2 + 5, sy, v.kt, 2.4, 10, false); tick(ax - bw * .6 - 5, ay, v.ft, .24, 100, true);
  const fs = air ? 20 : 15, lh = fs + 4, lx0 = sx - bw / 2, rx0 = ax + bw * .6; jtF(x, fs); x.textAlign = 'left';
  x.fillText((v.mach >= .995 ? 'M ' + v.mach.toFixed(2) : 'M .' + Math.round(v.mach * 100).toString().padStart(2, '0')), lx0, sy + bh / 2 + lh);
  if (!air) { x.fillText('G ' + v.g.toFixed(1), lx0, sy + bh / 2 + lh * 2); x.fillText('α ' + v.aoa.toFixed(1), lx0, sy + bh / 2 + lh * 3); }
  x.textAlign = 'right'; const vsT = (v.fpm >= 0 ? '+' : '') + String(Math.round(v.fpm / 10) * 10);
  x.fillText('VS ' + vsT, rx0, ay + bh / 2 + lh); if (v.ft < 2500) x.fillText('R ' + Math.round(v.ft), rx0, ay + bh / 2 + lh * 2);
  // mode / stores / gear
  const [mx, my] = P(-ex - 1.5, -10.5); x.textAlign = 'left';
  const mode = v.hover > .5 ? 'VTOL' : u.ty.armed && u.lay === 'fighter' ? 'A-A' : u.lay === 'airliner' ? (v.gear > .5 ? 'LAND' : 'CRZ') : 'NAV';
  x.fillText(mode, mx, my); if (u.ty.armed && u.lay === 'fighter') x.fillText('MSL ' + v.darts + '  GUN', mx, my + lh);
  if (v.gear >= .98) { const [gx, gy] = P(ex + 1.5, -10.5); x.textAlign = 'right'; x.fillText('GEAR', gx, gy); }
  if (v.ab) { const [bx, by] = P(ex + 1.5, -10.5); x.textAlign = 'right'; x.fillText('A/B', bx, by + lh); }
  // warnings
  const wt = { ground: 'PULL UP', stall: 'STALL', sink: 'SINK RATE', gear: 'GEAR', missile: 'MISSILE', lock: 'LOCK', damage: 'ENGINE' }[v.warn];
  if (wt && (blink || v.warn === 'lock')) { const [wx, wy] = P(0, -9); jtF(x, air ? 30 : 24); x.textAlign = 'center'; x.fillText(wt, wx, wy); }
  if (v.warn === 'ground' && blink) { const [cx, cy] = P(0, -1.5), r = 40; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - r, cy - r); x.lineTo(cx + r, cy + r); x.moveTo(cx + r, cy - r); x.lineTo(cx - r, cy + r); x.stroke(); }
}
function updateCockpit(ck, s) {
  if (!ck || !ck.userData || !ck.userData.R) return;
  s = s || {};
  const u = ck.userData, R = u.R, t = jtN(s.t, performance.now() / 1000), dt = u.pt < 0 ? 0 : cl(t - u.pt, 0, .1), roll = jtN(s.roll, 0), pitch = jtN(s.pitch, 0), head = jtN(s.heading, 0);
  // engine spool lags the throttle
  const thr = cl(jtN(s.thr, 0), 0, 1), ab = !!(s.boosting || s.ab || s.boost === true);
  u.n2 = lp(u.n2, (u.ty.prop ? .55 : .62) + thr * .36 + (ab ? .04 : 0), 1 - Math.exp(-dt * (u.ty.prop ? 3 : 1.2)));
  // control positions follow the attitude rates (no raw input reaches the cockpit)
  if (dt > 0) {
    let dr = roll - u.pr; if (dr > PI) dr -= TAU; if (dr < -PI) dr += TAU; let dh = head - u.ph; if (dh > PI) dh -= TAU; if (dh < -PI) dh += TAU;
    const k = 1 - Math.exp(-dt * 10); u.sx = lp(u.sx, cl(-dr / dt * .12, -.3, .3), k); u.sy = lp(u.sy, cl((pitch - u.pp) / dt * .25, -.3, .3), k); u.trn = lp(u.trn, cl(-dh / dt / (3 * DEG), -1.5, 1.5), 1 - Math.exp(-dt * 3));
  }
  u.pr = roll; u.pp = pitch; u.ph = head; u.pt = t;
  if (u.stick) u.stick.rotation.set(-u.sy, 0, u.sx);
  if (u.yoke) { u.yoke.rotation.z = u.sx * 2.2; u.yoke.position.z = -.5 + u.sy * .12; u.yoke.position.y = -.395; }
  if (u.lever) { const k = thr * (ab ? 1.08 : 1); if (u.lay === 'fighter') { u.lever.position.set(-.71, -.49, -.44 - k * .1); u.lever.rotation.x = -.25 - k * .35; } else if (u.lay === 'airliner') { u.lever.rotation.x = -.6 * k + .2; } else u.lever.position.z = -.53 - k * .06; }
  const gearK = cl(jtN(s.gear, u.lay === 'gauge' ? 1 : 0), 0, 1);
  if (u.gear && u.gearP) { u.gearK = lp(u.gearK, gearK > .5 ? 1 : 0, 1 - Math.exp(-dt * 8)); u.gear.position.lerpVectors(u.gearP[0], u.gearP[1], u.gearK); }
  // night: backlighting up, displays a little dimmer, a faint flood light on the panel
  const nf = jtCkNight(); R.panel.emissiveIntensity = .06 + nf * .9; R.frame.emissive.setRGB(.012 * nf, .011 * nf, .01 * nf); const dim = 1 - nf * .18;
  const v = { pitch, roll };
  for (const m of R.pfd) { m.uniforms.uP.value = v.pitch; m.uniforms.uR.value = v.roll; m.uniforms.uDim.value = dim; }
  for (const k of ['mfdL', 'mfdR', 'nd', 'eicas', 'nd2']) if (R[k]) R[k].color.setScalar(dim);
  R.auxMat.color.setScalar(dim); R.needle.color.setScalar(1 - nf * .3); if (R.card) R.card.color.setScalar(1 - nf * .4);
  // head-up display (every frame)
  const h = R.hud.uniforms, spd = Math.max(0, jtN(s.spd, 0)), vs = jtN(s.vs, 0);
  let aoa = s.aoa; if (typeof aoa !== 'number' || !isFinite(aoa)) aoa = spd > 25 ? cl(pitch / DEG - Math.asin(cl(vs / spd, -1, 1)) / DEG, -6, 22) : 2;
  h.uP.value = pitch; h.uR.value = roll; h.uHd.value = ((-head / DEG) % 360 + 360) % 360; h.uFy.value = cl(-aoa, -14, 3); h.uFx.value = 0;
  h.uLock.value = cl(jtN(s.lock, 0), 0, 1); h.uT.value = t; h.uBri.value = 1 - nf * .35; h.uLad.value = 1;
  // classic needles
  if (u.nd) {
    const n = u.nd, kt = spd * 1.94384, ft = jtN(s.alt, 0) * 3.28084, sm = (key, val, rate) => (u.smooth[key] = lp(u.smooth[key] === undefined ? val : u.smooth[key], val, 1 - Math.exp(-dt * (rate || 6)))), O = u.gO || (u.gO = Object.fromEntries(jtCkGauges(u.ty).map(gg => [gg[0], gg[4]])));
    const ang = (o, val) => o.a0 + (o.a1 - o.a0) * cl((val - o.v0) / (o.v1 - o.v0), 0, 1);
    if (n.asi) n.asi.rotation.z = -ang(O.asi, sm('asi', kt));
    if (n.alt) { const f = sm('alt', ft, 4); n.alt.rotation.z = -(f % 1000) / 1000 * TAU; n.alt2.rotation.z = -(f % 10000) / 10000 * TAU; }
    if (n.vsi) n.vsi.rotation.z = -ang(O.vsi, sm('vsi', cl(vs * .19685, -2, 2), 3));
    if (n.rpm) n.rpm.rotation.z = -ang(O.rpm, u.ty.jet ? u.n2 * 100 : (6 + u.n2 * 22));
    if (n.g) n.g.rotation.z = -ang(O.g, sm('g', jtN(s.g, 1), 5));
    if (n.tc) n.tc.rotation.z = -cl(u.trn, -1.4, 1.4) * .35;
    if (n.hdg) n.hdg.rotation.z = (h.uHd.value) * DEG;
    if (n.oil) n.oil.rotation.z = -ang(O.oil, .55 + u.n2 * .15); if (n.oilp) n.oilp.rotation.z = -ang(O.oilp, .5 + u.n2 * .2);
    if (n.fuelL) n.fuelL.rotation.z = -ang(O.fuelL, cl(jtN(s.fuel, .7), 0, 1)); if (n.fuelR) n.fuelR.rotation.z = -ang(O.fuelR, cl(jtN(s.fuel, .7), 0, 1) * .97);
    if (n.mp) n.mp.rotation.z = -ang(O.mp, u.ty.jet ? (ab ? .9 : .2 - thr * .15) : 14 + u.n2 * 16);
  }
  if (u.prop) { u.prop.rotation.z += dt * (7 + u.n2 * 9); u.prop.material.opacity = .35 + u.n2 * .35; }
  // canvases, round-robin: one surface per frame, each at most 15 times a second
  const keys = u.keys || (u.keys = Object.keys(R.dyn).filter(k => k !== 'adi' && (k !== 'hud' || u.hudBox)));
  const lowQ = typeof G !== 'undefined' && G.q && G.q.detail === 0, per = (lowQ ? 1 / 8 : 1 / 15) / keys.length;
  if (t >= u.nextT || t < u.nextT - 1) { u.nextT = t + per; u.rr = (u.rr + 1) % keys.length; jtCkDraw(ck, keys[u.rr], s); }
}
if (typeof window !== 'undefined') window.SB_CK = { makeCockpit, updateCockpit, JTCK };
