import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AACItem, LearningState } from '../types';
import {
  shownFavorite, choiceCards, liveFavorites, shuffleOrder, findIWantCard, builtInIWant,
} from './learning';

/** How long a tapped card stays big. Short, so it reads as a pop and not as stuck. */
export const GLOW_MS = 600;

interface Args {
  learning: LearningState | undefined;
  library: AACItem[];
  profileId: string;
  boardId: string;
  random?: () => number;
}

/**
 * What the child sees on the learning screen, in display order, plus the
 * short glow after a tap.
 *
 * Step 3 moves the cards after every choice (when shuffle is on), so the child
 * learns the picture and not the place. The order is kept here rather than in
 * settings: it is a moment-to-moment thing, not something to save.
 */
export const useLearningCards = ({ learning, library, profileId, boardId, random = Math.random }: Args) => {
  const [order, setOrder] = useState<string[] | null>(null);
  const [glowId, setGlowId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const base = useMemo((): AACItem[] => {
    if (!learning) return [];
    if (learning.step <= 2) {
      const shown = shownFavorite(learning, library);
      return shown ? [shown] : [];
    }
    if (learning.step === 3) return choiceCards(learning, library);
    if (learning.step === 4) return liveFavorites(learning, library);
    return [];
  }, [learning, library]);

  const cards = useMemo(() => {
    if (learning?.step !== 3 || !order) return base;
    const byId = new Map(base.map(c => [c.id, c]));
    const sameSet = order.length === base.length && order.every(id => byId.has(id));
    return sameSet ? order.map(id => byId.get(id)!) : base;
  }, [base, order, learning?.step]);

  const iWant = useMemo(
    () => learning?.step === 4 ? findIWantCard(library, boardId) ?? builtInIWant(profileId, boardId) : undefined,
    [learning?.step, library, boardId, profileId],
  );

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const afterTap = useCallback((card: AACItem) => {
    setGlowId(card.id);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setGlowId(null), GLOW_MS);
    if (learning?.step === 3 && learning.shuffle) setOrder(shuffleOrder(cards.map(c => c.id), random));
  }, [learning?.step, learning?.shuffle, cards, random]);

  return { cards, iWant, glowId, afterTap };
};
