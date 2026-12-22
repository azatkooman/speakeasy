// Puts each raw capture into frame.html with its headline and renders the
// finished store picture. Sizes and order are in devices.mjs.
//
//   node store/screenshots/compose.mjs --in <capture dir> --out <dir> [--locale de-DE]
//                                      [--device phone|tablet|iphone|ipad]
import { mkdirSync, readFileSync, existsSync, renameSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { launch } from './cdp.mjs';
import { headlineProblem } from './fit.mjs';
import { DEVICES, pictureName } from './devices.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const LOCALES = { 'en-US': 'en', 'ru-RU': 'ru', 'fr-FR': 'fr', 'es-ES': 'es', 'de-DE': 'de' };
const HEADLINES = JSON.parse(readFileSync(join(HERE, 'headlines.json'), 'utf8'));
const FEATURE = JSON.parse(readFileSync(join(HERE, 'feature.json'), 'utf8'));
const ICON = join(HERE, '..', '..', 'public', 'icons', 'icon-512.webp');
// Screens that show ARASAAC symbols carry the licence credit.
const WITH_SYMBOLS = new Set(['01-board', '02-sentence', '03-rail', '06-drag', '08-keyboard']);

const { values: args } = parseArgs({
  options: { in: { type: 'string' }, out: { type: 'string' }, locale: { type: 'string' }, device: { type: 'string', default: 'phone' } },
});
const DEVICE = DEVICES[args.device];
if (!args.in || !args.out || !DEVICE) {
  console.error('Usage: compose.mjs --in <capture dir> --out <dir> [--locale de-DE] [--device phone|tablet|iphone|ipad]');
  process.exit(2);
}

const page = await launch({
  ...DEVICE.picture, scale: 1, mobile: false,
  extraArgs: ['--allow-file-access-from-files'],
});
const problems = [];
try {
  for (const locale of args.locale ? [args.locale] : Object.keys(LOCALES)) {
    const outDir = join(resolve(args.out), locale, ...DEVICE.out);
    mkdirSync(outDir, { recursive: true });
    for (const name of DEVICE.shots) {
      const headline = HEADLINES[locale][name];
      if (!headline) throw new Error(`No headline for ${locale}/${name}`);
      const raw = join(resolve(args.in), locale, DEVICE.raw, `${name}.png`);
      if (!existsSync(raw)) throw new Error(`Missing capture: ${raw}`);
      const url = new URL(pathToFileURL(join(HERE, 'frame.html')));
      url.searchParams.set('img', pathToFileURL(raw).href);
      url.searchParams.set('headline', headline);
      url.searchParams.set('lang', LOCALES[locale]);
      url.searchParams.set('credit', WITH_SYMBOLS.has(name) ? '1' : '0');
      if (DEVICE.className) url.searchParams.set('device', DEVICE.className);
      await page.goto(url.href);
      await page.waitFor('document.body.dataset.ready === "1"');
      const fit = await page.eval('({ size: +document.body.dataset.size, lines: +document.body.dataset.lines, overflow: document.body.dataset.overflow === "true" })');
      const problem = headlineProblem(fit);
      if (problem) {
        // Leave any earlier good image in place rather than overwrite it.
        problems.push(`${locale}/${name}: ${problem}`);
        continue;
      }
      const target = join(outDir, `${pictureName(args.device, name)}.png`);
      await page.screenshot(`${target}.tmp`);
      renameSync(`${target}.tmp`, target);
      console.log(`  ${locale}/${name} (headline ${fit.size}px, ${fit.lines} line${fit.lines > 1 ? 's' : ''})`);
    }
  }
  // Play's feature graphic: 1024 x 500, one per locale, from the food board capture.
  if (args.device === 'phone') {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 500, deviceScaleFactor: 1, mobile: false });
  for (const locale of args.locale ? [args.locale] : Object.keys(LOCALES)) {
    const raw = join(resolve(args.in), locale, 'raw', '01-board.png');
    if (!existsSync(raw)) throw new Error(`Missing capture: ${raw}`);
    const url = new URL(pathToFileURL(join(HERE, 'feature.html')));
    url.searchParams.set('img', pathToFileURL(raw).href);
    url.searchParams.set('icon', pathToFileURL(ICON).href);
    url.searchParams.set('tagline', FEATURE[locale].tagline);
    url.searchParams.set('sub', FEATURE[locale].sub);
    url.searchParams.set('lang', LOCALES[locale]);
    await page.goto(url.href);
    await page.waitFor('document.body.dataset.ready === "1"');
    const fit = await page.eval('({ size: +document.body.dataset.size, lines: +document.body.dataset.lines, overflow: document.body.dataset.overflow === "true" })');
    const problem = headlineProblem(fit);
    if (problem) { problems.push(`${locale}/feature-graphic: ${problem}`); continue; }
    const target = join(resolve(args.out), locale, 'feature-graphic.png');
    await page.screenshot(`${target}.tmp`);
    renameSync(`${target}.tmp`, target);
    console.log(`  ${locale}/feature-graphic`);
  }
  }
} finally {
  await page.close();
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

// A closed DevTools socket can keep Node alive for minutes after the last picture.
process.exit(0);
