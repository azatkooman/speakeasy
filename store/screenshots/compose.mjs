// Puts each raw capture into frame.html with its headline and renders the
// final 1080 x 1920 Play Store screenshot.
//
//   node store/screenshots/compose.mjs --in <capture dir> --out <dir> [--locale de-DE]
//
// Reads <in>/<locale>/raw/<name>.png, writes <out>/<locale>/<name>.png.
import { mkdirSync, readFileSync, existsSync, renameSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { launch } from './cdp.mjs';
import { headlineProblem } from './fit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const LOCALES = { 'en-US': 'en', 'ru-RU': 'ru', 'fr-FR': 'fr', 'es-ES': 'es', 'de-DE': 'de' };
const HEADLINES = JSON.parse(readFileSync(join(HERE, 'headlines.json'), 'utf8'));
// Screens that show ARASAAC symbols carry the licence credit.
const WITH_SYMBOLS = new Set(['01-board', '02-sentence', '03-rail', '06-drag']);

const { values: args } = parseArgs({
  options: { in: { type: 'string' }, out: { type: 'string' }, locale: { type: 'string' } },
});
if (!args.in || !args.out) {
  console.error('Usage: compose.mjs --in <capture dir> --out <dir> [--locale de-DE]');
  process.exit(2);
}

const page = await launch({
  width: 1080, height: 1920, scale: 1, mobile: false,
  extraArgs: ['--allow-file-access-from-files'],
});
const problems = [];
try {
  for (const locale of args.locale ? [args.locale] : Object.keys(LOCALES)) {
    const outDir = join(resolve(args.out), locale);
    mkdirSync(outDir, { recursive: true });
    for (const [name, headline] of Object.entries(HEADLINES[locale])) {
      const raw = join(resolve(args.in), locale, 'raw', `${name}.png`);
      if (!existsSync(raw)) throw new Error(`Missing capture: ${raw}`);
      const url = new URL(pathToFileURL(join(HERE, 'frame.html')));
      url.searchParams.set('img', pathToFileURL(raw).href);
      url.searchParams.set('headline', headline);
      url.searchParams.set('lang', LOCALES[locale]);
      url.searchParams.set('credit', WITH_SYMBOLS.has(name) ? '1' : '0');
      await page.goto(url.href);
      await page.waitFor('document.body.dataset.ready === "1"');
      const fit = await page.eval('({ size: +document.body.dataset.size, lines: +document.body.dataset.lines, overflow: document.body.dataset.overflow === "true" })');
      const problem = headlineProblem(fit);
      if (problem) {
        // Leave any earlier good image in place rather than overwrite it.
        problems.push(`${locale}/${name}: ${problem}`);
        continue;
      }
      const target = join(outDir, `${name}.png`);
      await page.screenshot(`${target}.tmp`);
      renameSync(`${target}.tmp`, target);
      console.log(`  ${locale}/${name} (headline ${fit.size}px, ${fit.lines} line${fit.lines > 1 ? 's' : ''})`);
    }
  }
} finally {
  await page.close();
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
