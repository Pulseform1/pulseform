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
uniform vec3 uCol; uniform float uPitch, uRoll, uHead, uLock, uWarn, uT, uBoost; uniform sampler2D uTx;
varying vec2 vUv;
float ln(float d, float w) { return exp(-d * d / (w * w)); }
void main() {
  vec2 p = (vUv - .5) * vec2(.3, .22); float D = .88, a = 0.0;
  float cr = cos(uRoll), sr = -sin(uRoll); vec2 q = vec2(p.x * cr + p.y * sr, -p.x * sr + p.y * cr);
  float e = atan(q.y, D) + uPitch, st = .087266, k = floor(e / st + .5), dd = (e - k * st) * D, ax = abs(q.x);
  float inLad = step(abs(p.x), .1) * step(abs(p.y - .005), .075);
  if (abs(k) < .5) a += ln(dd, .0011) * step(.016, ax) * step(ax, .14);
  else { float dash = k < 0.0 ? step(.45, fract(ax * 110.0)) : 1.0;
    a += inLad * ln(dd, .0009) * step(.024, ax) * step(ax, .058) * dash;
    a += inLad * ln(ax - .058, .0009) * step(0.0, -sign(k) * dd) * step(abs(dd), .0055); }
  /* waterline gun cross and boresight */
  float bx = abs(p.x), by = p.y - .03;
  a += ln(by, .0007) * step(.004, bx) * step(bx, .016);
  a += ln(bx, .0007) * step(.004, abs(by)) * step(abs(by), .01);
  /* heading tape */
  float hy = p.y - .094, hd = (p.x * 1.6 + uHead) / .087266, hf = abs(fract(hd + .5) - .5);
  a += step(abs(hy), .004 + .003 * step(fract(hd * .5 + .25), .5)) * ln(hf * .087266 / 1.6, .0006) * step(abs(p.x), .085);
  a += ln(p.x, .0008) * step(abs(p.y - .084), .004);
  /* bank scale */
  float r = length(p - vec2(0.0, .03)), ang = atan(p.x, -(p.y - .03)), ta = abs(ang);
  float tick = step(abs(mod(ta + .087, .1745) - .087), .006) * step(ta, .53);
  a += ln(r - .072, .0007) * tick * 1.2 + ln(r - .068, .0006) * step(ta, .53) * .6;
  float pa = atan(-p.x * cr - (-(p.y - .03)) * sr, -(p.y - .03) * cr - p.x * sr);
  a += ln(r - .064, .0012) * step(abs(pa), .05);
  /* lock reticle */
  float lr = .07 - .05 * uLock; a += ln(length(p - vec2(0.0, .03)) - lr, .0009) * step(.02, uLock) * (uLock > .99 ? .7 + .3 * sin(uT * 20.0) : 1.0);
  /* boost cue */
  a += step(.05, uBoost) * ln(abs(p.y + .06) - abs(p.x) * .4, .001) * step(abs(p.x), .035) * (.5 + .5 * sin(uT * 12.0));
  a += texture2D(uTx, vUv).a;
  float wb = uWarn * (.5 + .5 * sign(sin(uT * 18.0)));
  vec3 col = mix(uCol, vec3(1.0, .3, .22), wb);
  float sym = clamp(a, 0.0, 1.0), edge = step(abs(p.x), .147) * step(abs(p.y), .107);
  vec3 glass = vec3(.55, .8, .72);
  gl_FragColor = vec4(mix(glass, mix(col, vec3(1.0), clamp(a - 1.2, 0.0, .4)), sym / (sym + .03)), (sym * .92 + .035) * edge);
}`;
// panel layout in canvas pixels (1024×256): the centre section and two side wings angled toward the pilot
const JT_CK = { W: 1024, H: 256, s: .0016, tilt: .08, wing: .45, hinge: 300, top: -.275,
  mfdL: [116, 16, 124], mfdR: [784, 16, 124], rdr: [450, 34, 124], ded: [404, 4, 216, 24], adi: [368, 84, 40], alt: [648, 70, 32], gm: [648, 134, 22] };
function jtCkPt(u, v, out) {
  const K = JT_CK, s = K.s, ct = Math.cos(K.tilt), st = Math.sin(K.tilt), uc = u - 512;
  const vy = -v * s * ct, vz = v * s * st, hx = (K.hinge - 512) * s;
  if (Math.abs(uc) <= 512 - K.hinge) return out.set(uc * s, K.top + vy, -.8 + vz);
  const sg = Math.sign(uc), du = (Math.abs(uc) - (512 - K.hinge)) * s, cb = Math.cos(K.wing), sb = Math.sin(K.wing);
  return out.set(sg * (-hx + du * cb), K.top + vy, -.8 + vz + du * sb);
}
function jtCkStatic(ck) {
  const u = ck.userData, K = JT_CK, cv = document.createElement('canvas'); cv.width = K.W; cv.height = K.H; const x = cv.getContext('2d');
  const base = new THREE.Color(u.def.c[0]), lum = base.r * .3 + base.g * .59 + base.b * .11, light = lum > .5;
  const sh = (k) => '#' + base.clone().multiplyScalar(k).getHexString();
  x.fillStyle = sh(1); x.fillRect(0, 0, K.W, K.H);
  for (let i = 0; i < 1400; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.035)'; x.fillRect(Math.random() * K.W, Math.random() * K.H, 2, 2); }
  // sub-panel seams and screws
  x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 2;
  const subs = [[6, 4, 288, 248], [304, 2, 416, 252], [730, 4, 288, 248], [324, 140, 90, 110], [610, 120, 100, 130]];
  for (const [a, b, w, h] of subs) { x.strokeRect(a, b, w, h); x.fillStyle = 'rgba(0,0,0,.5)'; for (const [px, py] of [[a + 6, b + 6], [a + w - 6, b + 6], [a + 6, b + h - 6], [a + w - 6, b + h - 6]]) { x.beginPath(); x.arc(px, py, 2.2, 0, TAU); x.fill(); } }
  const bez = (bx, by, w, h, r) => { x.fillStyle = '#16191d'; x.beginPath(); if (x.roundRect) x.roundRect(bx, by, w, h, r); else x.rect(bx, by, w, h); x.fill(); x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 1; x.stroke(); };
  const osb = (bx, by, w, n, vert) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n, px = vert ? bx : bx + t * w, py = vert ? by + t * w : by; x.fillStyle = '#2b2f35'; x.fillRect(px - 6, py - 4, 12, 8); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(px - 6, py - 4, 12, 1); } };
  for (const [mx, my, ms] of [K.mfdL, K.mfdR, K.rdr]) { bez(mx - 16, my - 12, ms + 32, ms + 24, 8); osb(mx, my - 6, ms, 5, false); osb(mx - 10, my, ms, 5, true); osb(mx + ms + 10, my, ms, 5, true); }
  const [dx, dy, dw, dh] = K.ded; bez(dx - 6, dy - 2, dw + 12, dh + 6, 4);
  // standby instruments
  for (const [cx, cy, r] of [K.adi, K.alt, K.gm]) { x.fillStyle = '#0b0c0e'; x.beginPath(); x.arc(cx, cy, r + 6, 0, TAU); x.fill(); x.strokeStyle = '#3a3f46'; x.lineWidth = 3; x.stroke(); }
  // knobs, toggles and placards on the wings
  const knob = (kx, ky, r) => { const g = x.createRadialGradient(kx - r * .3, ky - r * .3, 1, kx, ky, r); g.addColorStop(0, '#5d636b'); g.addColorStop(1, '#121417'); x.fillStyle = g; x.beginPath(); x.arc(kx, ky, r, 0, TAU); x.fill(); x.fillStyle = '#d8d8d8'; x.fillRect(kx - 1, ky - r + 2, 2, r * .6); };
  const tog = (tx, ty) => { x.fillStyle = '#0d0f12'; x.beginPath(); x.arc(tx, ty, 5, 0, TAU); x.fill(); x.fillStyle = '#c9ced4'; x.fillRect(tx - 1.5, ty - 11, 3, 10); };
  x.font = 'bold 8px Arial, sans-serif'; x.textAlign = 'center'; x.fillStyle = light ? '#22262b' : '#d9dde2';
  const lbl = (t, lx, ly) => x.fillText(t, lx, ly);
  for (let i = 0; i < 4; i++) { tog(30 + i * 18, 196); } lbl('ARM   SAFE   NAV   LTS', 57, 216);
  knob(42, 176 - 10, 9); knob(258, 200, 10); lbl('HUD', 258, 222); lbl('BRT', 42, 186 - 26);
  for (let i = 0; i < 5; i++) tog(764 + i * 18, 200); lbl('ECM   CHAFF   FLR   JMR   IFF', 800, 220);
  knob(980, 196, 10); lbl('VOL', 980, 218); knob(372, 196, 12); lbl('BARO', 372, 220); knob(660, 210, 10); lbl('CLK', 660, 230);
  // keypad under the data display
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) { const kx = 452 + c * 21 + (c > 2 ? 12 : 0), ky = 36 + r * 0; x.fillStyle = '#25292e'; x.fillRect(kx, ky - 1 + r * 0, 0, 0); }
  // master caution / warning and fire lights (lit dynamically)
  
  u.stat = cv;
}
function jtCkLight(x, lx, ly, w, h, col, on, txt) {
  x.fillStyle = on ? col : '#1a1d21'; x.fillRect(lx, ly, w, h); x.strokeStyle = on ? 'rgba(255,255,255,.7)' : '#3a4048'; x.lineWidth = 1; x.strokeRect(lx + .5, ly + .5, w - 1, h - 1);
  x.fillStyle = on ? '#141414' : '#59616b'; x.font = 'bold 10px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, lx + w / 2, ly + h / 2 + 1);
}
function jtCkCanvas(ck, s) {
  const u = ck.userData, x = u.ctx, K = JT_CK, C = u.colGlow, warn = s.warn || '', t = s.t !== undefined ? s.t : performance.now() / 1000, blink = Math.floor(t * 4) % 2 === 0;
  x.drawImage(u.stat, 0, 0); x.textBaseline = 'middle';
  const spd = Math.round((s.spd || 0) * 3.6), alt = Math.round(s.alt || 0), hdg = Math.round((((-(s.heading || 0)) / DEG) % 360 + 360) % 360), hp = s.hp !== undefined ? s.hp : 1, heat = s.heat || 0;
  const scr = (r) => { x.fillStyle = '#030605'; x.fillRect(r[0], r[1], r[2], r[2]); const g = x.createLinearGradient(r[0], r[1], r[0] + r[2], r[1] + r[2]); g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(r[0], r[1], r[2], r[2]); };
  const font = (px) => { x.font = 'bold ' + px + 'px "Consolas", "Courier New", monospace'; };
  // data entry display
  const [dx, dy, dw, dh] = K.ded; x.fillStyle = '#030605'; x.fillRect(dx, dy, dw, dh); font(13); x.fillStyle = C; x.textAlign = 'left';
  x.fillText('SPD ' + String(spd).padStart(4, ' ') + '  ALT ' + String(alt).padStart(5, '0') + '  ' + String(hdg).padStart(3, '0') + '°', dx + 6, dy + dh / 2 + 1);
  // left MFD: engine and stores
  const [lx, ly, ls] = K.mfdL; scr(K.mfdL); x.strokeStyle = C; x.fillStyle = C; x.lineWidth = 2; font(10); x.textAlign = 'center';
  const dial = (cx, cy, r, k, lbl, col) => { x.globalAlpha = .35; x.beginPath(); x.arc(cx, cy, r, PI * .75, PI * 2.25); x.stroke(); x.globalAlpha = 1; x.strokeStyle = col; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, r, PI * .75, PI * .75 + PI * 1.5 * cl(k, 0, 1)); x.stroke(); x.lineWidth = 2; x.strokeStyle = C; x.fillStyle = col; x.fillText(String(Math.round(k * 100)), cx, cy + 1); x.fillStyle = C; x.fillText(lbl, cx, cy + r + 8); };
  dial(lx + 32, ly + 32, 19, cl(s.thr || 0, 0, 1), 'RPM', C); dial(lx + 104, ly + 32, 19, cl(s.boost || 0, 0, 1), 'BST', '#ffd23f');
  const hbar = (by, k, col, lbl) => { x.fillStyle = C; x.textAlign = 'left'; x.fillText(lbl, lx + 6, by + 4); x.globalAlpha = .3; x.fillRect(lx + 40, by, 88, 8); x.globalAlpha = 1; x.fillStyle = col; x.fillRect(lx + 40, by, 88 * cl(k, 0, 1), 8); };
  hbar(ly + 74, heat, heat > .8 ? '#ff5a4a' : '#ff9a2e', 'HEAT'); hbar(ly + 90, hp, hp < .3 ? '#ff4b4b' : C, 'HULL'); hbar(ly + 106, cl(s.sh || 0, 0, 1), '#5fd2ff', 'SHLD');
  const dm = s.dartsMax || 0; x.fillStyle = C; for (let i = 0; i < dm; i++) { x.globalAlpha = i < (s.darts || 0) ? 1 : .2; x.fillRect(lx + 40 + i * (88 / Math.max(dm, 1)), ly + 122, 88 / Math.max(dm, 1) - 4, 6); } x.globalAlpha = 1;
  x.textAlign = 'left'; x.fillText('DRT', lx + 6, ly + 126);
  // radar
  const [rx, ry, rs] = K.rdr; scr(K.rdr); const cx = rx + rs / 2, cy = ry + rs / 2, R = rs / 2 - 6;
  x.save(); x.beginPath(); x.rect(rx, ry, rs, rs); x.clip(); x.strokeStyle = C; x.globalAlpha = .3; x.lineWidth = 1;
  for (const k of [.33, .66, 1]) { x.beginPath(); x.arc(cx, cy, R * k, 0, TAU); x.stroke(); }
  x.beginPath(); x.moveTo(cx, ry + 4); x.lineTo(cx, ry + rs - 4); x.moveTo(rx + 4, cy); x.lineTo(rx + rs - 4, cy); x.stroke();
  const sw = t * 2.4; x.fillStyle = C; x.globalAlpha = .16; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R, sw - .6, sw); x.closePath(); x.fill(); x.globalAlpha = 1;
  for (const c of (s.contacts || jtContacts(s))) { const px = cx + c.x * R, py = cy + c.y * R; x.fillStyle = c.col; x.beginPath(); if (c.col === '#5fb4ff') x.arc(px, py, 3.5, 0, TAU); else { x.moveTo(px, py - 4.5); x.lineTo(px + 4, py + 3); x.lineTo(px - 4, py + 3); x.closePath(); } x.fill(); if (c.lock) { x.strokeStyle = '#ff4b4b'; x.lineWidth = 1.5; x.strokeRect(px - 7, py - 7, 14, 14); } }
  x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(cx, cy - 5); x.lineTo(cx + 4, cy + 5); x.lineTo(cx - 4, cy + 5); x.fill();
  x.restore(); font(10); x.fillStyle = C; x.textAlign = 'left'; x.fillText('RWS', rx + 5, ry + 9); x.textAlign = 'right'; x.fillText('2.5', rx + rs - 5, ry + 9);
  // right MFD: heading situation
  const [hx, hy, hs] = K.mfdR; scr(K.mfdR); const hcx = hx + hs / 2, hcy = hy + hs / 2 + 6, hr = hs / 2 - 16;
  x.save(); x.translate(hcx, hcy); x.rotate((s.heading || 0)); x.strokeStyle = C; x.fillStyle = C; x.lineWidth = 1.5; font(10); x.textAlign = 'center';
  for (let i = 0; i < 36; i++) { const a = i * 10 * DEG, l = i % 3 === 0 ? 7 : 4; x.beginPath(); x.moveTo(Math.sin(a) * hr, -Math.cos(a) * hr); x.lineTo(Math.sin(a) * (hr - l), -Math.cos(a) * (hr - l)); x.stroke(); if (i % 9 === 0) { x.save(); x.translate(Math.sin(a) * (hr - 15), -Math.cos(a) * (hr - 15)); x.rotate(a); x.fillText('NESW'[i / 9], 0, 0); x.restore(); } }
  x.restore(); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(hcx, hcy - 8); x.lineTo(hcx + 6, hcy + 6); x.lineTo(hcx, hcy + 3); x.lineTo(hcx - 6, hcy + 6); x.fill();
  x.fillStyle = C; x.strokeStyle = C; x.strokeRect(hcx - 18, hy + 3, 36, 14); font(11); x.textAlign = 'center'; x.fillText(String(hdg).padStart(3, '0'), hcx, hy + 11);
  // standby altimeter and g / clock dials
  const needle = (ncx, ncy, r, a, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(ncx, ncy); x.lineTo(ncx + Math.sin(a) * r, ncy - Math.cos(a) * r); x.stroke(); };
  for (const [ncx, ncy, r] of [K.alt, K.gm]) { x.fillStyle = '#0b0c0e'; x.beginPath(); x.arc(ncx, ncy, r, 0, TAU); x.fill(); x.strokeStyle = '#e6e6e6'; x.lineWidth = 1; for (let i = 0; i < 10; i++) { const a = i * TAU / 10; x.beginPath(); x.moveTo(ncx + Math.sin(a) * r * .8, ncy - Math.cos(a) * r * .8); x.lineTo(ncx + Math.sin(a) * r * .95, ncy - Math.cos(a) * r * .95); x.stroke(); } }
  needle(K.alt[0], K.alt[1], K.alt[2] * .8, (alt % 1000) / 1000 * TAU, 2, '#f0f0f0'); needle(K.alt[0], K.alt[1], K.alt[2] * .5, (alt % 10000) / 10000 * TAU, 3, '#f0f0f0');
  font(8); x.fillStyle = '#e6e6e6'; x.textAlign = 'center'; x.fillText('ALT', K.alt[0], K.alt[1] + 14);
  needle(K.gm[0], K.gm[1], K.gm[2] * .8, (t % 60) / 60 * TAU, 1.5, '#ffb347'); needle(K.gm[0], K.gm[1], K.gm[2] * .55, (t / 60 % 60) / 60 * TAU, 2, '#f0f0f0');
  // caution lights: left and right wing columns
  const lit = (k) => warn === k || (k === 'heat' && heat > .85) || (k === 'damage' && hp < .25);
  const cols = [['LOCK', 'lock', '#ffb02e', 34, 46], ['MSL', 'missile', '#ff3b3b', 34, 70], ['PULL UP', 'ground', '#ff3b3b', 34, 94], ['DMG', 'damage', '#ff7a2e', 932, 46], ['STALL', 'stall', '#ffd23f', 932, 70], ['HEAT', 'heat', '#ff9a2e', 932, 94]];
  let any = false; for (const [lbl, k, col, lx2, ly2] of cols) { const on = lit(k); any = any || on; jtCkLight(x, lx2, ly2, 58, 20, col, on && blink, lbl); }
  jtCkLight(x, 34, 18, 58, 20, '#ffb02e', any && blink, 'CAUTION'); jtCkLight(x, 932, 18, 58, 20, '#ff3b3b', (warn === 'missile' || warn === 'ground' || hp < .15) && blink, 'WARN');
  u.tex.needsUpdate = true;
  // HUD text layer: speed and altitude boxes, heading, stores and boost readouts
  const h = u.hctx; h.clearRect(0, 0, 256, 192); h.fillStyle = '#fff'; h.strokeStyle = '#fff'; h.lineWidth = 1.5; h.textBaseline = 'middle'; h.font = 'bold 13px "Consolas", "Courier New", monospace';
  h.textAlign = 'right'; h.strokeRect(14, 80, 46, 18); h.fillText(String(spd), 56, 90); h.textAlign = 'left'; h.strokeRect(196, 80, 50, 18); h.fillText(String(alt), 200, 90);
  h.globalAlpha = .7; for (let i = -4; i <= 4; i++) { const yy = 89 + i * 11 - ((spd / 10) % 1) * 11; if (Math.abs(yy - 89) > 12 && yy > 34 && yy < 150) h.fillRect(62, yy, 6, 1.5); const ya = 89 + i * 11 - ((alt / 50) % 1) * 11; if (Math.abs(ya - 89) > 12 && ya > 34 && ya < 150) h.fillRect(188, ya, 6, 1.5); } h.globalAlpha = 1;
  h.font = 'bold 11px "Consolas", "Courier New", monospace'; h.textAlign = 'center'; h.strokeRect(112, 2, 32, 14); h.fillText(String(hdg).padStart(3, '0'), 128, 10);
  h.textAlign = 'left'; h.fillText('M ' + ((s.spd || 0) / 340).toFixed(2), 14, 112); h.fillText('DRT ' + (s.darts || 0) + '/' + dm, 14, 160);
  if ((s.lock || 0) > .99 && blink) h.fillText('LOCK', 14, 174);
  h.textAlign = 'right'; h.fillText('BST ' + Math.round(cl(s.boost || 0, 0, 1) * 100), 246, 160);
  const wt = { missile: 'MISSILE', ground: 'PULL UP', stall: 'STALL', lock: 'LOCKED' }[warn]; if (wt && blink) { h.textAlign = 'center'; h.font = 'bold 14px "Consolas", "Courier New", monospace'; h.fillText(wt, 128, 140); }
  u.htex.needsUpdate = true;
}
// radar contacts from the match, relative to the player (x right, y down = behind), range 2.5 km
function jtContacts(s) {
  const out = []; if (typeof PLAY === 'undefined' || !PLAY || !PLAY.me || !PLAY.crafts) return out;
  const me = PLAY.me, h = s.heading || 0, ch = Math.cos(h), shh = Math.sin(h), RNG = 2500;
  for (const c of PLAY.crafts) {
    if (c === me || !c.alive || !c.pos) continue;
    const dx = c.pos.x - me.pos.x, dz = c.pos.z - me.pos.z, f = -dx * shh - dz * ch, rgt = dx * ch - dz * shh, d = Math.hypot(f, rgt);
    const k = d > RNG ? RNG / d : 1;
    out.push({ x: rgt / RNG * k, y: -f / RNG * k, col: me.team >= 0 && c.team === me.team ? '#5fb4ff' : '#ff4b4b', lock: me.lock && me.lock.tgt === c, big: d < RNG * .2 });
  }
  return out;
}
// a rectangular beam along a polyline (w across, h along the given up hint)
function jtCkBeam(pts, w, h, c, up) {
  const rings = [], U = new THREE.Vector3(...(up || [0, 0, 1])), T = new THREE.Vector3(), Sd = new THREE.Vector3(), N = new THREE.Vector3();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    Sd.crossVectors(T, U).normalize(); N.crossVectors(Sd, T).normalize(); const p = pts[i];
    rings.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i1, j1]) => [p[0] + Sd.x * w * i1 / 2 + N.x * h * j1 / 2, p[1] + Sd.y * w * i1 / 2 + N.y * h * j1 / 2, p[2] + Sd.z * w * i1 / 2 + N.z * h * j1 / 2]));
  }
  return jtTube(rings, 'trim', c, { capA: true, capB: true });
}
function makeCockpit(cockpitId) {
  const def = COSBY.cockpit[cockpitId] || COCKPITS[0], grp = new THREE.Group(); grp.name = 'cockpit';
  const glowC = def.id === 'c0' ? '#5dff8f' : def.c[1], K = JT_CK, V = new THREE.Vector3();
  const body = jtArr(jtC(def.c[0])), coam = jtArr(jtC('#08090a')), frame = jtArr(jtC(new THREE.Color(def.c[0]).multiplyScalar(.7).getStyle())), black = jtArr(jtC('#0a0b0d')), metal = jtArr(jtC('#6f767e'));
  const parts = [], box = (w, h, d, x, y, z, rx, ry, rz, c) => parts.push(jtFromGeo(new THREE.BoxGeometry(w, h, d), jtMtx(x, y, z, rx || 0, ry || 0, rz || 0), 'trim', c || body));
  // glare shield: a padded hood that follows the bent panel's top edge
  const xs = [-.79, -.66, -.52, -.4, -.3, -.15, 0, .15, .3, .4, .52, .66, .79], hz = (K.hinge - 512) * K.s;
  const topZ = (xx) => { const ax = Math.abs(xx); return ax <= -hz ? -.8 : -.8 + (ax + hz) * Math.tan(K.wing); };
  const gs = xs.map(xx => { const zf = topZ(xx) + .035, yt = K.top + .018 - .012 * (xx * xx); return [[xx, yt - .045, zf], [xx, yt - .012, zf + .006], [xx, yt, zf - .02], [xx, yt + .004, zf - .2], [xx, yt - .06, zf - .26]]; });
  parts.push(jtTube(gs.map(r => r), 'trim', coam, { open: true }));
  // canopy windscreen arch and sills
  const arch = []; for (let i = 0; i <= 12; i++) { const th = (i / 12 * 2 - 1) * 1.25, k = Math.cos(th); arch.push([.8 * Math.sin(th) / Math.sin(1.25), -.3 + .86 * (k - Math.cos(1.25)) / (1 - Math.cos(1.25)), -.66 + .13 * (k - Math.cos(1.25)) / (1 - Math.cos(1.25))]); }
  parts.push(jtCkBeam(arch, .032, .045, frame, [0, 0, 1]));
  for (const sg of [-1, 1]) { parts.push(jtCkBeam([[sg * .8, -.31, -.68], [sg * .81, -.32, -.3], [sg * .8, -.33, .3]], .07, .05, frame, [0, 1, 0])); box(.24, .04, .9, sg * .66, -.6, -.2, 0, 0, sg * .08, body); }
  // HUD: base on the glare shield, combiner struts and top bar
  box(.28, .02, .12, 0, K.top + .028, -.94, 0, 0, 0, black); box(.022, .012, .022, 0, -.048, -.875, 0, 0, 0, black);
  for (const sg of [-1, 1]) parts.push(jtCkBeam([[sg * .156, K.top + .03, -.9], [sg * .156, -.05, -.875]], .01, .012, black, [0, 0, 1]));
  parts.push(jtCkBeam([[-.156, -.05, -.875], [.156, -.05, -.875]], .012, .008, black, [0, 1, 0]));
  // standby attitude bezel and aircraft symbol
  const ct = Math.cos(K.tilt), st = Math.sin(K.tilt), nrm = new THREE.Vector3(0, st, ct), ballP = jtCkPt(K.adi[0], K.adi[1], new THREE.Vector3()).addScaledVector(nrm, .012);
  parts.push(jtFromGeo(new THREE.TorusGeometry(.064, .009, 6, 24), jtMtx(ballP.x, ballP.y, ballP.z, -K.tilt, 0, 0), 'trim', black));
  const sp = ballP.clone().addScaledVector(nrm, .06); box(.06, .005, .005, sp.x, sp.y, sp.z, -K.tilt, 0, 0, jtArr(jtC('#ffb020'))); box(.006, .012, .005, sp.x, sp.y + .004, sp.z, -K.tilt, 0, 0, jtArr(jtC('#ffb020')));
  // throttle quadrant slot (left) and stick boot (right)
  box(.05, .02, .2, -.71, -.49, -.5, 0, 0, 0, black); box(.08, .02, .08, .7, -.5, -.5, 0, 0, 0, black);
  const stat = new THREE.Mesh(jtMerge(parts, { colors: p => p.c }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: .1, side: THREE.DoubleSide, emissive: new THREE.Color('#0a0c0e') }));
  grp.add(stat);
  // the bent instrument panel: centre plus two wings, one texture
  const pu = [0, K.hinge, 1024 - K.hinge, 1024], pv = [0, K.H], pos = [], uv = [];
  for (let i = 0; i < 3; i++) { const q = [[pu[i], 0], [pu[i + 1], 0], [pu[i + 1], K.H], [pu[i], K.H]]; for (const j of [0, 3, 1, 1, 3, 2]) { const [qu, qv] = q[j]; jtCkPt(qu, qv, V); pos.push(V.x, V.y, V.z); uv.push(qu / K.W, 1 - qv / K.H); } }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); pg.computeVertexNormals();
  const cv = document.createElement('canvas'); cv.width = K.W; cv.height = K.H; const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
  grp.add(new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: tex, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: .55, roughness: .75, metalness: 0, side: THREE.DoubleSide })));
  void pv;
  // standby attitude ball
  const bc = document.createElement('canvas'); bc.width = 256; bc.height = 128; const bx = bc.getContext('2d');
  bx.fillStyle = '#3a8ad6'; bx.fillRect(0, 0, 256, 64); bx.fillStyle = '#5b3a1f'; bx.fillRect(0, 64, 256, 64); bx.fillStyle = '#fff'; bx.fillRect(0, 62, 256, 4);
  bx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 1; i < 6; i++) { const dy = i * 64 / 9; bx.fillRect(0, 64 - dy, 256, 1); bx.fillRect(0, 64 + dy, 256, 1); }
  for (let i = 0; i < 12; i++) bx.fillRect(i * 256 / 12, 0, 1, 128);
  const bt = new THREE.CanvasTexture(bc); bt.encoding = THREE.sRGBEncoding;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.056, 24, 16), new THREE.MeshBasicMaterial({ map: bt, toneMapped: false })); ball.position.copy(ballP); ball.rotation.order = 'ZXY'; grp.add(ball);
  // throttle grip and side-stick (pivot at their bases)
  const gp = [], gm = (geo, m, c) => gp.push(jtFromGeo(geo, m, 'trim', c));
  gm(new THREE.BoxGeometry(.016, .07, .016), jtMtx(0, .035, 0), metal); gm(new THREE.BoxGeometry(.05, .045, .075), jtMtx(-.005, .085, -.01, .2, 0, 0), black); gm(new THREE.CylinderGeometry(.006, .006, .01, 8), jtMtx(.01, .11, -.03, 1.2, 0, 0), jtArr(jtC('#b52a1d')));
  const lever = new THREE.Mesh(jtMerge(gp, { colors: p => p.c }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .3 })); grp.add(lever);
  gp.length = 0;
  gm(new THREE.CylinderGeometry(.02, .028, .03, 10), jtMtx(0, .012, 0), black); gm(new THREE.CylinderGeometry(.018, .02, .1, 10), jtMtx(0, .075, 0, -.25, 0, 0), black);
  gm(new THREE.SphereGeometry(.022, 10, 6), jtMtx(0, .125, -.012), black); gm(new THREE.BoxGeometry(.012, .006, .012), jtMtx(0, .145, -.012), jtArr(jtC('#b52a1d'))); gm(new THREE.BoxGeometry(.006, .03, .01), jtMtx(0, .085, -.032, -.25, 0, 0), metal);
  const stick = new THREE.Mesh(jtMerge(gp, { colors: p => p.c }), lever.material); stick.position.set(.7, -.5, -.5); grp.add(stick);
  // HUD combiner: shader symbology + a small text canvas
  const hc = document.createElement('canvas'); hc.width = 256; hc.height = 192; const htex = new THREE.CanvasTexture(hc);
  const hud = new THREE.Mesh(new THREE.PlaneGeometry(.3, .22), new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(glowC) }, uPitch: { value: 0 }, uRoll: { value: 0 }, uHead: { value: 0 }, uLock: { value: 0 }, uWarn: { value: 0 }, uT: { value: 0 }, uBoost: { value: 0 }, uTx: { value: htex } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: JT_HUD_FS,
    transparent: true, depthWrite: false, toneMapped: false }));
  hud.position.set(0, -.155, -.88); hud.rotation.x = .12; hud.renderOrder = 9; grp.add(hud);
  grp.traverse(o => { o.frustumCulled = false; });
  Object.assign(grp.userData, { def, ctx: cv.getContext('2d'), tex, hctx: hc.getContext('2d'), htex, ball, lever, stick, hud, colGlow: glowC, nextT: 0, pr: 0, pp: 0, pt: -1, sx: 0, sy: 0 });
  jtCkStatic(grp); jtCkCanvas(grp, { t: 0 });
  return grp;
}
function updateCockpit(ck, s) {
  if (!ck || !s) return;
  const u = ck.userData, t = s.t !== undefined ? s.t : performance.now() / 1000;
  u.ball.rotation.set((s.pitch || 0) - .55, -(s.heading || 0), -(s.roll || 0));
  const thr = cl(s.thr || 0, 0, 1); u.lever.position.set(-.71, -.49, -.44 - thr * .1); u.lever.rotation.x = -.25 - thr * .35;
  // the stick follows the attitude rates (no raw input reaches the cockpit)
  const dt = u.pt < 0 ? 0 : cl(t - u.pt, 0, .1), roll = s.roll || 0, pitch = s.pitch || 0;
  if (dt > 0) { let dr = roll - u.pr; if (dr > PI) dr -= TAU; if (dr < -PI) dr += TAU; const k = 1 - Math.exp(-dt * 10); u.sx = lp(u.sx, cl(-dr / dt * .12, -.3, .3), k); u.sy = lp(u.sy, cl((pitch - u.pp) / dt * .25, -.3, .3), k); }
  u.pr = roll; u.pp = pitch; u.pt = t; u.stick.rotation.set(-u.sy, 0, u.sx);
  const h = u.hud.material.uniforms; h.uPitch.value = pitch; h.uRoll.value = roll; h.uHead.value = s.heading || 0; h.uLock.value = cl(s.lock || 0, 0, 1); h.uT.value = t;
  h.uWarn.value = s.warn === 'missile' || s.warn === 'ground' ? 1 : 0; h.uBoost.value = s.boosting ? 1 : 0;
  if (t >= u.nextT || t < u.nextT - 1) { u.nextT = t + 1 / 15; jtCkCanvas(ck, s); }
}
