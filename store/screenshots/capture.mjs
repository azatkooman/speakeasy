// Captures the six Play Store screens from the running dev server, once per
// language, each in a fresh headless Chrome profile.
//
//   node store/screenshots/capture.mjs --out <dir> --photo <file> [--locale de-DE]
//                                      [--width 412 --height 732 --scale 3]
//
// Writes <dir>/<locale>/raw/<name>.png for each name in SHOTS.
// Needs the `speakeasy-dev` server on http://127.0.0.1:5199.
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { launch, sleep } from './cdp.mjs';

export const LOCALES = { 'en-US': 'en', 'ru-RU': 'ru', 'fr-FR': 'fr', 'es-ES': 'es', 'de-DE': 'de' };
export const SHOTS = ['01-board', '02-sentence', '03-rail', '04-own-photo', '05-own-voice', '06-drag', '07-languages'];

const APP = 'http://127.0.0.1:5199/';
const PROFILE_NAME = 'Sam';
// Label typed on the "own photo" card. Must match what the photo shows.
const PHOTO_LABEL = { en: 'Cup', ru: 'Чашка', fr: 'Tasse', es: 'Taza', de: 'Tasse' };

const { values: args } = parseArgs({
  options: {
    out: { type: 'string' },
    photo: { type: 'string' },
    locale: { type: 'string' },
    width: { type: 'string', default: '412' },
    height: { type: 'string', default: '732' },
    scale: { type: 'string', default: '3' },
    device: { type: 'string', default: 'phone' },
  },
});
if (!args.out || !args.photo) {
  console.error('Usage: capture.mjs --out <dir> --photo <file> [--locale de-DE]');
  process.exit(2);
}

async function captureLocale(locale) {
  const code = LOCALES[locale];
  const TABLET = args.device === 'tablet';
  const dir = join(resolve(args.out), locale, TABLET ? 'raw-tablet' : 'raw');
  mkdirSync(dir, { recursive: true });
  const p = TABLET
    ? await launch({ lang: locale, width: 1280, height: 720, scale: 1.5, mobile: false })
    : await launch({ lang: locale, width: +args.width, height: +args.height, scale: +args.scale });
  const shot = async (name) => { await sleep(700); await p.screenshot(join(dir, `${name}.png`)); console.log(`  ${locale}/${name}`); };
  const t = (key) => p.eval(`import('/services/translations.ts').then(m => m.getTranslation(${JSON.stringify(code)}, ${JSON.stringify(key)}))`);
  const aria = async (key) => `[aria-label=${JSON.stringify(await t(key))}]`;
  /** Centre of the visible element whose rendered text matches, ignoring case (CSS uppercase). */
  const byText = async (text) => {
    const pt = await p.eval(`(() => {
      const want = ${JSON.stringify(text)}.toLowerCase();
      const els = [...document.querySelectorAll('button, [role=button], span, div, p')]
        .filter(e => e.getClientRects().length && (e.innerText || '').trim().toLowerCase() === want);
      const el = els[els.length - 1];
      if (!el) return null;
      // Middle of the screen, clear of the parent-mode bar at the bottom.
      el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    })()`);
    if (!pt) throw new Error(`${locale}: no element with text "${text}"`);
    return pt;
  };
  const cell = (zone, slot) => `[data-drop-zone="${zone}"][data-drop-slot="${slot}"]`;
  const openFolder = async (key) => { await p.click(await byText(await t(key))); await sleep(700); };
  const home = async () => { await p.click(await aria('app.home_folder')); await sleep(500); };

  try {
    await p.goto(APP);
    await p.waitFor('document.querySelector("input")');

    // First run: one profile named Sam.
    await p.click('input');
    await p.type(PROFILE_NAME);
    await p.click(await byText(await t('profile.create')));
    await sleep(2500);

    // Stop if the app did not come up in this locale's language.
    const childMode = (await t('mode.child')).toLowerCase();
    const body = (await p.eval('document.body.innerText')).toLowerCase();
    if (!body.includes(childMode)) {
      throw new Error(`${locale}: app is not in ${code}. Page starts: ${body.slice(0, 200)}`);
    }
    await p.click(await byText(await t('onboarding.dismiss')));

    // 01: a folder full of symbols.
    await openFolder('folder.default.food');
    await shot('01-board');

    // 02: "I want" + "more" + juice in the sentence bar.
    await p.click(cell('rail', 0));
    await p.click(cell('rail', 1));
    await p.click(await byText(await t('vocab.juice')));
    await shot('02-sentence');
    await p.click(await aria('strip.clear'));

    // 03: another folder, rail scrolled to show yes / no / stop.
    await home();
    await openFolder('folder.default.actions');
    await p.eval(`document.querySelector('${cell('rail', 9)}')?.scrollIntoView({ block: 'end' })`);
    await shot('03-rail');
    await p.eval(`document.querySelector('${cell('rail', 0)}')?.scrollIntoView({ block: 'start' })`);

    // Parent mode: press and hold the mode button.
    await p.hold(await byText(childMode), 1700);
    await sleep(400);

    // 06: mid-drag in the food folder, then let go outside the board so nothing moves.
    await home();
    await openFolder('folder.default.food');
    const release = await p.dragTo(cell('grid', 3), cell('grid', 1));
    await shot('06-drag');
    await release({ x: 20, y: 20 });

    // 04 + 05: new card with a photo and a label; then the record button.
    await p.click(await aria('create.menu_title'));
    await p.click(await byText(await t('modal.create.title_new')));
    await p.setFile('input[type=file][accept="image/*"]', resolve(args.photo));
    // Show the whole photo rather than a crop, so the object is easy to recognise.
    await p.click(await aria('a11y.fit_contain'));
    await p.click('input[type=text]');
    await p.type(PHOTO_LABEL[code]);
    // Scroll the editor back to its top so the photo shows.
    await p.eval(`(() => { let el = document.querySelector('input[type=text]'); while (el && !(el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement; if (el) el.scrollTop = 0; })()`);
    await p.eval('document.activeElement?.blur()');
    await shot('04-own-photo');
    await p.eval(`document.querySelector(${JSON.stringify(await aria('recorder.start_recording'))})?.scrollIntoView({ block: 'end' })`);
    // If the label field is now half cut off at the top, scroll it fully out of view.
    await p.eval(`(() => {
      const input = document.querySelector('input[type=text]');
      let box = input; while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
      if (!input || !box) return;
      const cut = input.getBoundingClientRect().bottom - box.getBoundingClientRect().top;
      const top = input.getBoundingClientRect().top - box.getBoundingClientRect().top;
      if (top < 0 && cut > 0) box.scrollTop += cut + 8;
    })()`);
    await shot('05-own-voice');
    await p.click(await aria('common.close'));
    await sleep(500);

    // 07: the language list in Settings.
    await p.click(await byText(await t('nav.settings')));
    await sleep(700);
    await p.eval(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.innerText.trim() === 'Deutsch'); b?.scrollIntoView({ block: 'center' }); })()`);
    await shot('07-languages');
  } finally {
    await p.close();
  }
}

const targets = args.locale ? [args.locale] : Object.keys(LOCALES);
for (const locale of targets) {
  if (!LOCALES[locale]) throw new Error(`Unknown locale ${locale}`);
  await captureLocale(locale);
}
