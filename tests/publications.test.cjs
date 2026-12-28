const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const hub = read('publications/index.html');
const book = read('publications/continuity/index.html');

const matter = read('publications/matter/index.html');

test('Publications and both books have working local targets, canonical URLs and sitemap entries', () => {
  const sitemap = read('sitemap.xml');
  for (const [page, route] of [[hub, '/publications/'], [book, '/publications/continuity/'], [matter, '/publications/matter/']]) {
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

test('Both Kindle listings keep their own cover, excerpt, section and Amazon destination', () => {
  const home = read('index.html');
  const editions = [
    ['continuity', 'Continuity', book, 'continuity-edition-2.jpg', 'B0HXD87612'],
    ['matter', 'Matter', matter, 'matter.jpg', 'B0HXZ3WRRS'],
  ];
  for (const [id, title, detail, asset, asin] of editions) {
    const cover = '/publications/' + asset;
    const listing = 'https://www.amazon.com/dp/' + asin;
    assert.ok(detail.includes('property="og:image" content="https://archosystem.com' + cover + '"'));
    assert.ok(home.includes('href="#' + id + '"'));
    assert.ok(home.includes('id="' + id + '"'));
    for (const page of [home, hub]) assert.ok(page.includes('href="/publications/' + id + '/"'));
    for (const page of [home, hub, detail]) {
      const sections = page === detail ? [page] : [...page.matchAll(
        page === home ? /<section\b[\s\S]*?<\/section>/g : /<article\b[\s\S]*?<\/article>/g
      )].map(match => match[0]).filter(s => s.includes('src="' + cover + '"'));
      assert.equal(sections.length, 1, 'Section for ' + title);
      const section = sections[0];
      assert.ok(section.includes('src="' + cover + '"'));
      assert.ok(section.includes('Goran Kovačević'));
      assert.ok(section.includes('Kindle'));
      assert.ok(section.toLowerCase().includes(title.toLowerCase()));
      if (id === 'continuity') assert.ok(section.includes('Second edition'));
      const links = [...section.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>[\s\S]*?<\/a>/g)]
        .filter(link => link[0].includes(cover) || link[0].includes('View on Amazon'));
      assert.equal(links.length, 2);
      assert.ok(links.some(([a]) => a.includes(cover)));
      assert.ok(links.some(([a]) => a.includes('View on Amazon')));
      for (const [anchor, href] of links) {
        assert.equal(href, listing);
        assert.match(anchor, /target="_blank"/);
        assert.match(anchor, /rel="noopener noreferrer"/);
      }
      assert.doesNotMatch(page, /B0GTNCZMXF|0bWAO8w9|continuity-cover\.png|\bA[0-9][A-Z0-9]{12}\b|in review/i);
      assert.equal((page.match(/href="https:\/\/www\.amazon\.com\/dp\//g) || []).length, page === detail ? 2 : 4);
    }
  }
  assert.doesNotMatch(hub, /other seven books/i);
  assert.match(hub, /six books are in development/);
  assert.equal(matter.split('<ol>')[1].split('</ol>')[0].match(/<li>/g).length, 14);
  assert.match(matter, /If everything moves, something is moving\./);
  assert.match(hub, /href="\/publications\/matter\/">Read the opening/);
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
