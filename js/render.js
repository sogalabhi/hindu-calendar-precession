/* © 2026 Soghal Ramprasad. All rights reserved. */
'use strict';

const LOGICAL = 720;            // drawing coordinate space
const C = LOGICAL / 2;
const R_OUTER = 310, R_RASHI = 250, R_INNER = 190, R_NAK_LABEL = 335;
const R_CARDINAL_LABEL = 158;   // inside the ecliptic circle, clear of the rāśi labels
const RAD = Math.PI / 180;

// Seasons model (seasons.html sets <body data-model="seasons">)
const SHOW_SEASONS = document.body.dataset.model === 'seasons';
const R_SEASON = 92, SEASON_W = 22;    // ṛtu band (81–103), clear of the widest cardinal label at R_CARDINAL_LABEL
const R_APSIS_LABEL = 62;              // between Earth and the ṛtu band

// Colours come from CSS custom properties (css/style.css) so the palette lives in one place.
let THEME = {};
function loadTheme() {
  const cs = getComputedStyle(document.documentElement);
  const get = n => cs.getPropertyValue('--' + n).trim();
  THEME = {};
  ['canvas-bg', 'ring', 'nak', 'rashi', 'earth', 'eq', 'sol', 'accent', 'text', 'apsis',
   'rtu1', 'rtu2', 'rtu3', 'rtu4', 'rtu5', 'rtu6'].forEach(n => { THEME[n] = get(n); });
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

// Text centred at a point and laid along the circle's tangent, turned so it never reads upside down.
function arcText(ctx, text, r, deg, fill) {
  const d = norm360(deg);
  const p = polar(C, C, r, d);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate((90 - d) * RAD + (d > 180 ? Math.PI : 0));
  haloText(ctx, text, 0, 0, fill);
  ctx.restore();
}

function diamond(ctx, x, y, size, fill, stroke, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y - size); ctx.lineTo(x + size, y); ctx.lineTo(x, y + size); ctx.lineTo(x - size, y);
  ctx.closePath();
  ctx.fillStyle = filled ? fill : stroke;
  ctx.fill();
  ctx.strokeStyle = filled ? stroke : fill;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawSky(ctx, state, view) {
  // Font size in logical px: `base` normally; in compact mode, whatever renders at `minPx` on screen.
  const fs = (base, minPx) => view.compact ? minPx * LOGICAL / view.cssW : base * view.textScale;
  const font = (weight, base, minPx) => `${weight} ${fs(base, minPx)}px system-ui, sans-serif`.trim();
  const ay = ayanamsa(state.year, state.epoch, state.rate);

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
    ctx.arc(C, C, R_RASHI, -s * Math.PI / 180, -(s + 30) * Math.PI / 180, true);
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
  for (let i = 0; i < 27; i++) spoke(R_INNER - 10, R_OUTER, i * NAK_SPAN, alpha(THEME.ring, 0.22), 1);
  for (let i = 0; i < 12; i++) spoke(R_INNER - 20, R_RASHI, i * 30, alpha(THEME.ring, 0.55), 1.5);

  // Equinoxes and solstices: tropical longitude k·90° sits at sidereal −ayanāṃśa + k·90°
  const points = [
    { name: 'Vernal Equinox',   short: 'VE', lon: -ay,       color: THEME.eq },
    { name: 'Summer Solstice',  short: 'SS', lon: -ay + 90,  color: THEME.sol },
    { name: 'Autumnal Equinox', short: 'AE', lon: -ay + 180, color: THEME.eq },
    { name: 'Winter Solstice',  short: 'WS', lon: -ay + 270, color: THEME.sol }
  ];

  // Six ṛtus, 60° each from the winter solstice, moving with it
  const ws = -ay + 270;
  if (SHOW_SEASONS) {
    RTUS.forEach((r, i) => {
      const a0 = ws + i * 60;
      ctx.beginPath();
      ctx.arc(C, C, R_SEASON, -a0 * RAD, -(a0 + 60) * RAD, true);
      ctx.strokeStyle = alpha(THEME[r.key], 0.42);
      ctx.lineWidth = SEASON_W;
      ctx.stroke();
    });
    for (let i = 0; i < 6; i++) spoke(R_SEASON - SEASON_W / 2, R_SEASON + SEASON_W / 2, ws + i * 60, THEME['canvas-bg'], 2);
  }

  // Perihelion and aphelion: the Sun's position on the ecliptic at Earth's nearest and farthest point
  const periTrop = perihelionTropical(state.year, state.rate);
  const apsides = [
    { name: 'Perihelion', short: 'Peri', lon: periTrop - ay,       filled: true },
    { name: 'Aphelion',   short: 'Aph',  lon: periTrop - ay + 180, filled: false }
  ];

  // Marker lines are drawn before any text, so label halos can mask them.
  if (SHOW_SEASONS) {
    const a = polar(C, C, R_INNER, apsides[0].lon), b = polar(C, C, R_INNER, apsides[1].lon);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = alpha(THEME.apsis, 0.55);
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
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
    const p = polar(C, C, R_NAK_LABEL, i * NAK_SPAN + NAK_SPAN / 2);
    ctx.fillStyle = THEME.nak;
    ctx.fillText(view.compact ? String(i + 1) : NAK_SHORT[i], p.x, p.y);
  }

  // Rāśi labels, with a halo so the marker lines never strike through them
  for (let i = 0; i < 12; i++) {
    const mid = RASHIS[i].start + 15;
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

  if (SHOW_SEASONS) {
    ctx.font = font('bold', 11, 10);
    RTUS.forEach((r, i) => arcText(ctx, r.name, R_SEASON, ws + i * 60 + 30, THEME[r.key]));

    apsides.forEach(ap => {
      const p = polar(C, C, R_INNER, ap.lon);
      diamond(ctx, p.x, p.y, 6.5, THEME.apsis, THEME['canvas-bg'], ap.filled);
    });
    ctx.font = font('bold', 10, 10);
    apsides.forEach(ap => {
      const lp = polar(C, C, R_APSIS_LABEL, ap.lon);
      haloText(ctx, view.compact ? ap.short : ap.name, lp.x, lp.y, THEME.apsis);
    });
  }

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
  }
  if (!view.compact && !SHOW_SEASONS) {
    ctx.font = font('', 13, 13);
    haloText(ctx, 'Precession of the Equinoxes', C, C + 44, THEME.text);
  }
  ctx.font = font('bold', 16, 14);
  haloText(ctx, formatYear(state.year), C, C - 40, THEME.accent);
}

function renderInfo(box, state) {
  const ay = ayanamsa(state.year, state.epoch, state.rate);
  const ve = vernalEquinoxSidereal(ay);
  const loc = locateLongitude(ve);
  box.innerHTML = `
    <strong>Year:</strong> ${formatYear(state.year)}<br>
    <strong>Epoch:</strong> ${EPOCH_LABELS[state.epoch]}<br>
    <strong>Ayanāṃśa:</strong> ${ay.toFixed(2)}°<br>
    <strong>Vernal Equinox</strong> is at sidereal longitude <strong>${ve.toFixed(1)}°</strong><br>
    → inside <strong>${NAKSHATRAS[loc.nakIdx]}</strong> (Nakṣatra)<br>
    → inside <strong>${RASHIS[loc.rashiIdx].name} (${RASHIS[loc.rashiIdx].eng})</strong> at ${loc.rashiDeg.toFixed(1)}°
  `;
  if (SHOW_SEASONS) box.innerHTML += seasonsInfo(state, ay);
}

function seasonsInfo(state, ay) {
  const where = lon => {
    const l = locateLongitude(lon);
    return `${NAKSHATRAS[l.nakIdx]} / ${RASHIS[l.rashiIdx].name}`;
  };
  const ws = norm360(-ay + 270);
  const periTrop = norm360(perihelionTropical(state.year, state.rate));
  const periSid = norm360(periTrop - ay);
  const sep = signed180(periTrop - 270);
  const rows = RTUS.map((r, i) => {
    const start = norm360(ws + i * 60);
    return `<tr title="${r.eng}"><td><span class="swatch" style="background:var(--${r.key})"></span>${r.name}</td>`
         + `<td>${start.toFixed(1)}°</td><td>${NAKSHATRAS[locateLongitude(start).nakIdx]}</td></tr>`;
  }).join('');
  return `
    <hr>
    <strong>Winter Solstice</strong> at sidereal ${ws.toFixed(1)}° → ${where(ws)}<br>
    <strong>Perihelion</strong>: tropical ${periTrop.toFixed(1)}°, sidereal ${periSid.toFixed(1)}° (${where(periSid)})<br>
    → ${Math.abs(sep).toFixed(1)}° ${sep >= 0 ? 'after' : 'before'} the Winter Solstice
    <table class="rtu-table">
      <thead><tr><th>Ṛtu begins</th><th>at</th><th>in Nakṣatra</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}
