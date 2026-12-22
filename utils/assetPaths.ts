/**
 * Where a parent's own pictures and recordings are, right now.
 *
 * iOS moves an app's files to a folder with a new name on every update, so a
 * full path saved before an update points nowhere afterwards, even though the
 * file is still there. Only the file name can be trusted. On iOS, storage tells
 * this module the folder's current place, and every saved path is pointed at it
 * when it is read. Android's folder never moves, so there the place is never
 * set and paths pass through unchanged.
 */

const WEB_MARK = '_capacitor_file_';

/** The app's file folder as a file:// URL with no trailing slash, once known. */
let currentDir: string | null = null;

export const setAssetDir = (dir: string): void => { currentDir = dir.replace(/\/+$/, ''); };
export const isAssetDirKnown = (): boolean => currentDir !== null;

/** The file name, if this is a file the app saved; undefined for anything else. */
const assetFileName = (path: string | undefined): string | undefined =>
  path && (path.startsWith('file://') || path.includes(WEB_MARK))
    ? path.substring(path.lastIndexOf('/') + 1) || undefined
    : undefined;

/** The same file at its current place, in the same form (file:// or web view URL). */
export const currentAssetPath = <T extends string | undefined>(path: T): T => {
  const name = assetFileName(path);
  if (!name || !currentDir) return path;
  const webAt = path!.indexOf(WEB_MARK);
  const base = webAt === -1 ? currentDir : path!.slice(0, webAt + WEB_MARK.length) + currentDir.replace('file://', '');
  return `${base}/${name}` as T;
};

/**
 * Whether two saved paths are the same file. Compared by name, because one of
 * them may be from before an update. Names are random ids, so they do not clash.
 */
export const isSameAsset = (a: string | undefined, b: string | undefined): boolean => {
  if (a === b) return true;
  const name = assetFileName(a);
  return !!name && name === assetFileName(b);
};
