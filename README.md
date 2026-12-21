# Antiquity of the Hindu Calendar

An interactive diagram of the **precession of the equinoxes** against the Hindu **Nakṣatras** (27 star mansions) and **Rāśis** (12 zodiac mansions). Move the year slider and watch the equinoxes and solstices drift westward across the fixed stars. This is the basis of Bal Gangadhar Tilak's argument for the antiquity of the Vedic calendar.

## Opening it

No build step and no dependencies. Open `hindu_calendar_precession.html` in any modern browser (double-click works), or serve the folder with any static file server:

```sh
python3 -m http.server 8000   # then visit http://localhost:8000/hindu_calendar_precession.html
```

## What you can do

- Pick any year from 7000 BCE to 3000 CE (slider or number box; negative = BCE).
- Choose an **epoch** (the year of zero ayanāṃśa) and a **precession rate**.
- Jump to reference dates: Vedāṅga Jyotiṣa, Taittirīya Saṃhitā, the Mṛgaśīrṣa and Punarvasu periods, the present day.
- Animate the drift forward through time.

The info panel reports the equinox's sidereal longitude and which nakṣatra and rāśi it falls in.

## Ayanamsha adjusted model with seasons

`seasons.html` (served at `/seasons`) is the same diagram with two additions:

- **The six ṛtus** (Śiśira, Vasanta, Grīṣma, Varṣā, Śarad, Hemanta), each 60° of tropical longitude starting at the winter solstice, drawn as an inner band that moves with the solstices.
- **Perihelion and aphelion**, the Sun's position when the Earth is nearest to and farthest from it. The Sun's tropical longitude at perihelion is 282.937° at J2000 and advances at the precession rate plus 11.6″/yr of apsidal precession, so against the stars it drifts only 11.6″/yr.

The info panel adds the winter solstice's nakṣatra, the perihelion's position and separation from the winter solstice, and where each ṛtu begins.

## Epoch options

| Option | Zero ayanāṃśa | Note |
| --- | --- | --- |
| Lahiri | ≈ 285 CE | modern |
| Sūrya Siddhānta | ≈ 490 CE | classical (default) |
| Varāhamihira | 148 BCE (vernal equinox at 0° Aśvinī / Meṣa) | addition |

Lahiri and Sūrya Siddhānta follow the source model. The Varāhamihira epoch is an addition and has not been independently verified.

Precession rates offered: 50″/yr (standard), 50.29″/yr (modern mean) and 48″/yr (older estimate).

## Method

`ayanāṃśa = (year − epoch) × rate`, and the vernal equinox sits at sidereal longitude `−ayanāṃśa`. The summer solstice, autumnal equinox and winter solstice are 90°, 180° and 270° beyond it. Nakṣatras span 13°20′ each and rāśis 30°, both starting at 0° Aśvinī / Meṣa. Precession is treated as a constant rate. Preset dates are illustrative and depend on the chosen epoch and rate.

## Sources

- The GeoGebra model "Antiquity of the Hindu Calendar" by **Kishore S Kumar**: <https://www.geogebra.org/m/hPzeVrAD>. This tool is a recreation of that model.
- **Bal Gangadhar Tilak**, *The Orion, or Researches into the Antiquity of the Vedas* (1893), the source of the arguments the model illustrates.

## Project layout

```
hindu_calendar_precession.html   basic model (served at /)
seasons.html                     ayanamsha adjusted model with seasons (served at /seasons)
css/style.css                    theme (all colours are CSS variables)
js/data.js                       nakṣatras, rāśis, epochs, constants
js/astro.js                      ayanāṃśa and longitude math
js/render.js                     canvas drawing and info panel
js/app.js                        controls and animation
favicon.*, apple-touch-icon.png  icons
```

## Copyright

© 2026 Soghal Ramprasad. All rights reserved.
