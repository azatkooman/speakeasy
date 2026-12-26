// Captures the store screens from the running dev server, once per
// language, each in a fresh headless Chrome profile.
//
//   node store/screenshots/capture.mjs --out <dir> --photo <file> [--locale de-DE]
//                                      [--device phone|tablet|iphone|ipad]
//
// Writes <dir>/<locale>/<raw folder>/<name>.png for each shot of that device
// (see devices.mjs).
// Needs the `speakeasy-dev` server on http://127.0.0.1:5199.
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { launch, sleep } from './cdp.mjs';
import { DEVICES } from './devices.mjs';

export const LOCALES = { 'en-US': 'en', 'ru-RU': 'ru', 'fr-FR': 'fr', 'es-ES': 'es', 'de-DE': 'de' };

const APP = 'http://127.0.0.1:5199/';
const PROFILE_NAME = 'Sam';
// Label typed on the "own photo" card. Must match what the photo shows.
// Typed on the spelling keyboard. Each finds several of the starter words.
const TYPED = { en: 'b', ru: 'к', fr: 'p', es: 'c', de: 's' };
const PHOTO_LABEL = { en: 'Cup', ru: 'Чашка', fr: 'Tasse', es: 'Taza', de: 'Tasse' };

const { values: args } = parseArgs({
  options: {
    out: { type: 'string' },
    photo: { type: 'string' },
    locale: { type: 'string' },
    device: { type: 'string', default: 'phone' },
  },
});
const DEVICE = DEVICES[args.device];
if (!args.out || !args.photo || !DEVICE) {
  console.error('Usage: capture.mjs --out <dir> --photo <file> [--locale de-DE] [--device phone|tablet|iphone|ipad]');
  process.exit(2);
}

/**
 * Makes the app show the name and logo of a platform. Only the answer to "which
 * platform is this" changes: Capacitor keeps working as in a browser.
 */
const actAs = (platform) => platform && `window.Capacitor = Object.defineProperty({}, 'getPlatform', {
  get: () => () => ${JSON.stringify(platform)}, set() {}, enumerable: true, configurable: false });`;

async function captureLocale(locale) {
  const code = LOCALES[locale];
  const dir = join(resolve(args.out), locale, DEVICE.raw);
  mkdirSync(dir, { recursive: true });
  const p = await launch({ lang: locale, initScript: actAs(DEVICE.platform), ...DEVICE.window });
  const shot = async (name) => {
    if (!DEVICE.shots.includes(name)) return; await sleep(700); await p.screenshot(join(dir, `${name}.png`)); console.log(`  ${locale}/${name}`); };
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
    // The full board, not the learning steps: those come last.
    await p.click(await byText(await t('learning.question_no')));
    await sleep(500);

    // Stop if the app did not come up in this locale's language.
    const childMode = (await t('mode.child')).toLowerCase();
    const body = (await p.eval('document.body.innerText')).toLowerCase();
    if (!body.includes(childMode)) {
      throw new Error(`${locale}: app is not in ${code}. Page starts: ${body.slice(0, 200)}`);
    }
    await p.click(await byText(await t('onboarding.dismiss')));

    // The name decides what families look for in the store, so never picture the wrong one.
    const name = await p.eval("import('/utils/appName.ts').then(m => m.appName())");
    const sparrow = await p.eval("!!document.querySelector('img[data-app-logo]')");
    const wanted = DEVICE.platform === 'ios';
    if (name !== (wanted ? 'Sparrow' : 'SpeakEasy') || sparrow !== wanted) throw new Error(`${locale}: the app shows as ${name}`);

    // 01: a folder full of symbols.
    await openFolder('folder.default.food');
    await shot('01-board');

    // 02: "I want" + "more" + juice in the sentence bar.
    await p.click(cell('rail', 0));
    await p.click(cell('rail', 1));
    await p.click(await byText(await t('vocab.juice')));
    await shot('02-sentence');
    await p.click(await aria('strip.clear'));

    // 08: the spelling keyboard, suggesting the child's own cards.
    await p.click(cell('rail', 0));
    await p.click(await aria('keyboard.open'));
    await sleep(400);
    await p.type(TYPED[code]);
    // Every suggestion in the row must have its picture.
    await p.waitFor(`(() => { const i = [...document.querySelectorAll('[role=dialog] img')]; return i.length >= 3 && i.every(e => e.complete && e.naturalWidth); })()`);
    await shot('08-keyboard');
    await p.click('[role=dialog] button');
    await sleep(400);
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
    await p.eval(`document.querySelector(${JSON.stringify(await aria('recorder.start_recording'))})?.scrollIntoView({ block: 'center' })`);
    // Nothing may be half cut off at the top: scroll it out of view, or, when
    // the page is already at its end, back down into view.
    const recordShows = await p.eval(`(() => {
      const isBox = (e) => e.scrollHeight > e.clientHeight && /auto|scroll/.test(getComputedStyle(e).overflowY);
      let box = document.querySelector('input[type=text]'); while (box && !isBox(box)) box = box.parentElement;
      const record = document.querySelector(${JSON.stringify(await aria('recorder.start_recording'))});
      if (!box) return true;
      const edge = box.getBoundingClientRect();
      // Where it all fits without scrolling, keep the top, with the whole photo.
      const scrolled = box.scrollTop;
      box.scrollTop = 0;
      if (record.getBoundingClientRect().bottom < edge.bottom - 24) return true;
      box.scrollTop = scrolled;
      const cut = () => [...box.querySelectorAll('input[type=text], label')].map(e => e.getBoundingClientRect())
        .filter(r => r.top < edge.top + 2 && r.bottom > edge.top + 1);
      if (cut().length) box.scrollTop += Math.max(...cut().map(r => r.bottom)) - edge.top + 8;
      for (let n = 0; n < 4 && cut().length; n++) box.scrollTop -= edge.top - Math.min(...cut().map(r => r.top)) + 16;
      return record.getBoundingClientRect().bottom < edge.bottom;
    })()`);
    if (!recordShows) throw new Error(`${locale}: the record button is hidden`);
    await shot('05-own-voice');
    await p.click(await aria('common.close'));
    await sleep(500);

    // 07: the language list in Settings.
    await p.click(await byText(await t('nav.settings')));
    await sleep(700);
    await p.eval(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.innerText.trim() === 'Deutsch'); b?.scrollIntoView({ block: 'center' }); })()`);
    await shot('07-languages');

    // 09: the six learning steps. Turned on in the database, because the way
    // there through the app is a guide of several pages.
    if (DEVICE.shots.includes('09-learning')) {
      await p.eval(`(async () => {
        const db = await new Promise((r, j) => { const q = indexedDB.open('speakeasy_aac_db'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
        const all = (s) => new Promise((r) => { const q = db.transaction(s).objectStore(s).getAll(); q.onsuccess = () => r(q.result); });
        const [profile] = await all('aac_profiles');
        const favorites = (await all('aac_items')).filter((i) => ['vocab.juice', 'vocab.apple', 'vocab.ball'].includes(i.labelKey)).map((i) => i.id);
        profile.settings = { ...profile.settings, learningOffered: true, learning: { enabled: true, step: 1, favoriteIds: favorites, choiceCount: 2, shuffle: true } };
        await new Promise((r, j) => { const x = db.transaction('aac_profiles', 'readwrite'); x.objectStore('aac_profiles').put(profile); x.oncomplete = r; x.onerror = () => j(x.error); });
        db.close();
      })()`);
      await p.goto(APP);
      await p.hold(await byText(childMode), 1700);
      await sleep(500);
      const badge = (await t('learning.badge')).replace('{n}', '1');
      await p.click(await byText(badge));
      await p.waitFor('document.querySelector("[data-step]")');
      await shot('09-learning');
    }
  } finally {
    await p.close();
  }
}

const targets = args.locale ? [args.locale] : Object.keys(LOCALES);
for (const locale of targets) {
  if (!LOCALES[locale]) throw new Error(`Unknown locale ${locale}`);
  await captureLocale(locale);
}

// A closed DevTools socket can keep Node alive for minutes after the last picture.
process.exit(0);
