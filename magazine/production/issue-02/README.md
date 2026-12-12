# ARCHO Issue 02 production

The Hidden Resource. Target release January 1, 2027. Current state: R02 editorial content approved and locked on 12 December 2026. Release files prepared; not public. Publication is held for the December 15 Vancouver Council-record check. Reminder: December 16 morning, America/New_York.

## Rebuild

Use Python 3.12 with WeasyPrint 70, PyMuPDF, Pillow, pikepdf and beautifulsoup4. Run from the repository root:

```sh
python magazine/production/issue-02/build.py --release
python magazine/production/issue-02/social.py
python magazine/production/issue-02/prepare_release.py
python magazine/production/issue-02/verify.py
node --test tests/analytics.test.cjs
```

`build.py --release` produces the prepared release PDF without the R02 preview label. R02 is the approved editorial baseline; `release-lock.json` records its commit and SHA-256 fingerprints. An evidence correction must be documented and the affected checks rerun before release. No script deploys, posts or schedules anything.

`content.py` is the editable editorial source. `source-register.json` records attribution and evidence boundaries. Generated `.html.source` files are print/review masters, not public HTML entry points. `private-review.html.source` belongs only in the owner-private review Site. The company site navigation uses its existing routes.

The Issue 01 PDF and articles are unchanged. The magazine landing page is updated only on this draft branch. Analytics changes preserve existing Issue 01 events and add separate Issue 02 events and campaign tags.

Cinematic images were created with the built-in image generation tool. Cover prompt: fictional winter waterfront city at blue hour, restrained conceptual cutaway of district-energy pipes beneath a street, midnight navy and amber palette, clear upper space for masthead, no text or logo. Opening prompt: fictional glazed district-energy plant beside a waterfront neighborhood at winter dusk, believable mechanical detail, no text or logo. Both are labeled conceptual; neither is a documented view of Vancouver or Kalundborg. Original generated PNGs are preserved as issue assets.

Tagged PDF output, English language metadata, bookmarks, links and text have been checked. Full independent PDF/UA certification has not been performed.
