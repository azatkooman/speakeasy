# Side Column Label Wrap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Side column (rail) labels on phones wrap to 2 lines instead of being cut off with "…".

**Architecture:** One class change on the rail label `<span data-part="card-label">` in `pages/BoardPage.tsx`; a render test pins it; a browser check at 412 px covers all 5 languages.

**Tech Stack:** React 19, Tailwind 3.4 (has `line-clamp-*` built in), Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-06-rail-label-wrap-design.md`

## Global Constraints

- Cell size unchanged: rail button keeps `h-[4.25rem] sm:h-20`.
- Text size unchanged: `text-[10px] sm:text-xs`.
- Tablet (`sm:` and up) look unchanged apart from no longer truncating.
- No new dependencies. `npm run verify` passes; ESLint stays at or under 63 warnings.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. A label with one very long word (no spaces) still stays inside the cell: it breaks inside the word rather than overflowing (`break-words`). Browser check, Task 1 Step 5.
2. A 3-line label (very long phrase) is clamped to 2 lines, not spilling over the picture. Browser check with a long custom label.
3. The picture still shows (not squeezed to zero) when the label takes 2 lines. Browser check.
4. Grid card labels are untouched. Test asserts only the rail label changed.

---

### Task 1: Rail labels wrap

**Files:**
- Modify: `pages/BoardPage.tsx` (rail label span, ~line 477)
- Test: `tests/board-drag.test.tsx` (reuse its board setup) or a new `tests/rail-label.test.tsx` using the same setup

- [ ] **Step 1: Write the failing test** `rail labels wrap instead of truncating`: render the board with a rail card labelled `Ich mag nicht`; find `[data-drop-zone="rail"] [data-part="card-label"]`; expect its class list not to contain `truncate`, and to contain `line-clamp-2` and `break-words`. Also assert a grid cell's `[data-part="card-label"]` class list is unchanged from before (still contains `truncate` if it does today).
- [ ] **Step 2:** `npx vitest run <test file>` → FAIL (`truncate` present).
- [ ] **Step 3:** On the rail label span replace `truncate` with `line-clamp-2 break-words leading-tight`.
- [ ] **Step 4:** `npx vitest run` → all pass; `npm run verify` → pass.
- [ ] **Step 5: Browser check** (dev server `speakeasy-dev`, http://127.0.0.1:5199, headless Chrome via `store/screenshots/cdp.mjs`, fresh profile per language, 412 x 732): for en, ru, fr, es, de, no rail label has `scrollHeight > clientHeight` or `scrollWidth > clientWidth`; look at one screenshot per language.
- [ ] **Step 6:** Commit `Let side column labels wrap on phones`.
