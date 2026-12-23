# W3-Q01 — Public Experience Reference Review

Review date: **2026-12-22, America/New_York**. Governing charter: [ARCHO-Q01](ARCHO-Q01.md).

## Decision

Retain the W3-R03E arrival, restrained visual identity and three question-led entrances. Concentrate the next substantial development effort on the active exploration workspace, explanatory content, navigation between exploration and publications, and a precise institutional account of ArchoSystem.

The baseline establishes a credible direction. It does not yet deliver a consistently refined public experience. The main weakness is the distance between a visitor's question and its useful answer, particularly on small screens. Additional element identities or datasets would not resolve that weakness.

This record distinguishes observed baseline findings from corrections in the current development candidate. Candidate implementation is not visual acceptance. No weighted score is used, and this review does not authorize production deployment or a merge.

## Evidence and method

| Item | Reference |
| --- | --- |
| Reviewed baseline | `daf8078e2d07dbded280f7f9818a0bdf98c55eea` |
| Development branch | `web3/public-intelligence-lab` |
| Production main, verified unchanged | `db3ef58fc6ff6c0b394a788953d60cdb7e540f1a` |
| Baseline qualification | [GitHub Actions run 51206063768](https://github.com/Gole707/archosystem-site/actions/runs/51206063768), completed successfully; 12 recorded check groups passed |
| Baseline artifact | `17609662612`, `archo-public-lab-daf8078e2d07dbded280f7f9818a0bdf98c55eea` |
| Verified archive SHA-256 | `f56fe9e53ee1dc34de9a5748abf8ffe4527f096ad791ed5ffe83ef082813cbb7` |
| Local archive name | `ARCHO_W3_R03E_QA09.zip`, 116,785,321 bytes |
| Baseline browser scope | Chromium 134.0.6998.35; emulated viewports and software WebGL |
| Corrected candidate commit | Pending final qualification record |
| Corrected candidate evidence | Pending final run and capture-manifest reference |

The review inspected actual baseline screenshots at 1440×900, 768×1024, 390×844 and 320×568, with additional image-byte checks across the archive. It also inspected the local navigation, content and qualification changes. Public reference pages below informed information architecture and editorial decisions; their rendered layouts were not independently audited.

### Evidence defect discovered during review

All **29 baseline PNGs taller than 8,192 pixels** repeat their opening content at vertical position 8,192: 27 match the first 100 RGB rows exactly; `844x390-glance.png` and `844x390-globe.png` match all 78 available tail rows. The affected groups contain nine images at 320px width, eight at 390px, seven at 768px and five at 844px. For example, `390x844-matter.png` is 390×9915 and repeats the header and hero where lower content should appear. This is a confirmed capture defect. Those image portions cannot substantiate visual acceptance.

Some desktop full-page images also place the sticky observer far below the start of the adjacent material content. That alone does not prove a live layout defect: sticky positioning and the capture's scroll state need viewport-level verification. The revised evidence method therefore captures named states at actual viewport dimensions and records their scroll positions, selected state and image hashes.

## Confirmed baseline findings

| ID | Observation and evidence | Disposition |
| --- | --- | --- |
| Q01-V01 | Long screenshots repeat content at 8,192px; affected image bytes were compared directly. | Replace the affected evidence method; retain baseline files as historical evidence with this limitation. |
| Q01-V02 | Arrival screenshots display “Geographic overlays are not yet admitted” despite implemented ocean and population layers. | Correct stale default and reference copy. |
| Q01-V03 | `1440x900-matter.png` clips the periodic table horizontally inside a narrow sidebar; the continuation is not clearly explained. | Give Matter more desktop width, explain horizontal browsing and retain the element selector. |
| Q01-V04 | At 390px, arrival is 7,352px tall and the Matter state 9,915px. Several introductions and controls precede the material answer in document order. | Shorten mobile entrances and ensure guided links reveal and focus their destination. Page height is evidence of reading burden, not by itself a functional failure. |
| Q01-V05 | Matter's relationship detail exposes `author_candidate; edge-specific primary-source review pending` and repeats its boundary immediately below. | Use plain public review language while keeping the underlying classification and limitation. |
| Q01-V06 | The 320px institutional capture begins mid-card; the 390px capture omits most of the section introduction. | Capture the section entry and lower contact area separately. |
| Q01-V07 | The 320×568 arrival clips the primary entry button at the viewport bottom. | Reduce small-screen hero spacing without shrinking reading text. |
| Q01-V08 | Earth artwork appears in the hero, journey card and observer; Matter imagery repeats in its card and working panel. Many sections share the same rectangular treatment. | Remove redundant imagery from the active task and develop a clearer rhythm between introduction, exploration and reading. |

The arrival is the strongest part of the baseline: a recognizable Earth image, deliberate title hierarchy, a useful primary action and a visible illustration credit. The three questions explain why to explore. Tablet image-and-text cards use their available width well. The institutional grouping into Intelligence, Engineering and Relationship is understandable and appropriately restrained.

Source inspection also confirmed a navigation defect: an unrecognized section hash selected the default Earth perspective. Reading or About navigation could therefore reset the visitor's chosen perspective. Guided entrances also lacked an explicit reveal-before-focus sequence and could request a metric before its asynchronous reference data was ready. These are functional continuity findings, separate from screenshot judgments.

## Corrections in the development candidate

The local candidate retains the arrival and shared observation owner. It preserves the active perspective across section navigation, adds return-to-exploration links, reveals destinations before moving focus, and queues guided metric selection until references are ready. Loading and unavailable states remain explicit.

The candidate hides the empty selected-reference panel, places orientation controls behind a disclosure, shortens the small-screen hero and question cards, removes the duplicate Matter image, and allocates more width to Matter on larger desktops. The periodic table gains browsing instructions and one keyboard entry point with arrow-key movement, so leaving it does not require passing through 118 buttons.

Public relationship labels now describe material origin, transformation, component and engineering application. The independent-review limitation remains visible in readable language. Institutional copy explicitly distinguishes the founder's documented project role from ArchoSystem's development-stage technology; it does not transfer all prior project experience into company delivery claims.

Qualification changes replace long full-page images with viewport captures and a contextual manifest, and record source hashes and whether the working tree was modified. The final candidate run and visual rereview must substantiate these changes before their findings are marked closed. No additional data scope or independent scientific validation is claimed by this correction pass.

## Public reference framework

These references contribute principles, not copied imagery, text, code or branding. Accessed for this review on 2026-12-22.

| Primary reference | Observed editorial structure | Application to Archo |
| --- | --- | --- |
| [NASA Earth Observatory Explorer](https://science.nasa.gov/earth/earth-observatory/explorer/) | Location leads to an image preview and a story. Instructions explain the interaction, and a scope note identifies stories absent from the map. | Let geographic exploration lead to an intelligible explanation and further reading. Keep coverage limitations close to the visualization. |
| [Our World in Data — FAQs and User Guidelines](https://ourworldindata.org/faqs) | Source attribution accompanies data; the guidance distinguishes original providers, processing and reuse terms. | Keep authority, transformation, date and interpretation attached to the displayed value. A source link alone should not blur UN global references with World Bank country estimates. |
| [Royal Society of Chemistry — Copper](https://periodic-table.rsc.org/element/29/copper) | Element identity connects to uses, natural abundance, history, glossary and references. | Make each selected material journey explain something useful beyond its symbol. Identity coverage and reviewed application depth remain separate promises. |
| [Arup — Research](https://www.arup.com/en-us/services/research/) | A capability description is accompanied by specific research examples and a contact route. | Connect Archo's institutional statements to clearly attributed public examples, maturity and a practical inquiry path. Do not imitate the scale or claims of another institution. |

## ARCHO-Q01 gate disposition

| Gate | Current assessment | Required evidence still open |
| --- | --- | --- |
| Q01 — Visual identity | Direction retained; baseline visual findings recorded; candidate corrections awaiting rereview. | Corrected desktop/tablet/mobile captures and owner judgment. |
| Q02 — Scientific integrity | Scope distinctions retained; this is an experience review. | Independent source reconciliation, element transcription comparison and relationship-specific review. |
| Q03 — Functional depth | Baseline automated journeys passed; navigation defects identified and addressed in candidate code. | Exact candidate regression results and an unbriefed visitor walkthrough. |
| Q04 — Content quality | Question-led entrances and publication bridges are useful; working explanations remain uneven in depth. | Editorial review of complete journeys and prioritized content expansion. |
| Q05 — Usability and accessibility | Responsive, focus and keyboard corrections are implemented candidates. | Candidate tests, screen-reader/manual review and physical-device checks. |
| Q06 — Performance and resilience | Existing local-asset and fallback approach retained. | Performance targets and measured results on defined devices/networks. |
| Q07 — Institutional credibility | Clearer founder/company and research/product distinctions proposed. | Claims and portfolio attribution review; representative inquiry walkthrough. |
| Q08 — System continuity | Shared observation ownership and public routes retained; perspective continuity corrected in candidate code. | Regression evidence and consistent navigation through linked public destinations. |
| Q09 — Release evidence | Exact baseline identified; screenshot defect disclosed; replacement evidence pending. | Final immutable candidate manifest, remaining release checks and explicit owner release authorization. |

An automated pass does not close the independent scientific, accessibility, physical-device or owner review items.

## Next major development objective

**Make the active workspace and its connected public destinations feel like one institution.** Preserve the strong arrival, then bring useful explanation and a clear next action ahead of advanced controls.

First, refine the Earth, People and Matter working states at real reading sizes. Give each state a clear question, useful answer, evidence path and next step. Provide space for a material journey without making Earth context compete with its content. Treat dense controls as optional tools rather than the default introduction.

Second, unify movement through exploration, the Copper article, publications, portfolio, company and contact. A visitor should understand where they are, why a link is useful and how to resume exploration. Existing public destinations need their own content and visual continuity review; this page alone cannot establish that the whole site is unified.

Third, strengthen institutional presentation with selected, accurately attributed examples. Identify the founder's actual role in portfolio work and distinguish ArchoSystem research, prototype development and available capabilities. Let evidence and practical engineering questions establish credibility.

Owner review should settle the desired balance between persistent Earth visibility and deep material reading, the visual rhythm of the working states, and which public portfolio examples best support the institutional narrative. These are concrete design decisions for review of the corrected candidate, not reasons to postpone routine fixes. Completion evidence should show an unbriefed visitor entering a question, finding an explanation and source, following a relevant publication, returning to exploration, and locating the company and inquiry path across desktop, tablet and mobile.
