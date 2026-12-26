# App Store listing

Text for each language is in `<locale>.md`. `tests/app-store-listing.test.ts` checks it against
Apple's limits. App Store Connect also has French (Canada) and Spanish (Mexico): use `fr-FR` and
`es-ES` there.

## Pictures

Start the `speakeasy-dev` server on port 5199, then for each device:

```bash
node store/screenshots/capture.mjs --out <dir> --photo <photo> --device iphone
node store/screenshots/compose.mjs --in <dir> --out <dir> --device iphone
```

Use `--device ipad` for the iPad set. Finished pictures land in `<dir>/<locale>/iphone` and `ipad`,
numbered in store order: 1320 x 2868 for the 6.9 inch iPhone, 2752 x 2064 for the 13 inch iPad.
Apple scales them down for smaller screens.

## Other answers App Store Connect asks for

| Question | Answer | Why |
|---|---|---|
| Bundle ID | `com.azatkooman.speakeasy` | Same as Android |
| Price | Free, no in-app purchases | The ARASAAC symbols are licensed for non-commercial use only |
| Category | Education, second: Medical | Not the Kids category: it has extra rules, and parents look under these two |
| Data collection | Data not collected | Matches `ios/App/App/PrivacyInfo.xcprivacy` |
| Encryption | Only standard encryption (HTTPS) | The symbol search is the only thing that goes online |
| Content rights | Uses third-party content, with permission | ARASAAC, CC BY-NC-SA 4.0, credited in the app text and pictures |
| Sign-in needed for review | No | There are no accounts |

Notes for the reviewer: "Press and hold the button at the top right for 1.5 seconds to open Parent
Mode, where cards and settings can be changed."

The privacy and support pages are in `public/privacy` and `public/support`, in English and Russian.
They are plain files that the web app serves at `/privacy/` and `/support/`. If the app starts sending or keeping
something new, change the privacy page in the same commit.

| Field in App Store Connect | English and other languages | Russian |
|---|---|---|
| Privacy Policy URL | `https://sparrow.azatkooman.org/privacy/` | `https://sparrow.azatkooman.org/privacy/ru/` |
| Support URL | `https://sparrow.azatkooman.org/support/` | `https://sparrow.azatkooman.org/support/ru/` |

Before submitting, merge to `main`, so that these pages show the name Sparrow AAC.

The app is called Sparrow AAC here. On Google Play it is still SpeakEasy AAC (texts in `../listing/`)
until Android changes too. Do not write the old name in the App Store text.
