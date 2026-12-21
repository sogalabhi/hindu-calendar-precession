/* © 2026 Soghal Ramprasad. All rights reserved. */
'use strict';

// Slider / input range (years; negative = BCE)
const YEAR_MIN = -7000;
const YEAR_MAX = 3000;

// Animation speed in years per second
const ANIM_YEARS_PER_SEC = 900;

// Nakṣatras in order from Aśvinī at 0° sidereal (each 13°20′)
const NAKSHATRAS = [
  "Aśvinī", "Bharaṇī", "Kṛttikā", "Rohiṇī", "Mṛgaśīrṣa",
  "Ārdrā", "Punarvasu", "Puṣya", "Āśleṣā", "Maghā",
  "Pūrva Phalgunī", "Uttara Phalgunī", "Hasta", "Citrā", "Svātī",
  "Viśākhā", "Anurādhā", "Jyeṣṭhā", "Mūla", "Pūrvāṣāḍhā",
  "Uttarāṣāḍhā", "Śravaṇa", "Dhaniṣṭhā", "Śatabhiṣaj", "Pūrva Bhādrapadā",
  "Uttara Bhādrapadā", "Revatī"
];

// Short ASCII labels for the diagram ring
const NAK_SHORT = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashirsha",
  "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha",
  "P Phalguni", "U Phalguni", "Hasta", "Chitra", "Swati",
  "Vishakha", "Anuradha", "Jyeshtha", "Mula", "P Ashadha",
  "U Ashadha", "Shravana", "Dhanishtha", "Shatabhisha", "P Bhadrapada",
  "U Bhadrapada", "Revati"
];

const RASHIS = [
  { name: "Meṣa",     eng: "Aries",       start: 0 },
  { name: "Vṛṣabha",  eng: "Taurus",      start: 30 },
  { name: "Mithuna",  eng: "Gemini",      start: 60 },
  { name: "Karka",    eng: "Cancer",      start: 90 },
  { name: "Siṃha",    eng: "Leo",         start: 120 },
  { name: "Kanyā",    eng: "Virgo",       start: 150 },
  { name: "Tulā",     eng: "Libra",       start: 180 },
  { name: "Vṛścika",  eng: "Scorpio",     start: 210 },
  { name: "Dhanu",    eng: "Sagittarius", start: 240 },
  { name: "Makara",   eng: "Capricorn",   start: 270 },
  { name: "Kumbha",   eng: "Aquarius",    start: 300 },
  { name: "Mīna",     eng: "Pisces",      start: 330 }
];

// Zero-ayanāṃśa epochs, keyed by year
const EPOCH_LABELS = {
  "285":  "Lahiri (≈285 CE)",
  "490":  "Sūrya Siddhānta (≈490 CE)",
  "-148": "Varāhamihira (148 BCE – VE at 0° Aśvinī/Meṣa)"
};

// --- Seasons model (seasons.html) ---------------------------------------
// The six ṛtus, each 60° of tropical longitude, beginning at the winter solstice
// (tropical 270°). They are tied to the solstices, so they move with precession.
const RTUS = [
  { name: "Śiśira",  eng: "Late winter",  key: "rtu1" },
  { name: "Vasanta", eng: "Spring",       key: "rtu2" },
  { name: "Grīṣma",  eng: "Summer",       key: "rtu3" },
  { name: "Varṣā",   eng: "Monsoon",      key: "rtu4" },
  { name: "Śarad",   eng: "Autumn",       key: "rtu5" },
  { name: "Hemanta", eng: "Early winter", key: "rtu6" }
];

// Sun's geocentric tropical longitude at perihelion, J2000.0 (early January).
// Earth's heliocentric longitude of perihelion is 102.937°; seen from Earth the Sun is opposite, at +180°.
const PERI_TROP_J2000 = 282.937;
// Apsidal precession relative to the fixed stars (″/yr): one sidereal circuit in ~112,000 years.
const APSIDAL_RATE = 11.6;
