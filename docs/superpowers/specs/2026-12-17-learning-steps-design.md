# Learning steps: guided start for children new to picture talk

## Why

Most families get SpeakEasy from a specialist and open it alone at home. The app shows a
full board from the first minute, speaks on every tap, and tells the parent nothing about
how to teach with it. The research summary in `docs/research/picture-exchange-principles.md`
(our own notes on the Frost and Bondy training manual) shows this works against how
children learn to talk with pictures: start with one loved thing, have the child reach a
person, answer right away, grow slowly, never take pictures away.

A specialist who works with autistic children and passes the app to parents reviewed the
plan and agreed. Their main ask: **a very good onboarding** that explains how to use the
system, and **each stage clearly separate**.

## Goals

- A parent who has never heard of picture exchange can set up and run the first lessons
  from the app alone.
- Six separate steps, each with its own screen for the child and its own short guide for
  the parent: what to do, what not to do, when to move on.
- The parent, not the app, decides when to move to the next step, and can go back at any
  time.
- A card can be set to stay silent when tapped, so the child has to bring it to a person.
- The same guide as a web page specialists can link to, print or save as PDF, in all 5
  languages.

## Non-goals

- Tracking data, charts, trial counts or progress reports.
- Teaching the critical skills (help, break, no, wait, yes) as their own steps. They get
  guide pages only.
- Visual schedules, token boards, transitions.
- iOS work. This is built once and ships to both platforms.

## Anti-goals (a failure even if it works)

- The app changing or deleting anything on a child's boards on its own. Learning steps sit
  on top of the child's normal board and turning them off puts the parent back exactly
  where they were. The only new card is one the parent makes on purpose from the
  favorites picker.
- Copying text, pictures or the protocol tables from the book, or calling the feature
  "PECS" anywhere in the app or store listing (copyright and trademark). Our words, our
  structure, the book cited as a source in docs only.
- Long reading. No guide screen needs scrolling on a phone in portrait. Sixth-grade words.
- Hiding the way out. A parent stuck in a step must always see how to get to the full
  board.

## Approaches

| Approach | Trade-off |
|---|---|
| **A. Guide only** | Cheapest. Adds a guide screen and tips, the board stays full. Doesn't fix the core problem: a beginner still faces 40 cards. |
| **B. Guide plus steps (picked)** | Each step changes what the child sees (1 card, then 2 to 5, then a strip, then the full board) and has its own guide. More work, and the child's screen has a second mode to keep working with scanning and selection settings. |
| C. Separate "learning board" built as real boards | Reuses the board editor, but writes extra boards and cards into the child's data, which breaks the anti-goal above and confuses parents later. |

Owner picked **B**.

## Design

### 1. Where it lives

- Per child, stored in that child's settings (`ChildProfile.settings`), like every other
  setting. New optional field:

  ```ts
  learning?: {
    enabled: boolean;
    step: 1 | 2 | 3 | 4 | 5 | 6;
    favoriteIds: string[];   // AACItem ids from this child's library, 1..5
    choiceCount: 2 | 3 | 4 | 5; // used by step 3
    shuffle: boolean;        // used by step 3, default true
  }
  ```

  Missing means off. No database migration.
- New general setting, not only for learning steps:
  `AppSettings.speakOnTap?: boolean`. Missing means on, so every existing child sounds the
  same as today.

### 2. Speak on tap (the switch)

- Settings, Voice section: "Speak when a card is tapped", on by default. Copy in 5
  languages, with one line under it: "Turn off so your child brings the card to you. The
  play button still speaks."
- Off means a tap never speaks: not the card's recording, not text to speech. On the full
  board the card still goes into the sentence strip and the play button still speaks the
  strip. In steps 1 to 3 the tapped card just lights up and grows (see below).
- Auditory preview (two-tap) and scanning keep speaking as they do now, because those users
  need sound to choose. The switch stays usable, and a note under it says so when either is on.
- The same switch also appears on each step's start screen (steps 1 to 4), so the parent
  meets it in context.

### 3. Onboarding

**When a profile is created.** After name, age and color, one more screen:

> Is [name] just starting to talk with pictures?
> [Yes, guide me] [No, show the full board]

"No" works exactly like today. "Yes" starts the walkthrough.

**When a profile already exists.** After this update, the first time a parent unlocks
parent mode they see one dismissible card: "New: step-by-step learning guide" with
[Open guide] [Not now]. "Not now" never shows it again for that profile. Answering "No" at profile creation counts
as "Not now". There is no app-wide opt-out; it is per profile. Settings gets a
"Learning steps" row so it can be found later.

**The walkthrough.** 5 short screens, swipe or Next, each with one simple picture
(our own drawings, no book images) and 2 to 4 lines:

1. **How it works.** Your child gives you a picture. You give them the thing right away and
   say its name. That's the whole idea.
2. **Your part.** Don't ask "What do you want?" and don't say "Touch the picture". Wait.
   If you help, help with your hands, not words, and help less each time.
3. **Promises.** Never take the pictures away, not even as a punishment. Speech is a bonus,
   not the goal. Many children start talking more once pictures work.
4. **The 6 steps.** The step map (see 6). "You decide when to move on. You can go back any
   time."
5. **Pick favorites.** "What does [name] love most right now? Pick 1 to 5." A picker
   showing cards from this child's boards with search, plus "Make a new card" (opens the
   existing create-card flow; the card is saved to the home folder of the current board, in
   the next free cell, like any card the parent makes). At least 1 is required to finish.

Then the step 1 start screen opens. Every screen has Back and a "Skip, I know this" link
that goes straight to favorites.

### 4. The six steps

Each step has two parts: a **start screen** for the parent, and the **child screen**.

**Start screen** (shown when a step begins, and from the step badge any time in parent
mode). One screen, no scrolling:
- Step number and name, and one line on the goal.
- **Do** (2 to 3 lines), **Don't** (1 to 2 lines), **Move on when** (1 line).
- The speak-on-tap switch (steps 1 to 4).
- Buttons: [Start] and a quiet [See all steps].

**Child screen.** Replaces the board area while learning steps are on and the step is 1 to
4. Header, lock and parent mode stay as they are.

- Steps 1 to 3 show only the cards. Hidden: sentence strip and its play button, history,
  search, keyboard, folders and the side column.
- Step 4 shows the favorites, the "I want" card and the sentence strip with its play and
  clear buttons. Still hidden: history, search, keyboard, folders, side column.
- Scanning walks only what is on screen.

| Step | Name | Child sees | Parent's guide in short |
|---|---|---|---|
| 1 | Ask with one picture | One big favorite card, centered. | Hold the real thing where the child sees it. When they tap or reach for the card, give it right away and name it. Move on when they do it alone most times. |
| 2 | Come and find me | Same single card. | Step back a little each time, then put the tablet further away, so the child walks to you or to the tablet. Move on when they come to you from across the room. |
| 3 | Choose | 2 cards, growing to 5 (`choiceCount`). Positions shuffle after each tap when `shuffle` is on. | Start with one loved and one not-loved thing. Give exactly what was picked. If it's the wrong one, let them have it; the face says the rest. Now and then check: "Go ahead, take it" and see if they reach for the one they picked. Move on when they choose right from 5. |
| 4 | I want ... | Sentence strip on, an "I want" card first, then the favorites. | The child puts "I want" plus a thing on the strip and plays it, or hands you the tablet. Read it back, point to each word, pause 3 to 5 seconds before saying the thing's name so they can try. Move on when they build it alone. |
| 5 | Answer "What do you want?" | The child's normal full board. | Now you may ask "What do you want?", pointing to "I want". Keep giving many chances to ask without being asked too. |
| 6 | Say what you see | The child's normal full board. | Make "I see", "I hear", "I have" cards (guide text only; the app does not add them). When the child comments, answer with praise and talk, not by handing them the thing. |

Step details:
- Steps 1 and 2 show `favoriteIds[0]`. In parent mode a strip of favorite thumbnails under
  the card lets the parent change which favorite is up. The child can't change it.
- Step 3 shows the first `choiceCount` favorites. If fewer favorites exist than
  `choiceCount`, show what exists and the start screen asks for more. Parent mode shows a
  2-3-4-5 stepper and the shuffle switch.
- Step 4 uses the child's existing "I want" card if one exists (labelKey
  `default.card.i_want`, found in any folder, even if renamed), otherwise shows a built-in
  one that is not saved to the library. The built-in one uses the same picture and spoken
  text the starter vocabulary uses for "I want". Strip length is held to
  what the strip already supports; no new limit.
- Tapping a card in steps 1 to 3: it pops slightly bigger with a yellow glow for under a second, and
  speaks only if speak-on-tap is on. Nothing goes into a sentence.
- Cards are real `AACItem`s, so recordings, images and labels are the parent's own.
- A favorite whose card was deleted is dropped quietly. If none are left, the start screen
  asks for favorites again.
- Selection mode, dwell, and switch scanning work on the child screen the same way they do
  on the board.
- Steps 5 and 6 are the normal board plus the step badge and guide. Turning learning steps
  off or reaching step 6 changes nothing on the board.

### 5. Moving between steps

- In parent mode only, a small badge in the header: "Step 3 of 6". Tap it to open the step
  map.
- **Step map:** six rows, the current one highlighted, each with its name and one line.
  Tap any row to see that step's start screen with [Go to this step]. Going back is
  always allowed and never asks twice.
- On the current step's start screen, [Next step] asks one check question from "Move on
  when", e.g. "Does [name] choose right from 5 most times, without help?" [Yes, next step]
  [Not yet]. "Not yet" stays put with one line of comfort ("Most children need many days
  here. That's normal.").
- At the bottom of the map: [Turn off learning steps] which returns to the full board
  instantly, keeps `favoriteIds` and `step` so turning it back on resumes.

### 6. Extra guide pages

Reachable from the step map ("More help") and the web guide:
- **Teaching "help"**, **"break"**, **"no"**, **"wait"**: 3 to 4 lines each, our words.
  Key points: teach "no" for things they don't want, with a head shake; "wait" always ends
  with the thing, so it never means "no"; offer a break before a meltdown, not after.
- **Keep a paper backup:** print a few favorite cards for the bath, the car, or a dead
  battery.

### 7. Web guide for specialists

- Plain static HTML files made at build time (a Vite step or a small script), one per
  language at `dist/guide/<lang>/index.html`, from the same translation strings as the app
  so they never drift. Not a route inside the app (the app uses a hash router). Vercel
  serves them as static files at `/guide/en/` etc. with no extra config. They also end up
  in the Android/iOS bundle, which is harmless.
- The site address lives in one constant (today `https://speakeasy-phi-nine.vercel.app`),
  so a custom domain later is a one-line change.
- One page per language, print-friendly (one step per printed half-page, no app chrome,
  a print stylesheet). "Save as PDF" is the browser's own print dialog.
- In the app: "Share guide" on the step map opens the system share sheet with the link for
  the app's language.
- Footer credits the book as the source of the ideas, says SpeakEasy is not affiliated
  with its authors or publisher.

### 8. Copy

All new text lives in `services/translations.ts` under a `learning.*` namespace, in en,
ru, fr, es and de. English is written first in plain sixth-grade words; other languages are
translated by meaning, not word for word, and use the same formal/informal register the
app already uses in each language. No em dashes.

## Left to the builder

- Exact layout, sizes and animation of the child screen and guide screens, within the
  existing look (both shells).
- The walkthrough drawings: simple and consistent; ARASAAC pictograms are fine where they
  fit.
- Component and file names, and how the child screen plugs into `BoardPage`.
- Test plan, following the project's existing test style.

## Calls made during the builder review

These were open after the first draft. Each is my call, not the owner's; flag any that
look wrong.

- Web guide is build-time static HTML, not an in-app route.
- Steps 1 to 3 hide the strip and everything except the cards; step 4 adds only the strip.
- "I want" is found by `default.card.i_want`; the fallback is never saved.
- Step 6's extra cards are guide text only.
- Deleted favorites drop out quietly.
- "No" at profile creation means the update prompt never shows for that profile.
- With scanning or two-tap preview on, the speak-on-tap switch stays usable with a note.
