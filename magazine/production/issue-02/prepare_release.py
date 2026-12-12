from pathlib import Path
import json, shutil, html
ROOT=Path(__file__).resolve().parents[3];PROD=Path(__file__).parent
OUT=ROOT/'magazine/downloads';A=ROOT/'magazine/assets/issue-02'
launch='https://archosystem.com/magazine/issue-02/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=archo_issue_02&utm_content=launch_carousel'
posts=[dict(id='launch_carousel',date='2027-01-01',time='09:00',timezone='America/New_York',status='draft_not_scheduled',format='PDF document',asset='ARCHO_Issue_02_LinkedIn_Carousel.pdf',title='ARCHO Issue 02 — The Hidden Resource',caption='''A warm drain. An industrial residue. A useful connection waiting to be examined.

ARCHO Issue 02 — The Hidden Resource is now available.

We follow sewage heat into Vancouver’s False Creek utility, then look at selected exchanges of energy, water and materials in Kalundborg, Denmark.

What makes those connections useful? The issue examines the equipment, the boundaries, the operating responsibilities—and the hours when a resource is actually needed. We also follow what happens when an industrial relationship changes.

Inside: two cases, original diagrams, a worked example, the ARCHO Decision Desk—and a final connection to Zürich in 1938.

Read or download the issue:
'''+launch+'''

#Infrastructure #DistrictEnergy #IndustrialSymbiosis'''),
 dict(id='false_creek_heat',date='2027-01-04',time='09:00',timezone='America/New_York',status='draft_not_scheduled',format='Image',asset='ARCHO_Issue_02_False_Creek.png',caption='''Your shower ends. The heat keeps moving.

Vancouver’s False Creek utility captures heat from sewage to help supply buildings with heating and hot water.

The key distinction: heat crosses equipment boundaries. The sewage, district water and domestic water remain separate.

Our new issue follows that connection and explains the role of electricity, heat exchangers, building interfaces and backup.

Read the case:
https://archosystem.com/magazine/issue-02/the-heat-we-send-down-the-drain/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=archo_issue_02&utm_content=false_creek_heat

Source: City of Vancouver. The graphic is an original, simplified ARCHO explanation.

#Infrastructure #DistrictEnergy'''),
 dict(id='matched_hours',date='2027-01-07',time='09:00',timezone='America/New_York',status='draft_not_scheduled',format='Image',asset='ARCHO_Issue_02_Matched_Hours.png',caption='''A useful resource needs a useful time.

In this hypothetical example, a 1 MW heating connection delivers 2,000 MWh when supply and demand overlap for 2,000 hours. With only 1,000 matched hours, it delivers 1,000 MWh.

Same output capacity. Different annual use.

That is why a resource assessment needs time-aligned source and demand records, not just annual totals.

The ARCHO Decision Desk includes the worked example and a blank worksheet:
https://archosystem.com/magazine/issue-02/decision-desk/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=archo_issue_02&utm_content=matched_hours

Illustrative figures, not Vancouver or Kalundborg measurements. No payback or savings is implied.

#Infrastructure #EnergyEfficiency''')]
(PROD/'linkedin-posts.json').write_text(json.dumps(posts,indent=2,ensure_ascii=False))
shutil.copy(A/'linkedin-slide-02.png',OUT/'ARCHO_Issue_02_False_Creek.png')
shutil.copy(A/'linkedin-slide-05.png',OUT/'ARCHO_Issue_02_Matched_Hours.png')
md='''# ARCHO Issue 02 — Publishing packet\n\n**The Hidden Resource**\nWater, heat and materials—and the value we overlook.\n\nStatus: R02 editorial content approved and locked on 12 December 2026. Release files prepared; publication held for the Vancouver Council check. Not published or scheduled. Target: January 1, 2027. All proposed times are Eastern. Company page only: ArchoSystem.\n\n## Release assets\n\n- 17-page issue PDF, with selectable text, bookmarks, source links and tagged document structure.\n- Eight matching web articles, Issue 02 landing page and updated magazine landing page.\n- Decision Desk worksheet in PDF and editable Markdown.\n- Six-slide LinkedIn launch document, plus two follow-up image posts.\n- Source register and reproducible production files.\n\n## Release sequence\n\n1. COMPLETE: R02, including the publisher note and closing page, approved and locked on 12 December 2026. Editorial baseline: commit 1b864f71f3055b572609226f30dc166a2017c490; see release-lock.json.\n2. PENDING: Recheck the Vancouver December 15 Council record before release. A reminder is set for the morning of December 16, Eastern time. The current issue cites a November 18 staff report and does not claim adoption of its proposals. Its 2026 performance figure remains a forecast unless a final result is available.\n3. COMPLETE: Release PDF generated without the R02 preview label. Rebuild only with `python magazine/production/issue-02/build.py --release`; re-run layout/link checks after an evidence correction. Preserve the approved editorial baseline.\n4. Publish website files and verify the public issue, article, source and PDF URLs. Preview URLs must not be used in LinkedIn captions.\n5. Publish or schedule the company-page launch document after the public reading/download paths work. Target January 1, 2027, 9:00 a.m. ET; this is the chosen release date, not a claim about optimal holiday reach.\n6. Schedule the two prepared follow-ups. Existing December Issue 01 posts remain unchanged.\n7. Review issue-page visits, the issue PDF-click event and the tagged LinkedIn campaigns after seven days. PDF clicks indicate interest; they do not prove a completed read.\n\nNo personal-profile posts, newsletter signup, subscriptions or paid boosts are included.\n\n## Measurement labels\n\nCampaign: `archo_issue_02`. Launch content: `launch_carousel`. Follow-up content: `false_creek_heat`, `matched_hours`. Issue downloads: `pdf-download:issue-02`. Worksheet downloads: `pdf-download:issue-02-decision-desk`.\n\n## Editorial and production notes\n\nPrimary sources and participant claims are identified. No interviews, partner endorsements or independent performance audit are claimed. Both cinematic images are AI-generated conceptual settings. Numerical examples are explicitly hypothetical. The PDF has tags, language metadata, bookmarks, text and image descriptions; independent PDF/UA conformance certification has not been performed.\n\n'''
for post in posts:
 md+=f'## {post["date"]}, {post["time"]} ET — {post["format"]}\n\nAsset: `{post["asset"]}`\n\n'+post['caption']+'\n\n'
(OUT/'ARCHO_Issue_02_Publishing_Packet.md').write_text(md.rstrip()+'\n')
# Private review page, never part of the public release.
slides=''.join(f'<figure><img src="/magazine/assets/issue-02/linkedin-slide-{i:02}.png" alt="LinkedIn carousel slide {i}"><figcaption>Slide {i} of 6</figcaption></figure>' for i in range(1,7))
postshtml=''.join(f'<section><h2>{q["date"]} · {q["format"]} · draft</h2><p>Proposed 9:00 a.m. Eastern. Not scheduled.</p><pre>{html.escape(q["caption"])}</pre></section>' for q in posts)
review=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Issue 02 — Release Review | ARCHO</title><link rel="stylesheet" href="/magazine/assets/issue-02/issue-02.css"><style>.slide-grid{{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}}.slide-grid figure{{margin:0}}pre{{white-space:pre-wrap;font:inherit;font-size:16px;line-height:1.6;background:#10212c;padding:24px}}.review-posts section{{border-top:1px solid #34404a;margin-top:40px;padding-top:10px}}@media(max-width:720px){{.slide-grid{{grid-template-columns:1fr 1fr}}}}</style></head><body><header class="site-header"><a class="brand" href="/magazine/"><img src="/magazine/assets/archo-logo.png" alt="ArchoSystem emblem">ARCHO SYSTEM</a><span>PRIVATE RELEASE REVIEW</span></header><main id="main" class="wrap"><p class="eyebrow">ISSUE 02 / TARGET: JANUARY 1, 2027</p><h1>The hidden resource.</h1><p class="deck">The complete issue, website reading edition and LinkedIn package, together for review.</p><p>17 pages · Two cases + a historical connection · Original diagrams · Thirteen sources. This preview has not been published to archosystem.com or scheduled on LinkedIn.</p><div class="actions"><a class="button primary" href="/magazine/issue-02/">Preview the website edition</a><a class="button" href="/magazine/downloads/ARCHO_Issue_02_The_Hidden_Resource.pdf">Read the full PDF</a><a class="button" href="/magazine/downloads/ARCHO_Issue_02_The_Hidden_Resource.pdf" download>Download the PDF</a></div><div class="actions"><a class="button" href="/magazine/downloads/ARCHO_Issue_02_Decision_Desk_Worksheet.pdf">Decision Desk worksheet</a><a class="button" href="/magazine/downloads/ARCHO_Issue_02_Publishing_Packet.md" download>Publishing packet and captions</a></div><section><p class="eyebrow">R02 APPROVED · RELEASE HELD</p><h2>A stronger last connection.</h2><p>Zürich, 1938: a cold river, a warm council chamber, and a practical reason to connect them.</p><div class="actions"><a class="button" href="/magazine/issue-02/one-last-connection/">Read the new back cover</a><a class="button" href="/magazine/downloads/ARCHO_Issue_02_Comprehensive_Review_R02.md" download>Comprehensive review</a></div><img src="/magazine/assets/issue-02/last-connection.svg" alt="Interpretive illustration of Zürich’s Rathaus and its river heat connection"></section><h2>LinkedIn launch document</h2><p>Prepared for the ArchoSystem company page. Six slides, with the full issue linked from the caption.</p><div class="actions"><a class="button" href="/magazine/downloads/ARCHO_Issue_02_LinkedIn_Carousel.pdf">Open the carousel PDF</a></div><div class="slide-grid">{slides}</div><div class="review-posts">{postshtml}</div><h2>Before public release</h2><p>R02 is approved and the release PDF is prepared. Recheck the December 15 Vancouver Council record, resolve any necessary factual update and verify public reading/download URLs before the LinkedIn launch. No changes to your personal profile or existing scheduled posts are included.</p></main><footer class="footer"><span>ARCHO SYSTEM · Private review</span><a href="/magazine/issue-01/">Issue 01</a></footer></body></html>'''
(PROD/'private-review.html.source').write_text(review)
print('Prepared publishing packet, captions, follow-up images and private review hub')
