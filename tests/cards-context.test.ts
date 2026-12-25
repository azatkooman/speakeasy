// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { act } from 'react';
import { render, cleanup } from '@testing-library/react';
import { resetIndexedDB } from './setup-idb';
import { installMemoryStorage } from './memory-storage';
import type { AppSettings } from '../types';

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false, convertFileSrc: (p: string) => p },
}));
vi.mock('@capacitor/filesystem', () => ({
  Filesystem: { writeFile: vi.fn(), deleteFile: vi.fn(), readFile: vi.fn(), mkdir: vi.fn() },
  Directory: { Data: 'DATA' },
  Encoding: { UTF8: 'utf8' },
}));
vi.mock('@capacitor/haptics', () => ({ Haptics: { impact: vi.fn() }, ImpactStyle: { Heavy: 'H', Light: 'L' } }));
vi.mock('@capgo/capacitor-speech-synthesis', () => ({ SpeechSynthesis: { speak: vi.fn(), stop: vi.fn() } }));

const mountApp = async () => {
  const ctx = await import('../contexts/SpeakEasyContext');
  const { voiceService } = await import('../services/voice');
  const { audioPlayer } = await import('../services/audioPlayer');
  const speak = vi.spyOn(voiceService, 'speak').mockResolvedValue(undefined as never);
  const play = vi.spyOn(audioPlayer, 'play').mockResolvedValue(undefined as never);
  let api!: ReturnType<typeof ctx.useSpeakEasy>;
  const Probe = () => { api = ctx.useSpeakEasy(); return null; };
  await act(async () => {
    render(React.createElement(ctx.SpeakEasyProvider, null, React.createElement(Probe)));
  });
  const settle = () => act(async () => { await new Promise(r => setTimeout(r, ctx.SETTINGS_FLUSH_DELAY_MS * 3)); });
  return { get: () => api, speak, play, settle };
};

/** Two things that used to lose something: typing a word that is a card, and tidying cards into folders. */
describe('cards in the app state', () => {
  beforeEach(async () => { await resetIndexedDB(); vi.resetModules(); installMemoryStorage(); });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  const withPotato = async () => {
    const app = await mountApp();
    await act(async () => { await app.get().createProfile('Ada', 6, 'blue'); });
    const storage = await import('../services/storage');
    const { get } = app;
    const slot = get().gridCells.findIndex((c: any) => !c);
    await act(async () => {
      await storage.saveItem({
        id: 'potato', profileId: get().currentProfileId, boardId: get().currentBoardId, label: 'Potato',
        imageUrl: 'data:image/png;base64,AAAA', audioUrl: 'data:audio/mp4;base64,AAAA', category: 'root', createdAt: 1, slot, isVisible: true,
      } as any);
      await get().updateBoard(get().boards[0]); // reloads the cards
    });
    const potato = () => get().library.find((i: any) => i.id === 'potato')!;
    const food = get().categories.find((c: any) => c.labelKey === 'folder.default.food')!;
    return { ...app, storage, potato, food, slot };
  };

  it('typing a card’s word adds the card and plays its recording', async () => {
    const { get, play } = await withPotato();
    await act(async () => { get().addTypedWord('potato'); });
    expect(get().sentence).toHaveLength(1);
    expect(get().sentence[0]).toMatchObject({ id: 'potato', imageUrl: 'data:image/png;base64,AAAA' });
    expect(play).toHaveBeenCalledWith('data:audio/mp4;base64,AAAA');
    await act(async () => { get().addTypedWord('zebra crossing'); });
    expect(get().sentence[1]).toMatchObject({ label: 'zebra crossing', imageUrl: '' });
  });

  /** Say the sentence, clear it, bring it back from the history, and say it again. */
  const sayAgainFromHistory = async (app: Awaited<ReturnType<typeof withPotato>>, change: () => Promise<void> = async () => {}) => {
    const { get, play, speak } = app;
    const { readHistory } = await import('../utils/history');
    await act(async () => { await get().playSentence(); });
    await act(async () => { get().clearSentence(); });
    await act(change);
    play.mockClear(); speak.mockClear();
    await act(async () => { get().setSentenceFromHistory(readHistory(get().currentProfileId)[0]); });
    await act(async () => { await get().playSentence(); });
  };

  it('a past sentence plays the parent’s recording again', async () => {
    const app = await withPotato();
    await act(async () => { app.get().addTypedWord('potato'); });
    await sayAgainFromHistory(app);
    expect(app.get().sentence[0]).toMatchObject({ label: 'Potato', imageUrl: 'data:image/png;base64,AAAA' });
    expect(app.play).toHaveBeenCalledWith('data:audio/mp4;base64,AAAA');
    expect(app.speak).not.toHaveBeenCalled();
  });

  it('a past word form is spoken, never the base word’s recording', async () => {
    const app = await withPotato();
    await act(async () => { await app.storage.saveItem({ ...app.potato(), forms: ['Potatoes'] }); await app.get().updateBoard(app.get().boards[0]); });
    await act(async () => { app.get().addTypedWord('potatoes'); });
    await sayAgainFromHistory(app);
    expect(app.play).not.toHaveBeenCalled();
    expect(app.speak).toHaveBeenCalledWith(expect.objectContaining({ text: 'Potatoes' }));
  });

  it('a card renamed since then still says what was said, not its new recording', async () => {
    const app = await withPotato();
    await act(async () => { app.get().addTypedWord('potato'); });
    await sayAgainFromHistory(app, async () => {
      await app.storage.saveItem({ ...app.potato(), label: 'Carrot', audioUrl: 'data:audio/mp4;base64,BBBB' });
      await app.get().updateBoard(app.get().boards[0]);
    });
    expect(app.play).not.toHaveBeenCalled();
    expect(app.speak).toHaveBeenCalledWith(expect.objectContaining({ text: 'Potato' }));
  });

  it('a card moved into a folder and back returns to its own place', async () => {
    const { get, potato, food, slot } = await withPotato();
    const foodSlots = get().library.filter((i: any) => i.category === food.id).map((i: any) => i.slot);
    await act(async () => { await get().moveItemToFolder(get().gridCells[slot], 'card', food.id); });
    expect(potato().category).toBe(food.id);
    expect(foodSlots).not.toContain(potato().slot);
    expect(potato()).not.toHaveProperty('type');
    await act(async () => { await get().restorePlaces([{ id: 'potato', zone: 'grid', category: 'root', slot }]); });
    expect(potato()).toMatchObject({ category: 'root', slot });
  });

  it('coming back to a place that was taken meanwhile uses a free one', async () => {
    const { get, storage, potato, food, slot } = await withPotato();
    await act(async () => { await get().moveItemToFolder(potato(), 'card', food.id); });
    await act(async () => {
      await storage.saveItem({ ...potato(), id: 'new', label: 'New', category: 'root', slot });
      await get().updateBoard(get().boards[0]); // reloads the cards
    });
    await act(async () => { await get().restorePlaces([{ id: 'potato', zone: 'grid', category: 'root', slot }]); });
    expect(potato().category).toBe('root');
    expect(potato().slot).not.toBe(slot);
  });

  it('a card dragged into the side panel and back is saved both ways', async () => {
    const { get, storage, slot } = await withPotato();
    const saved = async () => (await storage.getAllItems(get().currentProfileId)).find((i: any) => i.id === 'potato')!;
    const panel = () => get().coreItems.map((i: any) => i.id);
    const cells = () => get().gridCells.map((c: any) => c?.id ?? null);
    const [panelBefore, cellsBefore] = [panel(), cells()];

    // Trade with the second panel card: nothing else moves.
    await act(async () => { await get().movePanelItem('potato', 'rail', 1); });
    expect(panel()).toEqual(panelBefore.map((id: string, i: number) => (i === 1 ? 'potato' : id)));
    expect(cells()).toEqual(cellsBefore.map((id: string | null, i: number) => (i === slot ? panelBefore[1] : id)));
    expect(await saved()).toMatchObject({ isCore: true, audioUrl: 'data:audio/mp4;base64,AAAA' });

    await act(async () => { await get().restorePlaces([
      { id: 'potato', zone: 'grid', category: 'root', slot },
      { id: panelBefore[1], zone: 'rail', category: 'root', slot: 1 },
    ]); });
    expect(panel()).toEqual(panelBefore);
    expect(cells()).toEqual(cellsBefore);
    expect(await saved()).not.toHaveProperty('type');
  });

  it('a panel card put in a folder leaves the panel', async () => {
    const { get, food } = await withPotato();
    const first = get().coreItems[0];
    await act(async () => { await get().moveItemToFolder(first, 'card', food.id); });
    expect(get().coreItems.map((i: any) => i.id)).not.toContain(first.id);
    expect(get().library.find((i: any) => i.id === first.id)).toMatchObject({ category: food.id, isCore: false });
  });
});
