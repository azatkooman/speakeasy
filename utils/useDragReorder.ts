import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export type DropZone = 'grid' | 'rail';

export interface DragState {
  zone: DropZone;
  fromSlot: number;
  /** The cell under the finger that would take the item, or null for both. */
  overZone: DropZone | null;
  overSlot: number | null;
  /** True when letting go would put the item inside that cell, not trade places. */
  into: boolean;
}

type ScrollContainers = {
  grid: React.RefObject<HTMLElement | null>;
  rail: React.RefObject<HTMLElement | null>;
};

interface Options {
  enabled: boolean;
  /**
   * itemId is whatever the picked-up cell passed to cellProps, read at
   * pointer-down. Move by it, not by fromSlot: a save that finishes during the
   * hold reloads the board, and fromSlot may then hold a different item.
   */
  onDrop: (zone: DropZone, fromSlot: number, toSlot: number, itemId: string | undefined, toZone: DropZone) => void;
  /** Whether dropping this item on that cell puts it inside, as with a card on a folder. */
  dropsInto?: (toZone: DropZone, itemId: string | undefined, toSlot: number) => boolean;
  /** Whether this item may be dropped in the other zone. Without it, none may. */
  canCross?: (itemId: string | undefined) => boolean;
  scrollContainers: ScrollContainers;
  /** A bar lying over the bottom of the lists. They scroll above it, where the finger can see. */
  cover?: React.RefObject<HTMLElement | null>;
  /**
   * The narrowest element that holds every draggable cell. The listener that
   * stops scrolling during a drag goes here, not on document: a non-passive
   * touchmove listener makes every touch scroll under it wait for the main
   * thread, and modals and settings should not pay for that.
   */
  touchRoot: React.RefObject<HTMLElement | null>;
}

/** How long a press must stay still before the card lifts. */
const HOLD_MS = 400;
/** Moving further than this during the hold is a swipe or scroll, not a pick-up. */
const MOVE_TOLERANCE_PX = 8;
/** Distance from a scroll container's top or bottom edge where auto-scroll starts. */
const EDGE_PX = 60;
/** Fastest auto-scroll, reached at the very edge. */
const MAX_SCROLL_PX = 12;
const GHOST_SCALE = 1.05;
/** Small enough to see the folder the card is about to go into. */
const GHOST_INTO_SCALE = 0.45;
/** Over the other zone, the copy takes this much of the target's width, so the ring shows around it. */
const GHOST_FIT = 0.8;
/**
 * How long after a lift a click still counts as the lift's own. Android sends
 * the click after a touch from a separate gesture event, so it can land well
 * after pointerup. The next press ends the window sooner.
 */
const CLICK_WINDOW_MS = 400;

const IGNORE_SELECTOR = '[data-cell-edit],[data-cell-reorder]';

interface Target { zone: DropZone; slot: number; width: number }

interface Session {
  pointerId: number;
  zone: DropZone;
  fromSlot: number;
  itemId: string | undefined;
  /** Read at pick-up: whether the item may land in the other zone. */
  crosses: boolean;
  over: Target | null;
  into: boolean;
  cell: HTMLElement;
  /** The picked-up cell's width. */
  width: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
  timer: number | null;
  ghost: HTMLElement | null;
  frame: number | null;
}

const preventDefault = (e: Event) => e.preventDefault();

const hitTest = (s: Session, x: number, y: number): Target | null => {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop-slot]');
  if (!el) return null;
  const zone = el.dataset.dropZone as DropZone;
  if (zone !== s.zone && !s.crosses) return null;
  const slot = Number(el.dataset.dropSlot);
  return Number.isFinite(slot) ? { zone, slot, width: el.getBoundingClientRect().width } : null;
};

const isOrigin = (s: Session, t: Target) => t.zone === s.zone && t.slot === s.fromSlot;

const makeGhost = (cell: HTMLElement, x: number, y: number): HTMLElement => {
  const rect = cell.getBoundingClientRect();
  const ghost = cell.cloneNode(true) as HTMLElement;
  // The copy must never count as a drop target.
  ghost.removeAttribute('data-drop-slot');
  ghost.removeAttribute('data-drop-zone');
  ghost.setAttribute('data-drag-ghost', '');
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: '0',
    pointerEvents: 'none',
    zIndex: '100',
    opacity: '0.9',
    willChange: 'transform',
    // Grows and shrinks around the finger, so it never slips out from under it.
    transformOrigin: `${x - rect.left}px ${y - rect.top}px`,
  });
  return ghost;
};

/**
 * The gesture itself, as plain DOM code. Built once per hook instance so the
 * window listeners keep the same identity and can always be removed again.
 * Everything that changes between renders is read through the getters.
 */
const createController = (
  setDrag: (d: DragState | null) => void,
  getOnDrop: () => Options['onDrop'],
  getDropsInto: () => Options['dropsInto'],
  getCanCross: () => Options['canCross'],
  getContainers: () => ScrollContainers,
  getCover: () => HTMLElement | null | undefined,
) => {
  let session: Session | null = null;
  /** True from pick-up until the lift's click window closes. */
  let active = false;
  /** Ends the click window after a lift, if one is open. */
  let closeClickWindow: (() => void) | null = null;

  const updateOver = (s: Session) => {
    const over = hitTest(s, s.x, s.y);
    if (over?.zone === s.over?.zone && over?.slot === s.over?.slot) return;
    s.over = over;
    s.into = !!over && !isOrigin(s, over) && !!getDropsInto()?.(over.zone, s.itemId, over.slot);
    placeGhost(s);
    showDrag(s);
  };

  const showDrag = (s: Session) => setDrag({
    zone: s.zone, fromSlot: s.fromSlot,
    overZone: s.over?.zone ?? null, overSlot: s.over?.slot ?? null, into: s.into,
  });

  const ghostScale = (s: Session) => {
    if (s.into) return GHOST_INTO_SCALE;
    if (!s.over || s.over.zone === s.zone || !s.width || !s.over.width) return GHOST_SCALE;
    return Math.min(GHOST_SCALE, GHOST_FIT * s.over.width / s.width);
  };

  const placeGhost = (s: Session) => {
    if (s.ghost) {
      s.ghost.style.transform =
        `translate(${s.x - s.startX}px, ${s.y - s.startY}px) scale(${ghostScale(s)})`;
    }
  };

  /** Removes everything the session added. Safe to call at any point. */
  const end = () => {
    const s = session;
    if (!s) return;
    session = null;
    if (s.timer !== null) clearTimeout(s.timer);
    if (s.frame !== null) cancelAnimationFrame(s.frame);
    s.ghost?.remove();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    window.removeEventListener('dragstart', preventDefault, true);
    window.removeEventListener('blur', onLeave);
    document.removeEventListener('visibilitychange', onLeave);
    if (s.active) setDrag(null);
  };

  const cancel = () => {
    end();
    closeClickWindow?.();
    active = false;
  };

  /**
   * The lift still produces a click on the card. Eat it, and keep
   * isDragActive() true, until the window runs out or the next press starts.
   */
  const openClickWindow = () => {
    closeClickWindow?.();
    const swallow = (ev: Event) => { ev.stopPropagation(); ev.preventDefault(); };
    const close = () => {
      if (closeClickWindow !== close) return;
      closeClickWindow = null;
      clearTimeout(timer);
      window.removeEventListener('click', swallow, true);
      window.removeEventListener('pointerdown', close, true);
      active = false;
    };
    const timer = window.setTimeout(close, CLICK_WINDOW_MS);
    window.addEventListener('click', swallow, true);
    // Capture on window runs before React's handler for the new press.
    window.addEventListener('pointerdown', close, true);
    closeClickWindow = close;
  };

  /** The list under the finger scrolls. Anywhere else, the one the item came from. */
  const scrollBox = (s: Session): HTMLElement | null => {
    const boxes = getContainers();
    if (s.crosses) {
      for (const box of [boxes.grid.current, boxes.rail.current]) {
        const rect = box?.getBoundingClientRect();
        if (rect && s.x >= rect.left && s.x < rect.right) return box;
      }
    }
    return boxes[s.zone].current;
  };

  const autoScroll = () => {
    const s = session;
    if (!s?.active) return;
    const box = scrollBox(s);
    if (box) {
      const rect = box.getBoundingClientRect();
      const bottom = Math.min(rect.bottom, getCover()?.getBoundingClientRect().top ?? Infinity);
      let depth = 0; // how far into the edge band, negative at the top
      if (s.y < rect.top + EDGE_PX) depth = s.y - (rect.top + EDGE_PX);
      else if (s.y > bottom - EDGE_PX) depth = s.y - (bottom - EDGE_PX);
      const step = Math.max(-MAX_SCROLL_PX, Math.min(MAX_SCROLL_PX, depth * MAX_SCROLL_PX / EDGE_PX));
      if (step !== 0) {
        const before = box.scrollTop;
        box.scrollTop += step;
        // Cells slid under a still finger, so what it is over may have changed.
        if (box.scrollTop !== before) updateOver(s);
      }
    }
    s.frame = requestAnimationFrame(autoScroll);
  };

  const pickUp = () => {
    const s = session;
    if (!s) return;
    s.timer = null;
    s.active = true;
    active = true;

    try {
      Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    } catch { /* no haptics on the web */ }

    s.ghost = makeGhost(s.cell, s.startX, s.startY);
    placeGhost(s);
    document.body.appendChild(s.ghost);

    s.crosses = !!getCanCross()?.(s.itemId);
    s.over = { zone: s.zone, slot: s.fromSlot, width: s.width };
    showDrag(s);
    s.frame = requestAnimationFrame(autoScroll);
  };

  function onMove(e: PointerEvent) {
    const s = session;
    if (!s || e.pointerId !== s.pointerId) return;
    s.x = e.clientX;
    s.y = e.clientY;
    if (!s.active) {
      if (Math.hypot(s.x - s.startX, s.y - s.startY) > MOVE_TOLERANCE_PX) cancel();
      return;
    }
    placeGhost(s);
    updateOver(s);
  }

  function onUp(e: PointerEvent) {
    const s = session;
    if (!s || e.pointerId !== s.pointerId) return;
    if (!s.active) { cancel(); return; }
    const over = hitTest(s, e.clientX, e.clientY);
    end();

    // Set up before onDrop so a throwing onDrop cannot leave isDragActive()
    // stuck at true.
    openClickWindow();

    if (over && !isOrigin(s, over)) getOnDrop()(s.zone, s.fromSlot, over.slot, s.itemId, over.zone);
  }

  /**
   * Stops the page scrolling under a finger that carries a card. Chrome
   * decides at touchstart whether a touch's moves can be cancelled, so this
   * must already be registered (non-passive) before the press starts. It is
   * attached to the touch root for as long as the hook is enabled and only
   * blocks during a drag.
   */
  const blockScroll = (e: TouchEvent) => {
    if (session?.active) e.preventDefault();
  };

  function onCancel(e: PointerEvent) {
    if (session && e.pointerId === session.pointerId) cancel();
  }

  /**
   * Focus left the window or the page was hidden. A mouse lift can be lost
   * then, which would leave the card in hand until some later click let go.
   */
  function onLeave() {
    cancel();
  }

  const pointerDown = (zone: DropZone, slot: number, itemId: string | undefined, e: React.PointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return;
    if ((e.target as Element).closest?.(IGNORE_SELECTOR)) return;
    if (session) return;
    session = {
      pointerId: e.pointerId,
      zone,
      fromSlot: slot,
      itemId,
      crosses: false,
      over: null,
      into: false,
      cell: e.currentTarget as HTMLElement,
      width: (e.currentTarget as HTMLElement).getBoundingClientRect().width,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      active: false,
      timer: window.setTimeout(pickUp, HOLD_MS),
      ghost: null,
      frame: null,
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    // A mouse on a card's picture would otherwise start the browser's own
    // image drag, which cancels the pointer.
    window.addEventListener('dragstart', preventDefault, true);
    window.addEventListener('blur', onLeave);
    document.addEventListener('visibilitychange', onLeave);
  };

  return { pointerDown, cancel, blockScroll, isActive: () => active };
};

const preventContextMenu = (e: React.MouseEvent) => e.preventDefault();

/**
 * Hold a card about 400 ms, drag it, let go on another cell to swap them. An
 * item stays in its own zone unless `canCross` allows it out. For parent mode.
 *
 * Listens on window rather than on the cell: the cell's button holds pointer
 * capture (see useSelectable), so moves and the lift are retargeted to that
 * button, but they still bubble up to window.
 *
 * The finger has to stay put through the hold, so a tap or a scroll of the
 * board is never mistaken for a drag. Empty grid cells pass draggable=false:
 * they are drop targets only.
 */
export const useDragReorder = ({ enabled, onDrop, dropsInto, canCross, scrollContainers, cover, touchRoot }: Options) => {
  const [drag, setDrag] = useState<DragState | null>(null);
  const onDropRef = useRef(onDrop);
  const dropsIntoRef = useRef(dropsInto);
  const canCrossRef = useRef(canCross);
  const coverRef = useRef(cover);
  const containersRef = useRef(scrollContainers);
  useEffect(() => {
    onDropRef.current = onDrop;
    dropsIntoRef.current = dropsInto;
    canCrossRef.current = canCross;
    coverRef.current = cover;
    containersRef.current = scrollContainers;
  });

  const [controller] = useState(() => createController(
    setDrag,
    () => onDropRef.current,
    () => dropsIntoRef.current,
    () => canCrossRef.current,
    () => containersRef.current,
    () => coverRef.current?.current,
  ));

  // Leaving parent mode drops whatever is in hand; so does unmounting.
  useEffect(() => {
    if (!enabled) {
      controller.cancel();
      return;
    }
    const root = touchRoot.current;
    if (!root) return;
    root.addEventListener('touchmove', controller.blockScroll, { passive: false });
    return () => root.removeEventListener('touchmove', controller.blockScroll);
  }, [enabled, controller, touchRoot]);
  useEffect(() => () => controller.cancel(), [controller]);

  const cellProps = useCallback((zone: DropZone, slot: number, draggable: boolean, itemId?: string) => ({
    'data-drop-zone': zone,
    'data-drop-slot': slot,
    ...(enabled && draggable
      ? {
          onPointerDown: (e: React.PointerEvent) => controller.pointerDown(zone, slot, itemId, e),
          onContextMenu: preventContextMenu,
        }
      : {}),
  }), [enabled, controller]);

  return { cellProps, drag, isDragActive: controller.isActive };
};
