#!/usr/bin/env node
/* Stamps app/sw.js with a cache name derived from the actual bytes it
   precaches. Run after changing any shipped asset:

     node tools/bump-cache.js          rewrite the cache name
     node tools/bump-cache.js --check  exit 1 if the name is stale

   The name is `catat-uang-<8 hex of sha256 over path + contents>`, so two
   different builds can never share a cache and an unchanged build keeps its
   name. No dependencies. */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const APP = path.join(__dirname, '..', 'app');
const SW_PATH = path.join(APP, 'sw.js');
const CHECK_ONLY = process.argv.includes('--check');

const sw = fs.readFileSync(SW_PATH, 'utf8');

/* ------------------------------------------------------------------ assets */

const block = sw.match(/const ASSETS\s*=\s*\[([\s\S]*?)\];/);
if (!block) {
  console.error('sw.js: cannot find the ASSETS array');
  process.exit(1);
}

const assets = Array.from(block[1].matchAll(/'([^']+)'/g), m => m[1]);

/* './' is the directory root; it resolves to index.html for hashing. */
const relOf = entry => {
  const rel = entry.replace(/^\.\//, '');
  return rel === '' ? 'index.html' : rel;
};

/* ------------------------------------------------------------- validation */

const missing = assets.filter(entry => !fs.existsSync(path.join(APP, relOf(entry))));
if (missing.length) {
  console.error('sw.js precaches files that do not exist:');
  missing.forEach(f => console.error('  ' + f));
  process.exit(1);
}

/* Anything shipped but not precached would break offline silently. */
const shipped = [];
const walk = dir => {
  for (const name of fs.readdirSync(path.join(APP, dir))) {
    const rel = dir ? dir + '/' + name : name;
    const full = path.join(APP, rel);
    if (fs.statSync(full).isDirectory()) walk(rel);
    else shipped.push(rel);
  }
};
for (const dir of ['js', 'css', 'fonts', 'icons']) walk(dir);
fs.readdirSync(APP)
  .filter(f => f.endsWith('.html') || f === 'manifest.json')
  .forEach(f => shipped.push(f));

const precached = new Set(assets.map(relOf));
const uncovered = shipped.filter(f => !precached.has(f));
if (uncovered.length) {
  console.error('shipped but not precached (offline would break):');
  uncovered.forEach(f => console.error('  ' + f));
  console.error('\nAdd them to ASSETS in app/sw.js, then run this again.');
  process.exit(1);
}

/* ------------------------------------------------------------------- hash */

const hash = crypto.createHash('sha256');
assets
  .map(relOf)
  .sort()
  .forEach(rel => {
    hash.update(rel);
    hash.update('\0');
    hash.update(fs.readFileSync(path.join(APP, rel)));
    hash.update('\0');
  });

const version = 'catat-uang-' + hash.digest('hex').slice(0, 8);

/* ----------------------------------------------------------------- rewrite */

const current = sw.match(/const CACHE\s*=\s*'([^']+)'/);
if (!current) {
  console.error('sw.js: cannot find the CACHE constant');
  process.exit(1);
}

const before = current[1];

if (before === version) {
  console.log('cache sudah mutakhir: ' + version + ' (' + assets.length + ' aset)');
  process.exit(0);
}

if (CHECK_ONLY) {
  console.error('cache name basi: sw.js memakai ' + before + ', isi aset menghasilkan ' + version);
  console.error('Jalankan: node tools/bump-cache.js');
  process.exit(1);
}

const next = sw.replace(
  /const CACHE\s*=\s*'[^']+';/,
  "const CACHE = '" + version + "';"
);
fs.writeFileSync(SW_PATH, next);
console.log('cache diperbarui: ' + before + ' -> ' + version + ' (' + assets.length + ' aset)');
