/* © 2026 Soghal Ramprasad. All rights reserved. */
'use strict';

const LOGICAL = 720;            // drawing coordinate space
const C = LOGICAL / 2;
const R_OUTER = 310, R_RASHI = 250, R_INNER = 190, R_NAK_LABEL = 335;
const R_CARDINAL_LABEL = 158;   // inside the ecliptic circle, clear of the rāśi labels

// Colours come from CSS custom properties (css/style.css) so the palette lives in one place.
let THEME = {};
function loadTheme() {
  const cs = getComputedStyle(document.documentElement);
  const get = n => cs.getPropertyValue('--' + n).trim();
  THEME = {};
  ['canvas-bg', 'ring', 'nak', 'rashi', 'earth', 'eq', 'sol', 'accent', 'text'].forEach(n => { THEME[n] = get(n); });
}
function alpha(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function setupCanvas(canvas, ctx) {
  loadTheme();
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth || LOGICAL;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = canvas.width;
  const scale = canvas.width / LOGICAL;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  // Keep text legible when the canvas is shown smaller than 720px
  return Math.min(1.25, Math.max(1, 560 / cssW));
}

function haloText(ctx, text, x, y, fill) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = alpha(THEME['canvas-bg'], 0.92);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function drawSky(ctx, state, textScale) {
  const fp = px => px * textScale;
  const ay = ayanamsa(state.year, state.epoch, state.rate);
  const off = state.offset;   // ring rotation, degrees anticlockwise

  ctx.clearRect(0, 0, LOGICAL, LOGICAL);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.beginPath();
  ctx.arc(C, C, R_OUTER + 20, 0, Math.PI * 2);
  ctx.fillStyle = THEME['canvas-bg'];
  ctx.fill();

  // Rāśi sectors
  for (let i = 0; i < 12; i++) {
    const s = RASHIS[i].start;
    ctx.beginPath();
    ctx.moveTo(C, C);
    ctx.arc(C, C, R_RASHI, -(s + off) * Math.PI / 180, -(s + off + 30) * Math.PI / 180, true);
    ctx.closePath();
    ctx.fillStyle = alpha(THEME.ring, i % 2 === 0 ? 0.06 : 0.02);
    ctx.fill();
  }

  const ring = (r, style, dash) => {
    ctx.beginPath();
    ctx.arc(C, C, r, 0, Math.PI * 2);
    ctx.strokeStyle = style;
    ctx.lineWidth = dash ? 1 : 1.5;
    ctx.setLineDash(dash || []);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  ring(R_OUTER, alpha(THEME.ring, 0.45));
  ring(R_RASHI, alpha(THEME.ring, 0.55));
  ring(R_INNER, alpha(THEME.ring, 0.30), [4, 4]);

  const spoke = (r1, r2, deg, style, w) => {
    const a = polar(C, C, r1, deg), b = polar(C, C, r2, deg);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = style;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  for (let i = 0; i < 27; i++) spoke(R_INNER - 10, R_OUTER, i * NAK_SPAN + off, alpha(THEME.ring, 0.22), 1);
  for (let i = 0; i < 12; i++) spoke(R_INNER - 20, R_RASHI, i * 30 + off, alpha(THEME.ring, 0.55), 1.5);

  // Nakṣatra labels
  ctx.font = fp(11) + 'px system-ui, sans-serif';
  for (let i = 0; i < 27; i++) {
    const p = polar(C, C, R_NAK_LABEL, i * NAK_SPAN + NAK_SPAN / 2 + off);
    ctx.fillStyle = THEME.nak;
    ctx.fillText(NAK_SHORT[i], p.x, p.y);
  }

  // Rāśi labels
  for (let i = 0; i < 12; i++) {
    const mid = RASHIS[i].start + 15 + off;
    const p = polar(C, C, R_RASHI - 28, mid);
    ctx.font = 'bold ' + fp(12) + 'px system-ui, sans-serif';
    ctx.fillStyle = THEME.rashi;
    ctx.fillText(RASHIS[i].name, p.x, p.y);
    const p2 = polar(C, C, R_RASHI - 42, mid);
    ctx.font = fp(9) + 'px system-ui, sans-serif';
    ctx.fillStyle = alpha(THEME.rashi, 0.75);
    ctx.fillText(RASHIS[i].eng, p2.x, p2.y);
  }

  // Equinoxes and solstices: tropical longitude k·90° sits at sidereal −ayanāṃśa + k·90°
  const points = [
    { name: 'Vernal Equinox',   lon: -ay,       color: THEME.eq },
    { name: 'Summer Solstice',  lon: -ay + 90,  color: THEME.sol },
    { name: 'Autumnal Equinox', lon: -ay + 180, color: THEME.eq },
    { name: 'Winter Solstice',  lon: -ay + 270, color: THEME.sol }
  ];

  ctx.beginPath();
  points.forEach((pt, i) => {
    const p = polar(C, C, R_INNER, pt.lon);
    i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.strokeStyle = alpha(THEME.eq, 0.35);
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  points.forEach(pt => {
    const p = polar(C, C, R_INNER, pt.lon);
    ctx.beginPath();
    ctx.moveTo(C, C);
    ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = alpha(pt.color, 0.33);
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = pt.color;
    ctx.fill();
    ctx.strokeStyle = THEME['canvas-bg'];
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  // Labels last so lines never run over them
  ctx.font = 'bold ' + fp(11) + 'px system-ui, sans-serif';
  points.forEach(pt => {
    const lp = polar(C, C, R_CARDINAL_LABEL, pt.lon);
    haloText(ctx, pt.name, lp.x, lp.y, pt.color);
  });

  // Centre
  ctx.beginPath();
  ctx.arc(C, C, 20, 0, Math.PI * 2);
  ctx.fillStyle = THEME.earth;
  ctx.fill();
  ctx.strokeStyle = alpha(THEME.earth, 0.35);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = 'bold ' + fp(10) + 'px system-ui, sans-serif';
  ctx.fillStyle = THEME['canvas-bg'];
  ctx.fillText('Earth', C, C);

  ctx.font = fp(13) + 'px system-ui, sans-serif';
  haloText(ctx, 'Precession of the Equinoxes', C, C + 44, THEME.text);
  ctx.font = 'bold ' + fp(16) + 'px system-ui, sans-serif';
  haloText(ctx, formatYear(state.year), C, C - 40, THEME.accent);
}

function renderInfo(box, state) {
  const ay = ayanamsa(state.year, state.epoch, state.rate);
  // Rings are rotated by `off`, so the equinox's longitude in the ring frame is -(ay + off)
  const ve = vernalEquinoxSidereal(ay + state.offset);
  const loc = locateLongitude(ve);
  box.innerHTML = `
    <strong>Year:</strong> ${formatYear(state.year)}<br>
    <strong>Epoch:</strong> ${EPOCH_LABELS[state.epoch + ':' + state.offset]}<br>
    <strong>Ayanāṃśa:</strong> ${ay.toFixed(2)}°<br>
    <strong>Vernal Equinox</strong> is at sidereal longitude <strong>${ve.toFixed(1)}°</strong><br>
    → inside <strong>${NAKSHATRAS[loc.nakIdx]}</strong> (Nakṣatra)<br>
    → inside <strong>${RASHIS[loc.rashiIdx].name} (${RASHIS[loc.rashiIdx].eng})</strong> at ${loc.rashiDeg.toFixed(1)}°
  `;
}
