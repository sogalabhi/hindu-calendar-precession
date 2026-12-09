/* © 2026 Soghal Ramprasad. All rights reserved. */
'use strict';

const NAK_SPAN = 360 / 27;

// Ayanāṃśa in degrees: tropical longitude = sidereal longitude + ayanāṃśa.
function ayanamsa(year, epoch, rateArcsec) {
  return (year - epoch) * (rateArcsec / 3600);
}

// The vernal equinox (tropical 0°) sits at sidereal longitude −ayanāṃśa.
function vernalEquinoxSidereal(ay) {
  return (((-ay) % 360) + 360) % 360;
}

function locateLongitude(lon) {
  const l = ((lon % 360) + 360) % 360;
  return {
    nakIdx: Math.min(26, Math.floor(l / NAK_SPAN)),
    rashiIdx: Math.min(11, Math.floor(l / 30)),
    rashiDeg: l % 30
  };
}

function formatYear(y) {
  if (y > 0) return y + ' CE';
  if (y === 0) return 'Year 0';
  return Math.abs(y) + ' BCE';
}

// Screen position for a sidereal longitude: 0° at 3 o'clock, increasing counter-clockwise.
function polar(cx, cy, r, deg) {
  const rad = deg * Math.PI / 180;
  return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
}

// "285:-8" -> { epoch: 285, offset: -8 }; a bare "490" means no ring offset.
function parseEpochKey(key) {
  const [e, o] = String(key).split(':');
  return { epoch: Number(e), offset: Number(o || 0) };
}
