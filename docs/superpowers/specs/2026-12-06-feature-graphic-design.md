# Feature graphic per language

## Why
The live feature graphic is English only, claims "Offline", and shows stock people on a
mock screen that is not the app. Families in other languages should read their own
language and see the real app.

## Approaches
| Approach | Trade-off |
|---|---|
| **One per language: name + tagline + real board (picked)** | Readable and honest in each language; one template, quick to rebuild. |
| One text-free graphic for all | Never stale, but says nothing about the app. |

## Design (approved)
- 1024 x 500 PNG per locale; fr-CA / es-419 reuse fr-FR / es-ES.
- Left: app icon, "SpeakEasy AAC", tagline, sub line:
  - en-US: "Picture cards that speak" / "Free · No ads · 5 languages"
  - ru-RU: "Карточки, которые говорят" / "Бесплатно · Без рекламы · 5 языков"
  - fr-FR: "Des images qui parlent" / "Gratuit · Sans pub · 5 langues"
  - es-ES: "Tarjetas que hablan" / "Gratis · Sin anuncios · 5 idiomas"
  - de-DE: "Bildkarten, die sprechen" / "Kostenlos · Ohne Werbung · 5 Sprachen"
- Right: the real food board capture (`raw/01-board.png`) in a phone frame running off
  the bottom edge.
- Same purple as the screenshots; small ARASAAC credit; key content away from the edges.
- No people, no "offline" claim, no em dashes.
- Built by `store/screenshots/feature.html` + `feature.json`, rendered by `compose.mjs`
  into `<out>/<locale>/feature-graphic.png`. Test: every locale has a tagline and sub line.
- Uploaded with the 2.2.1 release.
