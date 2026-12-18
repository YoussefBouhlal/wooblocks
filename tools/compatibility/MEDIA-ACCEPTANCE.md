# Media And Catalog Screening

## Status And Authorization

Design confirmed on 2026-12-14. The manual-only workflow and local harness are
implemented; no browser/platform pass or release acceptance is claimed.
PR #35 was merged at `4ecfe798f1401b67342ae351550e0e565defbf70`; run
`49313738931` screened that revision and failed all six jobs. Local corrections
load core compatibility functions in the isolated parser test and make the
unreachable-image fixture select a 404 under plain permalinks. These corrections
have not been screened in CI. Follow-up publication and workflow dispatch require
separate authorization. Do not run the
fixture or browser runner against Local. Payment acceptance remains deferred.

PR #36 subsequently merged as `c6f64c6404a7fa99b66885bf3d750277c288ef20`.
Run `49320839140` screened that exact revision: contract tests passed on all six
platforms, including PHP 7.4, and completed fault checkpoints recorded exact
404 responses. All six jobs still failed. Publishing verification rejected
negative transfer sizes on browser-local blob scripts; commerce stopped while
checking a variation image against the first gallery image rather than the
active slide. Local follow-up corrections classify local resources explicitly
and read the active gallery slide. They have not been screened in CI.

In-memory replay of all four publishing artifacts with only local-resource
accounting corrected reaches the unchanged horizontal-overflow gate and fails.
The WordPress 7.1.5 / PHP 8.3 artifact records maximum overflow of 580 CSS pixels
on the 1280px post visit and zero on its other five visits. Its settled screenshot
is 1280px wide, and its footer anchor records 1193px maximum movement.

A controlled integrated-browser reproduction uses the actual seed fault markup
in a centered 760px column, with the image response held open before returning
404. The original plain image reserves 1600px while pending, reproducing 580px
desktop overflow, then collapses on error and moves the footer by 1185.5px. At
390px the same controlled pending response produces 1230px overflow. These are
synthetic reproduction measurements, not new measurements of the CI page.
The local seed correction gives only the deliberate fault image responsive
width and an explicit 4:3 aspect ratio, retaining its 1600 x 1200 attributes,
alt text, and exact missing URL. The same pending-to-404 probe then records zero
overflow and zero footer movement at both widths. A source-backed regression
checks the actual seed markup for those geometry declarations and its core 404
selection. No theme stylesheet, layout threshold, observer, or recorded CI
measurement is changed. This establishes a fixture-level mechanism, not a
general guarantee for arbitrary merchant-supplied broken-image markup. The
original CI DOM was not captured, so fresh full-page screening must confirm the
correction and expose any remaining shifts or overflow; acceptance is pending.

The failed run's variation DOM was not retained. Active-slide regression tests
and in-memory execution of the native existing-thumbnail path from both pinned
WooCommerce releases support the selector correction, but do not replace fresh
commerce screening. No further publication or dispatch is implied by these notes.

The workflow is independent of required Theme Checks. It installs disposable
WordPress and MySQL, copies runtime theme files from the checked-out revision,
and uses Chromium through Playwright 1.56.1. It does not install Stripe or submit
orders. No existing diagnostic exception is extended to this matrix.

### Latest Screening And Local Catalog Correction

PR #37 merged as `cb4d52553e048c13dabd37e43bdb08eaf325f806`.
Run `49331556428` screened that exact revision and failed all six jobs. All 96
planned collection visits completed, with zero recorded horizontal overflow,
valid transfer sizes, completed variation actions, and exact injected 404
evidence. Collection completion is not route or platform acceptance. Image
suitability and anchor movement still fail; independent clean diagnostics,
resource-growth acceptance, asset-overhead review, and visual acceptance remain
unestablished.

Further inspection of the WooCommerce 11.0.2 synthetic artifact shows that Shop
and the supposed later catalog page both redirect to `?post_type=product` with
HTTP 200. The Shop-page redirect discards `paged=2`. Their 16-product listings
are identical at both widths and both catalog sizes. Thus these completed
visits did not establish later-page coverage. Merely accepting their HTTP 302
responses would hide that fixture defect.

The local seed now builds both catalog routes from the native product archive
link and adds `paged=2` to that archive for page two. A source-backed regression
evaluates the actual seed assignments without database access. The acceptance
gate additionally rejects page-two listings containing first-page products at
the same profile and viewport. The deterministic fixture uses unique product
names and stable sorting. Both regressions failed before their corresponding
corrections; all 43 local media contract tests then passed. HTTP failure rules,
request/byte accounting, and layout/image thresholds are unchanged.

These local corrections have not been published or screened in CI. They do not
establish correct native pagination on any matrix platform; a fresh exact-SHA
screen must exercise the corrected routes and the stronger listing gate.

### Attribution Evidence Added Locally On 2026-12-15

In-memory replay through the actual image-selection helper reproduces all 23
unsuitable-image entries in the WooCommerce 11.0.2 baseline profile. The selected
URLs have unambiguous inventory dimensions; duplicate candidate URLs do not
explain these failures. Examples include 1800px imagery rendered at about 595px,
600px square sources rendered at about 149px or 88px, and 100px thumbnails
rendered at about 149px. These observations alone do not attribute the failures
to the theme, native gallery behavior, or collector semantics.

The previous artifacts do not retain DOM roles, responsive-source hints, or
anchor peak timing. The local collector now records image context at the settled
initial checkpoint before interactions and at the existing final checkpoint:
gallery slide/thumbnail, zoom or content role; active-slide marker; sizes and
srcset attributes; natural dimensions; completion state; and rendered geometry.
The initial checkpoint remains after the ten-second settling wait, not before
image selection or gallery initialization. These snapshots cannot reconstruct
an earlier browser source-selection decision. Inactive and offscreen gallery
images are still included under the original nonzero-width rule.

Anchor evidence now records elapsed time, font/loading state, pending-image
count, and presence of the native gallery viewport when displacement reaches a
new maximum. These are diagnostic correlations, not proof of causality. The
DOMContentLoaded baseline, maximum-displacement calculation, two-pixel limit,
CLS collection, and image-selection/original-download rules remain unchanged.
Focused tests exercise the actual image collector and observer, including
preservation of the original anchor baseline and maximum. All 45 local media
contract tests and scoped JavaScript lint pass.

No browser/platform pass is claimed for these additions. Further attribution
requires new screening evidence; the existing artifacts cannot supply fields
that were never collected. Publication, merge, and fresh workflow dispatch
remain separately authorized operations. No Local data is accessed or changed.

### PR #38 Screening And Local Navigation Diagnostics

PR #38 merged as `9562e8483de401f7f065e1d829a10eb457807f0a` after all 14
automatic checks passed. Authorized run `49501554617` screened that verified
revision and failed all six jobs; all six contract stages passed. Both commerce
jobs completed both catalog profiles and recorded distinct Shop/page-two
products at both widths, with zero recorded HTTP resource failures. Image and
anchor gates still fail. Both PHP 8.3 publishing jobs completed six visits;
both PHP 7.4 publishing jobs completed only desktop index/post before a
30000ms page-navigation timeout waiting for DOMContentLoaded. In total, 88 of
96 planned visits completed. No platform, diagnostic, asset, or visual
acceptance is established.

The timed-out visit previously retained its error but lost its network progress
when the browser context closed. A local failure-only `failedVisit` checkpoint
now retains the route/profile/width, target URL, elapsed navigation time,
DOMContentLoaded event state, observed document response URLs/statuses,
outstanding request URLs/types, completed resource measurements, and recorded
request failures before cleanup. It contains no headers, cookies, response
bodies, environment dumps, or private server logs. It is a partial snapshot:
unfinished measurements need not be present, and document responses can
include redirects or subframes. It is not a completed visit or resource budget.

A database-free in-memory test executes the actual collector with controlled
navigation failures before headers, after HTTP 200 headers, and after document
completion. The original code lost the checkpoint; the corrected code preserves
each state, rethrows the same error, closes context/browser, keeps success false,
and does not count the failed visit. Cleanup abort events cannot alter the
snapshot. All 46 local media contract tests and scoped JavaScript lint pass.
No timeout, retry, server-worker setting, or acceptance rule changed.

This correction preserves evidence; it does not reproduce or fix the underlying
PHP 7.4 server/browser stall. The old artifacts cannot distinguish those causes.
The checkpoint is local and uncommitted and has not been screened in CI;
publication and another screen require separate authorization.

### Local Thumbnail Source-Size Correction

PR #39 subsequently merged as `1df5cf0711561a1569fbfcad230bfaffd64117bb`.
Run `49509397476` collected all 96 visits but failed all six jobs on image or
anchor gates. The prior PHP 7.4 navigation timeout did not recur; its cause
remains unresolved. Each commerce profile retained eight unsuitable gallery-slide
and fifteen unsuitable thumbnail measurements. Collection is not acceptance.

A synthetic browser probe using installed WooCommerce CSS and FlexSlider
reproduces the native quarter-width thumbnail cells: 148.796875px in a
595.1875px gallery and 87.5px in a 350px gallery. Native WooCommerce defaults
gallery thumbnail sources to 100px when the theme supplies no width. A 100px
source rendered at 148.796875px fails the existing undersampling rule. The local
theme setup now declares `gallery_thumbnail_image_width` as 150 through native
WooCommerce theme support; it does not change thumbnail layout or bypass native
filters. A browser probe with synthetic 150px sources retains the same cell
geometry without horizontal overflow. This is not a rendered-store matrix pass.

The regression token-extracts the actual theme setup and installed native
WooCommerce size/theme-support functions, uses real WordPress filters, checks
150px square cropping and filter overrides, and verifies suitability at both
measured widths. It failed on the original declaration and passes with the
correction. The native integration test is skipped when WooCommerce is absent;
commerce CI will exercise the installed pinned release. All 47 local media
tests, JavaScript lint, PHP syntax, WPCS, and whitespace checks pass.

The probe with CSS already loaded does not reproduce the large early anchor
changes; that remains a separate investigation. This change does not establish
that cached oversized thumbnails or gallery-slide measurements will pass. No
gate, image inclusion rule, upload, stored setting, or media file is changed.
The declaration itself does not regenerate existing uploads; availability of
the requested size on existing merchant media remains a native processing
concern. The correction is local and uncommitted, with no new CI, visual, or
release acceptance. Publication and fresh screening require separate approval.

### Local Comment-Control Font Stability Correction

PR #40 subsequently merged as `e693aaf03ca7a2becb35ed70f56300f49d621646`.
Run `49516952782` completed all 96 visits but failed all six jobs first on
anchor movement. Thumbnail violations fell from fifteen to six per commerce
profile; gallery-slide, remaining thumbnail, and publishing findings persist.
No complete media acceptance is established.

The publishing artifact records 11px post-footer movement while fonts and an
image are loading. The post template includes a comment form, unlike the page
template. Installed core comment-form CSS inherits the font family but leaves
text-control line-height at `normal`. A controlled browser probe uses the actual
core and theme styles, an eight-row textarea and three text inputs, then loads
the bundled Archivo font after the initial measurement. With no images, gallery,
or late stylesheet in the probe, the controls shrink and the footer moves
16.5px. This reproduces a font-dependent sizing mechanism, not the exact 11px
CI measurement or its proven cause.

The local stylesheet now gives only comment-form text inputs and textareas
`line-height: inherit`, using the explicit body line-height instead of native
font-dependent metrics. No fixed heights, resize restrictions, observer baseline
changes, or threshold adjustments are introduced. Controls can be taller than
their previous `normal` line-height appearance; that is the intended use of the
body text rhythm, not a forced copy of the former height.

The same delayed-font probe then records zero footer movement at 760px and
350px content widths. DOM checks at actual 1280px and 390px viewports confirm
fields remain within bounds, no horizontal overflow, and Tab focus from comment
to author. Text remains editable and textarea resizing remains enabled. A
source-level guard preserves the narrow declaration but does not replace the
browser sizing check. All 48 local media tests, JavaScript lint, configured
WordPress style lint, and whitespace checks pass.

This correction is local and uncommitted. Fresh matrix screening must establish
its effect on the real post route. Large commerce anchor movement, oversized
image selections, and the intermittent PHP 7.4 navigation stall are not resolved
by this probe. No Local data, media, stored styles, or payment state is changed;
publication and fresh screening require separate authorization.

### Local Initial-Settling Failure Evidence Correction

PR #41 merged as `b52793e3688a394c46ce70422b7df76f8da45284`. Run
`49525288811` completed 89 of 96 visits. The WordPress 7.1.5 / PHP 8.3
publishing job passed, including strict diagnostics; the other five jobs failed.
All completed publishing anchors had zero movement. Commerce movement and image
suitability findings remain, as does a publishing image finding on WordPress 6.8.

The WordPress 7.1.5 / PHP 7.4 job timed out during the initial settling wait,
outside the navigation-only failure snapshot. A local regression drives the real
collector through successful navigation, a completed HTTP 200 document, and a
pending font request, then injects the settling timeout. It failed because
`failedVisit` was absent, while the three existing navigation cases still passed.
This reproduces missing diagnostic evidence, not the underlying PHP 7.4 stall.

Failure capture now covers document status validation and initial readiness checks
as well as navigation. Failures after successful document validation are labeled
`initial-settling`; elapsed time remains measured from navigation start. The
snapshot retains document responses, completed resource measurements, pending
request URLs/types, and request failures before context cleanup. The regression
checks original error identity, failed status, no completed visit, cleanup, and
isolation from cleanup-induced request aborts. All 48 local contracts, JavaScript
lint, and whitespace checks pass.

No browser-state evaluation is added on failure: the network snapshot cannot prove
font readiness, identify an incomplete image without a pending request, or explain
server progress. Visibility and font/image conditions, deadlines, observation
baselines, and acceptance thresholds are unchanged. No Local site state or payment
state is changed. This correction is local and uncommitted; publication and fresh
screening require separate approval. The six-job matrix, asset-overhead review,
visual acceptance, and underlying stall diagnosis remain incomplete.

### Shared Publishing Source Diagnosis

On 2026-12-16, the WordPress 7.1.5 / PHP 8.3 artifact from run `49753339856`
was replayed through the actual `imageSelection()` function. The desktop post's
760px body image selects the 1536px candidate and fails the unchanged upper bound
of 1520px. The same candidate also serves the 1240px featured image, where it
passes. Both elements appear in the initial evidence. Recorded resources contain
one transfer for this URL, totaling 41868 bytes including response headers.
This is a specific replay of the failing measurement, not a complete browser run.

A controlled Chromium probe uses synthetic SVG image responses with the recorded
candidate widths, stable 1240px/760px boxes, and the recorded sizes hints. In fresh
1280px contexts at device scale 1, the body alone selects 768px. After the larger
copy loads, a body image sharing its URLs selects the already loaded 1536px source
without another request. Giving the body an independent URL selects 768px but
requires a second request. Three repetitions of each case produce the same
result. This isolates a browser source-reuse mechanism consistent with the JPEG
artifact; it is not an installed-WordPress or photographic-quality reproduction.

The current gate evaluates each element independently and does not account for
a source already justified by another displayed use. Changing fixtures to avoid
reuse or forcing separate URLs would conceal this realistic case or add transfers.
No fixture, theme, collector, or gate is changed by this diagnosis. A proposed
contract revision would assess shared-source efficiency across its displayed
uses while retaining per-element undersampling, original-download, and transfer
checks. That proposal still requires explicit approval and regression design;
matching URLs alone must not be used as stable element identity over time or to
waive unrelated image findings. Commerce findings and navigation stalls remain
unresolved. No additional publication or screening is performed.

### Local Shared-Source Contract Revision

The user subsequently approved implementation of the shared-source revision.
`imageSelections()` now computes standalone decisions for every measured image
before considering reuse. An otherwise oversized content image may pass only
when another content image in the same visit selects the exact URL, reports
matching encoded candidate dimensions, and independently passes suitability
without an avoidable-original finding. Both uses must have positive measured
height; existing image collection already requires nonzero width. This compares
uses within one measurement, not element identity across initial/final snapshots.

No recursive justification is allowed. A peer that passes only through reuse
cannot justify another use. Gallery slides, thumbnails, and zoom images neither
receive nor justify this exception. Per-element undersampling and avoidable
originals remain unchanged, as do request evidence, failure checks, byte totals,
catalog-growth budgets, and unrelated-image rules. The collector and independent
gate both compute the visit-level decisions; the gate does not trust recorded
suitability flags.

All 49 local contracts pass, including unsupported peers, mismatched dimensions,
undersampling, avoidable originals, missing/failed transfer evidence, and removal
of the qualifying peer after recording a positive decision. JavaScript lint also
passes. In-memory replay of all six artifacts from run `49753339856`, with their
source SHA verified, changes only the desktop post's 760px shared-source decision
in each publishing profile. All fourteen commerce image findings per profile
remain. Replay reclassifies retained geometry; it does not reproduce collection,
prove browser cache timing, or establish fresh matrix/diagnostic acceptance.
The implementation remains local and uncommitted. No runtime theme, fixture,
Local state, or payment state changes; publication and screening need approval.

### Local Gallery Alignment Correction

PR #43 merged as `1f494239e423b3ece5e773f4d1c508d7af3b0078`. Run
`49764832531` completed 94/96 visits, with three complete publishing jobs passing
and both commerce jobs still failing. The variable desktop artifact marks the
variation slide active while its left coordinate is approximately 1802px in a
1280px viewport. Existing waits check the active thumbnail, selected variation
source, image decoding, and two animation frames, not slider alignment.

The installed native FlexSlider source updates the active class and can clear
`animating`/update `currentSlide` before the CSS transition ends. An isolated
browser probe serves only installed jQuery/FlexSlider and the actual collector
helper, without bootstrapping WordPress. It establishes the native starting
layout before animating to slide two. At default animation speed, all six trials
(three each at 595.1875px and 350px gallery widths) return after two animation
frames with `animating=false` but the active slide approximately 695-1183px
offscreen. The actual alignment helper rejects those checkpoints, then accepts
positions within one pixel of the viewport. A preliminary slow-transition
control also reproduced the race. These are native-slider timing probes, not
full WooCommerce journeys or evidence that oversized sources are fixed.

The collector now polls active-slide/viewport left and width alignment after
the thumbnail action and again after variation-source selection. Missing or
zero-width elements fail the predicate. Each new poll has a 15-second deadline;
existing initial readiness, image, and request deadlines are not extended.
The one-pixel alignment tolerance is a collection-readiness check, not a change
to CLS, overflow, anchor, image suitability, or resource acceptance limits.
It does not prove every animation has stopped or exclude inactive gallery images.
Initial observation and its DOMContentLoaded anchor baselines remain unchanged.

All 50 local contracts, JavaScript lint, and whitespace checks pass. The focused
regression covers displaced, missing, zero-width, width-mismatched, and aligned
states. No runtime theme, fixture, Local data, or payment state changes. Probe
servers are stopped and no probe files were created. This correction is local
and uncommitted; publication and fresh screening require approval. Oversized
slides/thumbnails, early anchor movement, and intermittent navigation stalls
remain unresolved pending fresh attribution.

## Gallery Thumbnail Source Attribution

After PR #44, run 49775555973 at merge
`2b49da9795325370ba4c85447f96a9855345ff3b` still reports six unsuitable
thumbnails per commerce profile. In-memory replay of artifacts 16988718556
(WooCommerce 11.3.2) and 16988243674 (11.0.2), at both 100 and 1000 parents,
independently recomputes those 24 failures with `imageSelection()`. Every failing
thumbnail has an exact-URL, matching-encoded-dimensions gallery-slide peer that
passes standalone suitability without an avoidable original. Each shared URL
has exactly one recorded HTTP 200 transfer with positive bytes. The thumbnail
itself also has no avoidable-original finding. These observations do not make
the thumbnail pass the current contract.

A memory-only Chromium probe isolates the source-selection mechanism without
bootstrapping WordPress or accessing Local data. The installed WooCommerce
11.3.1 FlexSlider copies the thumbnail's responsive attributes. With fresh
contexts, blocked service workers, device scale 1, and the matrix viewport and
gallery widths, all three trials per width select a 150px source for thumbnail
widths 148.796875px and 87.5px. Loading the same candidate's 600px URL before
thumbnail construction makes all six corresponding trials select that 600px
source instead, with one image request. The strict upper-bound assertion fails
on those six warmed cases and passes the six fresh controls.

Three additional desktop trials per control remove FlexSlider entirely: a
plain responsive image still reuses the already-loaded 600px URL. Giving its
candidates independent URLs selects 150px but adds a second image request.
The probe uses synthetic SVG responses, not the pinned CI plugin versions or
real JPEG decoding; the retained CI JPEG evidence supplies the cross-version
and encoded-dimension corroboration. This attributes the thumbnail result to
browser reuse of a suitable larger slide source rather than missing responsive
metadata or a variation-only mutation. It does not establish that every
oversized gallery slide has the same cause.

No runtime correction or acceptance revision is applied. Gallery and zoom uses
remain excluded from the content-only shared-source exception. A narrowly
scoped gallery reuse proposal would require explicit approval and regression
coverage before implementation; forcing independent thumbnail requests is not
assumed to improve efficiency. Oversized slides, avoidable originals, early
commerce movement, and the publishing post-scroll stall remain open. No fresh
screening, publication, Local mutation, or payment operation was performed.

## Landscape Slide Automatic Sizing Correction

The WooCommerce 11.3.2 baseline artifact from run 49775555973 has eight
unsuitable landscape slide uses. Their oversized sources are already present
in the initial snapshot. Seven have no exact-URL peer in the final snapshot;
the active desktop variation image also has a suitable intrinsic-size zoom
peer. This is not the same evidence as the shared-thumbnail finding above.

A minimized raster probe reproduces the selected source widths without zoom
or variation code. Installed WooCommerce 11.3.1 FlexSlider expands a six-slide
wrapper to 1200% before assigning individual slide widths after 100ms. A lazy
landscape image eligible for loading in that interval has a temporary width
of 1785.5625px on desktop or 1050px on mobile. With native automatic sizing,
the 3:2 candidate set selects 1800px / 1536px, and the 4:3 set selects
2048px / 1536px. Final slide widths are only 595.1875px / 350px. Those source
choices match the retained CI JPEG findings and fail the unchanged strict
suitability assertion. Three fresh-context trials per ratio and viewport
reproduce all twelve baseline failures at device scale 1.

Removing only the leading `auto` token preserves the native fallback
`(max-width: 600px) 100vw, 600px`. All twelve corresponding control trials
select the appropriate 600px PNG with one image request, despite the same
temporary layout widths. The earlier SVG/full-gallery probe did not establish
this result because offscreen lazy images were not eligible to load. The
minimized raster probe isolates source selection, not a full installed
WordPress reproduction, movement correction, or a certification of both pinned
plugin versions.

The local runtime correction marks native gallery images through
`woocommerce_gallery_image_html_attachment_image_params` while preserving
their existing classes and attributes. It removes leading automatic sizing
only from marked lazy images that have a nonempty fallback. The handler runs
both at the gallery markup hook and at `wp_content_img_tag`: core's final
block-template content processing otherwise restores `auto`. A regression
first exposed that final-render gap, then passed through the real core
auto-sizing function and registered final image filter. It also verifies
custom fallback preservation, idempotence, unchanged responsive/thumbnail/zoom
metadata, and unchanged unmarked editorial, eager, and unsupported markup.

No global automatic-sizing disable, eager-loading conversion, CSS sizing
override, fixture change, or acceptance exception is introduced. Browser cache
reuse and intentional zoom downloads remain separate risks; these probes do
not establish that all original-download or suitability findings disappear.
The correction requires fresh screening on both pinned versions. Commerce
movement, shared-thumbnail acceptance, the publishing post-scroll stall, fixed
asset review, and visual acceptance remain open. This work is local and
uncommitted; publication, checked merge, and fresh screening require approval.

## Gallery Initialization Movement Attribution

Run `50105517433` at merge `1fb8e3dc4ec393165eb53ae7514be50e5943180f`
completes all 96 visits, with all four publishing jobs passing. The retained
WooCommerce 11.3.2 baseline records detail-page anchor peaks about 72-81ms after
DOM readiness, with the slider viewport already present. Desktop footer/tab
movement reaches approximately 8160-10527px; mobile detail anchors reach
4312-6191px. Cart/checkout findings peak later, around 2.1 seconds, and remain
separate from this gallery investigation. These are peak displacements, not
final-position differences or CLS values.

On 2026-12-17, an in-memory browser probe uses installed WooCommerce 11.3.1
styles and native FlexSlider, the current theme stylesheet, and six synthetic
images with fixture aspect ratios. It has no WordPress/database bootstrap,
tabs script, fonts, zoom, or variation code. Fresh Chromium contexts use the
matrix viewports and device scale 1. The native horizontal setup expands the
wrapper to 1200%, then waits 100ms before assigning individual slide widths.
Three trials per width reproduce peak anchor movement of 11466px desktop and
6506.875px mobile, even though final differences are only 8px and 23px.

A one-variable control changes only that horizontal width-assignment callback
to run synchronously, by rewriting the served script in memory. All six paired
controls reduce peak movement to the same 8px desktop / 23px mobile final
differences. The baseline asserts movement above 5000px; the control asserts
below 100px, solely to distinguish this mechanism, not as acceptance limits.
An earlier interception-fetch attempt timed out during navigation and supplies
no comparison evidence; the successful paired trials supply scripts directly.

This isolates a native setup-time expansion mechanism consistent with retained
CI timing and magnitude, not an exact reproduction of either pinned plugin's
full storefront. Synthetic SVGs establish geometry, not JPEG source selection.
The remaining 8px/23px differences still fail the unchanged 2px anchor limit.
Do not ship a vendor timer rewrite, reset initial baselines, hide this window,
or claim that the large-spike control fixes full gallery movement. A theme-level
correction still needs to preserve initial and final gallery/thumbnail geometry
and native navigation before fresh pinned-version screening. Cart/checkout
hydration, thumbnail suitability, overhead, and visual acceptance remain open.
No runtime code, gate, deadline, Local state, or payment state changes; no new
publication or matrix dispatch. The probe creates no files.

## Local Reserved Gallery Frame Correction

The initial correction opts supported default photo galleries into reserved geometry at
the native single-product legacy-block render hook. The first image's declared
dimensions establish the main frame ratio. Actual gallery image count and the
native columns class establish thumbnail rows. Existing classes, inline styles,
images, responsive attributes, and native controls remain intact. Single-image,
malformed, multiple-gallery, video, slider-disabled, and custom-carousel-option
cases retain their original output. Any registered native carousel-options
filter conservatively opts out, including filters that merely preserve defaults.

Scripting-enabled CSS reserves the whole gallery's aspect ratio and gives the
main grid track a zero minimum, preventing intrinsic image heights from expanding
it during native slider setup. Both the pre-initialization wrapper and generated
viewport use the same frame. Images fit with `object-fit: contain`, without
cropping; the frame remains tied to the initial image even when a taller or wider
slide is selected. Native thumbnail rows receive corresponding space before
controls are generated. The theme's existing image marker excludes the generated
zoom image from these sizing rules. No vendor timer, script, gate, or deadline
is changed, and no asset is added.

The strict 2px probe initially failed before the CSS correction. After fixing an
intrinsic grid-track expansion found by the same check, six fresh-context cases
report zero peak footer/tab/summary movement through initialization and native
thumbnail clicks. Both matrix widths cover square/portrait/landscape initial
images, 6/7/2 images, and 4/3/5 columns respectively. Active slides align within
one pixel, thumbnail counts remain correct, and no positive horizontal overflow
is recorded. A lexical CSS-width readiness comparison timed out on fractional
widths; the discriminating rerun uses numeric geometry tolerances rather than
raising a deadline. Both scripting-disabled viewport checks retain all six
visible image links. A mobile element capture corroborates the 350px square
frame and contained portrait; the desktop capture clips the emulated viewport
and does not establish whole-page visual acceptance.

All 51 local contracts, JavaScript/CSS lint, PHP syntax, WordPress PHPCS, and
whitespace checks pass. The existing real-core gallery regression now exercises
hook registration, metadata, native disablement, custom-option/video opt-outs,
count-derived rows, idempotence, and unchanged unsupported output. The native
slider probe uses installed WooCommerce 11.3.1 and synthetic SVGs, without a
WordPress/database bootstrap. The expanded contracts use installed WordPress
7.1.5 and local PHP 8.5.3; the earlier WordPress 6.8 in-memory harness is no
longer available in this terminal. Fresh supported-core/runtime CI, full variation,
zoom/lightbox behavior, pinned commerce versions, and user visual confirmation
remain pending. Cart/checkout movement and thumbnail source suitability are not
corrected by this work. Changes remain local and uncommitted; publication,
checked merge, and a new screening cycle require approval.

### Native Interaction Verification And Replacement Blocker

On 2026-12-18, an in-memory fixture loads installed WooCommerce 11.3.1's real
single-product, variation, zoom, FlexSlider, PhotoSwipe, UI, and lightbox-template
assets with the local theme stylesheet. It uses six synthetic SVGs and the
reserved-frame metadata shape, without WordPress/database bootstrap or commerce
requests. This is not either pinned version's complete storefront or an actual
variation-form selection journey; the native variation-image helpers receive
synthetic variation payloads directly.

At 1280px and 390px, selecting an existing portrait image activates native slide
one, replacing the first image with a new landscape preserves its image marker
and contained fit, and image reset restores the original source. Recorded peak
anchor movement is zero and the active slide aligns with the viewport. Zoom
activation and full-frame coverage pass at both widths and in an additional
390px touch-enabled context. Native zoom-image semantics remain empty-alt and
aria-hidden. Real PhotoSwipe opens on image two, advances to image three, decodes
images, closes via its close control, and returns focus to the opener. These
three contexts record zero anchor movement, overflow, and page errors.

An initial wait for an unavailable slider `started` property was a harness
error, not evidence of a runtime failure. Numeric geometry readiness resolves
that check. An immediate lightbox-close attempt also hit PhotoSwipe's native
30ms control-tap gate; waiting past that documented source-code gate before the
next control action passes, without changing runtime code or acceptance limits.

Full-gallery variation replacement does not pass. The installed native updater
replaces the entire gallery root using `gallery_images_html`; the replacement
and reset snapshot are produced through `wc_get_product_gallery_html()`, outside
the theme's legacy-block render hook. A synthetic payload with the same six
images, dimensions, and columns but native unmarked root markup loses the
layout opt-in. Native replacement then records peak footer movement of
11596.5px desktop and 6587.7890625px mobile. A preliminary three-image mobile
replacement also fails, at 2368.375px. The same-image control distinguishes this
from intentional geometry changes caused by a different image count.

The local correction is therefore not ready for publication. Its reserved
layout must cover native gallery replacement and reset lifecycles, with focused
regressions, before full variation support can be claimed. Galleries with new
counts/aspect ratios need an explicit stable-frame design rather than a timer
patch or baseline reset. Existing 51 real-core contracts and whitespace checks
still pass but do not cover this browser lifecycle gap. No runtime repair,
vendor edit, threshold change, publication, or matrix dispatch occurred during
this verification. Pinned-version, complete variation-form, keyboard-only, and
visual acceptance remain pending.

### Local Replacement And Reset Frame Preservation

On 2026-12-18, the existing gallery bridge gains delegated native
`wc-product-gallery-before-destroy` and `wc-product-gallery-before-init`
handlers. A product-keyed WeakMap retains the original opted-in frame's ratio,
columns, and rows. The replacement receives these variables and its layout
class synchronously before native slider initialization, including reset to
the unmarked native snapshot. Unmarked unrelated products, invalid metadata,
and video replacements do not acquire the opt-in. No additional asset or vendor
patch is introduced; reduced-motion handling remains in the same existing file.

The original frame stays constant across photo counts and aspect ratios. The
thumbnail list has size containment and scrolling inside its reserved area;
additional thumbnails remain reachable without growing the page. A single-image
replacement keeps the original frame and its now-unused thumbnail space. These
are intentional presentation choices requiring visual/ergonomic review, not a
claim that every replacement fills the frame or uses all its space.

A new lifecycle regression first fails for absent handlers, then passes for
repeated replacement/reset, product isolation, video opt-out, invalid metadata,
and missing product boundaries. All 52 local contracts pass, with JavaScript
and CSS lint and whitespace checks passing. The unit regression executes the
actual bridge with a minimal event/DOM fixture; it does not establish browser
geometry by itself.

Paired native browser controls supply that geometry evidence. At both matrix
widths, direct native variation-image helpers replace the opted-in gallery with
unmarked six-image markup, then 3-, 11-, and 1-image markup with different first
image ratios; each replacement is followed by native reset. With the bridge
disabled, peak movement reaches 33715.609375px desktop / 19326.796875px mobile
over the sequence. With it enabled, peak footer/tab/summary movement is zero
through the whole sequence. Native last-thumbnail clicks work, alignment stays
within one pixel, and no positive horizontal overflow is recorded. Eleven-image
lists scroll inside the original two-row reservation. Single-image replacements
correctly generate no thumbnail list. No baselines or acceptance limits change.

These direct-helper probes use installed WooCommerce 11.3.1 assets and synthetic SVGs, without
WordPress/database bootstrap or temporary files. They exercise native helpers,
not a full variation-form selection flow. This locally addresses the reproduced
photo-gallery lifecycle blocker, but does not establish pinned-version,
supported-core/runtime, complete keyboard, no-JavaScript-after-follow-up,
post-replacement zoom/lightbox, or user visual acceptance. Video/custom-gallery
fallbacks remain outside the reserved-frame guarantee. Cart/checkout movement,
thumbnail suitability, growth/fixed overhead, and full matrix acceptance remain
open. Changes are uncommitted; no publication, screening dispatch, Local mutation,
or payment operation is performed.

### One Reserved Thumbnail Row And Accessible Controls

The final candidate reserves one thumbnail row regardless of the number of
images. Replacement and reset keep that row; a one-photo variation leaves it
empty without adding controls. In a local fixture with apparel photos and
sample copy, this reduced the empty space from 176px to 88px at 390px and
from 292px to 146px at 1280px. A six-photo gallery now scrolls to its second
row. The photo height, summary, details, and footer stayed in place through
native variation selection and reset at both widths.

Framed photo galleries expose thumbnail buttons after native initialization.
Tab reached all six buttons with visible focus at both widths. Space selected
the last photo and Tab left the strip. At 390px a touch swipe scrolled the
strip without selecting a photo; a separate tap selected the last thumbnail.
An earlier isolated form check with the two-row frame also verified correct
zoom and lightbox images, Escape dismissal, and focus return after native
replacement and reset.

All 53 media contracts pass with installed WordPress source, alongside PHP
syntax and JavaScript/CSS lint. These local fixture checks do not establish
server-rendered storefront or pinned-version acceptance. The visual evidence
review and all six matrix jobs on the exact reviewed revision remain separate
merge gates. Cart and checkout movement and thumbnail source suitability are
not addressed here. No Local store data or acceptance limits changed.

## Matrix And Content

- WooCommerce 11.0.2 and 11.3.2, each on WordPress 7.1.5 / PHP 8.3.
- Plugin-free WordPress 6.8 and 7.1.5, each on PHP 7.4 and 8.3.
- Every job uses 1280 x 900 and 390 x 900, device scale 1, fresh browser contexts,
  empty cache, blocked service workers, and no artificial network throttling.
- Record the actual PHP patch, exact loaded WordPress/WooCommerce versions,
  and the source SHA independently of the browser's reported result.

Each commerce installation expands from 100 to 1000 parent products. Both
profiles contain 80% simple and 20% variable parents. Variable products have
four variations, except one product with 20. Variations are counted separately.
Names, menu order, dates, categories, and existing media remain stable during
expansion. The gate compares actual listed titles, not just requested URLs.
The two sampled detail products have separate, fixed categories without other
members so native random related-product selection cannot change their content
between profiles. No runtime related-product filter is introduced.

Every parent has a distinct featured attachment and URL. Sampled simple and
variable detail products have six-image galleries. Locally generated JPEGs use
1600 x 1600, 1200 x 1800, 1800 x 1200, 320 x 240, and 3200 x 2400 dimensions;
the transparent PNG is 900 x 1200. Normal WordPress processing supplies additional
sizes and, where applicable, a scaled full-size image. Original/generated
dimensions, URLs, and bytes are inventoried, including the unscaled original.
These synthetic images do not establish photographic quality or real-world
compression coverage, and are not distributed merchant photography.

Commerce visits home, shop, category, product search, page two of the catalog,
simple and variable details, populated cart, and checkout without payment.
Publishing visits an image-bearing posts index, post, and page. Editable Covers
on the shipped home layout receive imagery without redesigning their structure.
This creates a disposable saved template solely for media assignment; it is not
a claim about arbitrary merchant layouts or editor round trips.

## Measurements And Gates

- Observe layout shifts before page scripts execute. Initial observation lasts
  at least ten seconds after DOM readiness and waits for fonts and visible image
  loading, with a 30-second deadline. CLS is the maximum session-window score;
  input-related exclusions cannot substitute for interaction geometry checks.
- Initial CLS must be <= 0.10. Unintended page-level horizontal overflow must
  be <= 1 CSS pixel. Document-relative footer, product-summary and product-tab
  anchors, where present, must move <= 2 CSS pixels. Intentional page scrolling
  is not treated as movement of document content.
- Scroll through each route. Detail journeys activate a gallery thumbnail and
  variable details resolve a variation and verify its image. Wait for visible
  image decoding and request completion before completing measurements.
- Record requests and actual response header/body transfer sizes, with totals
  and image/script/stylesheet/font/data/other breakdowns. Failed or missing size
  measurements on HTTP(S) resources fail; they are not replaced with zero. Each
  HTTP header/body size must independently be finite and nonnegative. Browser-local
  `blob:` and `data:` responses have an explicit `local: true` marker and zero
  HTTP-transfer bytes by scheme, not a fallback for missing HTTP measurements.
  The gate independently validates the scheme, marker, zero bytes, and failure
  state. Local entries remain in resource/request counts, including growth budgets;
  unknown schemes fail. Their backing HTTP fetches, if any, remain measured
  separately. This does not measure in-memory payload size. Cart setup requests happen
  before the measured navigation and are not part of its resource budget.
- For matching routes and widths, 1000-parent overhead must be <= the greater
  of 2 requests or 5% of the 100-parent request count, and <= the greater of
  32 KiB or 5% of its transferred bytes. Different listing contents fail first.
  There is no universal absolute byte ceiling, timing promise, or score target.
- Evaluate current image sources against inventoried candidates and rendered
  widths at device scale 1. The selection check allows 20% undersampling for
  native selection/rounding and up to twice the rendered width or the smallest
  adequate candidate, whichever is larger. An undersized original is not required
  to supply unavailable pixels. Crops with different aspect ratios are not
  interchangeable candidates. Avoidable original downloads fail independently.
- For content images with positive measured dimensions, an oversized selected
  source may be reused when that exact URL and encoded dimensions independently
  pass the standalone check for another content use in the same visit. Neither
  use may have an avoidable-original finding. This exception never permits
  undersampling, uses gallery/zoom peers, changes transfer accounting, or chains
  through another reuse exception. It does not alter element identity matching.
- Catalog image requests must correspond to attachments referenced by the page.
  Native near-viewport loading and gallery prefetch are allowed; no fixed
  lazy-loading distance is imposed. Route-specific asset summaries still need
  review for unnecessary fixed overhead that a catalog-growth comparison cannot
  establish automatically.

Each profile and width must verify both a deleted attachment returning no image
through the native attachment renderer and an exact unreachable-image URL with
a real 404 response. The latter keeps declared dimensions and descriptive alt
text. Only that URL's exact 404 resource error is allowed. Network failures,
unrelated HTTP errors, other console errors and page errors fail. Merchant file
repair is outside theme scope; surrounding layout remains subject to the gates.

The deliberately missing upload URL includes `?error=404`. WP-CLI's server router
forwards nonexistent files to WordPress; with plain permalinks, the path alone
can select the static front page with HTTP 200 instead of a 404. The explicit
query selects core's 404 handling without changing theme code or allowing any
additional failed URL. A regression reads the URL assignment from the actual
seed file and exercises core request/query parsing with plain permalinks and
the fixture's static-front-page options, without accessing a database. The
failed run did not retain the failed visit's response status, so confirmation
of the corrected HTTP response and browser evidence still requires fresh CI.

All PHP phase snapshots must exist, remain append-only, and be empty of
diagnostics. Setup/screen stderr must be empty; server logs are checked for PHP
errors. No notice suppression, cron-state workaround, or exception is applied.

## Evidence And Completion

The 14-day artifact includes platform and fixture JSON, partial per-profile
results, complete results with per-route resource summaries when accepted, PNG
screenshots, and a diagnostic summary. PNG signatures and viewport widths are
verified. Private setup/server/PHP logs are not uploaded; the passing diagnostic
summary records their byte sizes and hashes. No credentials, raw environment
dumps, authenticated traces, or Local data are included.

The workflow must pass all six jobs at the exact reviewed revision. Then review
the screenshots for crop/composition, readability, overlap, fault presentation,
and desktop/mobile behavior, and inspect route-specific asset summaries. Record
the user's visual confirmation explicitly. Attribute theme/core/plugin findings
before fixing or proposing an exception. Keep the production task unchecked
until the evidence and visual confirmation are accepted.

Local regression command, from the theme root:

```sh
node --test tools/compatibility/media-acceptance.test.cjs
```

The parser tests read core code without bootstrapping WordPress or its database.
In this development checkout they locate the enclosing WordPress source; a
standalone checkout must supply `SCREEN_SITE` pointing to an existing core source
tree. CI installs its disposable core before running these tests. GD is required
for in-memory raster verification. Tests create no temporary files and perform
no browser or provider operations. The Cover round-trip test disables native
`str_starts_with()` to exercise core's compatibility bootstrap on modern PHP;
this does not substitute for running the PHP 7.4 matrix. Syntax/lint/unit checks
are not a CI pass.

### Local WordPress 6.8 Gallery Fixture Bootstrap Repair

Run `50097361230`, at merge `19d29323873af51785a4ecadd59bd590bbeccad0`,
aborted both WordPress 6.8 jobs before browser collection. The standalone gallery
fixture omitted core's `is_utf8_charset()` wrapper, called by that version's
`wp_check_invalid_utf8()` during HTML attribute updates. The fixture now extracts
the native wrapper from the selected core's `wp-includes/functions.php`, using
its existing function extractor. It retains native escaping and charset logic
without loading the options/database bootstrap or substituting a charset stub.

On 2026-12-17, the unchanged gallery test reproduced the exact undefined-function
fatal with official WordPress 6.8 sources supplied through an in-memory PHP
stream. The same test passes after the one-line dependency correction, including
final template filtering and unchanged image/thumbnail attributes. No core files
were installed or written. All 51 contracts pass against installed WordPress
7.1.5; ESLint and whitespace checks also pass. These local runs use PHP 8.5.3,
not native PHP 7.4 or CI's PHP 8.3. This remains a local, uncommitted fixture-only
repair, not a fresh matrix pass or resolution of earlier publishing stalls.
Runtime code, acceptance rules, deadlines, and remaining commerce findings are
unchanged. Publication and another screening cycle require separate approval.
