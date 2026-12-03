import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pages, origin, redirects, headFor, schemaFor } from '../dist-ssr/prerender.js';

const read = file => readFile('dist/' + file, 'utf8');
const sitemap = await read('sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]).sort();
assert.deepEqual(urls, pages.map(page => origin + page.path).sort());
assert.equal(new Set(urls).size, urls.length);
const titles = new Set();
const descriptions = new Set();
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
for (const page of pages) {
  const html = await read(page.path === '/' ? 'index.html' : page.path.slice(1) + '.html');
  const {title, url, meta} = headFor(page.path);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, page.path + ' heading');
  assert.equal((html.match(/rel="canonical"/g) || []).length, 1, page.path);
  assert.ok(html.includes('rel="canonical" href="' + url + '"'), page.path);
  assert.ok(html.includes('<title>' + escape(title) + '</title>'), page.path);
  for (const [key, value] of Object.entries(meta)) {
    assert.ok(html.includes('<meta ' + key.replace(':', '="') + '" content="' + escape(value) + '"'), page.path + ' ' + key);
  }
  const json = html.match(/id="page-schema">([^<]*)<\/script>/);
  assert.deepEqual(JSON.parse(json[1]), schemaFor(page.path));
  assert.ok(!titles.has(title) && !descriptions.has(page.description), page.path + ' duplicate metadata');
  titles.add(title);
  descriptions.add(page.description);
  if (/^\/(services|blog)\//.test(page.path)) {
    const directory = page.path.split('/')[1];
    assert.ok((await read(directory + '.html')).includes('href="' + page.path + '"'), page.path + ' missing directory link');
  }
}
for (const file of ['404.html','admin.html']) {
  const html = await read(file);
  assert.ok(html.includes('content="noindex, follow"') && !html.includes('rel="canonical"'), file);
}
const vercel = JSON.parse(await readFile('vercel.json','utf8'));
const netlify = await read('_redirects');
const apache = await read('.htaccess');
for (const [from,to] of redirects) {
  assert.ok(urls.includes(origin + to) && !urls.includes(origin + from), from);
  assert.ok(vercel.redirects.some(rule => rule.source === from && rule.destination === to && rule.permanent), from);
  assert.ok(netlify.split(/\r?\n/).includes(from + ' ' + to + ' 301'), from);
  assert.ok(apache.includes('^' + from.slice(1) + '/?$ ' + to + ' [R=301,L]'), from);
}
console.log('Passed search checks for ' + pages.length + ' pages, ' + redirects.size + ' redirects, sitemap, admin and 404.');
