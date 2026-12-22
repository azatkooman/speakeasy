import type { AACItem } from '../types';

/**
 * A word the keyboard knows. `card` is what joins the sentence when it is
 * picked: the card itself, with its picture and the parent's recording. Without
 * one the word is only text.
 */
export interface VocabularyWord {
  text: string;
  card?: AACItem;
}

export const MAX_SUGGESTIONS = 6;

/** Spelling that should match: case does not matter, and Russian ё is often typed as е. */
const key = (text: string) => text.trim().toLowerCase().replace(/ё/g, 'е');

/**
 * Another wording of a card. It keeps the card's id so later edits and deletes
 * still reach it, but not its recording: "went" must not play the "go" clip.
 */
export const wordFormOf = (card: AACItem, text: string): AACItem =>
  ({ ...card, label: text, labelKey: undefined, textToSpeak: text, audioUrl: undefined });

/**
 * Every word and word form on the child's cards, each once.
 *
 * When several cards share a word, the open board's card wins, and a card named
 * for the word wins over another card's form of it. Hidden cards and links to
 * other boards stay words only: a parent hid the first on purpose, and the
 * second goes somewhere instead of saying something.
 */
export const buildVocabulary = (
  library: AACItem[], boardId: string, labelOf: (i: AACItem) => string,
): VocabularyWord[] => {
  const words = new Map<string, VocabularyWord>();
  const add = (text: string, card?: AACItem) => {
    if (!text?.trim()) return;
    const known = words.get(key(text));
    if (!known || (!known.card && card)) words.set(key(text), { text, card });
  };
  const ordered = [...library.filter(i => i.boardId === boardId), ...library.filter(i => i.boardId !== boardId)];
  const usable = (i: AACItem) => i.isVisible !== false && !i.linkedBoardId;
  ordered.forEach(i => add(labelOf(i), usable(i) ? i : undefined));
  ordered.forEach(i => (i.forms || []).forEach(f => add(f, usable(i) ? wordFormOf(i, f) : undefined)));
  return [...words.values()].sort((a, b) => a.text.localeCompare(b.text));
};

/** The word exactly as typed, if the child has it. */
export const findWord = (vocabulary: VocabularyWord[], text: string): VocabularyWord | undefined =>
  vocabulary.find(w => key(w.text) === key(text));

/** Words that start with the letters first, then any that contain them. */
export const suggestWords = (vocabulary: VocabularyWord[], text: string): VocabularyWord[] => {
  const frag = key(text);
  if (!frag) return [];
  const starts = vocabulary.filter(w => key(w.text).startsWith(frag));
  const contains = vocabulary.filter(w => !key(w.text).startsWith(frag) && key(w.text).includes(frag));
  return [...starts, ...contains].slice(0, MAX_SUGGESTIONS);
};
