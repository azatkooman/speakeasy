# Drag to reorder cards (parent mode)

## Why

A German-speaking tester asked for it after 2.1.2: moving a card several places with
"Nach links / Nach rechts" means many taps. Press, hold and drag is how people already
move apps on a phone's home screen.

## Goals

- In parent mode, press and hold a card or folder on the board, drag it, and let go on
  another cell.
- Same on the side rail (core words), within the rail.
- Works with a finger on a phone and tablet, and with a mouse on the web.

## Non-goals (for now)

- Reordering the sentence bar. It is used by the child in child mode, so it is its own
  design. Next step after this one.
- Undo for a move within the board or within the rail. Dragging the card back is the undo.

## Added later

- 2026-12-22: a card dropped on a folder goes inside, with undo. Folders still trade places.
- 2026-12-25: cards drag between the rail and the board, with undo. On an empty cell the card moves
  there; on a card the two trade places; on a folder it goes inside. From the board, the space below
  the last rail card joins the rail. Folders cannot go in the rail. The rail has no gaps, so the
  cards below move up when one leaves; undo puts every card back where it was. The rules are in
  `utils/panelMoves.ts`.

## Anti-goals

- Anything that moves cards other than the one dragged and the one it lands on. Fixed
  positions are how a child learns where words are; one drag must never reshuffle a board.
- Any drag in child mode.
- Breaking normal scrolling in parent mode. A quick swipe still scrolls.

## Approach (picked: swap)

| Approach | What happens on drop | Trade-off |
|---|---|---|
| **Swap (picked)** | The two cards trade places. Drop on an empty cell: the card moves there and leaves a gap. | Keeps every other card where it is. Matches what the arrow buttons already do. |
| Shift like a home screen | Everything after the drop point slides one place. | Familiar, but one drag can move dozens of words and fills gaps the parent left on purpose. |

## How it behaves

- Hold about 0.4 s on the card itself (not the gear or arrow buttons) to pick it up. A
  short vibration on the phone confirms it. Moving the finger before that counts as a
  scroll, so scrolling is unchanged.
- A copy of the card follows the finger; the original cell fades. The cell under the
  finger gets a highlight so it is clear where it will land.
- Near the top or bottom edge of the board, the board scrolls so far cells can be reached.
- Let go on a cell: swap (or move to the empty cell). Let go on its own cell or outside
  the board: nothing changes.
- The arrow buttons and the edit menu's "Nach links / Nach rechts" stay, for switch,
  keyboard and screen reader users.

## Builder's calls

- No new library. Pointer events, with cells marked by their slot number so the cell under
  the finger can be found.
- One new save step that takes "this item to that slot" and writes at most two records,
  next to the existing `reorderGrid` / `reorderCore` in `contexts/SpeakEasyContext.tsx`.
- Tests for the swap and move-to-empty logic, plus a check in the browser at phone width.
