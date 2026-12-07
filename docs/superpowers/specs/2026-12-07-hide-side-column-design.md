# Hide the side column (per board)

## Why

The owner's own idea: less clutter and bigger cards. The app had no side column until
August (Phase 04b), and some boards look better without it.

## Goal

A setting that hides the side column (core words rail) on the current board, so the grid
uses the full width.

## Non-goals

- Moving the side words into the grid when the column is hidden.
- A button on the board itself to show or hide it.

## Anti-goals

- Any card moving because the setting changed. Hiding and showing again must put every
  word back exactly where it was.
- Losing or deleting a side word.

## Approaches

| Approach | Trade-off |
|---|---|
| **Hide only (picked)** | Clean look and bigger cards, nothing moves. Side words can't be reached while hidden; a parent who needs one turns off its "Always on screen". |
| Hide and move the words into the grid | Words stay reachable, but the home page gets more crowded, the words still vanish inside folders, and toggling shuffles cards. |

Owner picked "hide only".

## Design

- New per-board field, like card size: `Board.showRail?: boolean`. Missing means shown,
  so every existing board looks the same as today. No database migration.
- Settings, in the card size section's area: a switch "Show side column", labelled as
  applying to the current board (same wording pattern as card size). Copy in all 5
  languages.
- When off, in both child and parent mode:
  - the rail is not rendered and its width is given to the grid;
  - switch scanning skips it;
  - drag and drop has no rail drop zone.
- The side cards stay in the database untouched (`isCore`, `slot` unchanged). Turning the
  switch back on shows them exactly as before.
- Card editor: when the column is hidden on this board, a one-line note under "Always on
  screen" says the side column is hidden, so a parent who pins a card knows why it seems to
  disappear.
- Backups carry the field with the board.

## Left to the builder

- Exact placement of the switch in Settings and the icon.
- How search results show a word that lives in a hidden side column (it must not crash or
  mislead; "in the side column (hidden)" or similar is fine).
