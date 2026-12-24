const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const hub = read('publications/index.html');
const book = read('publications/continuity/index.html');

test('Publications and Continuity have working local targets, canonical URLs and sitemap entries', () => {
  const sitemap = read('sitemap.xml');
  for (const [page, route] of [[hub, '/publications/'], [book, '/publications/continuity/']]) {
    const url = 'https://archosystem.com' + route;
    assert.equal(sitemap.split('<loc>' + url + '</loc>').length, 2);
    assert.ok(page.includes('rel="canonical" href="' + url + '"'));
    assert.equal((page.match(/<h1>/g) || []).length, 1);
    assert.doesNotMatch(page, /example\.com|Private design preview|noindex|data:image\//);
    for (const [, local] of page.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const url = new URL(local, 'https://archosystem.com/');
      const file = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
      assert.ok(fs.existsSync(path.join(root, file)), local);
      if (url.hash) assert.ok(read(file).includes('id="' + url.hash.slice(1) + '"'), local);
    }
  }
  assert.match(hub, /href="\/magazine\/"/);
  assert.match(hub, /href="\/magazine\/issue-01\/quincy-a-utility-behind-the-cloud\/"/);
  assert.equal(hub.split('<ul class="books">')[1].split('</ul>')[0].match(/<li>/g).length, 8);
  assert.equal(book.split('<ol>')[1].split('</ol>')[0].match(/<li>/g).length, 14);
});

test('The homepage, catalog and book page share the second edition cover and Amazon target', () => {
  const home = read('index.html');
  const cover = '/publications/continuity-edition-2.jpg';
  const listing = 'https://www.amazon.com/dp/B0HXD87612';
  for (const page of [home, hub, book]) {
    assert.ok(page.includes('src="' + cover + '"'));
    assert.ok(page.includes('Second edition'));
    const links = [...page.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>[\s\S]*?<\/a>/g)]
      .filter(link => link[0].includes(cover) || link[0].includes('View on Amazon'));
    assert.equal(links.length, 2);
    for (const [anchor, href] of links) {
      assert.equal(href, listing);
      assert.match(anchor, /rel="noopener noreferrer"/);
    }
    assert.doesNotMatch(page, /B0GTNCZMXF|0bWAO8w9|continuity-cover\.png/);
  }
  assert.ok(book.includes('property="og:image" content="https://archosystem.com' + cover + '"'));
  assert.ok(home.includes('href="#continuity"'));
  assert.ok(home.includes('id="continuity"'));
  for (const page of [home, hub]) assert.ok(page.includes('href="/publications/continuity/"'));
});

test('The main site and Issue 01 provide a way back to Publications', () => {
  for (const file of ['index.html', 'company/index.html', 'magazine/index.html',
    'magazine/issue-01/index.html','magazine/issue-01/quincy-a-utility-behind-the-cloud/index.html']) {
    assert.match(read(file).split('</header>')[0], /href="\/publications\/">Publications<\/a>/, file);
  }
});

test('Equal inflow and outflow count one daily throughput, including a zero-flow day', () => {
  const fields = { '#rate': {value: '100', disabled: true,
    setAttribute(key, value) {this[key] = value;},
    addEventListener(name, fn) {this[name] = fn;}},
    '#rpm': {}, '#volume': {} };
  vm.runInNewContext(read('publications/flow.js'), { document: { querySelector: k => fields[k] } });
  const rate = fields['#rate'];
  assert.equal(rate.disabled, false);
  assert.equal(fields['#volume'].textContent, '144,000 gallons');
  for (const [gpm, gallons] of [[0,'0'], [30,'43,200'], [500,'720,000']]) {
    rate.value = String(gpm);
    rate.input();
    assert.equal(fields['#volume'].textContent, gallons + ' gallons');
    assert.equal(fields['#rpm'].value, gpm + ' gal/min');
    assert.equal(rate['aria-valuetext'], gpm + ' gallons per minute');
  }
});
