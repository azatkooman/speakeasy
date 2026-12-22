import { describe, it, expect } from 'vitest';
import type { AACItem } from '../types';
import { buildVocabulary, findWord, suggestWords } from '../utils/typedWords';

/** Typed words that are cards: the child gets the picture and the recording, not just text. */
const card = (id: string, extra: Partial<AACItem> = {}): AACItem => ({
  id, profileId: 'p1', boardId: 'b1', label: id, imageUrl: `/pictograms/${id}.png`, category: 'root', createdAt: 1, ...extra,
});
const labelOf = (i: AACItem) => (i.labelKey ? `t:${i.labelKey}` : i.label);
const build = (library: AACItem[]) => buildVocabulary(library, 'b1', labelOf);

describe('typed words', () => {
  it('a word that is a card brings that card, recording and all', () => {
    const potato = card('Картошка', { audioUrl: 'file:///voice.mp4' });
    expect(findWord(build([potato]), ' картошка ')?.card).toEqual(potato);
  });

  it('a word form keeps the picture but is spoken, never the base word’s recording', () => {
    const want = card('хочу', { forms: ['хотел'], audioUrl: 'file:///voice.mp4', labelKey: undefined });
    expect(findWord(build([want]), 'хотел')?.card).toMatchObject({
      id: 'хочу', imageUrl: want.imageUrl, label: 'хотел', textToSpeak: 'хотел', audioUrl: undefined, labelKey: undefined,
    });
  });

  it('a card of its own wins over another card’s form', () => {
    const go = card('go', { forms: ['went'] });
    const went = card('went', { audioUrl: 'file:///went.mp4' });
    expect(findWord(build([go, went]), 'went')?.card).toEqual(went);
  });

  it('the open board’s card wins over the same word on another board', () => {
    const other = card('far', { label: 'ball', boardId: 'b2' });
    const here = card('near', { label: 'ball' });
    expect(findWord(build([other, here]), 'ball')?.card?.id).toBe('near');
    expect(build([other, here])).toHaveLength(1);
  });

  it('hidden cards and board links stay words only', () => {
    const v = build([card('secret', { isVisible: false }), card('school', { linkedBoardId: 'b2' })]);
    expect(v.map(w => [w.text, w.card])).toEqual([['school', undefined], ['secret', undefined]]);
  });

  it('a visible card wins over a hidden one with the same word', () => {
    const v = build([card('x', { label: 'ball', isVisible: false }), card('y', { label: 'ball', boardId: 'b2' })]);
    expect(findWord(v, 'ball')?.card?.id).toBe('y');
  });

  it('ё and е are the same letter', () => {
    const v = build([card('ещё')]);
    expect(findWord(v, 'еще')?.card?.id).toBe('ещё');
    expect(suggestWords(v, 'еще').map(w => w.text)).toEqual(['ещё']);
  });

  it('suggests words that start with the letters first, six at most', () => {
    const v = build(['apple', 'pineapple', 'app', 'apart', 'ape', 'apron', 'april', 'grape'].map(w => card(w)));
    const out = suggestWords(v, 'ap').map(w => w.text);
    expect(out).toEqual(['apart', 'ape', 'app', 'apple', 'april', 'apron']);
    expect(suggestWords(v, '  ')).toEqual([]);
    expect(findWord(v, 'ap')).toBeUndefined();
  });
});
