# Hide the Side Column Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A per-board Settings switch "Show side column" that hides the core-word rail so the grid uses the full width.

**Architecture:** `Board.showRail?: boolean` (missing = shown). The context's `coreItems` is empty when the current board hides the rail; BoardPage already hides the rail, frees its width and drops it from scanning and dragging when `coreItems` is empty. Settings gets a switch next to card size; the card editor gets a one-line note.

**Tech Stack:** React 19, TypeScript, Vitest + Testing Library (happy-dom), IndexedDB via existing storage.

**Spec:** `docs/superpowers/specs/2026-12-07-hide-side-column-design.md`

## Global Constraints

- Missing `showRail` means shown. No DB migration, no change to any card's `isCore` or `slot`.
- Hidden in both child and parent mode.
- Copy in all 5 languages (en, ru, fr, es, de). No em dashes in copy.
- `npm run verify` passes; ESLint stays at or under 63 warnings.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Hide, then show: every rail card comes back in the same order (the data is never written). Test in Task 1.
2. A board saved before this field existed (no `showRail`) still shows its rail. Test in Task 1.
3. Hidden rail with switch scanning: the first scan row is the grid, not an empty rail. Covered because scanning reads `coreItems`; checked by an existing scanner path plus Task 1's empty `coreItems`.
4. Pinning a card ("Always on screen") while the rail is hidden: the card disappears from the grid, and the editor explains why. Test in Task 3.
5. Switching boards: the switch reflects the board you are on, not the last one changed. Test in Task 2.

---

### Task 1: Data and context

**Files:**
- Modify: `types.ts` (`Board`), `contexts/SpeakEasyContext.tsx` (`coreItems`, new action, context type)
- Create: `utils/rail.ts`
- Test: `tests/rail.test.ts`

**Interfaces:**
- Produces: `isRailShown(board?: Pick<Board, 'showRail'>): boolean` in `utils/rail.ts`; context gains `railShown: boolean` and `setBoardShowRail(show: boolean): Promise<void>` (saves `{ ...currentBoard, showRail: show }` via `saveBoard`, then `reloadCurrentData()`, same as `setBoardGridSize`).

- [ ] **Step 1: Failing tests** in `tests/rail.test.ts`:
  - `isRailShown(undefined)` and `isRailShown({})` are `true`; `isRailShown({ showRail: true })` is `true`; `isRailShown({ showRail: false })` is `false`.
- [ ] **Step 2:** `npx vitest run tests/rail.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Add `showRail?: boolean` to `Board` with a short doc comment. Create `utils/rail.ts`. In the context: `coreItems` returns `[]` when `!isRailShown(currentBoard)` (add `currentBoard` to the memo deps); expose `railShown` and `setBoardShowRail`.
- [ ] **Step 4:** Add to `tests/rail.test.ts` (or `tests/backup.test.ts` if simpler) a check that a board with `showRail: false` round-trips through backup export/import with the field intact. Run `npx vitest run` → all pass.
- [ ] **Step 5:** Commit `Hide the side column per board: data and context`.

### Task 2: Settings switch

**Files:**
- Modify: `components/SettingsModal.tsx`, `pages/BoardPage.tsx` (pass props), `services/translations.ts`
- Test: `tests/settings-show-rail.test.tsx`

**Interfaces:**
- Consumes: `railShown`, `setBoardShowRail` from Task 1.
- Produces: `SettingsModal` props `railShown: boolean` and `onUpdateShowRail: (show: boolean) => void`. Translation keys `modal.settings.show_rail` and `modal.settings.show_rail_desc`.

- [ ] **Step 1: Failing test:** render `SettingsModal` open with `railShown={true}` and a `vi.fn()` `onUpdateShowRail`; the switch named `modal.settings.show_rail` has `aria-checked="true"`; clicking it calls `onUpdateShowRail(false)`. Re-render with `railShown={false}`: `aria-checked="false"` (Review Focus 5: the switch follows the prop, no local copy).
- [ ] **Step 2:** Run it → FAIL.
- [ ] **Step 3:** Add the switch in the Grid section, under the card size buttons, using the same switch markup as the others. Copy:
  - en: "Show side column" / "Hide it for more room and bigger cards"
  - ru: "Показывать боковую колонку" / "Скройте её, чтобы карточки были крупнее"
  - fr: "Afficher la colonne latérale" / "Masquez-la pour des cartes plus grandes"
  - es: "Mostrar la columna lateral" / "Ocúltala para tener tarjetas más grandes"
  - de: "Seitenleiste anzeigen" / "Ausblenden für mehr Platz und größere Karten"
  It sits under the existing "Applies to this board" line, so no extra board label. Wire `railShown` and `setBoardShowRail` in `BoardPage`.
- [ ] **Step 4:** `npx vitest run` → pass.
- [ ] **Step 5:** Commit `Settings switch to show or hide the side column`.

### Task 3: Card editor note and browser check

**Files:**
- Modify: `components/CreateCardModal.tsx`, `pages/BoardPage.tsx`, `services/translations.ts`
- Test: `tests/create-card-rail-note.test.tsx`

**Interfaces:**
- Consumes: `railShown` from Task 1.
- Produces: `CreateCardModal` prop `railShown?: boolean` (default `true`); key `modal.create.core_hidden`.

- [ ] **Step 1: Failing test:** render `CreateCardModal` open with `railShown={false}`: text `modal.create.core_hidden` is present. With `railShown` omitted: absent.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Under the "Always on screen" row, when `railShown === false`, show one small line. Copy:
  - en: "The side column is hidden on this board. Turn it on in Settings."
  - ru: "Боковая колонка скрыта на этой доске. Включите её в настройках."
  - fr: "La colonne latérale est masquée sur ce tableau. Activez-la dans les réglages."
  - es: "La columna lateral está oculta en este tablero. Actívala en Ajustes."
  - de: "Die Seitenleiste ist auf dieser Tafel ausgeblendet. Sie lässt sich in den Einstellungen einschalten."
  Pass `railShown` from `BoardPage`.
- [ ] **Step 4:** `npm run verify` → pass.
- [ ] **Step 5: Browser check** (dev server `speakeasy-dev`, 127.0.0.1:5199, 412 px wide, fresh profile): turn the switch off: no `[data-drop-zone="rail"]`, grid cards wider than before; turn it on: rail cards back in the same order; reload with it off: still hidden. Check the German Settings text fits.
- [ ] **Step 6:** Commit `Note in the card editor when the side column is hidden`.
