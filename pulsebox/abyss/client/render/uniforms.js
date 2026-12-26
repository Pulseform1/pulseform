// Uniforms shared by every material in the game (same objects, updated once per frame).
import * as THREE from 'three';
const v = (...a) => new THREE.Vector3(...a);
export const U = {
  uTime: { value: 0 }, uCamPos: { value: v() }, uCamUnder: { value: 0 },
  uSkyRay: { value: null }, uSkyMie: { value: null }, uSunDir: { value: v(0, 1, 0) }, uMoonDir: { value: v(0, -1, 0) }, uSunE: { value: 14 }, uSunT: { value: v(1, 1, 1) }, uMoonT: { value: v() }, uAmbient: { value: v() }, uNight: { value: 0 },
  uKeyDir: { value: v(0, 1, 0) }, uKeyColor: { value: v(1, 1, 1) },                      // whichever of sun and moon is lighting the scene
  uN3: { value: null }, uCloudA: { value: null }, uCloudB: { value: null }, uCloudMix: { value: 0 }, uCloudShadow: { value: null }, uCloudCenter: { value: new THREE.Vector2() },
  uCaustics: { value: null }, uCausticK: { value: 1 }, uWaterK: { value: v(.20, .052, .036) }, uScatter: { value: v(.004, .046, .064) }, uHaze: { value: 1e-4 }, uWind: { value: new THREE.Vector4(1, 0, 5, 0) },
  uHeight: { value: null }, uHeightWin: { value: new THREE.Vector4(0, 0, 1024, 0) }, uFarH: { value: null }, uFarWin: { value: new THREE.Vector4(0, 0, 16384, 0) },
  uDisp0: { value: null }, uDisp1: { value: null }, uDisp2: { value: null }, uSlope0: { value: null }, uSlope1: { value: null }, uSlope2: { value: null },
  uRipple: { value: null }, uRippleWin: { value: new THREE.Vector4(0, 0, 48, 0) }, uRain: { value: 0 }, uStorm: { value: 0 }, uSwash: { value: 0 }, uFoamTex: { value: null },
  uTorchPos: { value: v() }, uTorchDir: { value: v(0, 0, -1) }, uTorch: { value: 0 }, uWet: { value: 0 },
  uHull: { value: new THREE.Vector4(0, 0, 0, 0) }, uHullD: { value: new THREE.Vector4(0, 1, 0, 0) },               // the boat: x, waterline, z, on; bow direction, slope along and across
  uFeet: { value: [0, 0, 0, 0].map(() => new THREE.Vector4()) },               // the player's soles: heel and toe of each foot, w = how firmly it stands
  uRoom: { value: new THREE.Matrix4().makeTranslation(9e5, 0, 0) }, uRoomK: { value: new THREE.Vector4(1, 0, 1, 1) },            // the nearest room: world to box coordinates; how much sky light gets in, whether its front is open, and its tint (red, blue)
};
export const pick = (...k) => Object.fromEntries(k.map(n => [n, U[n]]));
