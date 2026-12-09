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

## Epoch options

| Option | Zero ayanāṃśa | Ring rotation |
| --- | --- | --- |
| Lahiri | ≈ 285 CE | none |
| Sūrya Siddhānta | ≈ 490 CE | none |
| Varāhamihira (+8° anticlockwise) | 285 CE (Lahiri) | rings rotated +8° anticlockwise |
| Varāhamihira (8° clockwise) | 285 CE (Lahiri) | rings rotated 8° clockwise |

Lahiri and Sūrya Siddhānta follow the source model. The two Varāhamihira options are additions: they keep the Lahiri precession path and rotate the Nakṣatra and Rāśi rings by 8° while the equinox and solstice markers stay where precession puts them.

Precession rates offered: 50″/yr (standard), 50.29″/yr (modern mean) and 48″/yr (older estimate).

## Method

`ayanāṃśa = (year − epoch) × rate`, and the vernal equinox sits at sidereal longitude `−ayanāṃśa`. The summer solstice, autumnal equinox and winter solstice are 90°, 180° and 270° beyond it. Nakṣatras span 13°20′ each and rāśis 30°, both starting at 0° Aśvinī / Meṣa. Precession is treated as a constant rate. Preset dates are illustrative and depend on the chosen epoch and rate.

## Sources

- The GeoGebra model "Antiquity of the Hindu Calendar" by **Kishore S Kumar**: <https://www.geogebra.org/m/hPzeVrAD>. This tool is a recreation of that model.
- **Bal Gangadhar Tilak**, *The Orion, or Researches into the Antiquity of the Vedas* (1893), the source of the arguments the model illustrates.

## Project layout

```
hindu_calendar_precession.html   page markup
css/style.css                    theme (all colours are CSS variables)
js/data.js                       nakṣatras, rāśis, epochs, constants
js/astro.js                      ayanāṃśa and longitude math
js/render.js                     canvas drawing and info panel
js/app.js                        controls and animation
favicon.*, apple-touch-icon.png  icons
```

## Copyright

© 2026 Soghal Ramprasad. All rights reserved.
