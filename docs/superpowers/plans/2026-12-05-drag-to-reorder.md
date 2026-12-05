# Drag to Reorder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In parent mode, hold a card or folder, drag it, and drop it on another cell to swap them (or move into an empty cell), on the board grid and within the side rail.

**Architecture:** Pure "what to write" helpers in `utils/reorder.ts` decide the outcome of a drop; the context exposes two slot-level move functions built on them (the existing arrow functions become thin wrappers). A `useDragReorder` hook owns the gesture (hold timer, slop, ghost, hit-testing by `data-drop-*` attributes, auto-scroll, click suppression). `BoardPage` tags cells and passes drops to the context.

**Tech Stack:** React 19, TypeScript, Vite, Capacitor 8 (`@capacitor/haptics` already installed), Vitest + Testing Library + jsdom.

**Spec:** `docs/superpowers/specs/2026-12-05-drag-to-reorder-design.md`

## Global Constraints

- No new dependencies.
- Swap only: a drop writes at most two grid records. No other cell changes.
- No drag in child mode (`isEditMode === false`).
- Hold time 400 ms; movement over 8 px before that cancels the hold (it is a scroll).
- Arrow buttons and the edit sheet's move buttons stay.
- `npm run verify` passes; ESLint stays at `--max-warnings 63` (no new warnings).
- Public repo: no tester names or personal details in code, comments or commits.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. A quick swipe that starts on a card in parent mode scrolls the board and never picks up the card. (Task 2 test: move 10 px at 100 ms → no pick-up.)
2. Releasing a drag on the card's own cell must not speak the word or open a folder. (Task 2 test: click after drop is swallowed; Task 3: `onActivate` checks `isDragActive()`.)
3. Dropping on an empty cell moves the card and leaves its old cell empty; nothing else moves. (Task 1 test.)
4. Pressing the gear or arrow buttons never starts a drag. (Task 2 test.)
5. Two drops in quick succession while the first save is running must not corrupt slots. (Task 3: route drops through the existing `runReorder` busy guard.)

---

### Task 1: Slot-level move logic

**Files:**
- Create: `utils/reorder.ts`
- Modify: `contexts/SpeakEasyContext.tsx` (around `reorderCore` / `reorderGrid`, ~lines 1064-1094, and the context value/type)
- Test: `tests/reorder.test.ts`

**Interfaces:**
- Produces:
  - `planGridMove<T extends { id: string }>(cells: (T | null)[], itemId: string, toIndex: number): { item: T; slot: number }[]` — empty array when no-op (unknown id, same index, out of range); one entry when target is empty; two when swapping.
  - `planCoreMove<T extends { id: string }>(items: T[], itemId: string, toIndex: number): T[] | null` — new order with the two items swapped, or `null` when no-op.
  - Context: `moveGridItemToSlot(itemId: string, toIndex: number): Promise<void>` and `moveCoreItemToIndex(itemId: string, toIndex: number): Promise<void>`. `reorderGrid(id, dir)` and `reorderCore(id, dir)` keep their signatures and call these with `from + dir`.

- [ ] **Step 1: Write failing tests** in `tests/reorder.test.ts`:
  - `swaps two neighbours`: cells `[a,b,c]`, move `a`→2 gives `[{a,2},{c,0}]`.
  - `moves into an empty cell and leaves a gap`: cells `[a,null,b]`, move `a`→1 gives `[{a,1}]` only.
  - `touches nothing else on a long move`: 12 cells, move index 0 → 11 returns exactly 2 writes.
  - `is a no-op on same cell, unknown id, or out of range`: returns `[]` for toIndex = from, `'zzz'`, `-1`, `cells.length`.
  - `planCoreMove swaps two rail items`: `[a,b,c,d]`, `a`→3 gives `[d,b,c,a]`; same index returns `null`.
- [ ] **Step 2:** `npx vitest run tests/reorder.test.ts` → FAIL (module not found).
- [ ] **Step 3:** Implement both helpers in `utils/reorder.ts`. Then add the two context functions: grid writes each planned `{item, slot}` with the existing `write` logic (card → `saveItem`, folder → `saveCategory`, strip `type`), then `reloadCurrentData()`; core rewrites `slot: idx` for the new order like `reorderCore` does today. Re-point `reorderGrid`/`reorderCore` at them and export both through the context value and its type.
- [ ] **Step 4:** `npx vitest run` → all pass (existing 135 + new).
- [ ] **Step 5:** Commit `Add slot-level move for drag to reorder`.

### Task 2: `useDragReorder` gesture hook

**Files:**
- Create: `utils/useDragReorder.ts`
- Test: `tests/drag-reorder.test.tsx`

**Interfaces:**
- Consumes: nothing from Task 1.
- Produces:
  ```ts
  type DropZone = 'grid' | 'rail';
  interface DragState { zone: DropZone; fromSlot: number; overSlot: number | null }
  useDragReorder(opts: {
    enabled: boolean;
    onDrop: (zone: DropZone, fromSlot: number, toSlot: number) => void;
    scrollContainers: { grid: React.RefObject<HTMLElement | null>; rail: React.RefObject<HTMLElement | null> };
  }): {
    cellProps: (zone: DropZone, slot: number, draggable: boolean) => {
      'data-drop-zone': DropZone; 'data-drop-slot': number;
      onPointerDown?: (e: React.PointerEvent) => void;
      onContextMenu?: (e: React.MouseEvent) => void;
    };
    drag: DragState | null;
    isDragActive: () => boolean;
  }
  ```
  Empty grid cells use `draggable=false` (drop target only).

- [ ] **Step 1: Write failing tests** (render a small test component with three tagged cells and one `[data-cell-edit]` button inside cell 0; fake timers; stub `document.elementFromPoint` to return the cell under given coords):
  - `picks up after holding 400 ms`: pointerdown on cell 0, advance 400 ms → `drag` is `{zone:'grid', fromSlot:0, overSlot:0}`.
  - `a swipe is not a pick-up`: pointerdown, pointermove 10 px at 100 ms, advance 400 ms → `drag` null.
  - `drops on another cell`: pick up cell 0, pointermove over cell 2, pointerup → `onDrop('grid',0,2)` once; `drag` null.
  - `dropping on its own cell does nothing and swallows the click`: pick up, pointerup on cell 0 → `onDrop` not called; a `click` dispatched right after on cell 0 does not reach its `onClick`.
  - `ignores presses on the gear and arrows`: pointerdown on the `[data-cell-edit]` button, advance 400 ms → `drag` null.
  - `does nothing when disabled`: `enabled:false`, hold 400 ms → `drag` null.
  - `drops only within the same zone`: pick up a `grid` cell, pointerup over a `rail` cell → `onDrop` not called.
- [ ] **Step 2:** `npx vitest run tests/drag-reorder.test.tsx` → FAIL.
- [ ] **Step 3:** Implement. Decisions:
  - Window `pointermove`/`pointerup`/`pointercancel` listeners while holding or dragging (the cell button holds pointer capture, so events still bubble to window).
  - Pointerdown ignored when `!enabled`, non-primary button, or target is inside `[data-cell-edit],[data-cell-reorder]`.
  - On pick-up: `Haptics.impact({ style: ImpactStyle.Light })` wrapped in try/catch (web has no haptics); clone the cell element (`cloneNode(true)`) into a `position:fixed; pointer-events:none; z-index:100` ghost sized to the cell rect, slightly scaled, moved with `transform` on each move; add a non-passive `touchmove` listener on `document` that calls `preventDefault()` so the page stops scrolling.
  - Hit-test with `document.elementFromPoint(x, y)?.closest('[data-drop-slot]')`; only same `data-drop-zone` counts.
  - Auto-scroll: while dragging, if the pointer is within 60 px of the top/bottom of that zone's scroll container, scroll it by up to 12 px per animation frame.
  - On drop: remove ghost and listeners; if `overSlot !== null && overSlot !== fromSlot` call `onDrop`; add a one-shot capture-phase `click` listener on `window` that stops the click, removed on the next tick.
  - `isDragActive()` reads a ref (true from pick-up until the end of the pointerup task) so the cell button's own pointerup can check it.
  - `onContextMenu` calls `preventDefault()` so a long press does not open the browser menu.
- [ ] **Step 4:** `npx vitest run` → all pass.
- [ ] **Step 5:** Commit `Add hold-and-drag gesture hook`.

### Task 3: Wire it into the board

**Files:**
- Modify: `pages/BoardPage.tsx` (rail cells ~line 427, grid cells ~lines 539-662, `runReorder` ~line 320)
- Modify: `index.css` (drag styles next to the `[data-part="cell"]` rules)

**Interfaces:**
- Consumes: `moveGridItemToSlot`, `moveCoreItemToIndex` (Task 1); `useDragReorder` (Task 2).

- [ ] **Step 1:** Add refs for the grid scroll container (`mainRef` already exists) and the rail's scroll container. Call `useDragReorder({ enabled: isEditMode && !isSearchActive, onDrop, scrollContainers })` where `onDrop` routes through `runReorder`: `'grid'` → `moveGridItemToSlot(gridCells[from].id, to)`, `'rail'` → `moveCoreItemToIndex(coreItems[from].id, to)`.
- [ ] **Step 2:** Spread `cellProps('grid', index, true)` on card and folder cell wrappers, `cellProps('grid', index, false)` on empty cells, and `cellProps('rail', railIdx, true)` on rail cell wrappers.
- [ ] **Step 3:** Wrap every `onActivate`/folder `onClick` on the board so it returns early when `isDragActive()` is true.
- [ ] **Step 4:** Styling: the origin cell (`drag.fromSlot` in its zone) gets `opacity-40`; the target cell (`drag.overSlot`, when different) gets `ring-4 ring-primary ring-offset-2 rounded-3xl` (`rounded-2xl` on the rail). In `index.css`, cells in edit mode get `-webkit-touch-callout: none; user-select: none;`.
- [ ] **Step 5:** `npm run verify` → tests pass, lint at 63 warnings, build succeeds.
- [ ] **Step 6:** Browser check at 412 px on `speakeasy-dev` (http://127.0.0.1:5199, separate test profile; delete it afterwards): drag a grid card onto another (swap), onto an empty cell (gap left), back onto itself (no change, no speech), a folder (no navigation on drop), a rail card within the rail; swipe-scroll in parent mode still scrolls; long-press in child mode does nothing.
- [ ] **Step 7:** Commit `Drag cards to reorder them in parent mode`.
