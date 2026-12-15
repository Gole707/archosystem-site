/* Archo's limited website measurement. See docs/website-measurement.md. */
(() => {
  'use strict';

  // Archo-owned account confirmed on 11 December 2026; dashboard is private.
  const ENABLED = true;
  const ENDPOINT = 'https://archosystem.goatcounter.com/count';
  const HOSTS = ['archosystem.com', 'www.archosystem.com'];
  if (!ENABLED || window.__archoMeasurementStarted ||
      location.protocol !== 'https:' || !HOSTS.includes(location.hostname) ||
      window.top !== window.self || window.ARCHO_PREVIEW_PAGES ||
      navigator.globalPrivacyControl === true ||
      [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack]
        .some(value => value === '1' || value === 'yes')) return;

  // Use the authored public URL, never an arbitrary request path or search string.
  const canonical = document.querySelector('link[rel="canonical"]');
  let page;
  try {
    page = new URL(canonical.href);
    if (page.protocol !== 'https:' || !HOSTS.includes(page.hostname)) return;
  } catch (_) { return; }
  const pagePath = page.pathname;
  window.__archoMeasurementStarted = true;

  // Only these published campaign labels can leave the browser. Other query
  // values (including emails, names, search text and URL fragments) are omitted.
  const permittedCampaign = {
    utm_source: ['linkedin'],
    utm_medium: ['organic_social'],
    utm_campaign: ['archo_issue_01', 'archo_issue_02'],
    utm_content: ['launch_carousel', 'quincy_diagram', 'decision_desk_guide',
      'power_article', 'water_explainer', 'pearl_street_connection',
      'false_creek_heat', 'resource_connection', 'matched_hours', 'one_last_connection']
  };
  const query = new URLSearchParams(location.search);
  const campaign = new URLSearchParams();
  for (const [key, values] of Object.entries(permittedCampaign)) {
    const value = query.get(key);
    if (values.includes(value)) campaign.set(key, value);
  }

  // GoatCounter groups by campaign, not utm_content. Translate only the known
  // follow-up tags to named subcampaigns so individual posts are distinguishable.
  const postContent = campaign.get('utm_content');
  const issueCampaign = campaign.get('utm_campaign');
  if (['archo_issue_01', 'archo_issue_02'].includes(issueCampaign) && postContent &&
      postContent !== 'launch_carousel') {
    campaign.set('utm_campaign', issueCampaign + '__' + postContent);
  }

  let referrer = '';
  try {
    const from = new URL(document.referrer);
    const host = from.hostname.toLowerCase();
    if (['http:', 'https:'].includes(from.protocol) && !HOSTS.includes(host)) {
      const linkedin = host === 'linkedin.com' || host.endsWith('.linkedin.com') ||
        host === 'lnkd.in';
      referrer = 'https://' + (linkedin ? 'www.linkedin.com' : host) + '/';
    }
  } catch (_) { /* Direct or suppressed referrer. */ }

  const downloads = {
    '/magazine/downloads/ARCHO_Issue_01_The_World_Behind_AI.pdf':
      ['pdf-download:issue-01', 'PDF click: ARCHO Issue 01'],
    '/magazine/downloads/ARCHO_Decision_Desk_Worksheet.pdf':
      ['pdf-download:decision-desk', 'PDF click: Decision Desk worksheet'],
    '/magazine/downloads/ARCHO_LinkedIn_Document_Excerpt.pdf':
      ['pdf-download:linkedin-excerpt', 'PDF click: LinkedIn excerpt'],
    '/magazine/downloads/ARCHO_Issue_02_The_Hidden_Resource.pdf':
      ['pdf-download:issue-02', 'PDF click: ARCHO Issue 02'],
    '/magazine/downloads/ARCHO_Issue_02_Decision_Desk_Worksheet.pdf':
      ['pdf-download:issue-02-decision-desk', 'PDF click: Issue 02 Decision Desk worksheet'],
    '/magazine/downloads/ARCHO_Issue_02_LinkedIn_Carousel.pdf':
      ['pdf-download:issue-02-linkedin-carousel', 'PDF click: Issue 02 LinkedIn carousel']
  };
  const pending = [];
  let ready = false;
  let failed = false;
  const count = data => {
    if (failed) return;
    if (!ready) {
      if (pending.length < 10) pending.push(data);
      return;
    }
    try { window.goatcounter.count(data); }
    catch (_) { /* Measurement must never interrupt navigation. */ }
  };
  const click = event => {
    if (event.defaultPrevented ||
        (event.type === 'click' && event.button !== 0) ||
        (event.type === 'auxclick' && event.button !== 1)) return;
    const anchor = event.target.closest && event.target.closest('a[href]');
    if (!anchor) return;
    let url;
    try { url = new URL(anchor.href, location.href); } catch (_) { return; }
    if (url.origin !== location.origin || !downloads[url.pathname]) return;
    const [path, title] = downloads[url.pathname];
    count({ path, title, event: true, no_session: true, referrer: pagePath });
  };
  document.addEventListener('click', click);
  document.addEventListener('auxclick', click);

  window.goatcounter = { endpoint: ENDPOINT, no_onload: true, no_events: true };
  const script = document.createElement('script');
  script.src = '/assets/vendor/goatcounter-2026-12-11.js';
  script.async = true;
  script.onload = () => {
    const counter = window.goatcounter;
    if (typeof counter.get_data !== 'function' || typeof counter.count !== 'function') {
      failed = true;
      pending.length = 0;
      return;
    }
    // The upstream client includes location.search by default. Strip it before
    // any request; retain only the explicit campaign allowlist, and omit screen size.
    const getData = counter.get_data;
    counter.get_data = vars => {
      const data = getData(vars);
      data.q = campaign.size ? '?' + campaign.toString() : '';
      delete data.s;
      return data;
    };
    ready = true;
    let viewed = false;
    const pageview = () => {
      if (viewed || document.visibilityState === 'hidden' ||
          document.visibilityState === 'prerender') return;
      viewed = true;
      document.removeEventListener('visibilitychange', pageview);
      count({ path: pagePath, title: document.title, referrer });
    };
    document.addEventListener('visibilitychange', pageview);
    pageview();
    pending.splice(0).forEach(count);
  };
  script.onerror = () => { failed = true; pending.length = 0; };
  document.head.appendChild(script);
})();
