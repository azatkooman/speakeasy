# CLAUDE.md

SpeakEasy AAC is a talking board for children who speak little or not at all. The child taps picture cards and the device says the sentence. For some children this is their voice, so a small bug can take words away from them. `README.md` explains the design in detail: read the part you are changing.

## Rules that must not break

- **Cards never move.** Every item keeps its own `slot`. A hidden or deleted card leaves a gap. Nothing may reflow the grid when the screen turns, the language changes or words are added. Only a parent moving a card changes its slot.
- **It works with no network.** Bundle fonts, symbols and sounds. The only online feature is the parent's ARASAAC symbol search.
- **Never lose a family's data.** Boards, photos and recordings live only on the device. A change to stored data needs a higher `DB_VERSION`, a migration in `services/storage.ts` and a test that starts from old data.
- **Backups copy slots exactly.** A restore adds a new child and never replaces one.
- **Card colors carry meaning** (Fitzgerald key). Keep them in both visual styles.
- **Do not swap a symbol** a child may have learned without asking. Open the picture before accepting a new one, because the search can match the wrong meaning of a word.
- **No accounts, analytics, ads or price.** The store listing promises privacy, and the ARASAAC symbols are licensed for non-commercial use only.

## Layout

- `App.tsx`, `pages/BoardPage.tsx`: app shell and the board.
- `contexts/SpeakEasyContext.tsx`: app state, saving and playback.
- `components/`: screens and dialogs. Build every dialog on `components/Dialog.tsx`.
- `services/`: storage, backup, voice, audio, translations, symbol search.
- `utils/`: rules and hooks (slots, scanning, languages, learning steps, starter words).
- `tests/`: Vitest. `docs/superpowers/`: past designs and plans.
- `store/`: Play Store text and the scripts that make its images.
- `android/`, `ios/`: Capacitor projects around the same web app.

## Checks

Run these before saying a change is done:

```bash
npm run verify
npm run build
```

- `verify` is the type check, lint and tests. `build` is what Vercel runs.
- Lint allows 63 warnings and the code is at that limit. Fix new warnings; do not raise the number.
- For a bug fix, add a test and check that it fails without the fix.
- Most interaction is not covered by tests. Try UI changes in the browser (`npm run dev`), and say what was not tried on a real phone or tablet.

## Languages

- The app has English, Russian, French, Spanish and German. Add every new text key to all five in `services/translations.ts`, and every starter word to all five in `utils/starterVocabulary.ts`.
- To add a language, start in `utils/languages.ts` and keep `BCP47_TAGS` in `services/voice.ts` in step.
- Wording must fit both girls and boys.
- Store text in `store/listing/` has tested rules, such as no em dashes and no "best". See `tests/store-listing.test.ts`.

## Phones and tablets

- After a web change, run `npm run build` and then `npx cap sync android` or `npx cap sync ios`. Without this the app keeps the old code.
- Android needs JDK 21. The commands are in the README.
- Install only debug builds for testing. They sit beside the store app. Never uninstall the store app to make an install work, because that deletes the child's boards.
- iOS can move the app folder in an update. Never store a full file path to a picture or recording.
- Do not edit `ios/App/CapApp-SPM`. Capacitor manages it.

## Git and releases

- **A push to `main` puts the web app live** through Vercel. Do not push, merge or upload to a store unless the user asks.
- Commit titles are plain sentences that say what changed for the family, for example "Android Back no longer closes the app on a child".
- For a release, raise `versionCode` and `versionName` in `android/app/build.gradle`, set the iOS version in the Xcode project, and update the build line in `README.md`.
- Release bundles are signed outside the repo. Never commit a keystore, a password or an `.aab` file.
- Update `README.md` in the same change when behavior changes.
