// The ABYSS test site: the finished build as plain files, plus the save service. Nothing here touches box.pulseform.org or its data.
import { abyssApi, AbyssSave } from '../../server/abyss-server.js'; export { AbyssSave };
// Sign-in happens on Pulsebox, which this test site is not part of, so nobody is signed in here and the game saves on the device
export default { async fetch(req, env) { const url = new URL(req.url); if (url.pathname.startsWith('/api/abyss/')) return abyssApi(req, env, url, null); return env.ASSETS.fetch(req); } };
