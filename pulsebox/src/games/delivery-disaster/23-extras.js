// Round 2 extras: photo mode (free camera, hidden HUD, save a PNG) and rain showers with puddle shine.
const PHOTO = { on: false, pos: V3(), yaw: 0, pitch: 0 };
function photoMode(on) {
  if (on === PHOTO.on || !G.playing) return;
  PHOTO.on = on;
  if (on) { PHOTO.pos.copy(G.camera.position); PHOTO.yaw = CAM.yaw; PHOTO.pitch = CAM.pitch; G.paused = true; closeScreenSilently(); IN.reset(); }
  else { G.paused = false; UI.screen = null; }
  $('#hud').hidden = on; $('#touch').hidden = on || !IS_TOUCH;
  let bar = $('#photoBar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'photoBar'; bar.innerHTML = '<span>Photo mode · WASD / joystick move · mouse or drag to look · Q/E down/up</span><button class="btn sm teal" id="phSave">📸 Save photo</button><button class="btn sm ghost" id="phExit">Exit</button>'; document.body.appendChild(bar); $('#phSave').onclick = photoSave; $('#phExit').onclick = () => photoMode(false); }
  bar.hidden = !on;
  if (on && IS_TOUCH) { $('#touch').hidden = false; $('#tBtns').hidden = true; } else $('#tBtns').hidden = false;
}
function photoUpdate(dt) {
  inputFrame();
  const l = IN.consumeLook(); PHOTO.yaw -= l.x * .003; PHOTO.pitch = clamp(PHOTO.pitch + l.y * .003, -1.4, 1.4);
  const f = V3(Math.sin(PHOTO.yaw) * Math.cos(PHOTO.pitch), -Math.sin(PHOTO.pitch), Math.cos(PHOTO.yaw) * Math.cos(PHOTO.pitch)), rgt = V3(-Math.cos(PHOTO.yaw), 0, Math.sin(PHOTO.yaw)), sp = 12 * dt;
  PHOTO.pos.addScaledVector(f, IN.move.y * sp).addScaledVector(rgt, IN.move.x * sp);
  if (IN.down('KeyE')) PHOTO.pos.y += sp; if (IN.down('KeyQ')) PHOTO.pos.y -= sp;
  PHOTO.pos.y = Math.max(PHOTO.pos.y, terrainH(PHOTO.pos.x, PHOTO.pos.z) + .4);
  G.camera.position.copy(PHOTO.pos); G.camera.lookAt(tmpV.copy(PHOTO.pos).add(f));
  if (IN.pressed('Escape') || IN.pressed('KeyP')) photoMode(false);
}
function photoSave() {
  G.renderer.render(G.scene, G.camera);
  try {
    const a = document.createElement('a'); a.download = `delivery-disaster-${Date.now()}.png`; a.href = G.renderer.domElement.toDataURL('image/png'); a.click();
    toast('Photo saved!', 'good', '📸'); sfx('pop');
  } catch (e) { toast('Could not save the photo on this device.', 'bad', '📸'); }
}
// rain: a few showers a day on Medium and up; roads get shinier and the light dims
const RAIN = { on: false, k: 0, mesh: null, t: 60, drops: [] };
function rainUpdate(dt) {
  if (!G.playing || G.quality.id === 'low') { if (RAIN.mesh) RAIN.mesh.visible = false; RAIN.k = 0; return; }
  RAIN.t -= dt;
  if (RAIN.t < 0) { RAIN.on = !RAIN.on && Math.random() < .45; RAIN.t = RAIN.on ? rand(50, 90) : rand(90, 200); if (RAIN.on) toast('Rain shower! Roads are slippery.', '', '🌧'); }
  RAIN.k = damp(RAIN.k, RAIN.on ? 1 : 0, .6, dt);
  if (!RAIN.mesh) {
    RAIN.mesh = new T.InstancedMesh(new T.BoxGeometry(.03, .9, .03), new T.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: .45, depthWrite: false }), 700);
    RAIN.mesh.frustumCulled = false; G.scene.add(RAIN.mesh);
    for (let i = 0; i < 700; i++) RAIN.drops.push([rand(-30, 30), rand(0, 26), rand(-30, 30)]);
  }
  const n = Math.round(RAIN.k * (G.quality.id === 'medium' ? 350 : 700)), c = G.camera.position;
  RAIN.mesh.visible = n > 0; RAIN.mesh.count = n;
  for (let i = 0; i < n; i++) {
    const d = RAIN.drops[i]; d[1] -= dt * 24; if (d[1] < -2) d[1] += 28;
    tmpM.makeTranslation(c.x + d[0], c.y + d[1] - 8, c.z + d[2]); RAIN.mesh.setMatrixAt(i, tmpM);
  }
  RAIN.mesh.instanceMatrix.needsUpdate = true;
  G.sun.intensity *= 1 - RAIN.k * .45; G.hemi.intensity *= 1 - RAIN.k * .25;
  G.scene.fog.far = lerp(G.quality.fogF, G.quality.fogF * .55, RAIN.k);
  windSet(Math.max(RAIN.k * .35, G.eventId === 'wind' ? 1 : 0));
}
const rainGrip = () => 1 - RAIN.k * .25;
