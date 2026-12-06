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
