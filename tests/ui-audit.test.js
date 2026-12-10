/* Structural audit for the shipped app. Run: node tests/ui-audit.test.js
   No browser, no dependencies: it reads the same files the browser loads and
   checks the seams that break silently at runtime.

   Covered:
   - every getElementById() resolves to static markup or a runtime template
   - every CSS class used in markup or templates has a rule in style.css
   - every page loads the shared shell in the right order
   - every local href/src exists on disk
   - no third-party URL sneaks in (the app claims to be offline)
   - sw.js precaches every shipped asset and nothing that is gone
   - manifest.json points at icons that exist */

'use strict';

const fs = require('fs');
const path = require('path');

const APP = path.join(__dirname, '..', 'app');

const PAGES = {
  'index.html': 'beranda.js',
  'tambah.html': 'tambah.js',
  'riwayat.html': 'riwayat.js',
  'analitik.html': 'analitik.js',
  'pengaturan.html': 'pengaturan.js'
};

const SHARED_JS = ['app.js', 'navigation.js'];

/* ------------------------------------------------------------------ harness */

let pass = 0;
let fail = 0;

function t(name, fn) {
  try {
    fn();
    pass++;
    console.log('ok   ' + name);
  } catch (e) {
    fail++;
    console.log('FAIL ' + name + '\n     ' + e.message);
  }
}

function ok(value, msg) {
  if (!value) throw new Error(msg || 'expected truthy');
}

function eq(actual, expected, msg) {
  if (actual !== expected) {
    throw new Error((msg ? msg + ': ' : '') +
      'expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual));
  }
}

const read = rel => fs.readFileSync(path.join(APP, rel), 'utf8');
const exists = rel => fs.existsSync(path.join(APP, rel));
const jsFiles = fs.readdirSync(path.join(APP, 'js')).filter(f => f.endsWith('.js'));
const htmlFiles = Object.keys(PAGES);
const css = read('css/style.css');

/* --------------------------------------------------------------- id checks */

/* IDs created by innerHTML templates count as real: the page builds them
   before anything queries them. */
function runtimeIds(code) {
  const ids = new Set();
  for (const m of code.matchAll(/\bid="([A-Za-z0-9_-]+)"/g)) ids.add(m[1]);
  return ids;
}

t('every id queried by shared code exists on at least one page', () => {
  /* app.js is loaded everywhere but only some of its helpers run per page
     (renderInstallCard lives on Data). The invariant is: shared selectors
     must resolve somewhere, and the page-scoped test below pins the rest. */
  const allIds = new Set();
  for (const page of htmlFiles) {
    for (const m of read(page).matchAll(/\bid="([^"]+)"/g)) allIds.add(m[1]);
  }

  let code = '';
  for (const f of SHARED_JS) code += read(path.join('js', f));
  const built = runtimeIds(code);

  const queried = new Set(Array.from(code.matchAll(/getElementById\(\s*'([^']+)'\s*\)/g), m => m[1]));
  const missing = Array.from(queried).filter(id => !allIds.has(id) && !built.has(id));

  eq(missing.length, 0, 'shared code queries id(s) no page renders: ' + missing.join(', '));
});

t('no page script queries an id that only another page has', () => {
  /* A copy-paste between pages would pass the check above if the markup came
     along, but a stale selector usually points at a neighbour's element. */
  for (const [page, pageJs] of Object.entries(PAGES)) {
    const html = read(page);
    const ids = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g), m => m[1]));
    const code = read(path.join('js', pageJs));
    const own = new Set(Array.from(code.matchAll(/getElementById\(\s*'([^']+)'\s*\)/g), m => m[1]));
    const built = runtimeIds(code);

    const missing = Array.from(own).filter(id => !ids.has(id) && !built.has(id));
    eq(missing.length, 0, pageJs + ' queries id(s) absent from ' + page +
      ': ' + missing.join(', '));
  }
});

/* ------------------------------------------------------------ class checks */

const definedClasses = new Set(Array.from(css.matchAll(/\.([A-Za-z][A-Za-z0-9_-]*)/g), m => m[1]));

/* Tokens from `class="..."` in HTML and JS templates. Concatenation leftovers
   (t-, chart-bar' + x) are filtered by the shape test below. */
function classTokens(text) {
  const out = new Set();
  for (const m of text.matchAll(/class="([^"]*)"/g)) {
    for (const raw of m[1].split(/\s+/)) {
      if (/^[a-z][a-z0-9-]*$/.test(raw)) out.add(raw);
    }
  }
  return out;
}

function isFragment(token) {
  if (token.endsWith('-')) return true;
  /* A prefix of a real class is a template fragment, not a class. */
  for (const c of definedClasses) {
    if (c.startsWith(token) && c !== token) return true;
  }
  return false;
}

t('every class used in markup has a rule in style.css', () => {
  const used = new Set();
  for (const f of htmlFiles) classTokens(read(f)).forEach(c => used.add(c));
  const missing = Array.from(used).filter(c => !definedClasses.has(c) && !isFragment(c));
  eq(missing.length, 0, 'undefined class(es): ' + missing.join(', '));
});

t('every class built by a page script has a rule in style.css', () => {
  const used = new Set();
  for (const f of jsFiles) classTokens(read(path.join('js', f))).forEach(c => used.add(c));
  const missing = Array.from(used).filter(c => !definedClasses.has(c) && !isFragment(c));
  eq(missing.length, 0, 'undefined class(es): ' + missing.join(', '));
});

t('style.css defines the design tokens it references', () => {
  const declared = new Set(Array.from(css.matchAll(/--([a-z0-9-]+)\s*:/g), m => m[1]));
  const referenced = new Set(Array.from(css.matchAll(/var\(--([a-z0-9-]+)/g), m => m[1]));
  const missing = Array.from(referenced).filter(v => !declared.has(v));
  eq(missing.length, 0, 'undeclared token(s): ' + missing.join(', '));
});

/* ---------------------------------------------------------- shell / wiring */

t('every page loads the shared shell in dependency order', () => {
  for (const [page, pageJs] of Object.entries(PAGES)) {
    const html = read(page);
    const scripts = Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g), m => m[1]);
    eq(scripts[0], 'js/app.js', page + ' must load app.js first');
    eq(scripts[1], 'js/navigation.js', page + ' must load navigation.js second');
    eq(scripts[2], 'js/' + pageJs, page + ' must load ' + pageJs + ' last');
    eq(scripts.length, 3, page + ' loads unexpected extra scripts: ' + scripts.join(', '));
  }
});

t('every page carries the shell elements the scripts expect', () => {
  for (const page of htmlFiles) {
    const html = read(page);
    for (const id of ['toast', 'nav']) {
      ok(html.includes('id="' + id + '"'), page + ' is missing #' + id);
    }
    ok(/<html lang="id">/.test(html), page + ' should declare lang="id"');
    ok(/name="viewport"/.test(html), page + ' is missing the viewport meta');
    ok(/rel="manifest"/.test(html), page + ' is missing the manifest link');
    ok(/css\/style\.css/.test(html), page + ' is missing style.css');
    ok(/css\/fonts\.css/.test(html), page + ' is missing fonts.css');
  }
});

t('the nav bar links every page and the pages agree on the order', () => {
  const nav = read(path.join('js', 'navigation.js'));
  const listed = Array.from(nav.matchAll(/file:\s*'([^']+)'/g), m => m[1]);
  eq(listed.length, 4, 'nav should expose four tabs');
  listed.forEach(f => ok(exists(f), 'nav points at missing page ' + f));
  const extra = htmlFiles.filter(f => !listed.includes(f) && f !== 'tambah.html');
  eq(extra.length, 0, 'page(s) unreachable from the nav: ' + extra.join(', '));
});

t('the record button in the nav points at tambah.html', () => {
  const nav = read(path.join('js', 'navigation.js'));
  ok(/href="tambah\.html"/.test(nav), 'nav fab must open tambah.html');
  ok(exists('tambah.html'), 'tambah.html must exist');
});

/* ------------------------------------------------------------ local assets */

t('every local href and src in the pages exists', () => {
  for (const page of htmlFiles) {
    const html = read(page);
    const refs = Array.from(html.matchAll(/(?:href|src)="([^"]+)"/g), m => m[1])
      .filter(r => !/^(https?:|data:|#|mailto:)/.test(r))
      /* A deep link (pengaturan.html#nama) still points at that file. */
      .map(r => r.replace(/#.*$/, ''));
    for (const ref of refs) {
      ok(exists(ref), page + ' references missing file ' + ref);
    }
  }
});

t('the app pulls nothing from a third-party host', () => {
  for (const page of htmlFiles) {
    const html = read(page);
    const remote = Array.from(html.matchAll(/(?:href|src)="(https?:\/\/[^"]+)"/g), m => m[1]);
    eq(remote.length, 0, page + ' loads remote asset(s): ' + remote.join(', '));
  }
  const remoteCss = Array.from(css.matchAll(/url\(\s*['"]?(https?:[^'")]+)/g), m => m[1]);
  eq(remoteCss.length, 0, 'style.css loads remote asset(s): ' + remoteCss.join(', '));
  ok(!/tailwind/i.test(css), 'style.css should not reference Tailwind');
});

t('css/fonts.css only points at fonts that are shipped', () => {
  const fonts = read('css/fonts.css');
  const urls = Array.from(fonts.matchAll(/url\(\s*['"]?([^'")]+)/g), m => m[1]);
  ok(urls.length > 0, 'fonts.css declares no @font-face source');
  for (const u of urls) {
    if (/^https?:/.test(u)) throw new Error('remote font source: ' + u);
    ok(exists(path.join('css', u)), 'missing font file ' + u);
  }
});

/* --------------------------------------------------------- service worker */

function swAssets() {
  const sw = read('sw.js');
  const block = sw.match(/const ASSETS\s*=\s*\[([\s\S]*?)\];/);
  ok(block, 'sw.js has no ASSETS array');
  return Array.from(block[1].matchAll(/'([^']+)'/g), m => m[1]);
}

t('every precached asset exists on disk', () => {
  for (const entry of swAssets()) {
    if (entry === './') continue;
    ok(exists(entry.replace(/^\.\//, '')), 'sw.js precaches missing file ' + entry);
  }
});

t('the service worker precaches every shipped file', () => {
  const cached = new Set(swAssets().map(e => e.replace(/^\.\//, '')));
  const shipped = [];
  for (const f of htmlFiles) shipped.push(f);
  for (const f of jsFiles) shipped.push('js/' + f);
  shipped.push('css/style.css', 'css/fonts.css', 'manifest.json');
  for (const f of fs.readdirSync(path.join(APP, 'fonts'))) shipped.push('fonts/' + f);
  for (const f of fs.readdirSync(path.join(APP, 'icons'))) shipped.push('icons/' + f);

  const missing = shipped.filter(f => !cached.has(f));
  eq(missing.length, 0, 'not precached, offline will break: ' + missing.join(', '));
});

t('the service worker precaches nothing stale', () => {
  const cached = swAssets().map(e => e.replace(/^\.\//, '')).filter(e => e && e !== '.');
  const stale = cached.filter(f => !exists(f));
  eq(stale.length, 0, 'precache lists deleted file(s): ' + stale.join(', '));
});

t('the cache name is versioned', () => {
  const sw = read('sw.js');
  const name = sw.match(/const CACHE\s*=\s*'([^']+)'/);
  ok(name, 'sw.js has no CACHE constant');
  ok(/^catat-uang-[a-z0-9]+$/.test(name[1]), 'unexpected cache name ' + name[1]);
});

/* --------------------------------------------------------------- manifest */

t('manifest icons and entry points resolve', () => {
  const mf = JSON.parse(read('manifest.json'));
  ok(mf.name && mf.short_name, 'manifest needs name and short_name');
  eq(mf.display, 'standalone', 'manifest should install as an app');
  ok(mf.start_url, 'manifest needs start_url');
  ok(exists(mf.start_url.replace(/^\.\//, '')), 'start_url points at a missing page');
  ok(Array.isArray(mf.icons) && mf.icons.length >= 2, 'manifest needs at least two icons');
  for (const icon of mf.icons) {
    ok(exists(icon.src), 'manifest icon missing on disk: ' + icon.src);
    ok(/^\d+x\d+$/.test(icon.sizes), 'icon needs an explicit size: ' + icon.src);
  }
  ok(mf.icons.some(i => i.sizes === '192x192'), 'a 192px icon is required to install');
  ok(mf.icons.some(i => i.sizes === '512x512'), 'a 512px icon is required to install');
});

/* ------------------------------------------------------------------ icons */

t('icon names are lower_snake_case so the subset font can match them', () => {
  const names = new Set();
  const sources = htmlFiles.map(f => read(f))
    .concat(jsFiles.map(f => read(path.join('js', f))));
  for (const text of sources) {
    for (const m of text.matchAll(/material-symbols-outlined[^>]*>([A-Za-z0-9_]+)</g)) names.add(m[1]);
    for (const m of text.matchAll(/icon:\s*'([A-Za-z0-9_]+)'/g)) names.add(m[1]);
    for (const m of text.matchAll(/emptyHTML\(\s*'([A-Za-z0-9_]+)'/g)) names.add(m[1]);
  }
  const bad = Array.from(names).filter(n => !/^[a-z][a-z0-9_]*$/.test(n));
  eq(bad.length, 0, 'unexpected icon name(s): ' + bad.join(', '));
  ok(names.size > 20, 'expected the app to use a real icon set, saw ' + names.size);
});

/* ------------------------------------------------------------------- result */

console.log('\n' + pass + ' lolos, ' + fail + ' gagal');
process.exit(fail === 0 ? 0 : 1);
