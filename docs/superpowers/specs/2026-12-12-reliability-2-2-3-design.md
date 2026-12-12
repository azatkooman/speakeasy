# Release 2.2.3: communication reliability

## Why

An outside review (12 Dec 2026) found ways the app can stay silent or say a different word
from the one the child picked. I checked the main findings in the code and they are real.
The owner decided to pause new features for one release and fix these first. For an AAC app,
a silent card or a wrong word costs more than any missing feature.

## Goal

When a child picks a card, the app says that card, every time, in the voice the parent chose.
If the recording can't play, the machine voice says it instead.

## Non-goals (next release, 2.2.4)

- Backup restore that rolls back fully on failure.
- Feedback when the sentence length limit is reached.
- Preview and history using the card's recording instead of the machine voice.
- Machine voice language fallback order, and rotation changing column count.

## Anti-goals

- Any card moving, or any saved recording being lost or rewritten.
- A cancelled sound (Stop, Clear, profile switch) falling back to the machine voice.

## Approach

Fix each verified fault at its source, with a test that fails first. No new features, no
change to how boards look.

## Design

1. **Player tells the truth.** Playing a recording reports failure instead of pretending it
   played. The card then falls back to the machine voice. A long recording is not cut off
   at 8 seconds. Stop, Clear and switching profile silence both the recording and the voice.
2. **Recorder.** An empty recording (0 bytes) is not kept; the parent sees "Nothing was
   recorded. Please try again." Closing the editor or switching to the voice tab while
   recording turns the microphone off.
3. **Card editor.** Save is greyed out while recording. The editor closes only after the
   card is saved. A recording never carries over from one card to another.
4. **Switch scanning.** The side column highlight is the word that Select will pick, also
   when the sentence controls or folder buttons are a row of their own. The word forms
   dialog shows its row highlight too.
5. **Word forms.** Picking "went" says "went", not the "go" recording. Picking the base word
   still plays its recording.
6. **Small data fixes.** A new card made with "Always on screen" goes to the end of the side
   column instead of sharing "No"'s place. Changing only the sound or picture of a starter
   card keeps its label in every language.

## Left to the builder

- The exact timeouts, as long as a recording is never cut short while it is playing.
