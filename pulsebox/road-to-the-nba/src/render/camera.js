// Camera rig: broadcast, elevated full-court, player-follow and behind-the-player views, with smooth transitions.
import * as THREE from 'three';
import { COURT } from '../data/rulesets.js';

export const CAMERA_MODES = [
  { id: 'broadcast', label: 'Broadcast' },
  { id: 'elevated', label: 'Elevated full court' },
  { id: 'follow', label: 'Player follow' },
  { id: 'behind', label: 'Behind the player' },
];

export class CameraRig {
  constructor(camera) {
    this.camera = camera; this.mode = 'broadcast'; this.smooth = 4;
    this.pos = new THREE.Vector3(0, 8, 18); this.look = new THREE.Vector3(0, 1, 0); this.fov = 40;
    this.shake = 0; this.cine = null;
  }
  setMode(id) { this.mode = id; }
  cycle() { const i = CAMERA_MODES.findIndex(m => m.id === this.mode); this.mode = CAMERA_MODES[(i + 1) % CAMERA_MODES.length].id; return CAMERA_MODES.find(m => m.id === this.mode).label; }
  // a slow orbit for menus / pregame intros
  cinematic(on) { this.cine = on ? { t: 0, follow: on === 'follow' } : null; }
  update(dt, m, user, attackSide) {
    const b = m.ball.pos;
    const P = new THREE.Vector3(), T = new THREE.Vector3(); let fov = 40;
    if (this.cine) {
      this.cine.t += dt;
      if (this.cine.replay) {
        // instant replay: low, close and slowly swinging around the ball
        const a = 0.55 + this.cine.t * 0.35;
        P.set(b.x + Math.sin(a) * 5.2, 2.1, b.z + Math.abs(Math.cos(a)) * 5.2 + 0.8); T.set(b.x, Math.max(1.1, b.y * 0.75), b.z); fov = 42;
      } else if (this.cine.follow) {
        // attract mode: a slow, low TV-style drift that keeps the ball in frame
        const a = Math.PI / 2 + Math.sin(this.cine.t * 0.07) * 0.75;
        P.set(b.x * 0.75 + Math.cos(a) * 11, 3.6 + Math.sin(this.cine.t * 0.13) * 0.8, Math.sin(a) * 11.5); T.set(b.x * 0.9, 1.4, b.z * 0.5); fov = 42;
      } else {
        const a = this.cine.t * 0.12;
        P.set(Math.cos(a) * 17, 6 + Math.sin(this.cine.t * 0.2) * 1.5, Math.sin(a) * 13); T.set(0, 1.5, 0); fov = 45;
      }
    } else {
      const fx = user && Math.abs(user.x - b.x) < 10 ? b.x * 0.7 + user.x * 0.3 : b.x;
      switch (this.mode) {
        case 'broadcast': P.set(fx * 0.8, 6.8, COURT.halfW + 9.8); T.set(fx * 0.88, 0.9, b.z * 0.3); fov = 39; break;
        case 'elevated': P.set(fx * 0.45, 17, COURT.halfW + 12); T.set(fx * 0.55, 0, 0); fov = 46; break;
        case 'follow': {
          const ux = user ? user.x : b.x, uz = user ? user.z : b.z;
          P.set(ux - attackSide * 1.5, 5.2, uz + 9.5); T.set(ux + attackSide * 1.2, 1.1, uz * 0.7); fov = 48; break;
        }
        case 'behind': {
          const ux = user ? user.x : b.x, uz = user ? user.z : b.z;
          P.set(ux - attackSide * 7.5, 4.6, uz * 0.6); T.set(ux + attackSide * 4, 1.4, uz * 0.4); fov = 55; break;
        }
      }
    }
    const k = 1 - Math.exp(-dt * this.smooth);
    this.pos.lerp(P, k); this.look.lerp(T, k * 1.2);
    this.fov += (fov - this.fov) * k;
    this.camera.position.copy(this.pos);
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 2); const s = this.shake * 0.08; this.camera.position.x += (Math.random() - 0.5) * s; this.camera.position.y += (Math.random() - 0.5) * s; }
    this.camera.lookAt(this.look);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) { this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); }
  }
  snap() { this.camera.position.copy(this.pos); this.camera.lookAt(this.look); }
  // world-space directions for "up" and "right" on screen, flattened onto the floor (for camera-relative controls)
  basis() {
    const f = new THREE.Vector3(); this.camera.getWorldDirection(f); f.y = 0; if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
    return { fx: f.x, fz: f.z, rx: -f.z, rz: f.x };
  }
}
