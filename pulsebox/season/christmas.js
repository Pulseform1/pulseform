/* PULSEBOX SEASONS: the Christmas theme. Draws every picture in SVG (no image files, nothing to download), hands them
   to christmas.css as CSS variables, and says where each decoration goes. season.js runs it and keeps it in place. */
(function () {
  var T = window.PF_SEASON_THEMES = window.PF_SEASON_THEMES || {};
  var GREEN = '#1f8a3c', RED = '#d8232f', GOLD = '#ffc83d';
  var BULBS = ['#ff4a4a', '#39d96a', '#ffe7a8', '#4aa8ff', '#ffc23d'];

  function vars(S) {
    var R = S.rng, svg = S.svg, v = {};
    /* --- snow that falls: a tile of flakes, copied at the edges so the tile repeats without seams --- */
    function flakes(size, n, r0, r1, soft, seed) {   // the circles only
      var r = R(seed), out = '';
      for (var i = 0; i < n; i++) {
        var x = r() * size, y = r() * size, rr = r0 + r() * (r1 - r0), o = (0.55 + r() * 0.45).toFixed(2);
        [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]].forEach(function (d, k) {
          var cx = x + d[0], cy = y + d[1];
          if (k && (cx < -rr || cx > size + rr || cy < -rr || cy > size + rr)) return;
          out += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rr.toFixed(1) + '" fill="' + (soft ? 'url(#f)' : '#fff') + '" opacity="' + o + '"/>';
        });
      }
      return out;
    }
    // each falling layer costs a whole screen to draw, so: one layer of small and middle flakes, one of big soft ones
    v.snow1 = svg(300, 300, flakes(300, S.lite ? 18 : 26, 0.8, 1.5, false, 11) + flakes(300, S.lite ? 9 : 14, 1.7, 2.6, false, 23));
    v.snow2 = svg(340, 340, flakes(340, 16, 1.6, 2.6, false, 23));
    v.snow3 = svg(400, 400, '<defs><radialGradient id="f"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' + flakes(400, 6, 3.5, 5.5, true, 37));
    /* --- a faint pattern of snowflake crystals on the page background --- */
    function crystal(x, y, s, o) {
      var p = '';
      for (var a = 0; a < 6; a++) {
        var t = a * Math.PI / 3, c = Math.cos(t), sn = Math.sin(t), ex = x + c * s, ey = y + sn * s;
        p += 'M' + x + ' ' + y + 'L' + ex.toFixed(1) + ' ' + ey.toFixed(1);
        var bx = x + c * s * 0.6, by = y + sn * s * 0.6;
        [-0.6, 0.6].forEach(function (q) { p += 'M' + bx.toFixed(1) + ' ' + by.toFixed(1) + 'l' + (Math.cos(t + q) * s * 0.3).toFixed(1) + ' ' + (Math.sin(t + q) * s * 0.3).toFixed(1); });
      }
      return '<path d="' + p + '" stroke="#dfeaff" stroke-opacity="' + o + '" stroke-width="1.1" stroke-linecap="round" fill="none"/>';
    }
    v.flakes = svg(260, 260, crystal(40, 50, 11, 0.07) + crystal(170, 120, 8, 0.05) + crystal(90, 210, 13, 0.06) + crystal(225, 230, 6, 0.05));
    /* --- distant pines along the bottom of the window --- */
    function pine(x, base, h, w, col, snowC) {
      var g = '<rect x="' + (x - w * 0.06) + '" y="' + (base - h * 0.12) + '" width="' + (w * 0.12) + '" height="' + (h * 0.12) + '" fill="' + col + '"/>';
      for (var i = 0; i < 3; i++) {
        var top = base - h + i * h * 0.26, bot = top + h * 0.42 + i * h * 0.04, hw = w * (0.24 + i * 0.13);
        g += '<path d="M' + x + ' ' + top.toFixed(1) + 'L' + (x + hw).toFixed(1) + ' ' + bot.toFixed(1) + 'Q' + x + ' ' + (bot - h * 0.05).toFixed(1) + ' ' + (x - hw).toFixed(1) + ' ' + bot.toFixed(1) + 'Z" fill="' + col + '"/>';
        if (snowC) g += '<path d="M' + x + ' ' + top.toFixed(1) + 'L' + (x + hw * 0.42).toFixed(1) + ' ' + (top + (bot - top) * 0.42).toFixed(1) + 'Q' + x + ' ' + (top + (bot - top) * 0.32).toFixed(1) + ' ' + (x - hw * 0.42).toFixed(1) + ' ' + (top + (bot - top) * 0.42).toFixed(1) + 'Z" fill="' + snowC + '"/>';
      }
      return g;
    }
    function row(W, H, seed, n, h0, h1, col, snowC, ground) {
      var r = R(seed), g = '', step = W / n;
      for (var i = 0; i < n; i++) { var h = h0 + r() * (h1 - h0), x = step * i + step * 0.5 + (r() - 0.5) * step * 0.5; g += pine(+x.toFixed(1), H - 6, h, h * 0.62, col, snowC); }
      return svg(W, H, g + '<path d="M0 ' + (H - 9) + 'Q' + W / 4 + ' ' + (H - 15) + ' ' + W / 2 + ' ' + (H - 9) + 'T' + W + ' ' + (H - 9) + 'V' + H + 'H0Z" fill="' + ground + '"/>');
    }
    v['pines-far'] = row(560, 150, 5, 9, 70, 128, '#0e1a33', 'rgba(170,195,235,.22)', '#101c36');
    v['pines-near'] = row(420, 120, 9, 6, 60, 104, '#0a1428', 'rgba(200,220,250,.3)', '#0c172d');
    /* --- string lights: a sagging wire, five bulbs per tile, and two glow tiles that twinkle in turn --- */
    function bulbs(W, H, k) {
      var sx = W / 150, sy = H / 22, wire = 'M0 ' + 2 * sy, b = '', g1 = '', g2 = '', gd = '';
      for (var i = 0; i < 5; i++) {
        var x0 = i * 30 * sx, cx = x0 + 15 * sx, c = BULBS[i];
        wire += 'Q' + cx.toFixed(1) + ' ' + (12 * sy).toFixed(1) + ' ' + (x0 + 30 * sx).toFixed(1) + ' ' + (2 * sy).toFixed(1);
        b += '<rect x="' + (cx - 1.8 * sx).toFixed(1) + '" y="' + (6.2 * sy).toFixed(1) + '" width="' + (3.6 * sx).toFixed(1) + '" height="' + (3.2 * sy).toFixed(1) + '" rx="1" fill="#24452e"/>' +
          '<ellipse cx="' + cx.toFixed(1) + '" cy="' + (13.4 * sy).toFixed(1) + '" rx="' + (3.1 * sx).toFixed(1) + '" ry="' + (4.6 * sy).toFixed(1) + '" fill="' + c + '"/>' +
          '<ellipse cx="' + (cx - 1 * sx).toFixed(1) + '" cy="' + (12 * sy).toFixed(1) + '" rx="' + (0.9 * sx).toFixed(1) + '" ry="' + (1.7 * sy).toFixed(1) + '" fill="#fff" opacity=".75"/>';
        gd += '<radialGradient id="g' + i + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".9"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>';
        var gl = '<circle cx="' + cx.toFixed(1) + '" cy="' + (13.4 * sy).toFixed(1) + '" r="' + (8.4 * sy).toFixed(1) + '" fill="url(#g' + i + ')"/>';
        if (i % 2) g2 += gl; else g1 += gl;
      }
      var defs = '<defs>' + gd + '</defs>';
      return [svg(W, H, '<path d="' + wire + '" fill="none" stroke="#1b2a22" stroke-width="' + (1.4 * sy).toFixed(1) + '"/>' + b), svg(W, H, defs + g1), svg(W, H, defs + g2)];
    }
    var L = bulbs(150, 22); v.bulbs = L[0]; v.glow1 = L[1]; v.glow2 = L[2];
    /* --- a strip of lumpy snow that repeats sideways (ledges, footer edge, header) --- */
    (function () {
      var r = R(71), W = 180, top = 'M0 4', x = 0, y = 4;
      while (x < W - 1) { var nx = Math.min(W, x + 14 + r() * 16), ny = nx >= W ? 4 : 1 + r() * 4; top += 'C' + (x + (nx - x) / 2).toFixed(1) + ' ' + (y - 3).toFixed(1) + ' ' + (x + (nx - x) / 2).toFixed(1) + ' ' + (ny - 3).toFixed(1) + ' ' + nx.toFixed(1) + ' ' + ny.toFixed(1); x = nx; y = ny; }
      var bot = 'L' + W + ' 9'; x = W; y = 9;
      while (x > 1) { var px = Math.max(0, x - 10 - r() * 14), py = px <= 0 ? 9 : (r() < 0.25 ? 11.4 : 8 + r() * 2); bot += 'C' + ((x + px) / 2).toFixed(1) + ' ' + y.toFixed(1) + ' ' + ((x + px) / 2).toFixed(1) + ' ' + py.toFixed(1) + ' ' + px.toFixed(1) + ' ' + py.toFixed(1); x = px; y = py; }
      v.drift = svg(W, 12, '<defs><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d6e3f6"/></linearGradient></defs><path d="' + top + bot + 'Z" fill="#06122c" opacity=".35" transform="translate(0 1.4)"/><path d="' + top + bot + 'Z" fill="url(#d)"/>', true);
    })();
    /* --- snow piles for the game cards: three shapes, with overhangs, drips and small icicles --- */
    function cap(seed) {
      var r = R(seed), pts = [[4, 25], [9, 15]], x = 9, up = true;
      while (x < 86) { x += 6 + r() * 6; pts.push([Math.min(x, 88), up ? 2.5 + r() * 4 : 7 + r() * 3.5]); up = !up; }
      pts.push([92, 15], [96, 25]);
      var d = 'M' + pts[0][0] + ' ' + pts[0][1];
      for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], m = (a[0] + b[0]) / 2; d += 'C' + m.toFixed(1) + ' ' + a[1].toFixed(1) + ' ' + m.toFixed(1) + ' ' + b[1].toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1); }
      var bx = 96, by = 25, drips = [], ice = '';
      var bp = [[93, 27]];
      for (var xx = 88; xx > 8; xx -= 5 + r() * 5) { var dr = r() < 0.3; bp.push([xx, dr ? 24 + r() * 2 : 20 + r() * 2]); if (dr) drips.push(xx); }
      bp.push([7, 28], [4, 25]);
      for (var j = 0; j < bp.length; j++) { var p = bp[j], mm = (bx + p[0]) / 2; d += 'C' + mm.toFixed(1) + ' ' + by.toFixed(1) + ' ' + mm.toFixed(1) + ' ' + p[1].toFixed(1) + ' ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); bx = p[0]; by = p[1]; }
      d += 'Z';
      var n = 0;
      for (var q = 0; q < bp.length && n < 4; q++) {
        var e = bp[q]; if (e[0] < 14 || e[0] > 86 || r() < 0.55) continue;
        var len = 3 + r() * 5; n++;
        ice += '<path d="M' + (e[0] - 1.3).toFixed(1) + ' ' + (e[1] - 0.6).toFixed(1) + 'L' + e[0].toFixed(1) + ' ' + Math.min(31.5, e[1] + len).toFixed(1) + 'L' + (e[0] + 1.3).toFixed(1) + ' ' + (e[1] - 0.6).toFixed(1) + 'Z" fill="url(#i)"/>';
      }
      var sp = '';
      for (var s = 0; s < 5; s++) sp += '<circle cx="' + (14 + r() * 72).toFixed(1) + '" cy="' + (7 + r() * 9).toFixed(1) + '" r=".55" fill="#fff"/>';
      return svg(100, 32, '<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".65" stop-color="#eef4fd"/><stop offset="1" stop-color="#c9d9ef"/></linearGradient>' +
        '<linearGradient id="i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4fbff"/><stop offset="1" stop-color="#9fd0ff" stop-opacity=".55"/></linearGradient></defs>' +
        ice + '<path d="' + d + '" fill="#06122c" opacity=".4" transform="translate(0 1.8)"/><path d="' + d + '" fill="url(#c)"/>' + '<path d="' + d + '" fill="none" stroke="#b9cbe6" stroke-width=".5" opacity=".7"/>' + sp, true);
    }
    v.cap1 = cap(3); v.cap2 = cap(8); v.cap3 = cap(21);
    /* --- a little snow plow truck (faces right) and the pile it pushes along --- */
    v.plow = svg(64, 32,
      '<rect x="3" y="19" width="40" height="5" rx="1.5" fill="#2a2f3a"/>' +
      '<path d="M6 21V9a3 3 0 0 1 3-3h13a3 3 0 0 1 3 3v12Z" fill="#ff9f1c"/><path d="M9 9h12v7H9Z" fill="#9fd3ff"/><path d="M9 9h5l-3 7H9Z" fill="#d8f0ff" opacity=".7"/>' +
      '<path d="M24 12h12a3 3 0 0 1 3 3v6H24Z" fill="#f08c00"/><rect x="24" y="14" width="15" height="2" fill="#ffd23f"/>' +
      '<rect x="12" y="3" width="7" height="3" rx="1.2" fill="#ffd23f"/>' +
      '<path d="M39 17h6v3h-6Z" fill="#59606e"/>' +
      '<path d="M45 8c6 3 8 11 5 22h7c3-11 1-19-6-24Z" fill="#e8ecf2"/><path d="M45 8c6 3 8 11 5 22h2.5c2.5-10 .5-17.5-5-21Z" fill="#b9c2d0"/>' +
      '<path d="M50 30h7" stroke="#ff9f1c" stroke-width="2"/>' +
      '<circle cx="13" cy="26" r="5" fill="#16181f"/><circle cx="13" cy="26" r="2" fill="#8a93a6"/><circle cx="34" cy="26" r="5" fill="#16181f"/><circle cx="34" cy="26" r="2" fill="#8a93a6"/>');
    v.beacon = svg(14, 10, '<defs><radialGradient id="b"><stop offset="0" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff9f1c" stop-opacity="0"/></radialGradient></defs><ellipse cx="7" cy="5" rx="7" ry="5" fill="url(#b)"/>');
    v.pile = svg(40, 20, '<path d="M0 20C2 12 6 6 13 5c4-4 11-4 15 1 6 0 11 6 12 14Z" fill="#f4f8ff"/><path d="M0 20C3 15 8 13 14 14s10 2 26 6Z" fill="#d3e0f3"/><circle cx="16" cy="9" r="1" fill="#fff"/>', true);
    v.spray = svg(30, 24, (function () { var r = R(91), g = ''; for (var i = 0; i < 9; i++) g += '<circle cx="' + (r() * 28 + 1).toFixed(1) + '" cy="' + (r() * 20 + 2).toFixed(1) + '" r="' + (0.8 + r() * 1.3).toFixed(1) + '" fill="#fff" opacity="' + (0.6 + r() * 0.4).toFixed(2) + '"/>'; return g; })());
    /* --- a few flakes that shake loose when the pointer is on a card --- */
    v.shake = svg(100, 60, (function () { var r = R(5), g = ''; for (var i = 0; i < 9; i++) g += '<circle cx="' + (6 + r() * 88).toFixed(1) + '" cy="' + (2 + r() * 30).toFixed(1) + '" r="' + (0.9 + r() * 1.2).toFixed(1) + '" fill="#fff" opacity="' + (0.6 + r() * 0.4).toFixed(2) + '"/>'; return g; })(), true);
    /* --- small pictures --- */
    v.hat = svg(40, 36, '<path d="M5 27C7 15 15 5 26 4c7-.6 11 4 10 10-1.5-3.6-5-4.6-8-3 2 5 4 11 5 16Z" fill="#d62839"/><path d="M28 11c2 5 4 11 5 16h-4c-.6-5-1.6-10-3.2-14.4Z" fill="#a8172a"/>' +
      '<rect x="2" y="24" width="35" height="9" rx="4.5" fill="#f6f9ff"/><rect x="2" y="29" width="35" height="4" rx="2" fill="#d5e1f2"/><circle cx="36" cy="15.5" r="4.4" fill="#f6f9ff"/><circle cx="35" cy="14.4" r="1.4" fill="#fff"/>');
    var leaf = 'M0 0Q2-6 5-4Q7-8 11-5Q14-9 16-4Q20-6 22 0Q20 6 16 4Q14 9 11 5Q7 8 5 4Q2 6 0 0Z';
    v.holly = svg(52, 36, '<g transform="translate(26 19) rotate(-158)"><path d="' + leaf + '" fill="' + GREEN + '"/><path d="M1 0H20" stroke="#14602a" stroke-width="1"/></g>' +
      '<g transform="translate(26 19) rotate(-22)"><path d="' + leaf + '" fill="#2aa04a"/><path d="M1 0H20" stroke="#14602a" stroke-width="1"/></g>' +
      '<circle cx="26" cy="19" r="3.6" fill="' + RED + '"/><circle cx="21.5" cy="22.5" r="3.3" fill="#c21b27"/><circle cx="30" cy="23" r="3.3" fill="#e0303c"/><circle cx="25" cy="17.8" r="1" fill="#fff" opacity=".8"/>');
    v.wreath = svg(64, 64, (function () {
      var g = '', r = R(13);
      for (var i = 0; i < 26; i++) { var t = i / 26 * Math.PI * 2, x = 32 + Math.cos(t) * 21, y = 32 + Math.sin(t) * 21; g += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (6 + r() * 2).toFixed(1) + '" fill="' + (i % 3 ? '#1d7a36' : '#2b9a4a') + '"/>'; }
      for (var j = 0; j < 9; j++) { var u = j / 9 * Math.PI * 2 + 0.3, bx = 32 + Math.cos(u) * 21, by = 32 + Math.sin(u) * 21; g += '<circle cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="2.2" fill="' + (j % 3 ? RED : GOLD) + '"/>'; }
      for (var k = 0; k < 12; k++) { var w = k / 12 * Math.PI * 2, sx = 32 + Math.cos(w) * 25, sy = 32 + Math.sin(w) * 25 - 2; g += '<ellipse cx="' + sx.toFixed(1) + '" cy="' + sy.toFixed(1) + '" rx="3" ry="1.4" fill="#fff" opacity=".85"/>'; }
      return g + '<path d="M32 50l-9-6v10Zm0 0 9-6v10Z" fill="' + RED + '"/><path d="M30 51l-4 11 4-2 2 3 0-12Zm4 0 4 11-4-2-2 3 0-12Z" fill="#b5121f"/><circle cx="32" cy="50" r="3" fill="#ff4a55"/>';
    })());
    v.ornaments = svg(92, 214, (function () {   // long strings: the box shows the bottom part, so they always reach the top edge
      function ball(x, len, rr, c, c2) {
        return '<path d="M' + x + ' 0V' + len + '" stroke="#c9d6f0" stroke-width=".8"/><rect x="' + (x - 3) + '" y="' + len + '" width="6" height="4" rx="1" fill="#d9b44a"/>' +
          '<circle cx="' + x + '" cy="' + (len + 4 + rr) + '" r="' + rr + '" fill="' + c + '"/><path d="M' + (x - rr) + ' ' + (len + 4 + rr) + 'Q' + x + ' ' + (len + 8 + rr) + ' ' + (x + rr) + ' ' + (len + 4 + rr) + '" stroke="' + c2 + '" stroke-width="2" fill="none"/>' +
          '<ellipse cx="' + (x - rr * 0.38) + '" cy="' + (len + 4 + rr * 0.6) + '" rx="' + rr * 0.25 + '" ry="' + rr * 0.4 + '" fill="#fff" opacity=".55"/>';
      }
      return ball(16, 164, 10, '#d8232f', '#ffcf5a') + ball(46, 180, 8, '#ffc23d', '#fff4c4') + ball(74, 158, 11, '#2f7ff0', '#bfe0ff');
    })());
    v.bow = svg(54, 34, '<path d="M27 15C18 2 4 3 6 12s14 6 21 3Z" fill="#d8232f"/><path d="M27 15C36 2 50 3 48 12s-14 6-21 3Z" fill="#d8232f"/><path d="M27 15C20 8 10 7 10 11s9 5 17 4Z" fill="#a8172a"/><path d="M27 15C34 8 44 7 44 11s-9 5-17 4Z" fill="#a8172a"/>' +
      '<path d="M25 16 16 33l5-1 3 2 3-17Zm4 0 9 17-5-1-3 2-3-17Z" fill="#b5121f"/><rect x="23" y="11" width="8" height="9" rx="3" fill="#ff4553"/>');
    v.cane = svg(30, 46, '<path d="M20 44V15a8 8 0 0 0-16 0" fill="none" stroke="#f6f8ff" stroke-width="6.5" stroke-linecap="round"/><path d="M20 44V15a8 8 0 0 0-16 0" fill="none" stroke="#e0283a" stroke-width="6.5" stroke-dasharray="4 5" stroke-linecap="butt"/>');
    v.star = svg(34, 34, '<defs><radialGradient id="s"><stop offset="0" stop-color="#fff6c8" stop-opacity=".9"/><stop offset="1" stop-color="#ffc83d" stop-opacity="0"/></radialGradient></defs><circle cx="17" cy="17" r="17" fill="url(#s)"/>' +
      '<path d="M17 5l3.3 7.6 8.2.7-6.2 5.4 1.9 8L17 22.5 9.8 26.7l1.9-8-6.2-5.4 8.2-.7Z" fill="#ffd34a" stroke="#fff3b0" stroke-width=".8"/>');
    function gift(x, y, w, h, c, rib) {
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="2" fill="' + c + '"/><rect x="' + (x + w / 2 - 2) + '" y="' + y + '" width="4" height="' + h + '" fill="' + rib + '"/>' +
        '<rect x="' + (x - 1) + '" y="' + (y - 1) + '" width="' + (w + 2) + '" height="5" rx="1.5" fill="' + c + '" opacity=".85"/>' +
        '<path d="M' + (x + w / 2) + ' ' + y + 'c-6-7-11-2-6 0Zm0 0c6-7 11-2 6 0Z" fill="' + rib + '"/>';
    }
    v.gifts = svg(96, 56, gift(4, 26, 30, 28, '#d8232f', '#ffd34a') + gift(38, 14, 26, 40, '#1f8a3c', '#f6f8ff') + gift(68, 30, 24, 24, '#2f7ff0', '#ffd34a'));
    /* --- the banner's night scene: hills, snowy pines, a lit tree with presents, a snowman --- */
    function tree(x, base, h, lights) {
      var g = '', w = h * 0.62;
      g += '<rect x="' + (x - 4) + '" y="' + (base - 10) + '" width="8" height="10" fill="#4a2c1a"/>';
      for (var i = 0; i < 4; i++) {
        var top = base - h + i * h * 0.2, bot = top + h * 0.36, hw = w * (0.2 + i * 0.1);
        g += '<path d="M' + x + ' ' + top + 'L' + (x + hw) + ' ' + bot + 'Q' + x + ' ' + (bot - 4) + ' ' + (x - hw) + ' ' + bot + 'Z" fill="' + (i % 2 ? '#14532d' : '#186638') + '"/>';
        g += '<path d="M' + (x - hw) + ' ' + bot + 'Q' + x + ' ' + (bot - 5) + ' ' + (x + hw) + ' ' + bot + 'Q' + x + ' ' + (bot - 1.5) + ' ' + (x - hw) + ' ' + bot + 'Z" fill="#eef4ff" opacity=".9"/>';
        if (lights) for (var k = 0; k < 4; k++) { var lx = x - hw * 0.75 + k * hw * 0.5, ly = bot - 3 - (k % 2) * 2; g += '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="2" fill="' + BULBS[(i + k) % 5] + '"/><circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="5" fill="' + BULBS[(i + k) % 5] + '" opacity=".22"/>'; }
      }
      if (lights) g += '<path d="M' + x + ' ' + (base - h - 9) + 'l2.6 6 6.4.5-4.9 4.2 1.5 6.3L' + x + ' ' + (base - h + 3.6) + 'l-5.6 3.4 1.5-6.3-4.9-4.2 6.4-.5Z" fill="#ffd34a"/><circle cx="' + x + '" cy="' + (base - h - 2) + '" r="12" fill="#ffd34a" opacity=".18"/>';
      return g;
    }
    function snowman(x, base) {
      return '<circle cx="' + x + '" cy="' + (base - 12) + '" r="13" fill="#eef4ff"/><circle cx="' + x + '" cy="' + (base - 32) + '" r="9.5" fill="#f6f9ff"/><circle cx="' + x + '" cy="' + (base - 47) + '" r="7" fill="#fff"/>' +
        '<rect x="' + (x - 6) + '" y="' + (base - 60) + '" width="12" height="7" fill="#1a1d29"/><rect x="' + (x - 9) + '" y="' + (base - 54) + '" width="18" height="2.5" fill="#1a1d29"/>' +
        '<path d="M' + (x - 8) + ' ' + (base - 41) + 'h16v3.5h-5v8h-4v-8h-7Z" fill="' + RED + '"/><path d="M' + x + ' ' + (base - 47) + 'l7 1.5-7 1.5Z" fill="#ff8a2a"/>' +
        '<circle cx="' + (x - 2.5) + '" cy="' + (base - 49) + '" r="1" fill="#1a1d29"/><circle cx="' + (x + 2.5) + '" cy="' + (base - 49) + '" r="1" fill="#1a1d29"/>' +
        '<circle cx="' + x + '" cy="' + (base - 33) + '" r="1.2" fill="#1a1d29"/><circle cx="' + x + '" cy="' + (base - 28) + '" r="1.2" fill="#1a1d29"/>' +
        '<path d="M' + (x - 9) + ' ' + (base - 33) + 'l-12-8M' + (x + 9) + ' ' + (base - 33) + 'l12-9" stroke="#5a3a22" stroke-width="2" stroke-linecap="round"/>';
    }
    v.scene = svg(1200, 200,   // the left 62% stays plain sky and snow: the banner's words sit there
      '<circle cx="884" cy="58" r="13" fill="#fff6dc"/><circle cx="878" cy="53" r="13" fill="#17284f"/><circle cx="884" cy="58" r="28" fill="#fff3c8" opacity=".06"/>' +
      '<path d="M0 150Q200 120 420 146T820 136T1200 140V200H0Z" fill="#c9d9f2" opacity=".28"/>' +
      pine(790, 168, 66, 42, '#12302a', '#dfe9fb') + pine(828, 166, 88, 54, '#0f2a24', '#dfe9fb') + pine(1112, 170, 78, 48, '#12302a', '#dfe9fb') + pine(1160, 168, 104, 64, '#0f2a24', '#dfe9fb') +
      '<path d="M0 178Q300 160 600 172T1200 162V200H0Z" fill="#e8f0fc"/>' +
      tree(1012, 178, 124, true) + gift(954, 160, 22, 18, '#d8232f', '#ffd34a') + gift(1044, 162, 20, 16, '#2f7ff0', '#f6f8ff') + gift(978, 166, 16, 12, '#1f8a3c', '#ffd34a') +
      snowman(902, 184) + '<path d="M0 188Q300 178 600 186T1200 182V200H0Z" fill="#f7faff"/>');
    v.stars = svg(300, 150, (function () { var r = R(41), g = ''; for (var i = 0; i < 26; i++) g += '<circle cx="' + (r() * 300).toFixed(1) + '" cy="' + (r() * 150).toFixed(1) + '" r="' + (0.5 + r() * 0.9).toFixed(1) + '" fill="#fff" opacity="' + (0.3 + r() * 0.6).toFixed(2) + '"/>'; return g; })());
    /* --- the footer's landscape, wide enough not to repeat on most screens --- */
    v.footscene = svg(1400, 170, (function () {
      var g = '<path d="M0 128Q350 100 700 122T1400 124V170H0Z" fill="#b8cbea" opacity=".3"/>', r = R(77);
      var xs = [40, 95, 150, 230, 300, 1100, 1170, 1240, 1300, 1360];
      xs.forEach(function (x, i) { g += pine(x, 150, 90 + r() * 50, 70, i % 2 ? '#0f2a24' : '#12302a', '#e6eefc'); });
      [430, 520, 880, 970].forEach(function (x) { g += pine(x, 152, 48 + r() * 18, 40, '#123129', '#e6eefc'); });
      g += '<path d="M0 146Q350 130 700 144T1400 146V170H0Z" fill="#e8f0fc"/>';
      g += tree(1010, 160, 82, true) + gift(960, 146, 18, 14, '#d8232f', '#ffd34a') + gift(1040, 147, 16, 13, '#2f7ff0', '#f6f8ff');
      g += snowman(380, 160) + gift(600, 148, 22, 16, '#1f8a3c', '#ffd34a') + gift(626, 152, 16, 12, '#d8232f', '#f6f8ff') + gift(780, 150, 18, 14, '#2f7ff0', '#ffd34a');
      return g + '<path d="M0 158Q350 150 700 158T1400 158V170H0Z" fill="#f7faff"/>';
    })(), true);
    return v;
  }

  /* where each decoration goes. place(parent, key, make, before) adds it once and puts it back if the page redraws. */
  function decorate(S) {
    var q = S.q, qa = S.qa, el = S.el, put = S.put;
    var lights = function (cls) { var d = el('div', 'pfs-lights' + (cls ? ' ' + cls : '')); d.innerHTML = '<i class="g1"></i><i class="g2"></i>'; return d; };
    var deco = function (k) { return el('span', 'pfs-deco pfs-' + k); };
    var hd = q('header.top');
    if (hd) {
      put(hd, 'lights', function () { return lights('sm'); });
      var logo = q('#logo');
      if (logo) { put(logo, 'hat', function () { return el('span', 'pfs-hat'); }); var w = logo.querySelector('.word'); if (w) put(w, 'wsnow', function () { return el('span', 'pfs-wordsnow'); }); }
    }
    var home = q('#home'), hero = q('#hero');
    if (home) put(home, 'banner', function () { return S.banner(); }, hero && hero.parentNode === home ? hero : home.firstElementChild);
    if (hero) put(hero, 'lights', lights);
    qa('.shelf-head').forEach(function (h) {
      // lights hang in the space above a heading: only where there is room for them (never over the row above)
      var sh = h.parentNode, pv = sh && sh.previousElementSibling, room = 99;
      if (pv && pv.offsetParent) room = h.getBoundingClientRect().top - pv.getBoundingClientRect().bottom;
      if (room >= 30) put(h, 'lights', function () { return lights('sm'); });
      var t = h.querySelector('h2'); if (t) put(t, 'holly', function () { return el('span', 'pfs-holly'); });
    });
    qa('.act').forEach(function (a) { put(a, 'ledge', function () { return el('span', 'pfs-ledge'); }); });
    // a snow plow keeps the top of a couple of banners clear (the snow on them is part of the plow's lane)
    var plowed = [q('.pfs-banner'), q('#dailyCard')].filter(Boolean);
    plowed.forEach(function (b, i) { put(b, 'plow', function () { return plow(S, b, i); }); });
    ['.tok-band', '.lb-band', '.friends-band', '.week-count', '.daily-card', '.xcard'].forEach(function (s) { qa(s).forEach(function (b) { if (plowed.indexOf(b) < 0) put(b, 'ledge', function () { return el('span', 'pfs-ledge'); }); }); });
    var f = q('#finder'); if (f) put(f, 'wreath', function () { return deco('wreath'); });
    var lb = q('#lbBand'); if (lb) put(lb, 'orn', function () { return deco('orn'); });
    var dl = q('#daily'); if (dl) { put(dl, 'frost', function () { return el('span', 'pfs-frost'); }); put(dl, 'bow', function () { return deco('bow'); }); }
    var fb = q('#friendsBand'); if (fb) put(fb, 'sprig', function () { return deco('sprig'); });
    var xl = q('#xLb'); if (xl) put(xl, 'orn', function () { return deco('orn'); });
    var xe = q('#xEl'); if (xe) put(xe, 'star', function () { return deco('star'); });
    var dc = q('#dailyCard'); if (dc) put(dc, 'frost', function () { return el('span', 'pfs-frost'); });   // (no bow: the plow drives along its top)
    var eb = q('#eliteBand'); if (eb) put(eb, 'star', function () { return deco('star'); });
    var tb = q('#tokBand'); if (tb) put(tb, 'cane', function () { return deco('cane'); });
    ['#detail', '#elite', '#leaderboard'].forEach(function (s) { var m = q(s); if (m) put(m, 'lights', function () { return lights('strip'); }, m.firstElementChild); });
    var ft = q('footer');
    if (ft && ft.parentNode) put(ft.parentNode, 'foot', function () { return S.footScene('Happy Holidays from the Pulsebox Team.'); }, ft);
  }

  /* A plow lane along the top edge of a banner. The truck, the snow still ahead of it and the pile it pushes all ride
     one moving track; the snow is shifted back by exactly as much, so it stands still and is cut off at the blade.
     After the truck leaves, snow settles back on the banner, and the next run starts. All transforms: cheap to draw. */
  function plow(S, b, i) {
    var w = Math.max(200, b.getBoundingClientRect().width - 28), cyc = Math.round(10 + w / 90);   // about 120px a second on a wide screen
    var d = S.el('div', 'pfs-plow');
    d.style.setProperty('--pc', cyc + 's'); d.style.setProperty('--pd', -(i ? cyc * 0.55 : cyc * 0.2).toFixed(1) + 's');
    d.innerHTML = '<span class="bed again"></span><span class="track"><span class="ahead"><span class="bed"></span></span><span class="pile"></span><span class="spray"></span><span class="truck"><span class="beacon"></span></span></span>';
    return d;
  }

  /* Clicking a game knocks the snow off its cover: the pile breaks in three and falls, a puff of flakes, and the snow
     settles back a little later. Drawn over the page for a second, so the game opens just as fast as without it. */
  function knock(a, S) {
    if (a.classList.contains('pfs-bare') || !document.documentElement.classList.contains('pfs-christmas')) return;
    var cs = getComputedStyle(a, '::before'), img = cs.backgroundImage, cw = a.getBoundingClientRect().width;
    if (!img || img === 'none' || cs.display === 'none' || !cw) return;
    a.classList.add('pfs-bare'); a.classList.remove('pfs-regrow');
    clearTimeout(a._pfsT); a._pfsT = setTimeout(function () { a.classList.remove('pfs-bare'); a.classList.add('pfs-regrow'); setTimeout(function () { a.classList.remove('pfs-regrow'); }, 1800); }, 20000);
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // the hub opens the game's page in the same click: wait for it, then knock the snow off whatever cover is in view
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      var pl = document.getElementById('playing'), dt = document.getElementById('detail'), box = null;
      if (pl && !pl.hidden) return;   // the game itself is opening: nothing over it
      if (a.isConnected && a.offsetParent) box = a.getBoundingClientRect();
      else if (dt && !dt.hidden) { var dc = dt.querySelector('.d-cover'); if (dc) box = dc.getBoundingClientRect(); }
      if (!box || !box.width || box.bottom < 0 || box.top > innerHeight) return;
      fall(S, img, box, box.width / cw);
    }); });
  }
  function fall(S, img, r, sc) {
    var w = r.width * 1.08, x = r.left - r.width * 0.04, hh = 32 * Math.min(1.4, Math.max(0.7, sc)), y = r.top - hh * 0.53;
    var k = S.el('div', 'pfs-knock'), rnd = S.rng((Date.now() & 0xffff) + 1), h = '';
    k.style.cssText = 'left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' + w.toFixed(1) + 'px;height:' + hh.toFixed(1) + 'px';
    // break the pile into many clumps: uneven columns with jagged edges, some split again top and bottom
    var cuts = [0], cx = 0;
    while (cx < w - 14) { cx += Math.min(w - cx, w * (0.07 + rnd() * 0.08)); cuts.push(cx); }
    if (w - cuts[cuts.length - 1] < 6) cuts.pop(); cuts[cuts.length - 1] = w;
    var jag = function (n, side) { var pts = []; for (var q = 0; q <= n; q++) pts.push((side ? 100 - rnd() * 14 : rnd() * 14).toFixed(0) + '% ' + (q * 100 / n).toFixed(0) + '%'); return side ? pts : pts.reverse(); };
    for (var j = 0; j < cuts.length - 1; j++) {
      var x0 = cuts[j], cw2 = cuts[j + 1] - x0 + 2, mid = (x0 + cw2 / 2) / w - 0.5, rows = rnd() < 0.55 ? [[0, 1]] : [[0, 0.55], [0.5, 1]];
      rows.forEach(function (rw, ri) {
        var top = rw[0] * hh, ht = (rw[1] - rw[0]) * hh;
        var clip = 'polygon(' + jag(3, 1).concat(jag(3, 0)).join(',') + ')';
        h += '<span class="pc" style="left:' + x0.toFixed(1) + 'px;top:' + top.toFixed(1) + 'px;width:' + cw2.toFixed(1) + 'px;height:' + ht.toFixed(1) + 'px;background-image:' + img.replace(/"/g, "'") + ';background-size:' + w.toFixed(1) + 'px ' + hh.toFixed(1) + 'px;background-position:' + (-x0).toFixed(1) + 'px ' + (-top).toFixed(1) + 'px;clip-path:' + clip + ';' +
          '--dx:' + (mid * 90 + (rnd() - 0.5) * 30).toFixed(0) + 'px;--dy:' + (150 + rnd() * 60 + ri * 20).toFixed(0) + 'px;--r:' + ((rnd() - 0.5) * 120).toFixed(0) + 'deg;animation-duration:' + (0.8 + rnd() * 0.35).toFixed(2) + 's;animation-delay:' + (Math.abs(mid) * 90 + rnd() * 70 + ri * 30).toFixed(0) + 'ms"></span>';
      });
    }
    for (var f = 0; f < 22; f++) h += '<i style="left:' + (rnd() * w).toFixed(0) + 'px;top:' + (hh * 0.3 + rnd() * hh * 0.4).toFixed(0) + 'px;--dx:' + ((rnd() - 0.5) * 70).toFixed(0) + 'px;--dy:' + (-10 - rnd() * 26).toFixed(0) + 'px;animation-delay:' + (rnd() * 120).toFixed(0) + 'ms;width:' + (2 + rnd() * 3).toFixed(1) + 'px;height:' + (2 + rnd() * 3).toFixed(1) + 'px"></i>';
    k.innerHTML = h;
    document.body.appendChild(k);
    setTimeout(function () { if (k.parentNode) k.parentNode.removeChild(k); }, 1500);
  }

  function greeting(now) {
    var m = now.getMonth(), d = now.getDate();
    if (m === 11 && d === 25) return 'Merry Christmas from Pulsebox!';
    if (m === 11 && d > 25) return 'Happy Holidays from Pulsebox!';
    if (m === 0 && d <= 5) return 'Happy New Year from Pulsebox!';
    return null;   // before Christmas: count down to it
  }

  T.christmas = {
    vars: vars, decorate: decorate, greeting: greeting, knock: knock,
    countTo: function (now) { return new Date(now.getFullYear() + (now.getMonth() === 11 && now.getDate() > 25 ? 1 : 0), 11, 25); },
    countLabel: 'Until Christmas',
    title: 'Christmas at <em>Pulsebox.</em>', sub: 'Stay warm. Keep playing.'
  };
})();
