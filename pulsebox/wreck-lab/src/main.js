// Entry point: boots the lab once the page is ready.
import { Game } from './game.js';
const canvas = document.getElementById('game'), root = document.getElementById('ui');
try { window.__wreck = new Game(canvas, root); } // exposed for automated tests
catch (e) { console.error(e); root.innerHTML = '<div class="modal"><div class="box"><h3>Bolt tripped over a cable</h3><p>This device could not start the 3D lab (WebGL is needed). Try another browser.</p></div></div>'; }
