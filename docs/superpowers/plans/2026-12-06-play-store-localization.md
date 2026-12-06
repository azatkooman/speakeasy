# Play Store Listing in Five Languages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Store listing text and 6 captioned screenshots in en-US, ru-RU, fr-FR, es-ES and de-DE, uploaded to Play Console once 2.2.0 is live.

**Architecture:** Listing text lives in `store/listing/<locale>.md` with a fixed shape, checked by a Vitest test (lengths, banned claims, credit). A Node script drives a headless Chrome over the DevTools protocol (Node's built-in `WebSocket`, no new dependency) to capture the 6 app screens per language from a fresh browser profile started with `--lang`, then renders each one inside an HTML frame with its headline to a 1080 x 1920 PNG. Play Console upload is done by hand in the owner's Chrome.

**Tech Stack:** Node 26 (global `WebSocket`, `fetch`), Google Chrome at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, Vite dev server, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-06-play-store-localization-design.md`

## Global Constraints

- Locales: `en-US` (default), `ru-RU`, `fr-FR`, `es-ES`, `de-DE`. App language codes: `en`, `ru`, `fr`, `es`, `de`.
- Name "SpeakEasy AAC" in every locale. Name max 30, short description max 80, full description max 4000 characters (count Unicode characters, not bytes).
- No em dashes (U+2014) anywhere in listing text or headlines. Plain words.
- No emoji in name or short description. No "100% offline", "best", "#1", "clinically proven", "free download".
- Each full description ends with an ARASAAC credit line containing "ARASAAC" and "CC BY-NC-SA".
- Search term in each short description: `AAC` (en), `АДК` (ru), `CAA` (fr, es), `Unterstützte Kommunikation` (de).
- App's own words per language come from `services/translations.ts` (e.g. `mode.parent`, `mode.child`).
- Screenshots: 6 per locale, 1080 x 1920 PNG, under 8 MB, order and file names `01-board.png`, `02-sentence.png`, `03-rail.png`, `04-own-photo-voice.png`, `05-drag.png`, `06-languages.png`.
- Finished images go to `~/Documents/SpeakEasy/Store Listing/2.2.0/<locale>/`, never into git. Raw captures and Chrome profiles go to a temp dir that is deleted at the end.
- Capture from `main` at or after 3cee7718 (2.2.0), dev server `speakeasy-dev` on http://127.0.0.1:5199. Never touch the owner's own browser profile.
- No real person's name, face, voice or photo in any image. Demo profile name: "Sam" in every locale.
- No new npm dependency. `npm run verify` passes; ESLint stays at or under `--max-warnings 63`.
- Nothing is saved or sent for review in Play Console without the owner's yes in chat. Nothing is uploaded until 2.2.0 is live.
- Public repo: no tester names or personal details. Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Longer German, French and Russian words clipped or cut with "..." on a captured screen (the rail is known to clip on phones). Expected: every image is checked by eye; clipped labels in a shot are reported to the owner before upload, not hidden. (Task 3, Step 4.)
2. A headline too long for the frame in German or Russian. Expected: it wraps to at most 2 lines and shrinks to fit, never overflows. (Task 3 test `headline fits`.)
3. A fresh profile that comes up in English when started for another locale. Expected: the script checks the page language before taking any shot and stops if it is wrong. (Task 2, Step 3.)
4. Cyrillic text counted as bytes, so a Russian description that Play accepts fails the check, or one Play rejects passes. Expected: lengths are counted as characters. (Task 1 test `counts characters, not bytes`.)
5. An English word left in a non-English listing or headline (copied from the template). Expected: the check fails if a non-English listing contains the English headline or the English opening sentence. (Task 1 test `no English left in other locales`.)

---

### Task 1: Listing text in five languages

**Files:**
- Create: `store/listing/current-en-US.md`, `store/listing/current-ru-RU.md` (live text copied from Play Console, for reference)
- Create: `store/listing/en-US.md`, `ru-RU.md`, `fr-FR.md`, `es-ES.md`, `de-DE.md`
- Create: `store/listing/parse.ts`
- Test: `tests/store-listing.test.ts`

**Interfaces:**
- Produces: file shape used by Task 4:
  ```
  # Name
  SpeakEasy AAC

  # Short description
  <one line>

  # Full description
  <rest of file>
  ```
- Produces: `parseListing(md: string): { name: string; short: string; full: string }` in `store/listing/parse.ts`.

- [ ] **Step 1:** Copy the live en-US and ru-RU name, short and full description from Play Console (`https://play.google.com/console/u/0/developers/6937804328740030022/app/4972124825226267873/store-listings/default/edit`, read only, in the owner's Chrome) into the two `current-*.md` files in the shape above. These are reference only; do not change them later.
- [ ] **Step 2: Write failing tests** in `tests/store-listing.test.ts`, one `describe` per locale file:
  - `has name, short and full`: `parseListing` returns non-empty fields; `name === 'SpeakEasy AAC'`.
  - `fits Play limits`: `[...short].length <= 80`, `[...full].length <= 4000`.
  - `counts characters, not bytes`: `parseListing` on a string of 80 Cyrillic letters as short passes the 80 check (guards against `Buffer.byteLength`).
  - `has the search term`: short contains the locale's term from Global Constraints.
  - `no banned words`: name + short + full contain none of `—`, `100%`, `best`, `#1`, `clinically`, `free download` (case-insensitive; for non-English files also the local "best": `лучш`, `meilleur`, `mejor`, `beste`).
  - `no emoji in name or short`: no match for `/\p{Extended_Pictographic}/u`.
  - `credits ARASAAC`: full contains `ARASAAC` and `CC BY-NC-SA`.
  - `no English left in other locales`: for non-en files, full does not contain the first sentence of `en-US.md`'s full description.
- [ ] **Step 3:** `npx vitest run tests/store-listing.test.ts` → FAIL (files missing).
- [ ] **Step 4:** Write `parse.ts` and the five listings, following the spec's "Text" section outline: opening paragraph; what it does (90 starter words with symbols, sentences, always-on core words, own photos and recorded voices, word forms, drag to arrange in parent mode, switch scanning and dwell, backups, several profiles, five languages); private (no ads, no tracking, no account, data stays on the device; symbol search needs internet); who it is for; credit line. Write English first, then each translation, using that language's terms from `services/translations.ts`. Keep wording the owner had in `current-*.md` where it is still true. Then reread each non-English file twice: once against English for meaning, once as a parent in that country would read it; fix anything stiff.
- [ ] **Step 5:** `npx vitest run tests/store-listing.test.ts` → PASS; `npm run verify` → PASS.
- [ ] **Step 6:** Commit `Store listing text in five languages`.
- [ ] **Step 7: Owner gate.** Show the owner `store/listing/en-US.md` and `ru-RU.md` in full and a one-line note per other language. Wait for a yes; apply changes and recommit before Task 2.

### Task 2: Capture the six app screens per language

**Files:**
- Create: `store/screenshots/cdp.mjs` (tiny DevTools client)
- Create: `store/screenshots/capture.mjs`

**Interfaces:**
- Produces: `node store/screenshots/capture.mjs --out <dir> [--locale de-DE]` writes `<dir>/<locale>/raw/01-board.png` … `06-languages.png` (the 6 names from Global Constraints), each 412 x 732 CSS px at device scale 3 (1236 x 2196 px).
- Produces from `cdp.mjs`: `launch({ lang, userDataDir }) => Promise<Page>`, where `Page` has `goto(url)`, `eval(js)`, `click(selector | {text})`, `hold(x, y, ms)`, `drag(from, to, { holdMs, release })`, `screenshot(path)`, `close()`. Mouse input via `Input.dispatchMouseEvent`; file input via `DOM.setFileInputFiles`.

- [ ] **Step 1:** Write `cdp.mjs`: spawn Chrome `--headless=new --remote-debugging-port=0 --user-data-dir=<tmp> --lang=<code> --window-size=412,732`, read the DevTools URL from stderr, connect with the global `WebSocket`, `Emulation.setDeviceMetricsOverride { width: 412, height: 732, deviceScaleFactor: 3, mobile: true }` and `Emulation.setLocaleOverride { locale }`.
- [ ] **Step 2:** Start the dev server with the `speakeasy-dev` launch config (not Bash). Smoke test: a 10-line script launches with `lang: 'de'`, opens http://127.0.0.1:5199, prints `document.body.innerText.slice(0, 200)` → contains German text. Delete the smoke script.
- [ ] **Step 3:** Write `capture.mjs`. Per locale, in a fresh temp `userDataDir`:
  - Open the app; go through first run, naming the profile "Sam". **Before any shot**, check the visible text contains that locale's `mode.child` or `mode.parent` string from `services/translations.ts`; if not, exit non-zero with the locale and the first 200 chars of the page.
  - `01-board`: child mode, starter board, nothing selected.
  - `02-sentence`: child mode, tap 3 starter cards that make sense together in that language (e.g. "I want" + "more" + a food); sentence bar shows them.
  - `03-rail`: child mode, the board with the core rail in view (scroll if needed so the rail and a full grid row show).
  - `04-own-photo-voice`: parent mode (hold the lock 1.6 s), open "add card", load the photo from `--photo <path>` with `DOM.setFileInputFiles`, type a label in that language, show the record-voice control.
  - `05-drag`: parent mode, pick up a grid card (hold 500 ms), move over another cell, screenshot while still holding (origin faded, target ringed), then move outside the board and release so nothing changes.
  - `06-languages`: the language list in Settings showing all five native names.
  - Wait for network idle and 300 ms after each action before a shot.
- [ ] **Step 4:** Ask the owner (via the controller) for one photo of an everyday object, no people, saved as `~/Documents/SpeakEasy/Store Listing/photo.jpg`. Until it exists, use `public/icons/` app icon as a stand-in for test runs only.
- [ ] **Step 5:** Run `node store/screenshots/capture.mjs --out "$TMPDIR/speakeasy-shots" --photo <path>` → 30 files; `sips -g pixelWidth -g pixelHeight` on each → 1236 x 2196.
- [ ] **Step 6:** Commit `Capture script for store screenshots` (scripts only, no images).

### Task 3: Frame the screens with headlines

**Files:**
- Create: `store/screenshots/headlines.json`
- Create: `store/screenshots/frame.html`
- Create: `store/screenshots/compose.mjs`
- Test: `tests/store-headlines.test.ts`

**Interfaces:**
- Consumes: raw captures from Task 2 (`<dir>/<locale>/raw/*.png`), `launch` from `cdp.mjs`.
- Produces: `headlines.json` shaped `{ "<locale>": { "01-board": "…", …, "06-languages": "…" } }`.
- Produces: `node store/screenshots/compose.mjs --in <dir> --out "~/Documents/SpeakEasy/Store Listing/2.2.0"` writing `<out>/<locale>/<name>.png`.

- [ ] **Step 1: Write failing tests** in `tests/store-headlines.test.ts`:
  - `every locale has all six`: keys are exactly the 5 locales; each has exactly the 6 names.
  - `headline fits`: each headline is at most 40 characters and has no `—`.
  - `English set`: `en-US` values equal `Tap a picture, hear the word`, `Build whole sentences`, `Key words always in reach`, `Add your own photos and voice`, `Arrange the board your way`, `Speaks 5 languages`.
  - `credit flag`: `frame.html` contains the text `ARASAAC` and `CC BY-NC-SA`.
- [ ] **Step 2:** `npx vitest run tests/store-headlines.test.ts` → FAIL.
- [ ] **Step 3:** Write `headlines.json` (translate the English set; keep each language's meaning, not word order), `frame.html` (1080 x 1920 page, background is the app's primary purple from `tailwind.config.js`, white headline top, max 2 lines, font shrinks with a fit loop until it fits; screen image below with rounded corners and soft shadow; small credit line `Symbols: ARASAAC (arasaac.org), CC BY-NC-SA` in the locale's language at the bottom; reads `?img=&headline=&credit=1` from the URL), and `compose.mjs` (opens `frame.html` via `file://` in the headless Chrome from `cdp.mjs` at 1080 x 1920 scale 1 and screenshots each).
- [ ] **Step 4:** Run compose → 30 files, each `sips` 1080 x 1920 and under 8 MB. Open every image and check: headline fully inside, no clipped words on the app screen, no English on non-English shots apart from "SpeakEasy", no real names. List any clipped app labels with locale and screen.
- [ ] **Step 5:** `npx vitest run` and `npm run verify` → PASS. Commit `Frame store screenshots with headlines`.
- [ ] **Step 6: Owner gate.** Send the owner the English and German sets (SendUserFile) plus the clipped-label list. Wait for a yes; redo and resend anything they change.

### Task 4: Play Console (only after 2.2.0 is live)

**Files:** none in the repo.

**Interfaces:**
- Consumes: `store/listing/<locale>.md` (Task 1), `~/Documents/SpeakEasy/Store Listing/2.2.0/<locale>/*.png` (Task 3).

- [ ] **Step 1:** Confirm 2.2.0 shows as live on the public Play page (version 2.2.0 under "About this app"). If not, stop and wait.
- [ ] **Step 2:** In Play Console store listing, "Manage languages": add French (fr-FR), Spanish (es-ES), German (de-DE). Check whether Spanish (Latin America) es-419 and French (Canada) fr-CA can take the same text and images; if so, add them with the es-ES and fr-FR content.
- [ ] **Step 3:** For each locale: paste name, short and full from its file; replace phone screenshots with the 6 new images in order; leave feature graphic and tablet slots as they are. Note if the feature graphic has English text.
- [ ] **Step 4:** Before "Save": tell the owner exactly what changed per locale and wait for a yes. Then Save. Before "Send changes for review": ask again, wait for a yes, then send.
- [ ] **Step 5:** Delete the temp capture dir and Chrome profiles. Stop the dev server. Push commits to `origin/main` after the owner's yes.
