# Learning Steps Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A per-child, six-step guided mode with onboarding, step start screens, a step map, a speak-on-tap switch, help pages and a printable web guide.

**Architecture:** State lives in `AppSettings.learning` (per profile, no migration). Pure rules live in `utils/learning.ts`; display order and glow live in a hook; React components under `components/learning/`. `BoardPage` swaps its board area for `LearningBoard` in steps 1 to 4. The web guide is static HTML emitted by a Vite plugin from the same translation strings.

**Tech Stack:** React 19, TypeScript, Vite 6, Tailwind 3.4, Capacitor 8 (`@capacitor/share`), Vitest + happy-dom + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-17-learning-steps-design.md`

## Global Constraints

- The app never changes or deletes cards or boards on its own. Turning learning steps off restores the normal board exactly.
- Missing `speakOnTap` means on. Missing `learning` means off. No database migration.
- All new copy in `services/translations.ts` in en, ru, fr, es, de. Sixth-grade words. No em dash (`—`) in any new string. No "PECS" in any app string.
- No text or images copied from the book. Guide footer credits the book as the source of ideas and says SpeakEasy is not affiliated with its authors or publisher.
- No guide screen scrolls on a phone in portrait (keep each screen to the spec's line counts).
- Steps 1 to 3 child screen: only the cards. Step 4: favorites, "I want" card, sentence strip with play and clear. History, search, keyboard, folders, side column hidden in steps 1 to 4.
- "I want" lookup key: `default.card.i_want`. Built-in fallback is never saved to the library.
- Web guide: build-time static HTML at `dist/guide/<lang>/index.html`; base URL in one constant, `https://speakeasy-phi-nine.vercel.app`.
- Speak-on-tap off silences card taps only. Auditory preview and scanning keep speaking. The strip's play button always speaks.
- Lint warning cap stays at 63 (`npm run lint`). `npm run verify` must pass at the end of every task.

## Review Focus

1. **A favorite card is deleted while the child is in step 1 or 3** → the screen shows the remaining favorites, and with none left, a parent-only "pick favorites" prompt, never a blank screen or crash. Test in Task 1 and Task 5.
2. **A profile with learning steps is backed up and restored** → favorites still point at the restored cards (item ids are remapped on import). Test in Task 4.
3. **Switching from a child in learning steps to a child without them** → the second child sees their normal board. Test in Task 4.
4. **Switch scanning on during steps 1 to 4** → the highlight walks only the learning cards (and the strip controls in step 4), and selecting speaks even when speak-on-tap is off. Test in Task 5.
5. **Speak-on-tap off on the full board** → tapping adds to the strip silently; the play button still speaks the whole sentence. Test in Task 3.

---

### File structure

| File | Responsibility |
|---|---|
| `types.ts` | `LearningStep`, `LearningState`, new `AppSettings` fields |
| `utils/learning.ts` | Pure rules: defaults, live favorites, which cards show, shuffle, "I want" lookup, speak rule |
| `utils/learningContent.ts` | Lists of translation keys for steps, intro pages, help topics; `LEARNING_KEYS` |
| `utils/useLearningCards.ts` | Hook: display order for the child screen, reshuffle after tap, 2 s glow |
| `utils/guideHtml.ts` | `GUIDE_BASE_URL`, `guideUrl`, `renderGuideHtml` (pure) |
| `utils/shareGuide.ts` | Share the guide link (native share sheet or web fallback) |
| `components/learning/LearningBoard.tsx` | Child screen for steps 1 to 4 plus parent controls slot |
| `components/learning/StepStartScreen.tsx` | One step's guide, speak switch, Start / Go to / Next step check |
| `components/learning/StepMap.tsx` | Six rows, More help, Share guide, Turn off/on |
| `components/learning/HelpPages.tsx` | help, break, no, wait, paper backup |
| `components/learning/Walkthrough.tsx` | 5 intro screens, last one is the favorites picker |
| `components/learning/FavoritesPicker.tsx` | Pick 1 to 5 cards with search, "Make a new card" |
| `components/learning/LearningQuestion.tsx` | "Is {name} just starting...?" after profile creation |
| `components/learning/LearningOfferCard.tsx` | One-time offer for existing profiles in parent mode |
| `vite.config.ts` | `guidePages()` plugin emitting the guide HTML |

---

### Task 1: Types and learning rules

**Files:**
- Modify: `types.ts`
- Create: `utils/learning.ts`
- Test: `tests/learning-rules.test.ts`

**Interfaces:**
- Produces (types.ts):
  ```ts
  export type LearningStep = 1 | 2 | 3 | 4 | 5 | 6;
  export interface LearningState {
    enabled: boolean;
    step: LearningStep;
    favoriteIds: string[];   // 0..5 AACItem ids
    shownId?: string;        // favorite shown in steps 1-2
    choiceCount: 2 | 3 | 4 | 5;
    shuffle: boolean;
  }
  // AppSettings gains:
  speakOnTap?: boolean;      // missing = on
  learning?: LearningState;  // missing = off
  learningOffered?: boolean; // question or offer card answered for this profile
  ```
- Produces (utils/learning.ts):
  ```ts
  export const MAX_FAVORITES = 5;
  export const I_WANT_KEY = 'default.card.i_want';
  export const BUILT_IN_I_WANT_ID = 'learning:i_want';
  export const DEFAULT_LEARNING: LearningState; // { enabled: true, step: 1, favoriteIds: [], choiceCount: 2, shuffle: true }
  export const usesChildScreen: (l: LearningState | undefined) => boolean; // enabled && step <= 4
  export const liveFavorites: (l: LearningState, library: AACItem[]) => AACItem[]; // favoriteIds order, missing dropped
  export const shownFavorite: (l: LearningState, library: AACItem[]) => AACItem | undefined; // shownId if live, else first live
  export const choiceCards: (l: LearningState, library: AACItem[]) => AACItem[]; // first min(choiceCount, live) favorites
  export const shuffleOrder: (ids: string[], random: () => number) => string[];
  export const findIWantCard: (library: AACItem[], boardId: string) => AACItem | undefined; // same board first, then any
  export const builtInIWant: (profileId: string, boardId: string) => AACItem;
  export const speaksOnTap: (s: AppSettings) => boolean;
  export const nextStep: (step: LearningStep) => LearningStep; // capped at 6
  ```

- [ ] **Step 1: Write the failing tests** in `tests/learning-rules.test.ts`. Build cards with a small `card(id, extra?)` helper.

```ts
it('drops favorites whose card was deleted, keeping order', () => {
  const l = { ...DEFAULT_LEARNING, favoriteIds: ['a', 'gone', 'b'] };
  expect(liveFavorites(l, [card('b'), card('a')]).map(c => c.id)).toEqual(['a', 'b']);
});
it('shows the chosen favorite, or the first live one when it was deleted', () => {
  const lib = [card('a'), card('b')];
  expect(shownFavorite({ ...DEFAULT_LEARNING, favoriteIds: ['a', 'b'], shownId: 'b' }, lib)?.id).toBe('b');
  expect(shownFavorite({ ...DEFAULT_LEARNING, favoriteIds: ['a', 'b'], shownId: 'gone' }, lib)?.id).toBe('a');
  expect(shownFavorite({ ...DEFAULT_LEARNING, favoriteIds: ['gone'] }, lib)).toBeUndefined();
});
it('offers choiceCount favorites, or fewer when fewer exist', () => {
  const lib = ['a', 'b', 'c'].map(id => card(id));
  expect(choiceCards({ ...DEFAULT_LEARNING, favoriteIds: ['a', 'b', 'c'], choiceCount: 2 }, lib)).toHaveLength(2);
  expect(choiceCards({ ...DEFAULT_LEARNING, favoriteIds: ['a', 'b', 'c'], choiceCount: 5 }, lib)).toHaveLength(3);
});
it('a shuffle always moves something when there are two or more cards', () => {
  const ids = ['a', 'b', 'c'];
  for (const r of [0, 0.5, 0.999]) {
    const out = shuffleOrder(ids, () => r);
    expect([...out].sort()).toEqual(ids);
    expect(out).not.toEqual(ids);
  }
  expect(shuffleOrder(['a'], Math.random)).toEqual(['a']);
});
it('finds "I want" by its key on this board first, even if renamed', () => {
  const other = card('x', { labelKey: I_WANT_KEY, boardId: 'b2' });
  const here = card('y', { labelKey: I_WANT_KEY, boardId: 'b1', label: 'Gimme' });
  expect(findIWantCard([other, here], 'b1')?.id).toBe('y');
  expect(findIWantCard([other], 'b1')?.id).toBe('x');
  expect(findIWantCard([card('z')], 'b1')).toBeUndefined();
});
it('the built-in "I want" uses the starter picture and key', () => {
  const c = builtInIWant('p1', 'b1');
  expect(c.id).toBe(BUILT_IN_I_WANT_ID);
  expect(c.labelKey).toBe(I_WANT_KEY);
  expect(c.imageUrl).toBe(SEED_PICTOGRAMS.iWant);
});
it('speak on tap: on by default, off only when no access method needs sound', () => {
  const base = { voicePitch: 1, voiceRate: 1, gridColumns: 'medium', language: 'en', maxSentenceLength: 0, autoClearSentence: false } as AppSettings;
  expect(speaksOnTap(base)).toBe(true);
  expect(speaksOnTap({ ...base, speakOnTap: false })).toBe(false);
  expect(speaksOnTap({ ...base, speakOnTap: false, auditoryPreview: true })).toBe(true);
  expect(speaksOnTap({ ...base, speakOnTap: false, scan: { mode: 'linear', rateMs: 1000, auto: true } })).toBe(true);
  expect(speaksOnTap({ ...base, speakOnTap: false, scan: { mode: 'off', rateMs: 1000, auto: true } })).toBe(false);
});
it('steps: child screen for 1 to 4 only, next step stops at 6', () => {
  expect(usesChildScreen(undefined)).toBe(false);
  expect(usesChildScreen({ ...DEFAULT_LEARNING, step: 4 })).toBe(true);
  expect(usesChildScreen({ ...DEFAULT_LEARNING, step: 5 })).toBe(false);
  expect(usesChildScreen({ ...DEFAULT_LEARNING, enabled: false })).toBe(false);
  expect(nextStep(3)).toBe(4);
  expect(nextStep(6)).toBe(6);
});
```

- [ ] **Step 2: Run it.** `npx vitest run tests/learning-rules.test.ts` → FAIL, module not found.
- [ ] **Step 3: Add the types to `types.ts`** (with short doc comments in the file's style) **and implement `utils/learning.ts`.** `builtInIWant`: `label: 'I want'`, `imageFit: 'contain'`, `category: ROOT_FOLDER` (from `services/storage`), `createdAt: 0`. `shuffleOrder`: Fisher-Yates with the given `random`; if the result equals the input and length > 1, rotate left by one.
- [ ] **Step 4: Run it.** Same command → PASS. Then `npm run verify` → pass.
- [ ] **Step 5: Commit.** `git add types.ts utils/learning.ts tests/learning-rules.test.ts && git commit -m "Learning steps: types and rules"`

---

### Task 2: All new copy, in 5 languages

**Files:**
- Create: `utils/learningContent.ts`
- Modify: `services/translations.ts`
- Test: `tests/learning-copy.test.ts`

**Interfaces:**
- Produces (utils/learningContent.ts):
  ```ts
  export const STEPS: LearningStep[]; // [1,2,3,4,5,6]
  export type StepPart = 'name' | 'goal' | 'do' | 'dont' | 'move_on' | 'check';
  export const stepKey: (step: LearningStep, part: StepPart) => TranslationKey; // `learning.step${n}.${part}`
  export const INTRO_PAGES = [1, 2, 3, 4, 5] as const;
  export const introKey: (page: 1|2|3|4|5, part: 'title' | 'body') => TranslationKey; // `learning.intro${n}.${part}`
  export const HELP_TOPICS = ['help', 'break', 'no', 'wait', 'backup'] as const;
  export type HelpTopic = typeof HELP_TOPICS[number];
  export const helpKey: (topic: HelpTopic, part: 'title' | 'body') => TranslationKey; // `learning.help_${topic}.${part}`
  export const LEARNING_KEYS: TranslationKey[]; // every key below plus all generated ones
  ```
- Produces: these keys (besides the generated step/intro/help ones). English text is fixed where given; write the rest from the spec in the same voice. `{name}` and `{n}` are placeholders replaced with `.replace(...)`.

  | Key | English |
  |---|---|
  | `modal.settings.speak_on_tap` | Speak when a card is tapped |
  | `modal.settings.speak_on_tap_desc` | Turn off so your child brings the card to you. The play button still speaks. |
  | `modal.settings.speak_on_tap_note` | Two-tap preview or switch scanning is on, so cards still speak. |
  | `learning.question` | Is {name} just starting to talk with pictures? |
  | `learning.question_yes` / `_no` | Yes, guide me / No, show the full board |
  | `learning.offer_title` | New: step-by-step learning guide |
  | `learning.offer_open` / `learning.offer_later` | Open guide / Not now |
  | `learning.badge` | Step {n} of 6 |
  | `learning.not_yet` | Most children need many days here. That's normal. |
  | `learning.pick_title` | What does {name} love most right now? Pick 1 to 5. |
  | `learning.step3.check` | Does {name} choose right from 5 most times, without help? |
  | others | `learning.offer_body`, `learning.map_title`, `learning.go_to_step`, `learning.next_step`, `learning.check_yes` ("Yes, next step"), `learning.check_no` ("Not yet"), `learning.start`, `learning.see_all` ("See all steps"), `learning.more_help`, `learning.share_guide`, `learning.turn_off`, `learning.turn_on`, `learning.skip` ("Skip, I know this"), `learning.next`, `learning.back`, `learning.finish`, `learning.make_card`, `learning.need_favorites`, `learning.do_label`, `learning.dont_label`, `learning.move_on_label`, `learning.choices_label`, `learning.shuffle_label`, `learning.settings_row`, `learning.settings_row_desc`, `guide.title`, `guide.intro`, `guide.child` ("your child", fills `{name}` on the web guide), `guide.footer_credit`, `guide.footer_disclaimer`, `guide.get_app` |

  Step, intro and help content comes from spec sections 3, 4 and 6 (Do 2 to 3 lines, Don't 1 to 2, Move on 1; intro 2 to 4 lines; help 3 to 4 lines). Every step has a `check` question built from its "Move on when".

- [ ] **Step 1: Write the failing test** `tests/learning-copy.test.ts`:

```ts
const LANGS: AppLanguage[] = ['en', 'ru', 'fr', 'es', 'de'];
it('every learning string exists in every language', () => {
  for (const lang of LANGS) for (const key of LEARNING_KEYS)
    expect(getTranslation(lang, key).trim(), `${lang} ${key}`).not.toBe('');
});
it('has no em dash and never says PECS', () => {
  for (const lang of LANGS) for (const key of LEARNING_KEYS) {
    const s = getTranslation(lang, key);
    expect(s, `${lang} ${key}`).not.toContain('—');
    expect(s, `${lang} ${key}`).not.toMatch(/PECS/i);
  }
});
it('keeps every placeholder the English text has', () => {
  for (const key of LEARNING_KEYS) {
    const holders = getTranslation('en', key).match(/\{\w+\}/g) ?? [];
    for (const lang of LANGS) for (const h of holders)
      expect(getTranslation(lang, key), `${lang} ${key}`).toContain(h);
  }
});
it('covers all 6 steps, 5 intro pages and 5 help topics', () => {
  expect(LEARNING_KEYS).toContain(stepKey(6, 'check'));
  expect(LEARNING_KEYS).toContain(introKey(5, 'body'));
  expect(LEARNING_KEYS).toContain(helpKey('backup', 'title'));
});
```

- [ ] **Step 2: Run it.** `npx vitest run tests/learning-copy.test.ts` → FAIL.
- [ ] **Step 3: Implement.** Add each key to the `TranslationKey` union and to all 5 language objects (the `Record` type makes `tsc` reject a missing one). Translate by meaning; match each language's existing register (ru, fr, de formal "вы/vous/Sie"; es formal, as in `voice_language_desc`).
- [ ] **Step 4: Run it.** Same command → PASS; `npm run verify` → pass.
- [ ] **Step 5: Commit.** `git add utils/learningContent.ts services/translations.ts tests/learning-copy.test.ts && git commit -m "Learning steps: copy in 5 languages"`

---

### Task 3: Speak-on-tap switch

**Files:**
- Modify: `contexts/SpeakEasyContext.tsx`, `components/SettingsModal.tsx`
- Test: `tests/speak-on-tap.test.tsx`

**Interfaces:**
- Consumes: `speaksOnTap` (Task 1), `modal.settings.speak_on_tap*` keys (Task 2).
- Produces (context): `addToSentence` calls `playItemSound(item)` only when `speaksOnTap(settings)`; the linked-board label is spoken under the same rule. `playSentence` is unchanged.

- [ ] **Step 1: Write the failing tests.** Provider test, same harness as `tests/settings-race.test.ts` (mocks for Capacitor, Filesystem, Haptics, speech plugin; `mountApp`), spying on `voiceService.speak` and `audioPlayer.play`:

```ts
it('tapping a card is silent when speak on tap is off, but play still speaks', async () => {
  const { get } = await mountApp();
  await act(async () => { await get().createProfile('Ada', 6, 'blue'); });
  await act(async () => { get().setSettings((p: AppSettings) => ({ ...p, speakOnTap: false })); });
  const card = get().gridItems.find((i: any) => !i.linkedBoardId && 'imageUrl' in i);
  speak.mockClear();
  await act(async () => { get().selectItem(card); });
  expect(get().sentence).toHaveLength(1);
  expect(speak).not.toHaveBeenCalled();
  await act(async () => { await get().playSentence(); });
  expect(speak).toHaveBeenCalled();
});
it('a tap still speaks when switch scanning is on', async () => { /* same, plus scan mode linear → speak called on selectItem */ });
```

  Settings UI test, same pattern as `tests/settings-show-rail.test.tsx`:

```ts
it('the switch is on by default and turns speak on tap off', () => {
  const onUpdateSettings = vi.fn(); /* render with settings lacking speakOnTap */
  const sw = screen.getByRole('switch', { name: 'modal.settings.speak_on_tap', hidden: true });
  expect(sw.getAttribute('aria-checked')).toBe('true');
  fireEvent.click(sw);
  expect(onUpdateSettings.mock.calls[0][0](settings).speakOnTap).toBe(false);
});
it('shows the note when scanning keeps cards speaking', () => {
  /* render with scan mode linear */
  expect(screen.getByText('modal.settings.speak_on_tap_note')).toBeTruthy();
});
```

- [ ] **Step 2: Run.** `npx vitest run tests/speak-on-tap.test.tsx` → FAIL.
- [ ] **Step 3: Implement.** Gate in `addToSentence`. In SettingsModal's Voice section, after the voice-language block: a `role="switch"` row labelled `speak_on_tap`, desc line, and the note when `auditoryPreview` or scan mode is not `'off'`. Switch stays usable.
- [ ] **Step 4: Run.** PASS; `npm run verify` → pass.
- [ ] **Step 5: Commit.** `git add contexts/SpeakEasyContext.tsx components/SettingsModal.tsx tests/speak-on-tap.test.tsx && git commit -m "Speak when a card is tapped: new switch, on by default"`

---

### Task 4: Context API, profile isolation and backup

**Files:**
- Modify: `contexts/SpeakEasyContext.tsx`, `services/backup.ts`
- Test: `tests/learning-context.test.ts`

**Interfaces:**
- Consumes: Task 1 types and `DEFAULT_LEARNING`, `speaksOnTap`.
- Produces (added to the context type and value):
  ```ts
  learning: LearningState | undefined;                // settings.learning
  updateLearning: (patch: Partial<LearningState>) => void; // merges onto prev.learning ?? DEFAULT_LEARNING via setSettings
  markLearningOffered: () => void;                    // settings.learningOffered = true
  tapLearningCard: (item: AACItem) => void;           // speaks via playItemSound if speaksOnTap and !isPlaying; never touches sentence
  stepMapOpen: boolean;
  setStepMapOpen: (open: boolean) => void;
  ```
- Produces (backup): import remaps `profile.settings.learning.favoriteIds` and `shownId` through the new item-id map; ids not in the map are dropped.

- [ ] **Step 1: Write the failing tests** (provider harness as in Task 3):

```ts
it('learning state belongs to one child only', async () => {
  // create Ada, updateLearning({ favoriteIds: ['x'] }); create Bo
  expect(get().learning).toBeUndefined();
  // switch back to Ada (after flush delay)
  expect(get().learning?.enabled).toBe(true);
  expect(get().learning?.favoriteIds).toEqual(['x']);
});
it('turning off keeps the step and favorites for later', async () => {
  // updateLearning({ step: 3, favoriteIds: ['x'] }); updateLearning({ enabled: false })
  expect(get().learning).toMatchObject({ enabled: false, step: 3, favoriteIds: ['x'] });
});
it('a learning tap speaks but never adds to the sentence', async () => {
  // tapLearningCard(card) → sentence length 0, speak or play called
  // with speakOnTap false → neither called
});
```

  In `tests/backup.test.ts` style (new file section is fine):

```ts
it('restored favorites point at the restored cards', async () => {
  // export a profile whose settings.learning.favoriteIds = [cardA.id], shownId = cardA.id
  // import it; find the imported card with cardA's label
  expect(imported.settings.learning.favoriteIds).toEqual([importedCardA.id]);
  expect(imported.settings.learning.shownId).toBe(importedCardA.id);
});
```

- [ ] **Step 2: Run.** `npx vitest run tests/learning-context.test.ts` → FAIL.
- [ ] **Step 3: Implement.** In `backup.ts`, build `itemMap` (old id → new id) where items are mapped, then set `profile.settings.learning` with mapped ids.
- [ ] **Step 4: Run.** PASS; `npm run verify` → pass.
- [ ] **Step 5: Commit.** `git add contexts/SpeakEasyContext.tsx services/backup.ts tests/learning-context.test.ts && git commit -m "Learning steps: per-child state, taps, backup remap"`

---

### Task 5: Child screen for steps 1 to 4

**Files:**
- Create: `utils/useLearningCards.ts`, `components/learning/LearningBoard.tsx`
- Modify: `pages/BoardPage.tsx`
- Test: `tests/learning-board.test.tsx`

**Interfaces:**
- Consumes: Task 1 rules, Task 4 `learning`, `updateLearning`, `tapLearningCard`, existing `selectItem`, `useScanner` / `ScanStop`.
- Produces:
  ```ts
  // utils/useLearningCards.ts
  export const useLearningCards: (args: {
    learning: LearningState | undefined; library: AACItem[];
    profileId: string; boardId: string; random?: () => number;
  }) => {
    cards: AACItem[];          // step 1-2: [shownFavorite]; step 3: choiceCards in display order; step 4: liveFavorites
    iWant?: AACItem;           // step 4 only: findIWantCard ?? builtInIWant
    glowId: string | null;     // set for 2000 ms after afterTap
    afterTap: (card: AACItem) => void; // sets glow; in step 3 with shuffle on, reshuffles order via shuffleOrder
  };
  // components/learning/LearningBoard.tsx
  interface LearningBoardProps {
    step: 1 | 2 | 3 | 4;
    cards: AACItem[]; iWant?: AACItem;
    glowId: string | null; litId: string | null; // litId is the scanner's focused stop id
    onTap: (card: AACItem) => void;
    isEditMode: boolean;
    learning: LearningState;
    onUpdate: (patch: Partial<LearningState>) => void; // parent controls
    onPickFavorites: () => void;
    t: (k: TranslationKey) => string;
  }
  ```
  Scan stop ids: `learn:<cardId>`.
- Behavior in BoardPage when `usesChildScreen(learning)`:
  - Board area (rail + main) is replaced by `LearningBoard`, in both modes.
  - `SentenceStrip` renders only in step 4.
  - Cards use the same selection mode, dwell and press handling as board cells (the existing `useSelectable` hook).
  - Tap in steps 1 to 3: `tapLearningCard(card)` then `afterTap(card)`. Step 4: `selectItem(card)` then `afterTap(card)`.
  - Scan stops: step 4 with a non-empty sentence keeps the `ctl:*` row; then one row of `learn:*` stops. Nav and grid stops are not added.
  - Parent mode only: steps 1 and 2 show favorite thumbnails (tap sets `shownId`); step 3 shows a 2-3-4-5 stepper (`choiceCount`) and the shuffle switch (`learning.shuffle_label`).
  - No live favorites: child mode shows an empty calm screen; parent mode shows `learning.need_favorites` and a button calling `onPickFavorites`.

- [ ] **Step 1: Write the failing tests** (render `LearningBoard` and the hook via `renderHook`):

```ts
it('step 1 shows one big card', () => { /* 3 favorites → 1 button with the shown card's label */ });
it('step 3 shows choiceCount cards and reshuffles after a tap', () => {
  // renderHook with random () => 0, choiceCount 3; record order; act(afterTap(cards[0])); order changed, same set
});
it('step 4 puts "I want" first, built-in when the board has none', () => {
  // hook: iWant.id === BUILT_IN_I_WANT_ID; LearningBoard renders it before the favorites
});
it('glow clears after 2 seconds', () => { /* fake timers: glowId set, advance 2000 → null */ });
it('parent mode shows the favorite picker strip in step 1, child mode does not', () => {});
it('with every favorite deleted, child sees no cards and parent sees the pick prompt', () => {});
it('scanning walks only the learning cards', () => {
  // render BoardPage-less: build stops with exported helper `learningScanStops(step, cards, iWant, sentenceLength, handlers)` from LearningBoard.tsx
  // step 3 with 2 cards and empty sentence → ids ['learn:a','learn:b']; step 4 with sentence 1 → starts with 'ctl:speak'
});
```
  (So add `export const learningScanStops(...)` to `LearningBoard.tsx`, used by BoardPage.)

- [ ] **Step 2: Run.** `npx vitest run tests/learning-board.test.tsx` → FAIL.
- [ ] **Step 3: Implement** the hook, the component (big centered cards; glow is a grow plus soft ring; both shells), and the BoardPage switch.
- [ ] **Step 4: Run.** PASS; `npm run verify` → pass.
- [ ] **Step 5: Commit.** `git add utils/useLearningCards.ts components/learning/LearningBoard.tsx pages/BoardPage.tsx tests/learning-board.test.tsx && git commit -m "Learning steps: child screen for steps 1 to 4"`

---

### Task 6: Step start screen, step map, badge, help pages

**Files:**
- Create: `components/learning/StepStartScreen.tsx`, `components/learning/StepMap.tsx`, `components/learning/HelpPages.tsx`
- Modify: `components/Header.tsx`, `pages/BoardPage.tsx`
- Test: `tests/learning-steps-ui.test.tsx`

**Interfaces:**
- Consumes: Task 2 key helpers, Task 4 `learning`, `updateLearning`, `stepMapOpen`, `setStepMapOpen`, `nextStep`, `shareGuide` (Task 8; until then BoardPage passes a no-op and Task 8 wires it).
- Produces:
  ```ts
  StepStartScreen props: {
    isOpen: boolean; step: LearningStep; current: LearningStep; childName: string;
    speakOnTap: boolean; speakNote: boolean; onToggleSpeak: (on: boolean) => void;
    onStart: () => void;        // close
    onGoToStep: () => void;     // shown when step !== current
    onNextStep: () => void;     // after "Yes, next step"; only when step === current && step < 6
    onSeeAllSteps: () => void; onClose: () => void; t: ...
  }
  StepMap props: { isOpen; current: LearningStep; enabled: boolean;
    onOpenStep: (s: LearningStep) => void; onMoreHelp; onShare; onToggleEnabled; onClose; t }
  HelpPages props: { isOpen; onClose; t }
  ```
- Behavior: the speak switch shows on steps 1 to 4 only. Next step shows `stepKey(step,'check')` (with `{name}`) and `check_yes` / `check_no`; "Not yet" stays and shows `learning.not_yet`. Going back never asks. The start screen opens automatically when the step changes (BoardPage effect on `learning.step` / `enabled`). Header shows `learning.badge` only when `isEditMode && learning?.enabled`; tap → `setStepMapOpen(true)`.

- [ ] **Step 1: Write the failing tests:**

```ts
it('Next step asks the check question; Not yet stays and comforts', () => {
  // render StepStartScreen step=3 current=3; click learning.next_step → learning.step3.check visible
  // click learning.check_no → onNextStep not called, learning.not_yet visible
  // click learning.next_step, then learning.check_yes → onNextStep called once
});
it('an earlier step offers Go to this step with no question', () => { /* step=1 current=3 → go_to_step button, no next_step */ });
it('the speak switch shows on steps 1 to 4 only', () => {});
it('the step map lists 6 steps, marks the current one, and toggles off', () => {
  // 6 rows; current has aria-current="step"; click learning.turn_off → onToggleEnabled
});
it('the header badge shows only in parent mode with learning on', () => {});
it('help pages list help, break, no, wait and paper backup', () => {});
```

- [ ] **Step 2: Run.** `npx vitest run tests/learning-steps-ui.test.tsx` → FAIL.
- [ ] **Step 3: Implement** using the existing `Dialog` component for all three. Each screen fits a phone in portrait with no scroll.
- [ ] **Step 4: Run.** PASS; `npm run verify` → pass.
- [ ] **Step 5: Commit.** `git add components/learning/StepStartScreen.tsx components/learning/StepMap.tsx components/learning/HelpPages.tsx components/Header.tsx pages/BoardPage.tsx tests/learning-steps-ui.test.tsx && git commit -m "Learning steps: start screens, step map, help pages"`

---

### Task 7: Onboarding (question, walkthrough, favorites, offer card, settings row)

**Files:**
- Create: `components/learning/LearningQuestion.tsx`, `components/learning/Walkthrough.tsx`, `components/learning/FavoritesPicker.tsx`, `components/learning/LearningOfferCard.tsx`
- Modify: `pages/BoardPage.tsx`, `components/SettingsModal.tsx`
- Test: `tests/learning-onboarding.test.tsx`

**Interfaces:**
- Consumes: Tasks 2, 4, 6.
- Produces:
  ```ts
  LearningQuestion props: { isOpen; childName: string; onYes: () => void; onNo: () => void; t }
  Walkthrough props: { isOpen; childName: string; cards: AACItem[]; initialFavoriteIds: string[];
    onMakeCard: () => void; onFinish: (favoriteIds: string[]) => void; onClose: () => void; t }
  FavoritesPicker props: { cards: AACItem[]; selectedIds: string[]; onChange: (ids: string[]) => void; onMakeCard: () => void; t }
  LearningOfferCard props: { onOpen: () => void; onLater: () => void; t }
  SettingsModal new props: { onOpenLearning: () => void }
  ```
- Behavior:
  - BoardPage wraps `onCreateProfile`: after `createProfile` resolves, open `LearningQuestion`. Yes → `markLearningOffered()`, open Walkthrough. No → `markLearningOffered()`.
  - Walkthrough: 5 pages (`introKey`), Back/Next, `learning.skip` jumps to page 5. Page 4 shows the six step names. Page 5 is `FavoritesPicker`; `learning.finish` disabled until 1 picked. Finish → `updateLearning({ ...DEFAULT_LEARNING, favoriteIds })` (keeping an existing `step` if re-run), which opens step 1's start screen via Task 6's effect.
  - FavoritesPicker: cards from `library` without `linkedBoardId`, a search box filtering by shown label, max `MAX_FAVORITES` (extra taps do nothing), "Make a new card" calls `onMakeCard` (BoardPage opens `CreateCardModal` at the home folder of the current board).
  - Offer card: shown in parent mode when `!settings.learningOffered && !settings.learning`. Open → `markLearningOffered()` + Walkthrough. Not now → `markLearningOffered()`.
  - Settings, Behavior section: a row `learning.settings_row` with desc; tap → close Settings, then open StepMap if `learning` exists, else Walkthrough.

- [ ] **Step 1: Write the failing tests:**

```ts
it('after creating a profile, No marks it offered and changes nothing else', () => {});
it('Yes opens the walkthrough; Skip jumps to favorites; Finish needs one pick', () => {});
it('the picker stops at 5 and filters by search', () => {});
it('finishing saves favorites and starts at step 1', () => { /* onFinish(['a','b']) → updateLearning called with step 1, favoriteIds ['a','b'], enabled true */ });
it('the offer card shows once per child', () => {
  // parent mode, no learning, not offered → visible; click learning.offer_later → markLearningOffered; rerender offered → hidden
});
it('Settings has a Learning steps row that calls onOpenLearning', () => {});
```

- [ ] **Step 2: Run.** `npx vitest run tests/learning-onboarding.test.tsx` → FAIL.
- [ ] **Step 3: Implement.** Intro drawings: one simple picture per page (ARASAAC pictograms from `public/pictograms` are fine).
- [ ] **Step 4: Run.** PASS; `npm run verify` → pass.
- [ ] **Step 5: Commit.** `git add components/learning/LearningQuestion.tsx components/learning/Walkthrough.tsx components/learning/FavoritesPicker.tsx components/learning/LearningOfferCard.tsx pages/BoardPage.tsx components/SettingsModal.tsx tests/learning-onboarding.test.tsx && git commit -m "Learning steps: onboarding and favorites"`

---

### Task 8: Web guide and sharing

**Files:**
- Create: `utils/guideHtml.ts`, `utils/shareGuide.ts`
- Modify: `vite.config.ts`, `pages/BoardPage.tsx` (wire `onShare`)
- Test: `tests/guide-html.test.ts`

**Interfaces:**
- Consumes: Task 2 keys and helpers, `getTranslation`.
- Produces:
  ```ts
  export const GUIDE_BASE_URL = 'https://speakeasy-phi-nine.vercel.app';
  export const GUIDE_LANGS: AppLanguage[]; // ['en','ru','fr','es','de']
  export const guideUrl: (lang: AppLanguage) => string; // `${GUIDE_BASE_URL}/guide/${lang}/`
  export const renderGuideHtml: (lang: AppLanguage) => string; // full <!DOCTYPE html> page
  // utils/shareGuide.ts
  export const shareGuide: (lang: AppLanguage) => Promise<void>; // native: Share.share({ url }); web: navigator.share if present, else window.open(url, '_blank')
  ```
- Page content: `guide.title`, `guide.intro`, intro pages 1 to 3, all 6 steps (name, goal, Do, Don't, Move on when), the 5 help topics, footer with `guide.footer_credit`, `guide.footer_disclaimer`, `guide.get_app`. `<html lang>` set. All text HTML-escaped; `{name}` replaced with `guide.child`. Print CSS: each step `break-inside: avoid`, no screen-only chrome.
- Vite plugin `guidePages()` in `vite.config.ts`: `generateBundle()` calls `this.emitFile({ type: 'asset', fileName: \`guide/${lang}/index.html\`, source: renderGuideHtml(lang) })` for each language.

- [ ] **Step 1: Write the failing tests:**

```ts
it.each(GUIDE_LANGS)('%s guide has all 6 steps, the help pages and the credit', (lang) => {
  const html = renderGuideHtml(lang);
  expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
  expect(html).toContain(`lang="${lang}"`);
  for (const s of STEPS) expect(html).toContain(escapeHtml(getTranslation(lang, stepKey(s, 'name'))));
  for (const h of HELP_TOPICS) expect(html).toContain(escapeHtml(getTranslation(lang, helpKey(h, 'title'))));
  expect(html).toContain(escapeHtml(getTranslation(lang, 'guide.footer_disclaimer')));
  expect(html).not.toMatch(/\{name\}|\{n\}/);
});
it('links are built from the one base URL', () => {
  expect(guideUrl('ru')).toBe('https://speakeasy-phi-nine.vercel.app/guide/ru/');
});
```
  (Export `escapeHtml` from `utils/guideHtml.ts`.)

- [ ] **Step 2: Run.** `npx vitest run tests/guide-html.test.ts` → FAIL.
- [ ] **Step 3: Implement**, wire StepMap's `onShare` to `shareGuide(settings.language)`.
- [ ] **Step 4: Run.** PASS. Then `npm run build && ls dist/guide/*/index.html` → five files. `npm run verify` → pass.
- [ ] **Step 5: Commit.** `git add utils/guideHtml.ts utils/shareGuide.ts vite.config.ts pages/BoardPage.tsx tests/guide-html.test.ts && git commit -m "Learning steps: printable web guide and share link"`

---

### Task 9: End-to-end check in the browser

**Files:** none unless a fix is needed (fix with a failing test first, in the owning task's test file).

- [ ] **Step 1:** `npm run verify` → typecheck, lint (≤ 63 warnings), all tests pass.
- [ ] **Step 2:** Start the dev server with the preview tool and walk the flow on a phone-size viewport (375×812): create a profile → "Yes, guide me" → walkthrough → pick 2 favorites → step 1 start screen → child mode shows one card, tap glows → parent mode badge → step map → go to step 3 (2 cards, shuffle after tap) → step 4 (I want first, strip shows) → step 5 (normal board) → Turn off (normal board, nothing changed). Expected: no console errors, no guide screen scrolls.
- [ ] **Step 3:** Repeat the start of the flow in Russian and German; check nothing overflows.
- [ ] **Step 4:** `npm run build && npx vite preview`, open `/guide/en/` and `/guide/ru/`, use print preview. Expected: readable, one step per block, footer credit present.
- [ ] **Step 5:** Commit any fixes by path with their tests.
