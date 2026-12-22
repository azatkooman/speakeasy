import { describe, it, expect, beforeEach, vi } from 'vitest';
import { resetIndexedDB, req, openForRead } from './setup-idb';

/**
 * An app update on iPhone and iPad.
 *
 * iOS moves an app's files to a folder with a new name on every update. The
 * files survive, but any full path saved before the update points nowhere.
 * Found on a real iPad: a parent's card lost its picture and their recorded
 * voice after the first update, while both files were still on the device.
 */

const OLD = 'file:///var/mobile/Containers/Data/Application/OLD-UUID/Documents';
const NEW = 'file:///var/mobile/Containers/Data/Application/NEW-UUID/Documents';
const ORIGIN = 'capacitor://localhost/_capacitor_file_';
const shown = (dir: string, name: string) => `${ORIGIN}${dir.replace('file://', '')}/${name}`;

const env = vi.hoisted(() => ({ dir: '', platform: 'ios', deleted: [] as string[], uriFails: false }));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => true,
    getPlatform: () => env.platform,
    convertFileSrc: (p: string) => p.replace('file://', 'capacitor://localhost/_capacitor_file_'),
  },
}));
vi.mock('@capacitor/filesystem', () => ({
  Filesystem: {
    getUri: async ({ path }: { path: string }) => {
      if (env.uriFails) throw new Error('not ready');
      // A real iPad ends the answer with a slash when no such file exists.
      return { uri: `${env.dir}/${path}/` };
    },
    writeFile: async ({ path }: { path: string }) => ({ uri: `${env.dir}/${path}` }),
    deleteFile: async ({ path }: { path: string }) => { env.deleted.push(path); },
    readFile: vi.fn(), mkdir: vi.fn(),
  },
  Directory: { Data: 'DATA' },
  Encoding: { UTF8: 'utf8' },
}));

const card = {
  id: 'potato', profileId: 'p1', boardId: 'b1', label: 'Potato', category: 'root', createdAt: 1, slot: 0, isVisible: true,
  imageUrl: `${OLD}/potato.png`, audioUrl: `${OLD}/voice.mp4`,
};
const folder = {
  id: 'f1', profileId: 'p1', boardId: 'b1', label: 'Food', colorTheme: 'orange', parentId: 'root', slot: 1, icon: `${OLD}/food.png`,
};

/** Save on the old install, then start the app again as the updated one. */
const updateApp = async () => {
  env.dir = OLD;
  const before = await import('../services/storage');
  await before.saveItem(card as any);
  await before.saveCategory(folder as any);
  vi.resetModules();
  env.dir = NEW;
  return import('../services/storage');
};
const stored = async (store: string, id: string) => {
  const db = await openForRead('speakeasy_aac_db');
  const rec: any = await req(db.transaction(store).objectStore(store).get(id));
  db.close();
  return rec;
};

describe('after an app update on iOS', () => {
  beforeEach(async () => {
    await resetIndexedDB(); vi.resetModules();
    env.platform = 'ios'; env.deleted.length = 0; env.uriFails = false;
  });

  it('a card still finds its picture and recording', async () => {
    const s = await updateApp();
    const [c] = await s.getAllItems();
    expect(c.imageUrl).toBe(shown(NEW, 'potato.png'));
    expect(c.audioUrl).toBe(shown(NEW, 'voice.mp4'));
  });

  it('a folder still finds its picture, and built-in artwork is left alone', async () => {
    const s = await updateApp();
    await s.saveCategory({ ...folder, id: 'f2', icon: 'people' } as any);
    await s.saveItem({ ...card, id: 'apple', imageUrl: '/pictograms/2462.png', audioUrl: undefined } as any);
    const icons = Object.fromEntries((await s.getAllCategories()).map(c => [c.id, c.icon]));
    expect(icons).toEqual({ f1: shown(NEW, 'food.png'), f2: 'people' });
    expect((await s.getAllItems()).find(i => i.id === 'apple')!.imageUrl).toBe('/pictograms/2462.png');
  });

  it('editing the card or folder keeps its files and saves the new place', async () => {
    const s = await updateApp();
    const [c] = await s.getAllItems();
    await s.saveItem({ ...c, label: 'Potatoes' });
    const [f] = await s.getAllCategories();
    await s.saveCategory({ ...f, label: 'Meals' });
    await new Promise(r => setTimeout(r, 20));
    expect(env.deleted).toEqual([]);
    expect(await stored('aac_items', 'potato')).toMatchObject({ label: 'Potatoes', imageUrl: `${NEW}/potato.png`, audioUrl: `${NEW}/voice.mp4` });
    expect((await stored('aac_categories', 'f1')).icon).toBe(`${NEW}/food.png`);
  });

  it('a replaced picture is still cleaned up', async () => {
    const s = await updateApp();
    const [c] = await s.getAllItems();
    await s.saveItem({ ...c, imageUrl: 'data:image/png;base64,AAAA' });
    await new Promise(r => setTimeout(r, 20));
    expect(env.deleted).toEqual(['potato.png']);
  });

  it('a past sentence still shows its pictures', async () => {
    const box = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); }, removeItem: (k: string) => { box.delete(k); },
    });
    try {
      const s = await updateApp();
      const h = await import('../utils/history');
      h.pushHistory('p1', { words: [
        { text: 'Potato', label: 'Potato', itemId: 'potato', imageUrl: shown(OLD, 'potato.png') },
        { text: 'apple', label: 'apple', imageUrl: '/pictograms/2462.png' },
        { text: 'hi', label: 'hi' },
      ] });
      await s.getAllItems();
      expect(h.readHistory('p1')[0].words.map(w => w.imageUrl)).toEqual([shown(NEW, 'potato.png'), '/pictograms/2462.png', undefined]);
    } finally { vi.unstubAllGlobals(); }
  });

  it('cards still load if iOS cannot say where the folder is, and it asks again next time', async () => {
    const s = await updateApp();
    env.uriFails = true;
    expect((await s.getAllItems())[0].imageUrl).toBe(shown(OLD, 'potato.png'));
    env.uriFails = false;
    expect((await s.getAllItems())[0].imageUrl).toBe(shown(NEW, 'potato.png'));
  });

  it('Android paths are not touched: its folder never moves', async () => {
    env.platform = 'android';
    const s = await updateApp();
    expect((await s.getAllItems())[0].imageUrl).toBe(shown(OLD, 'potato.png'));
  });
});
