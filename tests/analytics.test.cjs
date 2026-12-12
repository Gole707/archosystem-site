const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const adapter = fs.readFileSync(path.join(root, 'analytics.js'), 'utf8');
const sdk = fs.readFileSync(path.join(root, 'assets/vendor/goatcounter-2026-12-11.js'), 'utf8');
const pdf = '/magazine/downloads/ARCHO_Issue_01_The_World_Behind_AI.pdf';
const issue = 'https://archosystem.com/magazine/issue-01/';

function setup(options = {}) {
  const requests = [], listeners = {}, scripts = [], preferences = new Map();
  const location = new URL(options.url || issue);
  const document = {
    title: 'ARCHO Issue 01 | The World Behind AI',
    referrer: options.referrer || '',
    visibilityState: options.visibility || 'visible',
    querySelector: selector => selector.includes('canonical')
      ? {href: options.canonical || issue} : null,
    addEventListener: (type, callback) => (listeners[type] ||= new Set()).add(callback),
    removeEventListener: (type, callback) => listeners[type]?.delete(callback),
    createElement: tag => ({tag, style: {}, setAttribute() {}, addEventListener() {}}),
    head: {appendChild: script => scripts.push(script)},
    body: {appendChild: image => requests.push(new URL(image.src))}
  };
  const context = {
    document, location, URL, URLSearchParams,
    navigator: {
      sendBeacon: url => {
        if (options.beaconFails) return false;
        requests.push(new URL(url)); return true;
      },
      globalPrivacyControl: options.gpc,
      doNotTrack: options.dnt
    },
    localStorage: {
      getItem: key => { if (options.storageFails) throw Error('blocked'); return preferences.get(key); },
      setItem: (key, value) => preferences.set(key, value),
      removeItem: key => preferences.delete(key)
    },
    screen: {width: 1900}, console: {warn() {}, error() {}}, alert() {}
  };
  context.window = context; context.self = context; context.top = context;
  context.parent = context;
  if (options.frame) context.top = {};
  if (options.preview) context.ARCHO_PREVIEW_PAGES = {};
  if (options.optOut) preferences.set('skipgc', 't');
  vm.createContext(context);
  const source = options.inactive ? adapter.replace('const ENABLED = true;', 'const ENABLED = false;') : adapter;
  const run = () => vm.runInContext(source, context);
  run();
  const load = () => { vm.runInContext(sdk, context); scripts[0].onload(); };
  const dispatch = (type, event = {}) => {
    for (const listener of [...(listeners[type] || [])]) listener({type, ...event});
  };
  const click = (href = pdf, type = 'click', button = 0, extra = {}) => {
    const anchor = {href: new URL(href, location).href};
    dispatch(type, {button, target: {closest: () => anchor},
      preventDefault() { throw Error('Download navigation was interrupted'); }, ...extra});
  };
  return {requests, scripts, context, document, preferences, load, click, dispatch, run};
}

test('the rollback switch stops SDK loading and collection', () => {
  const env = setup({inactive: true});
  assert.equal(env.scripts.length, 0);
  assert.equal(env.requests.length, 0);
});

test('production visits count once with no private query, referrer path or screen size', () => {
  const env = setup({url: issue + '?email=private@example.com&message=secret#private',
    referrer: 'https://example.com/private/person?token=secret'});
  env.load(); env.dispatch('visibilitychange'); env.run();
  assert.equal(env.scripts.length, 1);
  assert.equal(env.requests.length, 1);
  const request = env.requests[0];
  assert.equal(request.origin + request.pathname, 'https://archosystem.goatcounter.com/count');
  assert.equal(request.searchParams.get('p'), '/magazine/issue-01/');
  assert.equal(request.searchParams.get('r'), 'https://example.com/');
  assert.equal(request.searchParams.has('s'), false);
  assert.equal(request.searchParams.has('q'), false);
  assert.doesNotMatch(request.href, /private|secret|email|token/);
});

test('known LinkedIn campaign labels survive and arbitrary campaign text does not', () => {
  const env = setup({url: issue + '?utm_source=linkedin&utm_medium=organic_social&utm_campaign=archo_issue_01&utm_content=launch_carousel&email=secret',
    referrer: 'https://www.linkedin.com/feed/update/private'});
  env.load(); env.click();
  for (const request of env.requests) {
    const query = new URLSearchParams(request.searchParams.get('q'));
    assert.equal(query.get('utm_source'), 'linkedin');
    assert.equal(query.get('utm_campaign'), 'archo_issue_01');
    assert.equal(query.size, 4);
    assert.doesNotMatch(request.href, /secret|private/);
  }
  assert.equal(env.requests[0].searchParams.get('r'), 'https://www.linkedin.com/');
  const unknown = setup({url: issue + '?utm_campaign=private@example.com&utm_source=person'});
  unknown.load();
  assert.equal(unknown.requests[0].searchParams.has('q'), false);
});

test('scheduled Issue 01 posts preserve attribution while rejecting unknown content', () => {
  for (const content of ['quincy_diagram', 'decision_desk_guide', 'power_article',
    'water_explainer', 'pearl_street_connection']) {
    const env = setup({url: issue + '?utm_source=linkedin&utm_medium=organic_social&utm_campaign=archo_issue_01&utm_content=' + content + '&email=private@example.com'});
    env.load(); env.click();
    for (const request of env.requests) {
      const query = new URLSearchParams(request.searchParams.get('q'));
      assert.equal(query.get('utm_content'), content);
      assert.equal(query.get('utm_campaign'), 'archo_issue_01__' + content);
      assert.equal(query.size, 4);
      assert.doesNotMatch(request.href, /private|email/);
    }
  }
  const env = setup({url: issue + '?utm_content=private@example.com'});
  env.load();
  assert.equal(env.requests[0].searchParams.has('q'), false);
});

test('a content tag alone cannot invent an issue campaign', () => {
  const env = setup({url: issue + '?utm_content=quincy_diagram&utm_campaign=private@example.com'});
  env.load();
  const query = new URLSearchParams(env.requests[0].searchParams.get('q'));
  assert.equal(query.has('utm_campaign'), false);
  assert.equal(query.get('utm_content'), 'quincy_diagram');
});

test('primary, keyboard and middle PDF activations count separately without blocking links', () => {
  const env = setup(); env.load();
  env.click(); env.click(pdf, 'click', 0, {detail: 0}); env.click(pdf, 'auxclick', 1);
  env.click(pdf, 'auxclick', 2); env.click(pdf, 'click', 2);
  env.click(pdf, 'click', 0, {defaultPrevented: true});
  env.click('https://example.com' + pdf);
  env.click('/private-file.pdf');
  assert.equal(env.requests.length, 4);
  for (const request of env.requests.slice(1)) {
    assert.equal(request.searchParams.get('p'), 'pdf-download:issue-01');
    assert.equal(request.searchParams.get('e'), 'true');
    assert.equal(request.searchParams.get('ns'), 'true');
    assert.equal(request.searchParams.get('r'), '/magazine/issue-01/');
  }
});

test('worksheet and excerpt are distinct events', () => {
  const env = setup(); env.load();
  env.click('/magazine/downloads/ARCHO_Decision_Desk_Worksheet.pdf');
  env.click('/magazine/downloads/ARCHO_LinkedIn_Document_Excerpt.pdf');
  assert.deepEqual(env.requests.slice(1).map(url => url.searchParams.get('p')),
    ['pdf-download:decision-desk', 'pdf-download:linkedin-excerpt']);
});

test('preview, frames, privacy signals and nonproduction hosts load no tracker', () => {
  for (const options of [{url: 'http://archosystem.com/'}, {url: 'https://preview.example/'},
    {url: 'file:///index.html'}, {url: 'http://localhost/'}, {gpc: true}, {dnt: '1'},
    {dnt: 'yes'}, {frame: true}, {preview: true}, {canonical: 'https://other.example/'}]) {
    const env = setup(options);
    assert.equal(env.scripts.length, 0, JSON.stringify(options));
  }
});

test('opt-out suppresses requests and unavailable storage does not break downloads', () => {
  for (const options of [{optOut: true}, {storageFails: true}]) {
    const env = setup(options); env.load(); env.click();
    assert.equal(env.requests.length, 0);
  }
});

test('hidden pages wait until visible and do not double count', () => {
  const env = setup({visibility: 'hidden'}); env.load();
  assert.equal(env.requests.length, 0);
  env.document.visibilityState = 'visible';
  env.dispatch('visibilitychange'); env.dispatch('visibilitychange');
  assert.equal(env.requests.length, 1);
});

test('SDK delay, failure and beacon fallback do not lose or interrupt valid clicks', () => {
  const delayed = setup(); delayed.click(); delayed.load();
  assert.equal(delayed.requests.length, 2);
  const failed = setup(); failed.scripts[0].onerror(); failed.click();
  assert.equal(failed.requests.length, 0);
  const fallback = setup({beaconFails: true}); fallback.load(); fallback.click();
  assert.equal(fallback.requests.length, 2);
});

test('all public HTML pages are wired once, PDF targets exist, and CSP remains narrow', () => {
  const html = [];
  function walk(dir) {
    for (const item of fs.readdirSync(dir, {withFileTypes: true})) {
      if (item.name.startsWith('.')) continue;
      const file = path.join(dir, item.name);
      if (item.isDirectory()) walk(file);
      else if (item.name.endsWith('.html')) html.push(file);
    }
  }
  walk(root);
  for (const file of html) {
    const text = fs.readFileSync(file, 'utf8');
    assert.equal((text.match(/src="\/analytics\.js\?v=20261211-01"/g) || []).length,
      path.basename(file) === '404.html' ? 0 : 1, file);
    if (file.includes('/magazine/')) assert.match(text, /href="\/privacy\/"/);
    if (text.includes('Content-Security-Policy') && !file.endsWith('/404.html')) {
      assert.match(text, /script-src 'self';/);
      assert.match(text, /connect-src https:\/\/archosystem\.goatcounter\.com\/count;/);
      assert.match(text, /img-src 'self' data: https:\/\/archosystem\.goatcounter\.com\/count;/);
    }
    for (const match of text.matchAll(/href="(\/magazine\/downloads\/[^"?#]+\.pdf)/g)) {
      assert.ok(fs.existsSync(path.join(root, match[1])), match[1]);
    }
  }
  assert.equal(html.length, 60);
});


test('Issue 02 campaigns stay separate and its PDF events are distinct', () => {
  const issue2 = 'https://archosystem.com/magazine/issue-02/';
  for (const content of ['launch_carousel', 'false_creek_heat', 'resource_connection', 'matched_hours', 'one_last_connection']) {
    const env = setup({url: issue2 + '?utm_source=linkedin&utm_medium=organic_social&utm_campaign=archo_issue_02&utm_content=' + content, canonical: issue2});
    env.load();
    const q = new URLSearchParams(env.requests[0].searchParams.get('q'));
    assert.equal(q.get('utm_campaign'), content === 'launch_carousel' ? 'archo_issue_02' : 'archo_issue_02__' + content);
    assert.equal(env.requests[0].searchParams.get('p'), '/magazine/issue-02/');
  }
  const env = setup({url: issue2, canonical: issue2}); env.load();
  env.click('/magazine/downloads/ARCHO_Issue_02_The_Hidden_Resource.pdf');
  env.click('/magazine/downloads/ARCHO_Issue_02_Decision_Desk_Worksheet.pdf');
  env.click('/magazine/downloads/ARCHO_Issue_02_LinkedIn_Carousel.pdf');
  assert.deepEqual(env.requests.slice(1).map(url => url.searchParams.get('p')), ['pdf-download:issue-02','pdf-download:issue-02-decision-desk','pdf-download:issue-02-linkedin-carousel']);
});
