/**
 * Reads a store listing file (store/listing/<locale>.md) into the three Play
 * text fields. The file has three level-one headings: "Name",
 * "Short description" and "Full description"; everything under a heading,
 * trimmed, is that field.
 */
export interface Listing {
  name: string;
  short: string;
  full: string;
}

const HEADINGS: Record<string, keyof Listing> = {
  'Name': 'name',
  'Short description': 'short',
  'Full description': 'full',
};

export const parseListing = (md: string): Listing => {
  const out: Listing = { name: '', short: '', full: '' };
  let current: keyof Listing | null = null;
  const buf: Record<keyof Listing, string[]> = { name: [], short: [], full: [] };
  for (const line of md.split('\n')) {
    const h = /^# (.+)$/.exec(line);
    if (h && HEADINGS[h[1].trim()]) {
      current = HEADINGS[h[1].trim()];
      continue;
    }
    if (current) buf[current].push(line);
  }
  for (const key of Object.keys(buf) as (keyof Listing)[]) out[key] = buf[key].join('\n').trim();
  return out;
};

/** The App Store text fields: store/app-store/<locale>.md, same file format. */
export const APP_STORE_FIELDS = ['Name', 'Subtitle', 'Promotional text', 'Keywords', 'Description'] as const;
export type AppStoreListing = Record<(typeof APP_STORE_FIELDS)[number], string>;

export const parseAppStoreListing = (md: string): AppStoreListing => {
  const out = Object.fromEntries(APP_STORE_FIELDS.map((f) => [f, ''])) as AppStoreListing;
  for (const part of md.split(/^# /m).slice(1)) {
    const [heading, ...rest] = part.split('\n');
    const field = APP_STORE_FIELDS.find((f) => f === heading.trim());
    if (field) out[field] = rest.join('\n').trim();
  }
  return out;
};
