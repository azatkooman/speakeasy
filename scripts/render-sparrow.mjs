/**
 * Makes the iPhone icon and start picture from public/icons/sparrow.svg.
 * Run after changing the drawing: node scripts/render-sparrow.mjs
 * Needs Google Chrome; set CHROME to its path if it is not in Applications.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ASSETS = 'ios/App/App/Assets.xcassets';
const svg = readFileSync('public/icons/sparrow.svg', 'utf8');
const work = mkdtempSync(path.join(tmpdir(), 'sparrow-'));

const shoot = (name, size, body) => {
  const html = path.join(work, `${name}.html`);
  const png = path.join(work, `${name}.png`);
  writeFileSync(html, `<style>body{margin:0;overflow:hidden}svg{display:block;width:${size}px;height:${size}px}</style>${body}`);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--user-data-dir=${path.join(work, 'chrome')}`, `--window-size=${size},${size}`, `--screenshot=${png}`, `file://${html}`],
  { stdio: 'ignore', timeout: 30000 });
  return png;
};
// Through JPEG, because Apple refuses an icon with a see-through layer.
const sips = (...args) => execFileSync('sips', args, { stdio: 'ignore' });

try {
  const icon = shoot('icon', 1024, svg);
  sips('-s', 'format', 'jpeg', '-s', 'formatOptions', '100', icon, '--out', path.join(work, 'icon.jpg'));
  sips('-s', 'format', 'png', path.join(work, 'icon.jpg'), '--out', `${ASSETS}/AppIcon.appiconset/AppIcon-512@2x.png`);

  // A phone held upright shows only the middle 46% of this square, so the bird stays inside it.
  const inner = svg.slice(svg.indexOf('<defs>'), svg.lastIndexOf('</svg>'));
  const splash = shoot('splash', 2048, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2048 2048">
    <radialGradient id="bg" r=".75"><stop offset="0" stop-color="#8450E4"/><stop offset="1" stop-color="#4B0BA2"/></radialGradient>
    <rect width="2048" height="2048" fill="url(#bg)"/><g transform="translate(537.6 537.6) scale(.95)">${inner}</g></svg>`);
  sips('-s', 'format', 'jpeg', '-s', 'formatOptions', '90', splash, '--out', `${ASSETS}/Splash.imageset/splash.jpg`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
