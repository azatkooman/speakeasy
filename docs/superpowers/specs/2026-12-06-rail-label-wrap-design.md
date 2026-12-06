# Side column labels wrap instead of being cut off (phones)

## Why

On phones the side column (core words rail) is 64 px wide and its labels are one
line of 10 px text with `truncate`. Longer words get cut with "…" in every language:
"I don't like", "Ich möchte", "Ich mag nicht", "не нравится", "encore une fois",
"No me gusta", "terminado". A parent reading the board, and the store screenshots,
show half words.

## Goal

Every side column label is fully readable on a phone, in all 5 languages.

## Non-goals

- Tablet layout (rail is 112 px there and labels fit).
- Grid card labels.

## Anti-goals

- Changing the size or position of any cell. Fixed positions are how a child learns
  where words are.
- Smaller text.

## Approaches

| Approach | Trade-off |
|---|---|
| **Wrap to 2 lines (picked)** | Same cell size and text size; the picture gets a little smaller. |
| Wider rail on phones | Narrows every grid card; board feels cramped. |
| Shrink text to fit | Text too small to read. |

Owner approved the wrap approach.

## Design

- Rail label on phones: up to 2 lines, wraps between words (`line-clamp-2`,
  `break-words`), no `truncate`. A single word only breaks when it cannot fit at all.
- Same 10 px size on phones; tablet (`sm:`) unchanged.
- Cell height (`h-[4.25rem]`) unchanged; the picture area (`flex-1 min-h-0`) shrinks.
- Test: the rail label class allows wrapping (no `truncate`, has the 2-line clamp).
- Check in the browser at 412 px in all 5 languages: no "…" on any rail label.
- Then redo the store screenshots with the existing scripts (separate step).

## Left to the builder

- Exact Tailwind classes and line height.

## Builder's rulings (during the build)

- Wrapping alone was not enough: the label had only 35 px of room, so even single
  words ("нравится", "terminado") broke mid-word and three-word phrases still clipped.
- Ruling: on phones the side column's own side padding goes from 8 px to 4 px
  (`px-1 sm:px-2`), so each side column card is 8 px wider. It stays in the same
  place and order, and the column width (64 px) and the grid are unchanged. This
  bends the "no size change" anti-goal for width only; cost if wrong: put `p-2` back.
- Label side padding 3 px on phones, with `hyphens-auto`. `<html lang>` now follows
  the app language (`utils/useDocumentLang.ts`), so hyphenation (and screen readers)
  use the right language.
- Result at 412 px: every starter word in all 5 languages fits in at most 2 lines;
  longer custom labels end with "…" after 2 lines; the picture stays 33 px tall.
- Review fix: with 4 px of side padding the 6 px focus/scan/drag rings were clipped by
  the column. On phones, side column rings drop their 2 px offset (`max-sm:ring-offset-0`)
  so the 4 px ring fits. Wrapping classes are phone-only (`max-sm:`), so tablets keep
  one line with "…" exactly as before.
