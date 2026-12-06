# Play Store listing in all five app languages

## Why

Two reasons, in the owner's words: "more families finding it and showing what it does now".

- The app speaks English, Russian, French, Spanish and German, but the Play listing only
  has English and Russian. A French, Spanish or German parent sees an English page, and
  search in their language barely finds it.
- The current English text and the 8 screenshots are from February 2026. They show the
  old board and miss most of what the app does today.

## Goals

- A store listing in five languages: en-US (default), ru-RU, fr-FR, es-ES, de-DE.
- For each language: app name, short description (80 chars max) and full description
  (4000 chars max), written for that language, not machine-translated.
- For each language: 6 phone screenshots taken from the real app running in that
  language, each with a short headline in that language above it.
- The English and Russian texts rewritten so they describe the app as it is in 2.2.0.

## Non-goals (for now)

- Tablet screenshots (7" and 10" slots). Worth doing next, since many AAC users are on
  tablets, but it doubles the image work.
- A new feature graphic or app icon. Keep the current ones, unless the builder finds the
  feature graphic has English text on it; then flag it, don't redo it here.
- Promo video.
- Languages the app does not speak.

## Anti-goals

- Any claim the app does not back up. Examples: "100% offline" (the symbol search while
  making a card needs internet; voices depend on what the phone has installed), "clinically
  proven", "best", "#1".
- Screenshots that don't match the app a family will install.
- Any real person in the images: no real child's name, face, voice or photo. No tester
  names or details anywhere (public repo, public store page).
- Publishing anything in Play Console before the owner has seen and approved the final
  texts and images.

## Constraints

- Play limits: name 30 chars, short description 80 chars, full description 4000 chars.
  Phone screenshots: 2 to 8, PNG or JPEG, 16:9 or 9:16, each side 320 to 3840 px, up to
  8 MB each.
- Play metadata policy: no emoji or all-caps shouting in the name, no ranking or
  "free download" style claims, no keyword lists.
- ARASAAC symbols are CC BY-NC-SA. Every image that shows symbols carries a small credit
  line, and each full description has a credit line. The app is free with no ads, which
  fits "non-commercial".
- The drag-to-reorder screenshot shows a 2.2.0 feature. 2.2.0 is in Google review now.
  Nothing is uploaded until 2.2.0 is live.
- Org writing rule for all copy: plain words, no em dashes.

## Approaches

| Approach | Trade-off |
|---|---|
| **Real screens per language, headline above each (picked)** | Each family sees their own language in the app. Matches the app exactly. More work: 6 screens x 5 languages = 30 images. |
| One English set, only the headlines translated | Faster, but a German parent sees an English board under a German headline. Works against "more families finding it". |
| Play's built-in "Import translations with AI" for the text | Fast, but it would not use the app's own words (Kindermodus, Elternmodus...) and would carry over the old, out-of-date English. |

The owner picked the first approach. Text is written by hand in each language.

## The six screens

Same six, in this order, in every language:

1. **The board with symbols.** Child mode, a starter board full of ARASAAC symbols.
2. **Building a sentence.** A few cards tapped, the sentence bar filled in.
3. **The side column of always-on words.** The rail (yes, no, more, stop...) next to the board.
4. **Your own photo or voice.** The card editor, showing a photo on a card and the record button.
5. **Parent mode with drag and drop.** A card mid-drag, the target cell highlighted.
6. **Five languages.** The language choice, showing all five by their own names.

Headline ideas (English, to be finalized and translated in the build):
1. "Tap a picture, hear the word"
2. "Build whole sentences"
3. "Key words always in reach"
4. "Add your own photos and voice"
5. "Arrange the board your way"
6. "Speaks 5 languages"

## Look of the images

- Same style family as the current set: the app's purple as the background, headline in
  white at the top, the app screen below it with rounded corners and a soft shadow.
- One HTML template drives all 30 images, so the next refresh is a re-run, not a redo.
- Output size 1080 x 1920 (9:16) PNG.
- Small ARASAAC credit line at the bottom of images that show symbols.

## Text

Each language gets:

- **Name:** "SpeakEasy AAC" in every language (builder's call, see below).
- **Short description:** says what it is and who it's for, and uses the term parents in
  that language search for: AAC (en), АДК / альтернативная коммуникация (ru),
  CAA (fr, es), Unterstützte Kommunikation (de).
- **Full description,** same outline in every language:
  - one opening paragraph: what it is and who it helps
  - what's new and what it does: 90 starter words with clear symbols, build sentences,
    always-on core words, your own photos and recorded voices, word forms, drag to
    arrange in parent mode, switch scanning and dwell for children who can't tap, backups,
    several profiles, five languages
  - private: no ads, no tracking, no account, data stays on the device
  - who it is for (autism, apraxia, Down syndrome, aphasia after stroke, speech delay...),
    worded with care
  - ARASAAC credit line
- Use the app's own words for its parts in each language (from `services/translations.ts`,
  e.g. "Kindermodus" / "Elternmodus" in German, "Mode Enfant" / "Mode Parent" in French).
- Fix the stray "mic" text in the current English description.

## Where things go

- Texts: `store/listing/<locale>.md` in the repo (the store page is public anyway).
- Template and capture script: `store/screenshots/` in the repo. No new npm dependency.
- Finished images: `~/Documents/SpeakEasy/Store Listing/2.2.0/<locale>/`, not in git
  (about 30 large PNGs).

## Order of work

1. Write the five texts. Owner reviews them.
2. Build the template and capture the 30 screenshots from a clean test profile per
   language on http://127.0.0.1:5199 (not the owner's own profile). Owner reviews them.
3. When 2.2.0 is live: in Play Console add fr-FR, es-ES and de-DE, paste the texts,
   replace the screenshots in all five, save. Owner confirms before "Send for review".
4. Delete the test profiles.

## Facts checked while writing this

- Starter words: every starter word has a label in all five languages (the label type
  requires en, ru, fr, es and de), so the board, the claims and the screenshots are the
  same in every language.
- No tracking: no analytics or crash-reporting library in the app or the Android build.
  The "no tracking" line matches the code. The Play data-safety form is not changed here.
- Source build: `main` at the 2.2.0 release commit (3cee7718), served by the
  `speakeasy-dev` launch config on http://127.0.0.1:5199.
- Current listing: the builder reads the live en-US and ru-RU text and the feature graphic
  in Play Console (store listing, `/store-listings/default/edit`) and saves the current text
  into `store/listing/` as the starting point, so wording the owner likes is kept on purpose,
  not lost by accident. The feature graphic is checked there for English text.
- Who does the Play Console step: Claude, in the owner's Chrome, where the owner is already
  signed in. It stops before "Send changes for review" and the owner confirms.

## Language check

The owner's decision: no outside native-speaker check. Claude writes all five and reads
each one twice on its own before showing it: once for meaning against the English, once
as a parent in that country would read it. The owner reads English and Russian.

## Left to the builder

- Name stays "SpeakEasy AAC" everywhere, so the brand is the same and existing reviews
  stay tied to one name. The local search term goes in the short description instead.
  (My call; the owner can ask for a local word in the name.)
- How to capture screens: browser at phone size (about 412 x 732 CSS px at 2x or more),
  any capture tool that does not add a project dependency.
- What to put on the demo board: starter vocabulary only, a made-up profile name, no
  real people. The photo on the "own photo" screen is an object (a toy, a cup), not a
  face, and comes from a source we own or the emulator's camera.
- Whether to also add es-419 and fr-CA using the same text, so Latin American and
  Canadian parents get it too. Do it if Play allows reusing the text and images with no
  extra work.
- Exact headline wording in each language, within the meaning above.
