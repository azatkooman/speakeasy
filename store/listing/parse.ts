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
