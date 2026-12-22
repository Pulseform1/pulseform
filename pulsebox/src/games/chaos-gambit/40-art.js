  /* ---------- drawing: the board, the pieces, traps and effects ---------- */
  const BX = 64, BY = 58, SQ = 76;
  let flip = false;
  const sx = s => BX + (flip ? 7 - colOf(s) : colOf(s)) * SQ, sy = s => BY + (flip ? 7 - rowOf(s) : rowOf(s)) * SQ;
  const sqAt = (x, y) => { const c = Math.floor((x - BX) / SQ), r = Math.floor((y - BY) / SQ); if (c < 0 || c > 7 || r < 0 || r > 7) return -1; return flip ? (7 - r) * 8 + 7 - c : r * 8 + c; };
  let LIGHT = '#ebecd0', DARK = '#739552';
  // the pieces: drawn once each into little canvases (shapes on a 100 x 100 grid)
  const SPR = {};
  function pieceShape(g, k) {
    g.beginPath();
    if (k === 'P') { g.arc(50, 30, 13, 0, TAU); g.moveTo(38, 46); g.quadraticCurveTo(50, 40, 62, 46); g.lineTo(58, 52); g.quadraticCurveTo(66, 70, 72, 80); g.lineTo(28, 80); g.quadraticCurveTo(34, 70, 42, 52); g.closePath(); }
    if (k === 'R') { g.moveTo(26, 16); g.lineTo(35, 16); g.lineTo(35, 23); g.lineTo(45, 23); g.lineTo(45, 16); g.lineTo(55, 16); g.lineTo(55, 23); g.lineTo(65, 23); g.lineTo(65, 16); g.lineTo(74, 16); g.lineTo(74, 33); g.lineTo(66, 39); g.lineTo(67, 68); g.lineTo(74, 72); g.lineTo(76, 82); g.lineTo(24, 82); g.lineTo(26, 72); g.lineTo(33, 68); g.lineTo(34, 39); g.lineTo(26, 33); g.closePath(); }
    if (k === 'N') { g.moveTo(30, 82); g.lineTo(70, 82); g.quadraticCurveTo(72, 60, 64, 46); g.quadraticCurveTo(72, 30, 62, 16); g.lineTo(56, 8); g.lineTo(52, 16); g.quadraticCurveTo(36, 16, 26, 36); g.lineTo(22, 48); g.quadraticCurveTo(22, 56, 30, 56); g.quadraticCurveTo(38, 52, 44, 46); g.quadraticCurveTo(44, 58, 34, 66); g.closePath(); }
    if (k === 'B') { g.arc(50, 12, 6, 0, TAU); g.moveTo(50, 18); g.quadraticCurveTo(70, 34, 64, 54); g.lineTo(60, 60); g.lineTo(66, 70); g.lineTo(72, 82); g.lineTo(28, 82); g.lineTo(34, 70); g.lineTo(40, 60); g.lineTo(36, 54); g.quadraticCurveTo(30, 34, 50, 18); g.closePath(); }
    if (k === 'Q') { for (const [x, y] of [[18, 26], [33, 16], [50, 12], [67, 16], [82, 26]]) { g.moveTo(x + 6, y); g.arc(x, y, 6, 0, TAU); } g.moveTo(22, 32); g.lineTo(32, 64); g.lineTo(30, 70); g.lineTo(26, 82); g.lineTo(74, 82); g.lineTo(70, 70); g.lineTo(68, 64); g.lineTo(78, 32); g.lineTo(64, 52); g.lineTo(60, 22); g.lineTo(50, 50); g.lineTo(40, 22); g.lineTo(36, 52); g.closePath(); }
    if (k === 'K') { g.moveTo(46, 4); g.lineTo(54, 4); g.lineTo(54, 12); g.lineTo(62, 12); g.lineTo(62, 20); g.lineTo(54, 20); g.lineTo(54, 28); g.quadraticCurveTo(80, 24, 80, 42); g.quadraticCurveTo(80, 56, 68, 64); g.lineTo(70, 70); g.lineTo(74, 82); g.lineTo(26, 82); g.lineTo(30, 70); g.lineTo(32, 64); g.quadraticCurveTo(20, 56, 20, 42); g.quadraticCurveTo(20, 24, 46, 28); g.lineTo(46, 20); g.lineTo(38, 20); g.lineTo(38, 12); g.lineTo(46, 12); g.closePath(); }
  }
  // the Classic piece set (cburnett, from lichess.org, by Colin M.L. Burnett, GPLv2+): the same pieces as the chess site
  const SVG = {
    wk: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 style=%22color-scheme:light only%22 viewBox=%220 0 45 45%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22 stroke=%22%23000%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22 stroke-width=%221.5%22%3E%3Cpath stroke-linejoin=%22miter%22 d=%22M22.5 11.63V6M20 8h5%22/%3E%3Cpath fill=%22%23fff%22 stroke-linecap=%22butt%22 stroke-linejoin=%22miter%22 d=%22M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5%22/%3E%3Cpath fill=%22%23fff%22 d=%22M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10z%22/%3E%3Cpath d=%22M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0%22/%3E%3C/g%3E%3C/svg%3E',
    wq: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 style=%22color-scheme:light only%22 width=%2245%22 height=%2245%22 viewBox=%220 0 45 45%22%3E%3Cg fill=%22%23fff%22 fill-rule=%22evenodd%22 stroke=%22%23000%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22 stroke-width=%221.5%22%3E%3Cpath d=%22M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0m16.5-4.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0%22/%3E%3Cpath stroke-linecap=%22butt%22 d=%22M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14z%22/%3E%3Cpath stroke-linecap=%22butt%22 d=%22M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z%22/%3E%3Cpath fill=%22none%22 d=%22M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0%22/%3E%3C/g%3E%3C/svg%3E',
    wr: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 style=%22color-scheme:light only%22 width=%2245%22 height=%2245%22 viewBox=%220 0 45 45%22%3E%3Cg fill=%22%23fff%22 fill-rule=%22evenodd%22 stroke=%22%23000%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22 stroke-width=%221.5%22%3E%3Cpath stroke-linecap=%22butt%22 d=%22M9 39h27v-3H9zm3-3v-4h21v4zm-1-22V9h4v2h5V9h5v2h5V9h4v5%22/%3E%3Cpath d=%22m34 14-3 3H14l-3-3%22/%3E%3Cpath stroke-linecap=%22butt%22 stroke-linejoin=%22miter%22 d=%22M31 17v12.5H14V17%22/%3E%3Cpath d=%22m31 29.5 1.5 2.5h-20l1.5-2.5%22/%3E%3Cpath fill=%22none%22 stroke-linejoin=%22miter%22 d=%22M11 14h23%22/%3E%3C/g%3E%3C/svg%3E',
    wb: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 style=%22color-scheme:light only%22 width=%2245%22 height=%2245%22 viewBox=%220 0 45 45%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22 stroke=%22%23000%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22 stroke-width=%221.5%22%3E%3Cg fill=%22%23fff%22 stroke-linecap=%22butt%22%3E%3Cpath d=%22M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.94 3-2 3-2z%22/%3E%3Cpath d=%22M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z%22/%3E%3Cpath d=%22M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z%22/%3E%3C/g%3E%3Cpath stroke-linejoin=%22miter%22 d=%22M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5%22/%3E%3C/g%3E%3C/svg%3E',
    wn: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 style=%22color-scheme:light only%22 width=%2245%22 height=%2245%22 viewBox=%220 0 45 45%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22 stroke=%22%23000%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22 stroke-width=%221.5%22%3E%3Cpath fill=%22%23fff%22 d=%22M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21%22/%3E%3Cpath fill=%22%23fff%22 d=%22M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3%22/%3E%3Cpath fill=%22%23000%22 d=%22M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0m5.433-9.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5%22/%3E%3C/g%3E%3C/svg%3E',
    wp: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 style=%22color-scheme:light only%22 width=%2245%22 height=%2245%22 viewBox=%220 0 45 45%22%3E%3Cpath fill=%22%23fff%22 stroke=%22%23000%22 stroke-linecap=%22round%22 stroke-width=%221.5%22 d=%22M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z%22/%3E%3C/svg%3E',
    bk: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 style=%22color-scheme:light only%22 viewBox=%220 0 45 45%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22 stroke=%22%23000%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22 stroke-width=%221.5%22%3E%3Cpath stroke-linejoin=%22miter%22 d=%22M22.5 11.6V6%22/%3E%3Cpath fill=%22%23000%22 stroke-linecap=%22butt%22 stroke-linejoin=%22miter%22 d=%22M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5%22/%3E%3Cpath fill=%22%23000%22 d=%22M11.5 37a22.3 22.3 0 0 0 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10z%22/%3E%3Cpath stroke-linejoin=%22miter%22 d=%22M20 8h5%22/%3E%3Cpath stroke=%22%23ececec%22 d=%22M32 29.5s8.5-4 6-9.7C34.1 14 25 18 22.5 24.6v2.1-2.1C20 18 9.9 14 7 19.9c-2.5 5.6 4.8 9 4.8 9%22/%3E%3Cpath stroke=%22%23ececec%22 d=%22M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0%22/%3E%3C/g%3E%3C/svg%3E',
    bq: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 style=%22color-scheme:light only%22 width=%2245%22 height=%2245%22 viewBox=%220 0 45 45%22%3E%3Cg fill-rule=%22evenodd%22 stroke=%22%23000%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22 stroke-width=%221.5%22%3E%3Cg stroke=%22none%22%3E%3Ccircle cx=%226%22 cy=%2212%22 r=%222.75%22/%3E%3Ccircle cx=%2214%22 cy=%229%22 r=%222.75%22/%3E%3Ccircle cx=%2222.5%22 cy=%228%22 r=%222.75%22/%3E%3Ccircle cx=%2231%22 cy=%229%22 r=%222.75%22/%3E%3Ccircle cx=%2239%22 cy=%2212%22 r=%222.75%22/%3E%3C/g%3E%3Cpath stroke-linecap=%22butt%22 d=%22M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5z%22/%3E%3Cpath stroke-linecap=%22butt%22 d=%22M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z%22/%3E%3Cpath fill=%22none%22 stroke-linecap=%22butt%22 d=%22M11 38.5a35 35 1 0 0 23 0%22/%3E%3Cpath fill=%22none%22 stroke=%22%23ececec%22 d=%22M11 29a35 35 1 0 1 23 0m-21.5 2.5h20m-21 3a35 35 1 0 0 22 0m-23 3a35 35 1 0 0 24 0%22/%3E%3C/g%3E%3C/svg%3E',
    br: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 style=%22color-scheme:light only%22 width=%2245%22 height=%2245%22 viewBox=%220 0 45 45%22%3E%3Cg fill-rule=%22evenodd%22 stroke=%22%23000%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22 stroke-width=%221.5%22%3E%3Cpath stroke-linecap=%22butt%22 d=%22M9 39h27v-3H9zm3.5-7 1.5-2.5h17l1.5 2.5zm-.5 4v-4h21v4z%22/%3E%3Cpath stroke-linecap=%22butt%22 stroke-linejoin=%22miter%22 d=%22M14 29.5v-13h17v13z%22/%3E%3Cpath stroke-linecap=%22butt%22 d=%22M14 16.5 11 14h23l-3 2.5zM11 14V9h4v2h5V9h5v2h5V9h4v5z%22/%3E%3Cpath fill=%22none%22 stroke=%22%23ececec%22 stroke-linejoin=%22miter%22 stroke-width=%221%22 d=%22M12 35.5h21m-20-4h19m-18-2h17m-17-13h17M11 14h23%22/%3E%3C/g%3E%3C/svg%3E',
    bb: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 style=%22color-scheme:light only%22 width=%2245%22 height=%2245%22 viewBox=%220 0 45 45%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22 stroke=%22%23000%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22 stroke-width=%221.5%22%3E%3Cg fill=%22%23000%22 stroke-linecap=%22butt%22%3E%3Cpath d=%22M9 36c3.4-1 10.1.4 13.5-2 3.4 2.4 10.1 1 13.5 2 0 0 1.6.5 3 2-.7 1-1.6 1-3 .5-3.4-1-10.1.5-13.5-1-3.4 1.5-10.1 0-13.5 1-1.4.5-2.3.5-3-.5 1.4-2 3-2 3-2z%22/%3E%3Cpath d=%22M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z%22/%3E%3Cpath d=%22M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z%22/%3E%3C/g%3E%3Cpath stroke=%22%23ececec%22 stroke-linejoin=%22miter%22 d=%22M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5%22/%3E%3C/g%3E%3C/svg%3E',
    bn: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 style=%22color-scheme:light only%22 width=%2245%22 height=%2245%22 viewBox=%220 0 45 45%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22 stroke=%22%23000%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22 stroke-width=%221.5%22%3E%3Cpath fill=%22%23000%22 d=%22M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21%22/%3E%3Cpath fill=%22%23000%22 d=%22M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-1-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-2 2.5-3c1 0 1 3 1 3%22/%3E%3Cpath fill=%22%23ececec%22 stroke=%22%23ececec%22 d=%22M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0m5.43-9.75a.5 1.5 30 1 1-.86-.5.5 1.5 30 1 1 .86.5%22/%3E%3Cpath fill=%22%23ececec%22 stroke=%22none%22 d=%22m24.55 10.4-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34s-5.79-6.64-9.19-7.16z%22/%3E%3C/g%3E%3C/svg%3E',
    bp: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 style=%22color-scheme:light only%22 width=%2245%22 height=%2245%22 viewBox=%220 0 45 45%22%3E%3Cpath stroke=%22%23000%22 stroke-linecap=%22round%22 stroke-width=%221.5%22 d=%22M22.5 9a4 4 0 0 0-3.22 6.38 6.48 6.48 0 0 0-.87 10.65c-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47a6.46 6.46 0 0 0-.87-10.65A4.01 4.01 0 0 0 22.5 9z%22/%3E%3C/svg%3E'
  };
  const IMG = {};
  for (const k in SVG) { const im = new Image(); im.onload = () => { delete SPR[(k[0]) + k[1].toUpperCase()]; }; im.src = SVG[k]; IMG[k] = im; }
  function sprite(p) {
    if (SPR[p]) return SPR[p];
    const im = IMG[p[0] + p[1].toLowerCase()];
    if (im && im.complete && im.naturalWidth) { const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); g.drawImage(im, 4, 4, 152, 152); return (SPR[p] = c); }
    const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); g.scale(1.6, 1.6);
    const w = p[0] === 'w';
    // a soft shadow under the piece
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(50, 86, 28, 6, 0, 0, TAU); g.fill();
    pieceShape(g, p[1]);
    const gr = g.createLinearGradient(20, 0, 80, 90); if (w) { gr.addColorStop(0, '#ffffff'); gr.addColorStop(.55, '#f1ece0'); gr.addColorStop(1, '#c9bfa8'); } else { gr.addColorStop(0, '#6a6470'); gr.addColorStop(.5, '#2e2a33'); gr.addColorStop(1, '#15131a'); }
    g.fillStyle = gr; g.fill('evenodd'); g.lineJoin = 'round'; g.lineWidth = 3.2; g.strokeStyle = w ? '#2a2620' : '#0a090c'; g.stroke();
    // details: a light edge and the little marks that make each piece read at a glance
    g.lineWidth = 2.4; g.strokeStyle = w ? 'rgba(42,38,32,.75)' : 'rgba(255,255,255,.4)'; g.beginPath();
    if (p[1] === 'R') { g.moveTo(34, 39); g.lineTo(66, 39); g.moveTo(33, 68); g.lineTo(67, 68); }
    if (p[1] === 'B') { g.moveTo(54, 30); g.lineTo(46, 42); g.moveTo(36, 60); g.lineTo(64, 60); }
    if (p[1] === 'Q' || p[1] === 'K') { g.moveTo(31, 66); g.quadraticCurveTo(50, 60, 69, 66); }
    if (p[1] === 'N') { g.moveTo(52, 26); g.arc(50, 26, 2.5, 0, TAU); g.moveTo(58, 20); g.quadraticCurveTo(66, 34, 62, 48); }
    if (p[1] === 'P') { g.moveTo(40, 54); g.lineTo(60, 54); }
    g.stroke();
    g.globalAlpha = .45; g.strokeStyle = w ? '#ffffff' : '#9a92a8'; g.lineWidth = 2; g.beginPath(); g.moveTo(36, 78); g.lineTo(64, 78); g.stroke(); g.globalAlpha = 1;
    return (SPR[p] = c);
  }
  // the equipped piece skin (classic is the plain picture)
  const pieceImg = p => { const e = K.save.cg && K.save.cg.eq, sk = e && e.skin; return sk && sk !== 'classic' ? skinned(p, sk) : sprite(p); };
  const drawPiece = (g, p, x, y, s = 1, a = 1) => { if (!p) return; g.globalAlpha = a; const z = SQ * s; g.drawImage(pieceImg(p), x + (SQ - z) / 2, y + (SQ - z) / 2 + 2, z, z); g.globalAlpha = 1; };

  /* traps */
  function drawBomb(g, x, y, t, T) {
    const sh = t <= 1 ? 2.5 : 0, cx = x + SQ / 2 + Math.sin(T * 47) * sh, cy = y + SQ / 2 + 6 + Math.cos(T * 53) * sh, pulse = 1 + (t <= 1 ? .08 * Math.sin(T * 18) : .03 * Math.sin(T * 6));
    if (t <= 1) { const gr = g.createRadialGradient(cx, cy, 4, cx, cy, 44); gr.addColorStop(0, 'rgba(255,60,30,' + (.35 + .25 * Math.sin(T * 18)) + ')'); gr.addColorStop(1, 'rgba(255,60,30,0)'); g.fillStyle = gr; g.fillRect(cx - 44, cy - 44, 88, 88); }
    g.save(); g.translate(cx, cy); g.scale(pulse, pulse);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, 22, 20, 5, 0, 0, TAU); g.fill();
    const gr = g.createRadialGradient(-7, -8, 2, 0, 0, 22); gr.addColorStop(0, '#6a6a7a'); gr.addColorStop(.4, '#2a2a34'); gr.addColorStop(1, '#0a0a10'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.fill();
    g.fillStyle = '#3a3a44'; g.fillRect(-6, -27, 12, 8); g.strokeStyle = '#a07a4a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -27); g.quadraticCurveTo(8, -36, 14, -32); g.stroke();
    // the spark at the end of the fuse
    for (let i = 0; i < 5; i++) { const a = T * 20 + i * 1.3, r = 3 + (i % 3) * 2; g.fillStyle = i % 2 ? '#ffd23f' : '#ff7a2a'; g.fillRect(14 + Math.cos(a) * r - 1.5, -32 + Math.sin(a) * r - 1.5, 3, 3); }
    g.restore();
    rr(g, x + SQ - 28, y + 4, 24, 24, 12); g.fillStyle = t <= 1 ? '#ff5a3a' : '#1b1a24'; g.fill(); txt(g, String(t), x + SQ - 16, y + 17, HF(15), '#ffffff', 'center');
  }
  function drawGlue(g, x, y, T) {
    const cx = x + SQ / 2, cy = y + SQ / 2 + 10;
    g.fillStyle = 'rgba(60,200,80,.55)'; g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, r = 26 + Math.sin(a * 3 + 1) * 5 + Math.sin(T * 2 + i) * 1.2; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .55); } g.closePath(); g.fill();
    g.fillStyle = 'rgba(160,255,140,.7)'; for (let i = 0; i < 3; i++) { const q = (T * .6 + i / 3) % 1; g.beginPath(); g.arc(cx - 12 + i * 12, cy - q * 6, 2 + (1 - q) * 2, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(cx - 8, cy - 5, 7, 2.5, -.3, 0, TAU); g.fill();
  }
  function drawSnare(g, x, y, t, T) {
    const cx = x + SQ / 2, cy = y + SQ / 2;
    g.save(); g.translate(cx, cy);
    g.strokeStyle = 'rgba(255,210,63,.85)'; g.lineWidth = 4; g.setLineDash([8, 6]); g.lineDashOffset = -T * 20; g.strokeRect(-SQ / 2 + 5, -SQ / 2 + 5, SQ - 10, SQ - 10); g.setLineDash([]);
    // a toothed trap seen from above
    g.strokeStyle = '#8a8f9a'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.stroke();
    g.fillStyle = '#c8ccd4'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 19, Math.sin(a) * 19); g.lineTo(Math.cos(a + .14) * 9, Math.sin(a + .14) * 9); g.lineTo(Math.cos(a + .28) * 19, Math.sin(a + .28) * 19); g.fill(); }
    g.fillStyle = '#4a4e58'; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill();
    g.restore();
    rr(g, x + 4, y + SQ - 22, 22, 18, 9); g.fillStyle = '#1b1a24'; g.fill(); txt(g, String(t), x + 15, y + SQ - 13, HF(12), '#ffd23f', 'center');
  }
  function drawStuck(g, x, y, n, T) {
    g.strokeStyle = 'rgba(110,224,110,.65)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { const bx = x + SQ / 2 - 20 + i * 10, h = 14 + Math.sin(T * 2.2 + i * 1.7) * 6; g.beginPath(); g.moveTo(bx, y + SQ - 12); g.quadraticCurveTo(bx + Math.sin(T * 3 + i) * 5, y + SQ - 12 - h * .6, bx + 2, y + SQ - 12 - h); g.stroke(); }
    g.fillStyle = 'rgba(60,200,80,.6)'; g.beginPath(); g.ellipse(x + SQ / 2, y + SQ - 14, 30, 9, 0, 0, TAU); g.fill();
    for (let i = 0; i < 4; i++) { const dx = -18 + i * 12, h = 6 + Math.sin(T * 2 + i) * 2; g.fillRect(x + SQ / 2 + dx, y + SQ - 18 - h, 3, h); }
    rr(g, x + SQ - 30, y + SQ - 24, 26, 20, 10); g.fillStyle = '#2a7a2a'; g.fill(); txt(g, '×' + n, x + SQ - 17, y + SQ - 14, HF(11), '#ffffff', 'center');
  }

  /* effects: particles and rings in world space */
  const FX = [];
  function fx(o) { if (FX.length < 500) FX.push(Object.assign({ t: 0, life: 1, vx: 0, vy: 0, g: 0, s: 4, c: '#fff', k: 'sq' }, o)); }
  function boom(x, y) {
    fx({ k: 'ring', x, y, life: .5, s: 10, c: '#ffd23f' }); fx({ k: 'ring', x, y, life: .7, s: 6, c: '#ff7a2a' }); fx({ k: 'flash', x, y, life: .25, s: 150 });
    for (let i = 0; i < 40; i++) { const a = R() * TAU, v = 80 + R() * 380; fx({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 500, life: .5 + R() * .6, s: 3 + R() * 6, c: ['#ffd23f', '#ff7a2a', '#ff3a2a', '#ffffff'][i % 4] }); }
    for (let i = 0; i < 14; i++) { const a = R() * TAU, v = 20 + R() * 60; fx({ k: 'smoke', x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: Math.cos(a) * v, vy: -30 - R() * 40, life: 1.2 + R(), s: 18 + R() * 20, c: '#3a3640' }); }
    K.shake(14); K.noise(.5, .35, 300); K.sfx(70, .5, 'sawtooth', .15, -40);
  }
  function burst(x, y, cols, n = 18, v = 220) { for (let i = 0; i < n; i++) { const a = R() * TAU, s = v * (.3 + R()); fx({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, g: 400, life: .4 + R() * .4, s: 3 + R() * 4, c: cols[i % cols.length] }); } }
  function stepFx(dt) { for (let i = FX.length - 1; i >= 0; i--) { const q = FX[i]; q.t += dt; if (q.t > q.life) { FX.splice(i, 1); continue; } q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; } }
  function drawFx(g) {
    for (const q of FX) { const k = q.t / q.life, a = 1 - k;
      if (drawFx2(g, q, k, a)) continue;
      if (q.k === 'ring') { g.strokeStyle = q.c; g.globalAlpha = a; g.lineWidth = q.s * a + 1; g.beginPath(); g.arc(q.x, q.y, 20 + ease(k) * 130, 0, TAU); g.stroke(); }
      else if (q.k === 'flash') { const gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.s); gr.addColorStop(0, 'rgba(255,240,200,' + a + ')'); gr.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = gr; g.globalAlpha = 1; g.fillRect(q.x - q.s, q.y - q.s, q.s * 2, q.s * 2); }
      else if (q.k === 'smoke') { g.globalAlpha = a * .6; g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.s * (1 + k), 0, TAU); g.fill(); }
      else if (q.k === 'text') { g.globalAlpha = a; txt(g, q.s, q.x, q.y - ease(k) * 40, HF(q.z || 22), q.c, 'center'); }
      else { g.globalAlpha = a; g.fillStyle = q.c; g.fillRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s); } }
    g.globalAlpha = 1;
  }
  const say = (s, x, y, c, z) => fx({ k: 'text', s, x, y, c: c || '#ffffff', z, life: 1.4 });
