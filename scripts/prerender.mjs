import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { headFor, schemaFor, origin, pages, redirects, render } from '../dist-ssr/prerender.js';

const template = await readFile('dist/index.html', 'utf8');
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

for (const path of [...pages.map(p => p.path), '/404', '/admin']) {
  const {title, url, meta} = headFor(path);
  let html = template.replace(/<title>.*?<\/title>/, () => '<title>' + escape(title) + '</title>');
  for (const [key, value] of Object.entries(meta)) {
    const attribute = key.replace(':', '="') + '"';
    html = html.replace(new RegExp('<meta ' + attribute + ' content="[^"]*"\\s*/?>'), () => '<meta ' + attribute + ' content="' + escape(value) + '" />');
  }
  html = html.replace(/<link rel="canonical"[^>]*>/, () => url ? '<link rel="canonical" href="' + escape(url) + '" />' : '');
  const schema = schemaFor(path);
  if (schema) html = html.replace('</head>', () => '<script type="application/ld+json" id="page-schema">' + JSON.stringify(schema).replaceAll('<','\\u003c') + '</script></head>');
  if (path !== '/admin') html = html.replace('<div id="root"></div>', () => '<div id="root">' + render(path) + '</div>');
  const file = path === '/' ? 'dist/index.html' : 'dist' + path + '.html';
  await mkdir(dirname(file), {recursive:true});
  await writeFile(file, html);
}
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + pages.map(p => '  <url><loc>' + origin + p.path + '</loc></url>').join('\n') + '\n</urlset>\n';
await writeFile('dist/sitemap.xml', sitemap);
const rules = [...redirects];
await writeFile('dist/_redirects', rules.map(([a,b]) => a+' '+b+' 301').join('\n')+'\n/* /404.html 404\n');
const apache = await readFile('public/.htaccess','utf8');
await writeFile('dist/.htaccess', apache.replace('# Legacy aliases', rules.map(([a,b]) => 'RewriteRule ^'+a.slice(1)+'/?$ '+b+' [R=301,L]').join('\n')));
console.log('Generated '+pages.length+' canonical pages, admin shell, error page and '+rules.length+' historical redirects.');
