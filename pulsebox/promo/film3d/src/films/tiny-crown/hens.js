// TINY CROWN's low-poly hens (film-local, original): a faceted body (a squashed icosahedron), a tail fan, a small
// head with a wedge beak, a red comb and wattle, wing blocks that flap, thin orange legs. The eyes are a tiny 16 px
// texture (NearestFilter) on each side of the head, so a hen can look happy, hungry (sad brows) or surprised.
//   const h = makeHen({ body: "#fff6e8" }); h.pose({ pos, face, t, peck, flap, hop, sit, expr: "happy"|"sad"|"wow" })
import * as THREE from "three";

const lam = (color, x = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };

function eyeTex() {
  const c = document.createElement("canvas"); c.width = c.height = 16; const g = c.getContext("2d");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const draw = (expr) => { g.clearRect(0, 0, 16, 16); g.fillStyle = "#ffffff"; g.fillRect(4, 4, 8, 8); g.fillRect(5, 3, 6, 10); g.fillRect(3, 5, 10, 6);
    g.fillStyle = "#1d1b1f"; if (expr === "happy") { g.clearRect(3, 3, 10, 10); g.fillRect(4, 8, 2, 2); g.fillRect(6, 6, 4, 2); g.fillRect(10, 8, 2, 2); }
    else { const s = expr === "wow" ? 3 : 4; g.fillRect(8 - s / 2, 7 - s / 2 + 1, s, s); }
    if (expr === "sad") { g.fillRect(3, 2, 3, 2); g.fillRect(6, 1, 3, 2); g.fillRect(9, 0, 3, 2); }
    t.needsUpdate = true; };
  return { t, draw };
}

export function makeHen(spec = {}) {
  const S = { body: "#fff6e8", wing: "#f0dcc0", ...spec };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.userData.folk = true;
  const bM = lam(S.body), wM = lam(S.wing), red = lam("#ef3a3a"), ora = lam("#ffa21f");
  const b = mesh(new THREE.IcosahedronGeometry(0.42, 0), bM, 0, 0.62, 0); b.scale.set(0.95, 0.82, 1.15); body.add(b);
  const tail = mesh(new THREE.ConeGeometry(0.22, 0.42, 4), wM, 0, 0.86, -0.42); tail.rotation.x = -0.9; body.add(tail);
  const wings = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * 0.36, 0.72, 0); body.add(p);
    const w = mesh(new THREE.IcosahedronGeometry(0.24, 0), wM, sd * 0.04, -0.06, -0.04); w.scale.set(0.35, 0.8, 1.25); p.add(w); return p; });
  const head = new THREE.Group(); head.position.set(0, 0.98, 0.3); body.add(head);
  head.add(mesh(new THREE.IcosahedronGeometry(0.2, 0), bM, 0, 0, 0));
  const beak = mesh(new THREE.ConeGeometry(0.07, 0.16, 4), ora, 0, -0.02, 0.22); beak.rotation.x = Math.PI / 2; head.add(beak);
  for (let i = 0; i < 3; i++) { const c = mesh(new THREE.TetrahedronGeometry(0.07, 0), red, 0, 0.2 + (i === 1 ? 0.03 : 0), 0.08 - i * 0.08); head.add(c); }
  const wat = mesh(new THREE.TetrahedronGeometry(0.06, 0), red, 0, -0.14, 0.16); head.add(wat);
  const E = eyeTex(), eM = new THREE.MeshBasicMaterial({ map: E.t, alphaTest: 0.5, side: THREE.DoubleSide });
  for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), eM); e.position.set(sd * 0.125, 0.05, 0.13); e.rotation.y = sd * 0.75; head.add(e); }
  const legs = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * 0.14, 0.34, 0.02); body.add(p);
    p.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 4), ora, 0, -0.17, 0)); const f = mesh(new THREE.ConeGeometry(0.08, 0.16, 3), ora, 0, -0.33, 0.06); f.rotation.x = Math.PI / 2; f.scale.y = 1; f.scale.z = 0.3; p.add(f); return p; });
  let ek = ""; E.draw("plain");
  function pose(o = {}) {
    const t = o.t || 0; if (o.pos) root.position.copy(o.pos); root.rotation.set(0, o.face || 0, 0); root.scale.setScalar(o.scale || 1);
    const pk = o.peck || 0, fl = o.flap || 0, sit = o.sit || 0;
    body.position.set(0, (o.hop || 0) - sit * 0.3, 0); body.rotation.set(pk * 0.5, 0, o.roll || 0);
    head.rotation.set(pk * 0.6 + (o.nod || 0), o.turn || 0, o.tilt || 0);
    wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * fl * (0.6 + 0.5 * Math.sin(t * 30))));
    legs.forEach((l, i) => { l.visible = sit < 0.5; l.rotation.x = o.walk ? Math.sin(t * 14 + i * Math.PI) * 0.6 : 0; });
    const e = o.expr || "plain"; if (e !== ek) { ek = e; E.draw(e); }
    root.visible = o.visible ?? true; root.updateMatrixWorld(true); return root;
  }
  const headTop = () => { root.updateMatrixWorld(true); return head.localToWorld(new THREE.Vector3(0, 0.3, 0)); };
  return { group: root, pose, headTop, head };
}
