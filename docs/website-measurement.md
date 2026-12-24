# Archo website measurement

Status: enabled for production. The Archo-owned account and exact count endpoint
were confirmed on 11 December 2026. The dashboard is private (logged-in users
only). Deployment and live event verification follow the checks below.

Account owner: goran@archosystem.com. Account name: `archosystem`.
Dashboard: https://archosystem.goatcounter.com/
Collection settings: sessions and referrers enabled; individual pageviews,
browser/OS, screen sizes, country, region and languages disabled.
No password or API key belongs in this repository.

## Activation

1. Finish signup at https://www.goatcounter.com/signup and any email verification.
   Keep the dashboard private. Use the free hosted service, with no paid add-on.
2. Verify the resulting account's exact `/count` endpoint. If the requested
   name is unavailable, update `ENDPOINT` in `analytics.js` and the HTML CSP
   `connect-src`/`img-src` entries to the actual account, then rerun checks.
3. In the account settings, disable collection of locations, browser/OS,
   languages, screen sizes and individual pageview records where available.
   Keep page paths, referring websites and campaigns. The client already
   omits screen size and limits the fields below.
4. Set `ENABLED = true` in `analytics.js`. Run `node --test tests/analytics.test.cjs`
   and `git diff --check`. Merge and let GitHub Pages deploy.
5. Verify the deployed script and the issue/worksheet PDFs still return 200.
   Visit the issue normally and click the PDF. Confirm both the page visit
   and `pdf-download:issue-01` appear in the private dashboard. Check a tagged
   LinkedIn visit appears in Sources/Campaigns. Exclude known setup/test traffic
   when reviewing the launch baseline; do not invent earlier visitor data.
6. Edit only the URL in the existing ArchoSystem company carousel post to the
   tagged link below. Preserve its text, PDF and original publication.

## What to read in the dashboard

| Question | Report |
| --- | --- |
| Are people visiting the magazine? | Pages beginning `/magazine/` |
| Which stories get visits? | Individual `/magazine/issue-01/…/` page paths |
| Are people opening the issue PDF? | Event `pdf-download:issue-01` (total clicks) |
| Are people opening the worksheet? | Event `pdf-download:decision-desk` |
| Is LinkedIn sending visitors? | Referrer `www.linkedin.com`, source `linkedin`, campaign `archo_issue_01` |

Page visits do not prove reading, and unique visitors are estimates. PDF events
count link activations, not completed downloads. Opening a PDF URL directly,
reading the LinkedIn carousel, declining tracking, blocking scripts, or using
a browser privacy signal can leave no website event. Direct PDF traffic cannot
be measured by this client-only GitHub Pages integration. Historical traffic
cannot be recovered. Keep the dashboard private; no public visitor counter.

## LinkedIn launch URL

https://archosystem.com/magazine/issue-01/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=archo_issue_01&utm_content=launch_carousel

This is an attribution label, not a personal tracking ID. Archo only transmits
the campaign values explicitly allowed in `analytics.js`; add future issue
labels there when needed. Labels are recorded on the landing page and clicks
from that page. No cross-page marketing identifier is stored, so a later PDF
click after navigating elsewhere is not guaranteed to retain the campaign.

## Implementation and privacy

- Every public HTML page except the 404 page loads one deferred first-party
  `analytics.js`. It runs only on the production HTTPS host, outside frames.
- The authored canonical URL supplies the page path. Query strings and
  fragments are excluded except the four approved UTM label values.
- External referrers are reduced to hostnames; LinkedIn subdomains and its
  short link domain are grouped together. Internal referrers are omitted for
  pageviews; PDF events identify the public page where the click occurred.
- No form contents, email addresses, screen sizes, cookies or persistent
  marketing IDs are sent by Archo's measurement code. GoatCounter receives
  connection metadata as described in its privacy documentation.
- Do Not Track, Global Privacy Control, and the GoatCounter opt-out are honored.
  For the owner, visiting `https://archosystem.com/#toggle-goatcounter` toggles
  the `skipgc` preference in that browser. A different browser needs its own
  preference; browser privacy signals take precedence.
- The SDK is loaded from Archo's own origin. CSP allows only the account's
  `/count` endpoint for analytics traffic on pages with an existing CSP.
  The magazine's existing style/script policy is otherwise unchanged.
- SDK load errors and count errors do not block links. Click listeners never
  prevent navigation. Middle-button activations are included; right-clicks
  and cancelled clicks are not. Repeated clicks are counted as separate events.
- PDF links on the website are allowlisted. Other files and external downloads
  are not automatically tracked.

## Upstream client

`assets/vendor/goatcounter-2026-12-11.js` is an unmodified snapshot of the
official https://gc.zgo.at/count.js, retrieved 11 December 2026. It retains the
upstream ISC license notice. The adapter disables automatic collection and
strips the SDK's default raw-query and screen-size fields before any request.
When updating the SDK, rerun the payload privacy and navigation tests.

Official references:

- https://www.goatcounter.com/help/js
- https://www.goatcounter.com/help/events
- https://www.goatcounter.com/help/campaigns
- https://www.goatcounter.com/help/privacy
- https://www.goatcounter.com/help/csp

## Rollback

Set `ENABLED = false` and redeploy; this stops SDK loading and collection without
changing magazine links. If analytics is removed permanently, update the
privacy page and remove the endpoint from CSP.

## Issue 01 follow-up posts — 12 December 2026

The scheduled company-page batch uses the existing `linkedin` / `organic_social` / `archo_issue_01` campaign and five additional allowlisted content values: `quincy_diagram`, `decision_desk_guide`, `power_article`, `water_explainer`, and `pearl_street_connection`. Unknown query values continue to be discarded. These labels identify arrivals from individual post links; they do not establish that a reader completed an article or download.

GoatCounter's Campaigns widget groups by `utm_campaign`, not `utm_content` (https://www.goatcounter.com/help/campaigns). For these five allowlisted follow-up links, the adapter therefore reports campaign names `archo_issue_01__quincy_diagram`, `archo_issue_01__decision_desk_guide`, `archo_issue_01__power_article`, `archo_issue_01__water_explainer`, and `archo_issue_01__pearl_street_connection`. The launch remains `archo_issue_01`. This changes only the sanitized analytics payload, not the visitor's URL or the page path. No arbitrary content value can create a campaign.


## Issue 02 release preparation

The Issue 02 branch adds the `archo_issue_02` campaign and three distinct PDF-click events: `pdf-download:issue-02`, `pdf-download:issue-02-decision-desk`, and `pdf-download:issue-02-linkedin-carousel`. Follow-up content labels are translated into `archo_issue_02__<content>` campaigns, using the same limited allowlist as Issue 01. Private review URLs do not send analytics. These changes become live only after release approval and deployment.
