import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const css = readFileSync(join(root, 'style.css'), 'utf8');
const js = readFileSync(join(root, 'script.js'), 'utf8');
const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1];
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

test('one h1', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
});

test('title and description lengths', () => {
  const title = decode(html.match(/<title>([^<]*)<\/title>/)[1]);
  assert.ok(title.length >= 30 && title.length <= 60, `title is ${title.length}`);
  const desc = decode(attr(html.match(/<meta name="description"[^>]*>/)[0], 'content'));
  assert.ok(desc.length >= 120 && desc.length <= 160, `description is ${desc.length}`);
});

test('canonical matches og:url', () => {
  const canon = attr(html.match(/<link rel="canonical"[^>]*>/)[0], 'href');
  const og = attr(html.match(/<meta property="og:url"[^>]*>/)[0], 'content');
  assert.equal(canon, og);
});

test('every img has alt, width and height', () => {
  for (const tag of html.match(/<img\b[^>]*>/g) || []) {
    assert.ok(/\salt="/.test(tag), `alt missing: ${tag}`);
    assert.ok(attr(tag, 'width') && attr(tag, 'height'), `size missing: ${tag}`);
  }
});

test('every local asset path exists', () => {
  const refs = [
    ...[...html.matchAll(/\s(?:src|href)="([^"#:]+?)(?:\?[^"]*)?"/g)].map((m) => m[1]),
    ...[...css.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((m) => m[1]).filter((u) => !u.startsWith('data:') && !u.startsWith('http')),
    ...[...js.matchAll(/import\('\.\/([^'?]+)/g)].map((m) => m[1])
  ].filter((p) => p && !p.startsWith('mailto') && !p.startsWith('//'));
  assert.ok(refs.length > 5);
  for (const p of refs) assert.ok(existsSync(join(root, p.replace(/^\//, ''))), `missing ${p}`);
});

test('no placeholders or invented contacts', () => {
  for (const src of [html, js]) {
    assert.ok(!/TODO|lorem ipsum|\[X\]/i.test(src));
  }
  const phones = [...(html + js).matchAll(/\+?94[\s\d]{8,}/g)].map((m) => m[0].replace(/\D/g, ''));
  for (const p of phones) assert.equal(p, '94763651998', `unexpected number ${p}`);
  const emails = [...(html + js).matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)].map((m) => m[0]);
  for (const e of emails) assert.equal(e, 'info@compassdigital.space', `unexpected email ${e}`);
  assert.ok(!/<a [^>]*href="tel:/.test(html), 'phone links come from CONFIG only');
});

test('JSON-LD parses', () => {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(blocks.length >= 1);
  for (const b of blocks) JSON.parse(b[1]);
});

test('3D starts after every const it uses', () => {
  const start = js.indexOf("import('./assets/js/tooth3d.bundle.js");
  assert.ok(start > 0, 'start call found');
  const lastConst = [...js.matchAll(/^const \w+/gm)].pop().index;
  assert.ok(start > lastConst, 'start call is after the last top-level const');
});

test('form sends nothing by itself', () => {
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(js));
  assert.ok(!/<form[^>]*action=/.test(html));
});
