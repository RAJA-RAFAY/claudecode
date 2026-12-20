/**
 * Post-processes a Vite build into a loadable extension directory.
 *
 *   node scripts/finalize.mjs chrome|firefox
 *
 * Vite emits HTML at its source path (dist/<t>/src/popup/index.html); browsers
 * want flat, predictable page names. This flattens them and writes the
 * target-specific manifest. Everything a given browser does not understand is
 * removed rather than left in place, because both stores reject unknown keys.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2];
if (!['chrome', 'firefox'].includes(target)) {
  console.error('Usage: node scripts/finalize.mjs chrome|firefox');
  process.exit(1);
}
const out = resolve(ROOT, 'dist', target);
const PAGES = ['newtab', 'popup', 'sidepanel', 'options'];

/* 1. Flatten the HTML entry points to <page>.html at the package root. */
for (const page of PAGES) {
  const from = join(out, 'src', page, 'index.html');
  if (!existsSync(from)) throw new Error(`Missing built page: ${from}`);
  writeFileSync(join(out, `${page}.html`), readFileSync(from, 'utf8'));
}
rmSync(join(out, 'src'), { recursive: true, force: true });

/* 2. Build the manifest for this target. */
const manifest = JSON.parse(readFileSync(resolve(ROOT, 'manifest/base.json'), 'utf8'));

if (target === 'chrome') {
  // Chromium: service-worker background + the native side panel.
  manifest.background = { service_worker: 'background.js', type: 'module' };
  manifest.permissions.push('sidePanel');
  manifest.side_panel = { default_path: 'sidepanel.html' };
  manifest.minimum_chrome_version = '114';
} else {
  // Firefox: event-page background, sidebar_action, and an add-on id so that
  // storage and `about:debugging` installs behave consistently.
  manifest.background = { scripts: ['background.js'], type: 'module' };
  manifest.sidebar_action = {
    default_panel: 'sidepanel.html',
    default_title: 'GlassOS',
    default_icon: { 32: 'icons/icon-32.png', 96: 'icons/icon-96.png' },
  };
  manifest.browser_specific_settings = {
    gecko: { id: 'glassos@localhost', strict_min_version: '115.0' },
  };
  // `favicon` is a Chromium-only permission; Firefox rejects the whole manifest
  // if it is present, so GlassOS falls back to generated letter tiles there.
  manifest.optional_permissions = manifest.optional_permissions.filter((p) => p !== 'favicon');

  // Optional origins: Chromium MV3 wants them under `optional_host_permissions`,
  // which Firefox only understands from 127. Folding them into
  // `optional_permissions`, where Gecko has always accepted match patterns,
  // keeps the floor at the first Firefox release with usable MV3 support.
  manifest.optional_permissions.push(...manifest.optional_host_permissions);
  delete manifest.optional_host_permissions;

  // The bundled background script has no import or export statements, so it
  // loads as a classic script. Dropping `type: module` avoids depending on
  // ES-module background support, which arrived late in Gecko.
  delete manifest.background.type;
}

writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

/* 3. Report the package size so regressions are visible in CI logs. */
const walk = (dir) =>
  readdirSync(dir).reduce((total, name) => {
    const p = join(dir, name);
    const s = statSync(p);
    return total + (s.isDirectory() ? walk(p) : s.size);
  }, 0);
mkdirSync(out, { recursive: true });
console.log(`[${target}] packaged → dist/${target}  (${(walk(out) / 1024).toFixed(0)} KB)`);
