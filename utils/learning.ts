import type { AACItem, AppSettings, LearningState, LearningStep } from '../types';
import { ROOT_FOLDER } from '../services/storage';
import { SEED_PICTOGRAMS } from './seedPictograms';

/**
 * The rules behind the learning steps, kept free of React so they can be
 * tested on their own.
 *
 * The steps follow the order children usually learn to talk with pictures:
 * one loved thing first, then walking to a person, then choosing, then a
 * short sentence. Steps 1 to 4 get their own child screen; 5 and 6 use the
 * child's normal board with guidance for the parent.
 */

export const MAX_FAVORITES = 5;
export const I_WANT_KEY = 'default.card.i_want';
export const BUILT_IN_I_WANT_ID = 'learning:i_want';

export const DEFAULT_LEARNING: LearningState = {
  enabled: true,
  step: 1,
  favoriteIds: [],
  choiceCount: 2,
  shuffle: true,
};

export const usesChildScreen = (l: LearningState | undefined): boolean =>
  !!l?.enabled && l.step <= 4;

/** Favorites that still exist, in the order the parent picked them. */
export const liveFavorites = (l: LearningState, library: AACItem[]): AACItem[] => {
  const byId = new Map(library.map(i => [i.id, i]));
  return l.favoriteIds.map(id => byId.get(id)).filter((i): i is AACItem => !!i);
};

export const shownFavorite = (l: LearningState, library: AACItem[]): AACItem | undefined => {
  const live = liveFavorites(l, library);
  return live.find(i => i.id === l.shownId) ?? live[0];
};

export const choiceCards = (l: LearningState, library: AACItem[]): AACItem[] =>
  liveFavorites(l, library).slice(0, l.choiceCount);

/**
 * A new order for the cards. It always differs from the old one when there are
 * two or more, so a child who learned "the left one" has to look at the picture.
 */
export const shuffleOrder = (ids: string[], random: () => number): string[] => {
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out.length > 1 && out.every((id, i) => id === ids[i])) out.push(out.shift()!);
  return out;
};

/** The child's own "I want" card, found by its key even if renamed or moved. */
export const findIWantCard = (library: AACItem[], boardId: string): AACItem | undefined => {
  const all = library.filter(i => i.labelKey === I_WANT_KEY);
  return all.find(i => i.boardId === boardId) ?? all[0];
};

/** Shown in step 4 when the child has no "I want" card. Never saved. */
export const builtInIWant = (profileId: string, boardId: string): AACItem => ({
  id: BUILT_IN_I_WANT_ID,
  profileId,
  boardId,
  label: 'I want',
  labelKey: I_WANT_KEY,
  imageUrl: SEED_PICTOGRAMS.iWant,
  imageFit: 'contain',
  category: ROOT_FOLDER,
  createdAt: 0,
});

export const speaksOnTap = (s: AppSettings): boolean =>
  s.speakOnTap !== false || !!s.auditoryPreview || (s.scan?.mode ?? 'off') !== 'off';

export const nextStep = (step: LearningStep): LearningStep =>
  Math.min(step + 1, 6) as LearningStep;

/** The one-time offer to families who had the app before learning steps. */
export const shouldOfferLearning = (s: AppSettings, isEditMode: boolean): boolean =>
  isEditMode && !s.learningOffered && !s.learning;

/**
 * Where the favorites picker starts: the favorites that still exist. Seeding
 * it with deleted ids would fill all five places with cards nobody can see.
 */
export const favoritePicks = (l: LearningState | undefined, library: AACItem[]): string[] =>
  l ? liveFavorites(l, library).map(i => i.id) : [];
