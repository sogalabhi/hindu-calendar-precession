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

// Below this CSS width the diagram switches to a compact layout (numbers, short labels)
// because full names would render at an unreadable size.
const COMPACT_BELOW = 520;

function setupCanvas(canvas, ctx) {
  loadTheme();
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth || LOGICAL;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = canvas.width;
  const scale = canvas.width / LOGICAL;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  return { cssW, compact: cssW < COMPACT_BELOW, textScale: Math.min(1.25, Math.max(1, 560 / cssW)) };
}

function haloText(ctx, text, x, y, fill) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = alpha(THEME['canvas-bg'], 0.92);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function drawSky(ctx, state, view) {
  // Font size in logical px: `base` normally; in compact mode, whatever renders at `minPx` on screen.
  const fs = (base, minPx) => view.compact ? minPx * LOGICAL / view.cssW : base * view.textScale;
  const font = (weight, base, minPx) => `${weight} ${fs(base, minPx)}px system-ui, sans-serif`.trim();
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

  // Equinoxes and solstices: tropical longitude k·90° sits at sidereal −ayanāṃśa + k·90°
  const points = [
    { name: 'Vernal Equinox',   short: 'VE', lon: -ay,       color: THEME.eq },
    { name: 'Summer Solstice',  short: 'SS', lon: -ay + 90,  color: THEME.sol },
    { name: 'Autumnal Equinox', short: 'AE', lon: -ay + 180, color: THEME.eq },
    { name: 'Winter Solstice',  short: 'WS', lon: -ay + 270, color: THEME.sol }
  ];

  // Marker lines are drawn before any text, so label halos can mask them.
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
  });

  // Nakṣatra labels (compact: numbers 1–27)
  ctx.font = font('', 11, 10);
  for (let i = 0; i < 27; i++) {
    const p = polar(C, C, R_NAK_LABEL, i * NAK_SPAN + NAK_SPAN / 2 + off);
    ctx.fillStyle = THEME.nak;
    ctx.fillText(view.compact ? String(i + 1) : NAK_SHORT[i], p.x, p.y);
  }

  // Rāśi labels, with a halo so the marker lines never strike through them
  for (let i = 0; i < 12; i++) {
    const mid = RASHIS[i].start + 15 + off;
    ctx.font = font('bold', 12, 10);
    if (view.compact) {
      const p = polar(C, C, R_RASHI - 38, mid);
      haloText(ctx, RASHIS[i].name, p.x, p.y, THEME.rashi);
    } else {
      // Name with the English sign stacked directly beneath it on screen (not radially),
      // so the two never collide near 3 and 9 o'clock.
      const p = polar(C, C, R_RASHI - 36, mid);
      haloText(ctx, RASHIS[i].name, p.x, p.y - 7, THEME.rashi);
      ctx.font = font('', 9, 9);
      haloText(ctx, RASHIS[i].eng, p.x, p.y + 7, alpha(THEME.rashi, 0.85));
    }
  }

  // Marker dots, then their labels on top (compact: VE / SS / AE / WS)
  points.forEach(pt => {
    const p = polar(C, C, R_INNER, pt.lon);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = pt.color;
    ctx.fill();
    ctx.strokeStyle = THEME['canvas-bg'];
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  ctx.font = font('bold', 11, 10);
  points.forEach(pt => {
    const lp = polar(C, C, R_CARDINAL_LABEL, pt.lon);
    haloText(ctx, view.compact ? pt.short : pt.name, lp.x, lp.y, pt.color);
  });

  // Centre
  ctx.beginPath();
  ctx.arc(C, C, 20, 0, Math.PI * 2);
  ctx.fillStyle = THEME.earth;
  ctx.fill();
  ctx.strokeStyle = alpha(THEME.earth, 0.35);
  ctx.lineWidth = 3;
  ctx.stroke();
  if (!view.compact) {
    ctx.font = font('bold', 10, 10);
    ctx.fillStyle = THEME['canvas-bg'];
    ctx.fillText('Earth', C, C);
    ctx.font = font('', 13, 13);
    haloText(ctx, 'Precession of the Equinoxes', C, C + 44, THEME.text);
  }
  ctx.font = font('bold', 16, 14);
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
