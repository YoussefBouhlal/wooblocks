# WooBlocks

A standalone WordPress block theme for an editorial fashion storefront, with merchant-configurable header identity.

## Requirements

- WordPress 6.8 or later and PHP 7.4 or later.
- WooCommerce 11.0.0 or later for commerce. WooCommerce is not bundled or installed automatically.
- Products, categories, shipping, taxes, and payment gateways configured in WooCommerce.

The theme works as a publishing site without WooCommerce. Commerce is unavailable until that dependency is installed. SureCart is not a replacement for this theme's WooCommerce integration.

WordPress **6.8** and PHP **7.4** are the publishing minimums, approved on
2026-12-04 after clean publishing/editor screening on WordPress 6.8 and 7.1.5,
each with PHP 7.4.33 and 8.3.37, without active plugins. Earlier WordPress releases
are outside the supported publishing range. WordPress 6.7, 6.7.1, and 6.7.12
failed the expanded editor diagnostic gate; earlier narrower publishing passes
do not establish current support. This policy supersedes the historical 6.7
minimum and pending-floor statements below. It is sampled functional screening,
not certification of every intervening version or complete release acceptance.
Use maintained platform versions; a compatibility minimum is not a recommendation
to downgrade. Commerce requirements remain separate.

### WooCommerce Support Policy

The minimum supported WooCommerce version is **11.0.0**, selected on 2026-12-03.
Earlier releases are outside WooBlocks' supported commerce range, even if some
features work. This is a documented support boundary, not an installation or
activation block. Use a maintained WooCommerce release that meets this minimum;
the minimum is not a recommendation to downgrade or remain on an old release.
WooCommerce's own WordPress/PHP requirements also apply; the theme's publishing
requirements above do not establish a supported commerce platform combination.

The floor was screened on WordPress 7.1.5 / PHP 8.3.37 at theme commit
a1e6bab3d06c9604e2120598a68829452d3ebebc in Actions run 47132733924.
All seven sampled browser checks passed, with no captured browser errors.
PHP diagnostics reported **pass with known issue**: one attributed WooCommerce
setup notice and zero unexpected entries. WooCommerce 11.3.1 also passed sampled
screening with its separately approved setup known issue. These results support
the selected policy; they do not certify every later release, every platform
combination, or full release acceptance. The broader launch checks remain open.

## Setup

1. When ready, activate WooBlocks under Appearance > Themes. Creating this theme does not activate it or alter other themes or applications.
2. Install/configure WooCommerce separately. Use its setup tools to create and assign Shop, Cart, Checkout, and My account pages. Keep the Cart and Checkout blocks supplied by WooCommerce in their respective page content.
3. Assign the **Commerce page** template to Cart and Checkout for a wide layout. This works with custom page slugs and translated page names. The template renders existing page content; it does not create a second cart or checkout. It also preserves checkout endpoints, including order payment and order received.
4. Keep the My account page's WooCommerce content and assign Commerce page, or assign **Customer account** to render WooCommerce's account shortcode from the template. Do not insert an additional account shortcode when using Customer account. WooCommerce handles sign-in, registration settings, orders, addresses, and account endpoints.
5. With WooCommerce active, open Appearance > Editor > Templates > Front Page. This storefront template takes precedence over static front-page content; edit it in the Site Editor. Without WooCommerce, the shipped homepage displays the configured static page content or the recent-posts layout instead. The blog continues to use the index template when assigned a separate posts page.
6. Set the Site Title under Settings > General, then edit the header and footer template parts. Add an optional Site Logo, customize the footer content, and save the Navigation block. Its starter Shop submenu includes up to six populated top-level product categories available when the pattern is first resolved. Saved menus are editor-owned snapshots, not continuously synchronized category lists.
7. Replace the footer Page List with selected Navigation links before launch if not every published page belongs in the footer. Add real policy and contact pages; the theme does not invent them.

The default header displays the Site Title alongside the optional Site Logo, linking both to the homepage. An unset logo adds no visible placeholder; a blank Site Title adds no fallback text. WooBlocks remains the theme name, not the merchant's default wordmark. Saved Site Editor header customizations override theme-file defaults and are not reset by theme updates; existing customized headers may need their fixed wordmark replaced manually with a Site Title block.

No pages, products, settings, menu records, coupons, or users are created by this theme. There are no activation migrations or external network requests in theme code.

## Without WooCommerce

The shipped homepage uses the publishing page layout for a configured static homepage, or the index layout with its inherited posts query, pagination, and empty state for recent posts. It does not show the default storefront promotions, departments, product sections, or shopping FAQs. The shipped Customer account layout falls back to page content so non-commerce content remains available.

On the frontend, identifiable WooCommerce blocks are suppressed before their saved child markup renders. Cart, checkout, and classic shopping blocks show a translated shopping-unavailable message instead. Known WooCommerce shortcodes receive the same protection, including attributes and legacy content; unrelated and explicitly escaped shortcodes are left alone. Assigned Shop, Cart, Checkout, and My account pages, plus pages using Customer account, receive a message if their rendered content does not already contain one. Other page content is retained. The message links home except when already on the homepage, including when a store page is the configured homepage.

Saved templates keep precedence, and no page, menu, template, or plugin setting is rewritten. Recognizable commerce blocks inside saved layouts receive frontend protection, but custom promotional copy, core blocks, and manually authored shopping links are not inferred or rewritten. Saved homepage layouts therefore do not automatically become publishing homepages. The footer Page List can still link to published store pages; review navigation before launch. Reactivating WooCommerce bypasses these runtime fallbacks.

## Publishing Content

The shipped posts index, publishing archives, and general-search results inherit WordPress's query and listing pagination. Each has a translated empty state. The 404 layout provides general-search recovery. With WooCommerce active, the header search is product-specific; the search forms in the general-search and 404 layouts search site content.

Ordinary post/page layouts retain native password protection and Post Content rendering. Use the editor's Page Break block for content pagination. In the installed WordPress renderer, bare legacy `<!--nextpage-->` markers split content but do not trigger the Post Content block's navigation; WooBlocks does not add a legacy compatibility workaround. Review or convert such content before launch. Post discussions retain native protection and discussion pagination; the no-title page layout intentionally omits the page heading. Saved layouts are not migrated.

The 2026-12-02 publishing pass combined in-memory checks and public-content sampling with a subsequently approved disposable-content browser pass at measured 1280px and 390px. The follow-up verified a separate posts index, populated category/tag archives, wrong/correct password submissions on protected posts/pages, native Page Break sections, and multi-page discussions. All disposable content was deleted and reading/discussion settings independently verified as restored. The initial empty archive lacked its message because the new pattern was absent from the live registry, consistent with cached theme pattern discovery. The registry subsequently included it before an explicit cache deletion was needed. An approved empty/populated archive retest passed at both widths, and its disposable category was deleted with settings unchanged. The user confirmed the remaining screen-reader checks on 2026-12-02; those manual results are user-reported, not independently observed. The agreed shipped-defaults publishing check is complete. PRODUCTION-TODO.md records the evidence and limitations; legacy-marker compatibility and the separate fresh-install, cross-version, and Site Editor persistence tasks retain their limits.

## Photography And Fonts

Editorial photography is not bundled. Hero, department, and story sections use editable Cover blocks with reserved space and no image URLs. They are intentionally unassigned. Select your licensed images in the editor, choose focal points, and check text contrast. Use informative alt text where the image adds content; decorative background photography can use empty alt text.

Archivo (body text), Anton (headings), and Pinyon Script (script accents) are bundled locally as WOFF2 files and registered through `theme.json` for WordPress's frontend and editor font handling. No Font Library upload or Google Fonts request is required. Archivo includes normal and italic variable faces at weights 100-900; Anton and Pinyon Script include their regular 400 faces. The existing fallback stacks remain available. Merchant typography choices are not reset.

All published Latin, Latin Extended, and Vietnamese subsets are included, with their publisher-provided Unicode ranges. This is not universal script coverage; unsupported characters use the fallback stack. `font-display: swap` keeps fallback text visible while the fonts load. No theme font preloads are added; browsers select faces and subsets as needed. The 12 font files total 314,212 bytes, not all of which are needed for a typical page.

Font copyrights, upstream sources, and redistribution terms are recorded in readme.txt. Each family has its unmodified SIL Open Font License 1.1 notice under assets/fonts; assets/fonts/SOURCES.json records the download sources and SHA-256 hashes. The bundled fonts remain under the OFL, independently of the theme's GPL license. They are distributed without theme-specific modifications or renaming.

## Resource Credits And Release Clearance

readme.txt contains the grouped inventory of all 63 files in the current CI theme copy, resource credits, and provenance findings from the 2026-11-30 audit, with the archive empty-state pattern added on 2026-12-02. All 15 font-file and license-notice hashes match assets/fonts/SOURCES.json. OFL is accepted under the Theme Directory's bundled-font rules; that does not mean the font license becomes GPL.

The scoped resource-credit task is complete on the recorded declarations and user confirmations. On 2026-11-30 the user confirmed that they created the storefront prototype/copy or obtained redistribution/modification permission, and that the screenshot was captured by them or an agent working for them from the local storefront. These are user-reported provenance confirmations, not independently verified ownership or capture records; readme.txt preserves their scope.

With user approval, assets/js/gallery-motion.js is conservatively credited as a WooCommerce adaptation under GPLv3 or later; its notice records WooBlocks modifications without claiming a proven historical source version. Executable source is unchanged. assets/licenses contains verbatim local WordPress GPLv2 and WooCommerce GPLv3 license documents with their notices. These are included automatically by the CI assets copy. The theme's GPLv2-or-later declaration for its other contributions does not offer GPLv2-only permission for the bridge; distributions including it must honor its GPLv3-or-later terms. Fonts retain OFL. No resource was removed or replaced. Reconcile the inventory and notices against the separately planned extracted release ZIP; scoped completion is not legal certification or overall release clearance.

## Editable Storefront

Default 404, general-search, and publishing empty-state messages use the theme's `wooblocks` translation domain, including search-form labels. Search-result headings supplied by WordPress and commerce text supplied by WooCommerce retain their own translations. Saved Site Editor templates override theme defaults and are not migrated or reset; previously saved templates may retain their original English text.

The WooBlocks pattern category contains the hero, departments, new arrivals, editorial story, seasonal promotion, and shopping FAQ. Product collections use real catalog data; the new-arrivals collection orders by publication date. Department links use existing `men`, `women`, and `kids` categories when present, otherwise a usable configured Shop page. Review these links after category changes.

Theme-generated Shop and My account links require an assigned, publicly viewable page without password protection. Missing, deleted, draft, private, trashed, or non-page assignments do not produce shopping links to the homepage. Unavailable hero, story, and promotion buttons are omitted; department titles remain as plain headings when neither their category nor Shop is available. Valid category links remain available without a Shop assignment, including in the starter Shop submenu. Empty/error category queries do not leave an empty submenu. Saved templates, saved menus, custom links, and page assignments are not rewritten.

An empty catalog retains the editorial sections and the product collections' translated empty-state messages. Unassigned editorial images retain their Cover space and copy. Product collections and native product details delegate missing or deleted attachment handling to WooCommerce, which normally supplies its placeholder when attachment rendering returns no image. An existing attachment pointing to an unreachable file is different: the browser may still receive a broken image URL. The theme does not detect remote failures or repair merchant media. Core Navigation owns recovery from deleted saved-menu references; review its resulting menu and merchant-authored destinations before launch.

Catalog templates cover the shop, product categories, product tags, and product search, with inherited queries, sorting, counts, and pagination. Add WooCommerce's compatible product filter blocks in the Site Editor if needed; the source's bespoke filter interface is not ported. Product detail intentionally embeds WooCommerce's native product template through its Legacy Template block, preserving variations, stock rules, reviews, gallery behavior, and extension hooks rather than reimplementing them. The product body is consequently not composed of individually editable product blocks.

The header uses core Navigation with mobile overlay and an accessible submenu, core product search, and WooCommerce Mini-Cart with its native drawer. This is not the source's custom mega menu or search overlay. WooCommerce owns cart state and all price, shipping, tax, checkout, order confirmation, and gateway behavior. Order confirmation uses WooCommerce's supplied templates/endpoints; the theme never performs an independent order lookup or marks an order paid.

The source's newsletter, wishlist, quick view, recently viewed products, and animated lookbook are omitted. Fake subscriptions, fabricated reviews, unconfigured free-shipping claims, and automatic percentage-discount claims are not included. Editorial promotions do not create discount rules.

## Validation And Launch Checks

### Sandbox Order Acceptance

A separate, manual-only sandbox order workflow is implemented; it has
not established a live provider, browser, or compatibility pass. Its explicit
matrix, credential boundaries, transaction checks, manual acceptance requirements,
and exclusions are documented in
[tools/compatibility/ORDER-ACCEPTANCE.md](tools/compatibility/ORDER-ACCEPTANCE.md).
Local synthetic tests are not completed-order evidence. Existing cart/account
screens still create no orders, and their historical results and exact-version
diagnostic exceptions are unchanged. Secret setup and dispatch require separate
authorization; no Local store changes are part of this scope.

### Fresh-Installation Checkpoint

Both manual compatibility workflows now require a checkpoint immediately after
activation and before content fixtures, store configuration, or editor writes.
It uses the disposable installation's WordPress starter post/page, default recent
posts setting, no custom logo, and empty catalog; no Local database is imported
or changed. A read-only inventory requires every shipped template and template
part to resolve from the theme and rejects saved layout overrides or products.
The inventory records actual WordPress, PHP, and WooCommerce versions and must
remain identical after the browser visits.

At 1280px and 390px, the checkpoint visits the homepage, starter post and page,
empty general search, and a deliberate 404. It requires a visible main region,
site title, empty-search feedback, and a 404 search control. Without WooCommerce,
the homepage must show the starter post and no commerce blocks may remain. With
WooCommerce, the homepage must show its empty-product message. Plugin-owned
coming-soon settings are not changed; unconfigured store endpoints are outside
this checkpoint and do not receive a fresh-install acceptance claim.

Failed or incomplete evidence blocks fixture setup. Both workflows retain
fresh-install-results.json, ten screenshots, and fresh-install-trace.zip with
their existing artifacts, then require complete checkpoint evidence alongside
the configured-install and editor checks. Existing diagnostic gates and approved
commerce setup-notice exceptions remain unchanged.

The agreed acceptance matrix is WordPress 6.8/7.1.5 with PHP 7.4/8.3 without
plugins, plus WooCommerce 11.0.0/11.3.1 on WordPress 7.1.5/PHP 8.3. This checkpoint
is not release-ZIP installation testing, activation/deactivation testing, or full
storefront acceptance. Its implementation and local tests do not establish a live
pass: fresh runs for the exact published revision remain required. Publication
and dispatch need separate approval; the Local store remains untouched.

Run focused boundary and workflow-order tests with
`node --test tools/compatibility/fresh-install.test.cjs`.

### Publishing Compatibility Screening

The manual-only **Publishing Compatibility Screening** workflow is separate from
the required checks and the WooCommerce screen. It screens four disposable
combinations: WordPress 6.8 and 7.1.5, each on PHP 7.4 and 8.3. Releases are
explicitly selected rather than resolved through `latest`; actual PHP patch
versions and the theme commit are recorded. WordPress installation must satisfy
core's platform requirements; no requirement is bypassed. No plugins are active.
The workflow never connects to the Local store.

At 1280px and 390px, the browser journeys cover recent posts, listing pagination,
ordinary posts/pages, category archives, populated and empty search, 404 search
recovery, comment pagination, wrong/correct password submissions, native Page
Break content pagination, and keyboard navigation. They then switch the disposable
site to a static homepage with a separate posts index and verify both widths.
A desktop Site Editor check inserts a paragraph into the page template's main
region, saves, reloads, checks block validity recursively, and verifies the marker
on the frontend. The complete editor round-trip audit described below also runs
on each pair. Neither check is a repeat accessibility audit.

Unexpected browser errors, PHP diagnostics, setup stderr, version mismatches,
missing evidence, or failed journeys fail the screen. No WooCommerce diagnostic
exception applies. The browser records only the deliberate 404 document's exact
Chromium missing-resource console message as expected; unrelated 404s still fail.
Each combination retains versions, fixture URLs, setup stderr, cumulative PHP
phase snapshots, server logs, browser results, screenshots, and a trace for 14
days. Treat traces as disposable authenticated test evidence, not public assets.

Run the boundary tests locally with
`node --test tools/compatibility/publishing-diagnostics.test.cjs`.
Dispatch the workflow manually for the revision being evaluated. Attribute failures
before fixing theme code or proposing a changed minimum; do not suppress diagnostics
to obtain a pass. Local syntax, lint, and boundary tests are not platform passes.

On 2026-12-04, branch run 47300743240 screened theme commit 6da889a. All four
combinations passed every journey group, including desktop/mobile publishing,
static-homepage switching, and editor save/reload/frontend persistence. Actual
PHP releases were 7.4.33 and 8.3.37. Each pair had zero unexpected diagnostics
and browser errors, with only the two deliberate 404-document messages recorded
as expected. This was a clean sampled publishing pass, not a commerce pass or
complete release acceptance. Full artifacts are retained for 14 days and were
also downloaded to the ignored .cache/publishing-run-47300743240 directory.

The initial main run 47299731466 reached the navigation journey on all four pairs
but failed because the harness expected an unshipped Publishing page header link.
The non-commerce header intentionally supplies Home rather than a generated page
list. PR #28 corrects the test to activate Home from another page and assert the
destination and rendered posts. Theme runtime and diagnostic gates are unchanged;
the original failed run is not counted as a platform pass. Fresh merged-main
screening remains pending at the time of this branch evidence record.

### WooCommerce Compatibility Screening

The separate **WooCommerce Compatibility Screening** GitHub Actions workflow is
manual-only and is not part of the existing required checks. Run it from Actions
with an exact numeric WooCommerce version; its initial candidate is 11.3.1.
It pins WordPress 7.1.5 and PHP 8.3, creates a fresh database/site, copies runtime
theme files from the selected commit, and installs WooCommerce without bypassing
its platform requirements. It never connects to the Local development store.
The workflow must exist on the default branch before GitHub exposes its manual
Run workflow control. These files do not themselves constitute a successful run.

The fixture checks WooCommerce block registration across shipped patterns and
resolved theme templates, creates a simple product and a two-variation product,
uses WooCommerce-generated block Cart/Checkout pages, and creates a disposable
customer. Chromium screens homepage/catalog rendering, sorting selection,
variation resolution, add-to-cart, mini-cart dismissal, persisted cart quantity,
checkout rendering, customer sign-in, and front-page editor insertion/save/reload
with recursive block validity checks. The complete editor audit below also runs.
Browser errors and unexpected PHP log entries
fail the run. The single known setup-notice exception is described below.
A cash-on-delivery gateway is configured, but no order is submitted and no
real payment credentials are used.

Download the run's screening artifact for exact versions/theme commit, fixture
URLs, completed browser steps, trace, failure screenshot when available, and
server/PHP logs, activation-boundary PHP log snapshots, and php-diagnostics.json.
The diagnostic result distinguishes pass, pass with known issue, and fail; it
does not override a failed setup or browser step. An installation or setup failure may have only partial artifacts;
inspect the Actions step logs too. Artifacts contain disposable sessions and test
credentials, not production data, and expire after 14 days.

First establish a passing baseline, then inspect historical dependencies and run
older exact releases progressively, narrowing around reproducible failures.
Keep WordPress/PHP fixed for that comparison where supported. An incompatible
platform combination is not proof of a theme defect. Reproduce failures and
distinguish theme, plugin, platform, and harness defects before choosing a floor;
compatibility is not necessarily monotonic across releases. Record the commit,
all three platform versions, run reference, outcomes, and exclusions for each
candidate. This workflow records a commit, not a release-ZIP acceptance result.

A passing default screen is not a support promise or full acceptance. It does not cover
all block attribute schemas, sorting correctness/pagination (see the opt-in product
acceptance mode below), product gallery interactions,
responsive/keyboard/screen-reader acceptance, shipping/taxes/coupons, payment
errors, completed orders, or the full WordPress/PHP matrix. Those retain their
separate production-checklist tasks. The selected minimum is WooCommerce 11.0.0,
as documented in the support policy above; broader acceptance at that floor and
verification of advertised platform combinations remain release requirements.

### Cart And Account Acceptance Screening

Scope approved on 2026-12-10: select the manual workflow's `cart_account: true`
with both `products` and `lifecycle` false. This mode screens WooCommerce 11.0.0
and 11.3.1 on WordPress 7.1.5 / PHP 8.3, commerce-first/plain permalinks,
Chromium at 1280px and 390px. It ignores the single-version input. Selecting
more than one optional mode fails before installation. Local remains untouched.

Guarded disposable fixtures create a physical USD 100 product, fixed USD 5 and
10% coupons, expired/minimum-spend coupons, USD 10 non-taxable flat shipping,
free shipping at USD 200, and NY/CA tax rates of 10%/20%. Alaska has no shipping
rate. These artificial rules test behavior, not legal tax correctness. Inclusive
mode changes the base product price to USD 110 and uses inclusive display;
exclusive mode uses USD 100 and exclusive display. Both represent a USD 100
net price at the base NY rate. Native non-base tax adjustment remains enabled
by WooCommerce's default behavior. Each viewport has a separate customer.

UI journeys cover quantity changes, reload persistence, removal and empty-cart/
checkout recovery; coupon application/removal and invalid/expired/minimum-spend
errors; flat/free shipping selection and no-rate recovery; cart/checkout totals
under both tax modes; address-driven NY/CA recalculation; and stock loss after
cart addition followed by removal and recovery. Independent Store API reads
assert exact USD minor-unit totals, discounts, taxes, shipping, and quantities.
Store API mutations are limited to initial guest-address setup; the tested
shopping changes use native UI controls. No order or payment is submitted.

Account checks include dashboard, empty orders/downloads, address and profile
endpoints, active navigation, successful profile/billing/shipping saves after
reload, and required-field errors associated with the relevant fields. Rejected
submissions also change another field to detect partial saves. CLI assertions
verify both complete customer records afterward and unchanged order IDs. Logout
and signed-out access protection are required. This is representative required-
field validation, not exhaustive format validation: the installed WooCommerce
invalid-postcode-format notice has no field ID, unlike its required-field
notice. Password changes/reset-email delivery, payment-method management,
populated orders, completed orders/payment outcomes, additional shipping/tax/
coupon rules, manual screen readers, and other browsers/platforms are excluded.

The final always-run gate requires all 15 scenario groups at both widths,
persisted account evidence, unchanged orders, and no unexpected browser errors.
Only native HTTP 400/409 resource-error messages on the exact expected Store
API route during coupon/stock rejection may be ignored; visible rejection and
unchanged/recovered state remain required. JavaScript exceptions and all other
console errors fail. PHP diagnostics and existing known-issue rules are unchanged.
Fixtures, results, per-width traces and failure screenshots join the existing
sensitive disposable artifacts with 14-day retention. Default storefront/editor
screening still runs afterward.

Local checks: `node --test tools/compatibility/cart-account-acceptance.test.cjs`,
scoped ESLint, PHP syntax/WordPress standards, and workflow syntax/structure.
These are harness checks, not browser acceptance. Publication and fresh CI
dispatch require separate authorization; the production checklist remains open.
On 2026-12-10, all 18 cart/account boundary/guard tests and 16 neighboring
product tests passed locally, alongside scoped ESLint, PHP syntax/WordPress
standards, workflow YAML/wiring and shell syntax, and file-integrity/whitespace
checks. No browser journey or fresh compatibility workflow was run. The editor
does not resolve WP_CLI types in the new CLI-only fixture; executable syntax and
standards checks pass without loading the Local installation.

Publication and fresh CI screening were subsequently authorized on 2026-12-10.
PR #33 publishes this mode on `test/cart-account-acceptance`. Initial run
48569239621 screens commit c6daa82992213ea004bdfd84c3e684b93dafb156;
both versions passed quantity persistence, then stopped on an assertion matching
two loading-skeleton cart rows. Commit 9cee857 waits for a single hydrated row.
Run 48569969350 passed cart/empty/coupon groups, then exposed duplicated shipping
label text; d025613 targets the native radio control. Run 48570699221 passed
flat shipping but showed that the shipped cart only summarizes the selected
rate. Commit 216056e selects free shipping through checkout and checks its cart
persistence instead. No theme runtime behavior was changed.

Latest run 48571700815 at 216056e passed the first six desktop scenario groups
on both versions: cart updates, empty-cart recovery, coupons, coupon rejection,
flat shipping, and free-shipping selection/persistence. Both then stopped when
the next address change tried to fill hidden fields: the retained screenshot
shows WooCommerce's populated-address summary and its Edit button. The runner
does not reopen that form. Three runner corrections have been attempted;
further correction is paused for user direction. Later desktop scenarios,
account persistence, all mobile scenarios, and default/editor journeys are not
established by this run. No browser errors were captured before the failure.
Both required Automated Checks passed on 216056e. PHP diagnostics report pass
with known issue, one existing version-specific setup notice and zero unexpected
entries for each version; the subsequent editor-evidence gate cannot pass
because the browser abort prevented editor screening. No exception was widened.
Evidence is downloaded under ignored `.cache/cart-account-evidence-48571700815`
and retained in Actions for 14 days. Acceptance remains incomplete, the PR is
unmerged, and Local is untouched.

Continuation was authorized on 2026-12-10. Commit 7d1d0c8 opens the native
Edit shipping address control when checkout shows a populated-address summary.
Run 48573259096 verifies the correction on both approved versions: all 11
desktop cart/shipping/tax/stock scenario groups passed with no captured browser
errors. Both jobs then stopped at the dashboard active-navigation assertion:
the correct plain-permalink account URL loads, but its dashboard menu item lacks
is-active. The installed native wc_is_current_account_menu_item() reproduces
inactive for a page_id=8 query in memory, and active for its page/empty-query
cases. This supports a native plain-permalink limitation; the live query state
and a default-theme control have not been captured, so complete live ownership
attribution remains open. No assertion was relaxed or theme workaround added.
Account persistence and every mobile scenario remain unproven; default/editor
screening was not reached. Both required Automated Checks pass on 7d1d0c8.
Each PHP diagnostic result retains exactly the existing approved setup notice
and zero unexpected entries. Artifacts are downloaded under ignored
`.cache/cart-account-evidence-48573259096`, with 14-day Actions retention.
Acceptance remains incomplete and the PR is unmerged; Local is untouched.

Ownership investigation continued on 2026-12-10. Diagnostic run 48576201662 at
2eb49bf captured the actual authenticated dashboard query state under WooBlocks
and pinned Twenty Twenty-Five 1.0, using the same disposable customer session.
For both WooCommerce 11.0.0 and 11.3.1 on the fixed WordPress/PHP platform,
both themes rendered the correct account/dashboard URL `/?page_id=8`, exposed
only `page_id: "8"` in the live WordPress query, and received false from native
wc_is_current_account_menu_item('dashboard'). Both menu items lacked is-active.
Together with the native-function reproduction, this attributes the missing
dashboard active state to WooCommerce's plain-permalink handling in this tested
combination, not WooBlocks. This does not certify other versions or permalinks.

All 11 desktop cart/shipping/tax/stock groups passed again before the unchanged
dashboard assertion failed. No browser errors were captured. Both required
Automated Checks passed on the diagnostic commit. PHP diagnostics retained
only the approved setup notices, zero unexpected entries. The comparison was
diagnostic, not a complete default-theme acceptance run. Evidence is downloaded
under ignored `.cache/dashboard-evidence-48576201662`; Actions retains it for
14 days. The temporary probe, default-theme installation and theme-switching
controls were removed afterward; workflow and runner exactly match be7961e.
All 18 boundary/guard tests, scoped ESLint and whitespace checks pass after
cleanup. No dashboard exception, assertion relaxation, or theme workaround is
approved or implemented. The acceptance item remains open pending a decision
on this plugin-owned defect; account persistence and mobile checks remain
unproven. Local remains untouched and PR #33 is unmerged.

The user subsequently approved bounded known-issue handling on 2026-12-10.
Commit 5af61d6 accepts only the observed missing dashboard is-active class on
WooCommerce 11.0.0/11.3.1, WordPress 7.1.5, PHP 8.3.x and plain permalinks.
The gate requires the exact native base menu classes, matching dashboard link
and current URL on the fixture account page at the disposable loopback origin,
and complete ordered navigation evidence for both widths. Other endpoint menu
items must retain their exact active classes. Unknown classes, changed routes,
wrong platforms, missing/duplicate observations or known-issue records, and
falsely clean status fail. The issue identifier is
`wc-plain-dashboard-active-state`, recorded once per affected viewport;
successful evidence explicitly says pass with known issue. A dashboard that
correctly becomes active requires clean reporting rather than a stale issue.
No theme runtime workaround or PHP diagnostic exception is added.
All 21 boundary/guard tests, scoped ESLint, PHP syntax/WordPress standards and
whitespace checks pass locally. Fresh run 48578886532 tests this implementation;
its acceptance outcome is pending. Earlier statements that no dashboard
exception was approved describe the investigation before this decision.

Run 48578886532 at 5af61d6 completed all 30 cart/account scenario groups per
version on WordPress 7.1.5 / PHP 8.3.37. Downloaded evidence independently
validates both saved customer records, unchanged order IDs, complete navigation,
zero browser errors, and exactly one approved dashboard issue per viewport.
Default storefront (seven steps), editor and fresh-install browser evidence also
passed on both versions. The 11.3.1 job passed overall with its existing setup
notice. The 11.0.0 job failed only PHP diagnostics: 14 unexpected return-type
deprecations originated in Symfony Finder bundled inside the runner's WP-CLI
PHAR, in addition to its accepted setup notice. These entries are not suppressed
or accepted; the overall run remains failed. This records scoped browser success,
not a clean workflow pass. Evidence is downloaded under ignored
`.cache/cart-account-evidence-final-48578886532` with 14-day Actions retention.
Repeat run 48581868110 at documentation-only successor bb772a4 uses the same
implementation and unchanged strict PHP policy to check reproducibility; its
outcome is pending. No theme runtime workaround or Local mutation was made.

Repeat run 48581868110 screened bb772a415313a5c612797a72ba3b55eb15120f0e
and passed both complete workflows. Downloaded artifacts independently validate
all 30 cart/account groups per version, both persisted customer records, unchanged
orders and zero browser errors. Each cart/account result explicitly reports
pass with known issue, with exactly the two approved dashboard observations.
Default storefront (seven steps), editor and fresh-install checks pass. Each
PHP diagnostic result contains only its existing approved version-specific setup
notice and zero unexpected entries. The prior WP-CLI Symfony deprecations did
not recur in this run; the earlier failed result remains retained and is not
reclassified or suppressed. This repeat does not establish their original cause
or guarantee they cannot recur.

The production item is complete for the agreed sampled scope, not a clean
upstream pass or exhaustive acceptance across store rules, browsers, languages
or platform combinations. Order placement/payment outcomes remain separate.
Evidence is downloaded under ignored `.cache/cart-account-evidence-48581868110`
and retained in Actions for 14 days. All 37 cart/account and neighboring product
boundary tests pass locally; implementation lint/PHP standards pass. PR #33
remains unmerged, Local is untouched, and earlier pending statements are
superseded by this scoped completion.

### Product Acceptance Screening

Scope approved on 2026-12-08: the manual WooCommerce workflow has a separate
opt-in `products` input. Select `products: true` and `lifecycle: false` to screen
both WooCommerce 11.0.0 and 11.3.1 on WordPress 7.1.5 / PHP 8.3, using the
commerce-first/plain-permalink configuration and Chromium at 1280px and 390px.
The single-version input is ignored in this mode. Selecting multiple optional modes
fails before installation; this task does not expand the lifecycle matrix.

After the untouched-default checkpoint and base fixtures, guarded CI-only
fixtures create 26 parent products, unique sorting values, approved review/rating
history, managed quantities, unavailable stock, backorders, and a product with
mixed variation availability. Out-of-stock products remain visible in the
catalog. A completed fixture order establishes purchaser eligibility through
WooCommerce's order APIs; it does not submit checkout or process payment.
Sales counters are seeded independently for predictable popularity sorting.
The Local store is never used.

The browser audit compares every catalog page against fixture-derived expected
orders for all six shipped sorting options. It follows next, previous, and
numbered links, checks matching and empty product searches, and checks search
and sort preservation across pagination. Native product controls exercise
available and unavailable simple/variable products, quantity validation and
server rejection when the cart already contains the available quantity, and
simple/variation backorder purchases. These are cart additions, not checkout
orders, and are isolated from the original screening browser session.

Reviews cover approved text and accessible rating display, required review/name/
email fields, server rejection of missing ratings, guest and customer submissions,
and pending-moderation feedback. The fixture switches the store-wide verified-owner
restriction only in the disposable installation. Checks require rejection of a
signed-in non-purchaser, no guest review form when restricted, and successful
submission by the purchaser. CLI assertions then require exactly the six expected
pending reviews with matching product, author identity, rating, and purchaser
verification, and no stored rejected reviews. The original restriction is
restored on successful completion. Submissions respect the native comment-flood
interval rather than disabling its protection.

Each version must record all 12 scenario groups at both widths, plus persisted
review evidence, with no browser errors. The final evidence gate runs even after
a failed browser step; missing or partial evidence cannot pass. Product fixtures,
results, per-width traces, and failure screenshots join the existing artifacts
and unchanged PHP diagnostic gates. Existing editor/default-storefront checks
still run afterward. Artifacts contain sensitive disposable sessions and expire
after 14 days.

Run the local boundary and fixture-guard checks with
`node --test tools/compatibility/product-acceptance.test.cjs`.
These tests, PHP syntax/standards, lint, and workflow parsing are not a browser
acceptance pass. Publication and dispatch were authorized on 2026-12-08; PR #32
publishes this mode on `test/product-acceptance`. The scoped production item is
complete with the evidence below. Confirmed theme defects are in scope for repair;
plugin-owned failures remain unresolved unless explicitly accepted. No diagnostic
exception is widened. This is not a new accessibility audit, cross-browser
certification, gallery/load test, or checkout/payment acceptance.

Initial run 48053590179 at 1313992 failed on both versions because the harness
assumed the block attribute's 12-product page size. The inherited WooCommerce
catalog query actually returned 16 products, using its configured rows/columns.
Commit 823afa3 reads that native configuration without changing theme behavior.
Run 48054264775 then passed all catalog sorting, pagination, product search, and
simple-stock scenario groups at 1280px before failing the variation add-to-cart
notice assertion. Retained 11.3.1 evidence shows a successful three-item cart
addition and visible block notice, while the assertion selected only classic
notices. Commit 3be460e recognizes both native notice forms, preserving message
requirements and unchanged diagnostic rules. Later scenarios and the 390px pass
are not established by either failed run.

Run 48054926405 screened 3be460e5500f77bfd64e75cadcf29db067ac2042 and passed
both complete workflows on WordPress 7.1.5 / PHP 8.3.37. Downloaded evidence
independently validates all 24 product scenario groups per WooCommerce version,
all six expected pending reviews with persisted rating/identity/eligibility,
and zero browser errors. The existing storefront/editor and evidence gates also
passed. Each PHP diagnostic result is `pass with known issue`: exactly one
previously approved version-specific Jetpack setup notice and zero unexpected
entries. This is not a clean upstream diagnostic pass or an expanded exception.
The agreed product acceptance is complete for the two versions and widths;
other release tasks and documented exclusions remain. Both required Automated
Checks passed on the screened code commit. Artifacts are retained for 14 days
and downloaded to the ignored `.cache/product-evidence-48054926405` directory.
Local remains untouched; PR #32 is not merged.

### Commerce Lifecycle And Routing Screening

Scope approved on 2026-12-07: the WooCommerce screening workflow has an opt-in
`lifecycle` input. When selected, it ignores the single-version input and runs
12 disposable combinations: WooCommerce 11.0.0/11.3.1, commerce-first/theme-first
initial activation, and plain/post-name/custom `/journal/%postname%/` permalinks.
WordPress remains 7.1.5 and PHP remains series 8.3; actual patch versions and the
theme revision are recorded. The Local store is never used.

Each installation runs the untouched-default checkpoint before commerce seeding.
It then renames the assigned Shop, Cart, Checkout, and My account pages and checks
active, inactive, and reactivated phases on that same installation, without
reseeding between phases. This cycle runs first with shipped layouts, then with
a saved front-page layout, header, and Navigation record. At 1280px and 390px,
checks cover generated shop links, product/cart rendering, the actual cart checkout
control, hydrated populated checkout, customer login, and Orders, Addresses, and
Account details endpoints. No order is submitted or account information edited.

Inactive checks require usable publishing defaults or preserved saved merchant
text, unavailable-shopping messages on assigned store pages, and no exposed
recognizable commerce controls/raw account shortcodes. Saved navigation retains
its ordinary content link, page-backed commerce links, and authored commerce URL;
automatic menu cleanup or saved-homepage replacement is not required. Content,
metadata, theme associations, page assignments, and publishing/permalink settings
are compared across lifecycle phases and before/after browser journeys. Lifecycle
fixtures are removed before the existing editor audit; renamed page URLs are
passed forward rather than reseeding the store.

The original PHP diagnostic classifier and theme-activation log boundaries remain
unchanged. WooCommerce activation in theme-first mode occurs after that boundary;
any notice there or during later lifecycle activity is unexpected, not covered by
the existing initial-bootstrap exception. Logs are never cleared to obtain a pass.
Each matrix job retains lifecycle results, CLI output, per-journey traces, and a
failure screenshot when available, alongside the normal evidence for 14 days.
Treat these as sensitive disposable authenticated evidence.

Local boundary tests, PHP syntax/standards, lint, and workflow parsing do not
establish a lifecycle compatibility pass. The production task remains open until
all agreed combinations pass on a published revision. Publication and workflow
dispatch require separate approval. Run focused tests with
`node --test tools/compatibility/lifecycle.test.cjs`.

Publication was authorized on 2026-12-07. PR #31 contains the harness on
`test/commerce-lifecycle-routing`. Initial run 47841769314 at acb80ad exposed
a hidden navigation duplicate selected by DOM order. Run 47843002365 at 8ca57ca
confirmed the accessible-link correction, then exposed two further harness
assumptions: plain Shop URLs canonically redirect to the product archive, and
the expanded WP_Post export includes a virtual page_template value. The harness
now checks the plugin-generated catalog destination and snapshots stored post
properties plus complete metadata rather than virtual template resolution.

Run 47844315076 screened commit 52466851108fd006f8fedd0b245d75b227162be8.
Both commerce-first/plain combinations passed the complete workflow, including
lifecycle journeys and the existing storefront/editor audit, with only the
existing approved setup notice. Both theme-first/plain combinations completed
the browser step but failed PHP diagnostics. The representative 11.3.1 log
contains an early WooCommerce translation notice outside the accepted activation
window; its caller has not been independently attributed for this sequence.
No exception is extended to cover it.

All eight pretty-permalink jobs failed before overall acceptance. In the retained
11.3.1 commerce-first/custom artifact, both active default-layout widths passed;
after deactivation, /merchant-shop/ rendered the publishing blog without the
required unavailable-shopping message. The trace confirms the requested URL,
and the failure screenshot confirms the rendered blog. Stale rewrite rules are
a hypothesis, not an established root cause or an accepted workaround. Later
lifecycle phases and editor checks were not reached in that job; missing editor
evidence also fails the final gate. Do not infer those states passed.

Both required Automated Checks runs passed for 5246685. The local 79-test suite,
scoped lint, PHP syntax/WPCS, and whitespace checks passed before publication;
the subsequent narrow fixes passed the 17 lifecycle boundary tests and applicable
lint/standards checks. None substitutes for the failed matrix. Original logs and
per-job artifacts remain available for 14 days; selected evidence is downloaded
under ignored .cache/lifecycle-* paths. PR #31 remains unmerged and the production
task remains unchecked. No theme runtime, diagnostic exception, or Local store
was changed. Next isolate the inactive pretty-route behavior and attribute the
theme-first notice before considering any implementation or policy change.

Follow-up attribution on 2026-12-07 supersedes the earlier unconfirmed routing
hypothesis. Observe-only run 47847769668 at d7de2dc screened both WooCommerce
versions with theme-first activation and custom permalinks on WordPress 7.1.5 /
PHP 8.3.37. In both, the retained merchant-shop/?$ rule resolves to
post_type=product; after deactivation WordPress discards the unregistered product
type, leaving empty query variables and is_home=true instead of the assigned
Shop page. This is request routing, not a missing message in a correctly resolved
page template. No rewrite flush, cron-state workaround, or diagnostic filtering
was used to obtain that evidence.

The same probe captured both notices before init. The selected caller chain is
bundled Jetpack Nonce_Handler::init_schedule -> wp_schedule_event ->
wp_get_schedules -> WC_Install::cron_schedules -> translation. The stack reaches
this through WP-CLI EvalFile_Command loading WordPress, not theme code. Only
class/function/file/line fields were retained; no argument or object fields were
exported. This establishes the upstream caller in this sequence, but does not
approve a new exception window or convert diagnostics to a pass.

Commit 3aa8761243c2e9e2d055d6c72708f14e18a2a932 adds a narrow parse_request
recovery: only with WooCommerce absent, an empty parsed query, the exact retained
product-archive query, and a path matching the current public assigned Shop page
does it select that page by ID. It does not flush or persist rewrite changes,
rewrite merchant content, alter active commerce routing, or claim support for
unavailable product/category/pagination endpoints. The existing page fallback
then supplies the unavailable-shopping message. A real WordPress request-parser
regression failed before the fix and passed afterward, including unrelated-path,
search, private-page, nested-path, wrong-post-type, and WooCommerce-active guards.

All 80 focused local tests, applicable lint, PHP syntax/WPCS, and whitespace
checks passed. Both required Automated Checks runs passed for 3aa8761. The probe
is deleted and the workflow and diagnostic classifier exactly match their
pre-probe versions. Full probe-free matrix run 47848923510 targets this runtime
revision; its acceptance outcome is pending at this stage. PR #31 remains
unmerged, the production task stays open, and Local data is untouched.

Run 47848923510 completed on 2026-12-07 at runtime commit 3aa8761. All 12
storefront/editor steps passed, and all 144 lifecycle journeys completed with
preserved merchant state. Downloaded artifacts under ignored
.cache/lifecycle-recovery-47848923510 independently passed the lifecycle assessor,
editor evidence validator, and fresh-install verifier for every job. This
includes the jobs where the PHP gate stopped later evidence validators in CI.
The inactive pretty-permalink shop-routing defect is fixed for the agreed matrix.

The overall workflow still failed: four jobs passed with their existing known
setup issue and eight failed PHP diagnostics. All six theme-first jobs retained
one unaccepted early-translation notice. Four jobs also reported an unaccepted
cron rescheduling error for action_scheduler_run_queue with recurrence
every_minute: WooCommerce 11.0.0 theme-first/plain and theme-first/custom, and
11.3.1 commerce-first/post-name and commerce-first/custom. Two of these overlap
the translation failures. No other unexpected diagnostic types appear in the
retained classification records.

The representative 11.3.1 commerce-first/custom cron error is timestamped
15:04:23 UTC, matching the start of the saved-layout inactive phase. Action
Scheduler supplies every_minute through its cron_schedules filter while loaded.
An in-memory call through the real WordPress wp_reschedule_event reproduced
invalid_schedule for a retained action_scheduler_run_queue event with a saved
60-second interval but without that schedule provider, with no theme or database
loaded. WordPress recovers the interval then wp_schedule_event still rejects the
missing recurrence. This establishes the theme-independent failure mechanism;
the CI records do not capture every background process or prove a complete race
timeline for all four invocations.

No cron event was removed or pre-seeded, no cron execution was disabled, and no
diagnostic exception was expanded. Acceptance remains blocked by the unchanged
diagnostic policy, not by a failed browser journey. Any proposed known-issue
handling needs separate explicit approval, precise bootstrap/inactive-phase
evidence and signature/count/version boundaries, boundary tests, and a fresh
full matrix run. Preserve the failed run as failed. PR #31 remains unmerged and
the production checklist remains open; Local data is untouched.

On 2026-12-07 the user approved developing separately bounded known-issue
handling, conditional on captured inactive-phase evidence for cron. This
supersedes the earlier no-expansion policy for the following exact cases only;
earlier failed runs remain failed and are not retroactively accepted.

For lifecycle screening only, both WooCommerce 11.0.0 and 11.3.1 on WordPress
7.1.5 / PHP 8.3.x may report these separate identifiers:

- wc-VERSION-theme-first-bootstrap-i18n: one exact attributed WooCommerce
	translation notice, including its original core source line, inside the first
	fresh-install wp eval-file bootstrap only and only for theme-first activation.
- wc-VERSION-inactive-action-scheduler-cron: at most one exact
	action_scheduler_run_queue / invalid_schedule message with the every_minute
	recurrence, WP Cron argument, and 60-second interval per verified inactive
	browser interval. There are two intervals: shipped defaults and saved layout.

The recorder captures cumulative PHP logs and start/end clocks around the first
CLI snapshot and each inactive interval. Inactive recording begins only after
the fixture confirms WooCommerce is absent, and ends after browser journeys and
the unchanged-state recheck, before reactivation. The classifier requires both
intervals, matching activation/permalink/version configuration, complete successful
lifecycle evidence, append-only log prefixes, and valid UTC entry timestamps
inside the recorded windows at the log's one-second resolution. Changed messages,
duplicates beyond the limits, unknown warnings, missing or inconsistent evidence,
and entries in gaps, active phases, or reactivation remain failures. Original
activation handling remains unchanged for non-lifecycle screens; its lifecycle
use requires commerce-first activation. Clean logs do not claim a known issue.

Full original logs remain intact in php-bootstrap.json, php-phase-evidence.json,
the normal phase snapshots, and php-debug.log. php-diagnostics.json retains
accepted and unexpected text, separate issue identifiers, and per-interval
accepted entries. Accepted diagnostics are reported as pass with known issue,
never a clean upstream pass. No cron events are deleted/pre-seeded, cron execution
is not disabled, and no diagnostic filters or runtime probes are installed.
All 112 focused local tests and scoped ESLint pass, as do workflow YAML/shell
checks and whitespace validation. Fresh published-revision acceptance remains
pending; PR #31 is not merged and Local data is untouched.

### Lifecycle Acceptance Result

The agreed scoped lifecycle task completed on 2026-12-07. Run 47854093648
successfully screened commit ee1156dbab1d4460ac49bb0527b14c48f420f581 across
all 12 combinations: WooCommerce 11.0.0/11.3.1, both activation orders, and
plain/post-name/custom permalinks on WordPress 7.1.5 / PHP 8.3.37. All 144
desktop/mobile lifecycle journeys, merchant-state preservation checks, and
existing storefront/editor checks passed. Both required Automated Checks runs
passed for this exact revision. This completion supersedes the pending-acceptance
statements above, not the historical failed run records.

All 12 artifacts were downloaded to ignored .cache/lifecycle-accepted-47854093648.
Independent replay validated each lifecycle result, complete editor evidence,
fresh-install evidence, recorded phase boundaries, and PHP classification against
the intact original logs. Replayed diagnostic results exactly match CI. Each job
reports pass with known issue, retaining one translation notice: six use the
existing commerce-first setup identifier and six use the approved theme-first
first-bootstrap identifier. There are 12 accepted entries and zero unexpected
entries across the matrix; this is not a clean upstream pass.

No cron rescheduling error occurred in this successful run. Both inactive windows
were captured and validated for every job, but the approved cron exception was
not exercised by a live accepted event in this run. Its exact limits are covered
by the diagnostic boundary tests; the prior theme-independent reproduction and
failed-run evidence remain documented above. The 112 focused tests include 70
diagnostic tests. Nothing was suppressed, cron execution remained enabled, and no
cron state was pre-seeded or removed to obtain acceptance.

Completion is limited to the agreed shipped/sampled saved layouts, store roles,
permalink configurations, versions, and journeys. It does not establish full
commerce acceptance, completed-order/payment coverage, arbitrary merchant content,
all platform versions, or extracted release-ZIP acceptance. PR #31 remains
unmerged: the successful matrix tests the published branch revision, not a future
merge commit. Artifacts retain authenticated disposable evidence for 14 days and
must not be published as site assets. The Local store remains untouched.

### Complete Editor Round Trips

Current acceptance scope, approved on 2026-12-04: publishing uses WordPress 6.8
and 7.1.5 on PHP 7.4 and 8.3. Both WooCommerce 11.0.0 and 11.3.1 screens remain
on WordPress 7.1.5 / PHP 8.3; the publishing minimum is not a commerce-platform
claim. Fresh acceptance runs for this policy revision passed as recorded below.
The scoped editor task is complete, not full release acceptance. The records
below are chronological evidence; earlier references to required 6.7 acceptance,
unchanged defaults, or no approved support-floor change are superseded by this
decision, not rewritten as passes. No diagnostic exception is added.

At policy commit 869a48e3a9dd8d70e713aeb2f6c5090aa7a0a644, publishing run
47324999405 passed all four approved pairs (WordPress 6.8 / 7.1.5, PHP 7.4.33 /
8.3.37). Each completed 28 available editor round trips, six explicit commerce
dependencies, four publishing journey groups, and clean browser/PHP diagnostics.
WooCommerce 11.3.1 run 47325012753 and 11.0.0 run 47326228409 passed on WordPress
7.1.5 / PHP 8.3.37: all 34 round trips, seven storefront journeys, no browser
errors, and only their existing approved setup notices (pass with known issue).
Both required Theme Checks runs passed. Downloaded artifacts independently verify
complete inventory, results, version records, and the exact policy revision under
ignored `.cache/editor-policy-publishing`, `.cache/editor-policy-wc113`, and
`.cache/editor-policy-wc110-repeat`; Actions artifacts have 14-day retention.

The first 11.0.0 invocation, run 47325005975 on that same commit, failed despite
completing all editor/browser journeys. The strict gate rejected 14 return-type
deprecations in WP-CLI's bundled Symfony Finder, already present in the
before-theme-activation snapshot, with paths under phar:///usr/local/bin/wp-cli.
The unchanged fresh repeat above passed without those entries. This is a retained
failed tooling invocation, not an accepted diagnostic or proof of its root cause;
the repeat establishes a passing screen, not guaranteed CI reproducibility.
Its complete original logs are retained under ignored `.cache/editor-policy-wc110`.
No error filtering, log clearing, dependency workaround, or exception expansion
was introduced. Attribute any recurrence before calling the tooling defect fixed.

Completion covers the agreed shipped layouts and environments only. Hidden
patterns are instantiated in Group-wrapped editable template contexts; six
plugin-dependent layouts remain unavailable without WooCommerce and are never
counted as passes there. Commerce on WordPress 6.8, arbitrary merchant content,
all intermediate platform versions, frontend visual acceptance of every saved
layout, and extracted release-ZIP acceptance are not established. Historical
6.7 failures remain outside support rather than waived. PR #29 remains unmerged;
the Local store is untouched.

The following paragraphs record the investigation chronologically. Pending/open
acceptance and unchanged-policy statements describe their historical stage, not
the completed current scope above.

Both manual compatibility workflows now require an editor audit of all 15 shipped
templates, both template parts, and all 17 patterns. Complete cross-platform
acceptance remains unestablished. Acceptance requires passing runs on all four publishing
pairs and WooCommerce 11.0.0 and 11.3.1 on WordPress 7.1.5 / PHP 8.3. Local remains
untouched; no support claim or diagnostic exception is changed.

The user refined plugin-off acceptance on 2026-12-04 after the first run exposed
unsupported catalog blocks: every layout remains inventoried, but verified
WooCommerce-dependent layouts are explicitly unavailable when the plugin is off,
not round-trip passes. Every available publishing layout must pass on each
publishing pair; all 34 layouts must pass on each commerce pair. No plugin-free
commerce replacements or persistent publishing overrides are introduced.

The disposable fixture exporter enumerates the actual shipped files, requires
templates and parts to resolve from the theme, and reads each pattern through
WordPress's registered pattern registry, including `Inserter: no` patterns.
Patterns are instantiated into isolated Group-wrapped custom template hosts, not converted to
synced patterns. The host permits layout and template-context blocks without
altering the distributed PHP pattern. Environment-specific content and existing
publishing fallbacks are tested as WordPress exposes them. Unavailable
classification requires WooCommerce to be absent and both editor/serialized trees
to contain only unsupported placeholders whose original names identify WooCommerce
blocks, with no unrelated invalid blocks. They are not edited, stripped, or counted
as passes. Unknown dependencies and commerce-run placeholders still fail.

Each layout must open with registered, recursively valid blocks and no recovery
warnings. The audit edits existing heading, paragraph, or button content. Where
there is no editable text, it changes padding on an existing containing Group,
preserving dynamic/native content such as the Legacy Template product body. No
synthetic paragraph is inserted to stand in for editing the shipped content.
Saving must succeed and clear the dirty state. The server's saved content must
contain the exact edit at the selected block path and survive reload byte-for-byte;
the reopened editor must retain that edit and pass recursive validity, saved-state,
and recovery checks again. This distinguishes persisted content from live plugin
normalization of default attributes. This is editor persistence evidence, not a frontend visual or accessibility
pass for every layout.

Artifacts include `editor-fixtures.json` and `editor-results.json`, recording
layout identities, pattern visibility, selected edits, completion stages, and the
first failure. The evidence gate rejects missing, duplicated, unexpected, or
incomplete layouts. Browser errors and existing strict PHP gates still apply.
Run `node --test tools/compatibility/editor-layouts.test.cjs` for local inventory,
edit-selection, recursive-validation, and evidence-boundary tests. These tests,
syntax checks, and lint are not substitutes for the pending CI browser runs.

Initial commit 33195f5 failed publishing run 47306312041 on unsupported catalog
blocks, before editing, on all four pairs. Commerce runs 47306319696 (11.0.0)
and 47306329112 (11.3.1) also failed. Retained 11.0.0 evidence shows all 15
templates, both parts, and the first pattern completed; the account pattern then
had no existing editable text or containing Group. The corrected Group-wrapped
pattern host supplies the agreed editable containing layout without changing the
native account shortcode. These are failed initial runs, not acceptance passes.

Follow-up commit aeb536f passed WooCommerce 11.0.0 run 47307646983: all 34 editor
round trips and seven storefront journey groups completed, with no browser errors
and only the existing approved setup notice (pass with known issue). Downloaded
artifacts independently confirm these results under ignored
`.cache/editor-audit-accepted-wc110`. No new diagnostic exception was introduced.

Publishing run 47307640786 at the same commit completed all 34 inventory records
on each of the four pairs: 28 round-trip passes and six explicit dependencies.
The unavailable entries were archive-product, product-search-results,
single-product, taxonomy-product_cat, taxonomy-product_tag, and the catalog pattern.
The overall workflow still failed strict browser/PHP gates. Retained network
evidence identifies plugin-off product taxonomy requests returning 404, plus
template-part autosave requests returning 403 on WordPress 6.7. The latter also
recorded an autosaves-controller null-parent PHP diagnostic. These observations
do not yet establish whether a different native editor route avoids the requests
or whether theme, core, or harness changes are appropriate. No errors are filtered.

WooCommerce 11.3.1 run 47307653829 failed the live-content equality check at
front-page: the plugin added collection default attributes after reload. Commit
6b01bf8 compares actual server-saved content across reload and the exact selected
block's edit instead, retaining validity and dirty-state checks. Fresh commerce
runs 47309824714 (11.0.0) and 47309830763 (11.3.1) both passed on 2026-12-04
at 6b01bf8. Downloaded artifacts independently confirm 34 editor round trips,
seven storefront journey groups, zero browser errors, and only each release's
existing approved setup notice (pass with known issue). Evidence is retained for
14 days and downloaded under ignored `.cache/editor-audit-final-wc110` and
`.cache/editor-audit-final-wc113`. Both required Theme Checks runs also passed.

All 68 local boundary tests pass. The complete audit remains open because the
publishing browser/PHP failures above are unresolved; no new exception, diagnostic
suppression, or pre-seeded saved template-part override has been introduced.
The installed WordPress 7.1.5 source confirms the current query-based editor URL
can resolve the requested template-part entity and that savePost defaults to a
normal save. The failing autosave GET is a separate operation. This does not prove
WordPress 6.7's native UI behavior or establish an upstream attribution for its
null-parent diagnostic. A native-UI control on that version is the next
discriminating check before changing theme code or proposing an exception.
PR #29 is not merged and the Local store is untouched.

Follow-up investigation on 2026-12-04 resolved the taxonomy 404s without filtering
errors: fixtures now include resolved pattern-expanded content, parsed against
the actual editor registry before opening plugin-dependent canvases. The existing
strict classifier still requires only attributed WooCommerce placeholders and no
other invalid blocks. All 34 items remain inventoried; unavailable items are not
edited or counted as passes. Runs 47314704622, 47315745441, 47316536887,
47317468400, and 47318328293 each passed both WordPress 7.1.5 publishing jobs
with 28 round trips, six explicit dependencies, and clean browser/PHP diagnostics.

The first two runs' WordPress 6.7 native-navigation probes were inconclusive due
to a welcome overlay and incorrect toolbar selectors. Corrected run 47316536887
at c56dc0b used the actual native template-part Edit action and completed all 28
available round trips on both PHP versions, but reproduced the autosave 403 and
null-parent diagnostics. The deep link is therefore not the sole cause.

Run 47318328293 at 8fc11c5 then independently reproduced the same failure with
unmodified Twenty Twenty-Five 1.0 active, WooBlocks inactive, and no plugins.
Both WordPress 6.7 / PHP 7.4 and 8.3 controls completed native footer navigation:
GET /wp/v2/template-parts/twentytwentyfive//footer/autosaves returned 403, and
separate append-only PHP snapshots recorded two additional core
class-wp-rest-autosaves-controller.php line 167 null-parent diagnostics per pair.
The earlier default-theme run 47317468400 recorded the same request and PHP
failure but its response waiter timed out on an encoded URL; it is not counted
as a completed control. Corrected retained JSON confirms nativeNavigationCompleted
and autosaveStatus 403. This establishes that the defect is not specific to
WooBlocks in this exact tested platform combination, not that every 6.7.x patch
is affected or that autosave failures are acceptable.

Confirmed evidence is downloaded under ignored `.cache/editor-default-theme-confirmed`
and retained in Actions artifacts for 14 days. All temporary native-navigation
and default-theme probes have been removed; normal strict audit navigation and
diagnostic gates remain. No theme/core patch, saved-part pre-seeding, diagnostic
exception, support-floor change, or merge was introduced. WordPress 6.7 remains
an overall failed screen; later maintenance-release screening or an explicitly
approved known-issue policy is needed before complete acceptance.

#### WordPress 6.7 Maintenance Screening

The manual publishing workflow accepts an explicit choice of the established
matrix, WordPress 6.7.1, or WordPress 6.7.12. Candidate choices run both PHP 7.4
and 8.3; the default remains WordPress 6.7 / 7.1.5 on both PHP versions. These
are investigation inputs, not support declarations. Diagnostic rules, theme
metadata, Local, and the existing support policy are unchanged.

On 2026-12-04, commit 70df7a5 screened 6.7.1 in run 47320890138 and 6.7.12 in
run 47320896036. Every pair completed 28 available editor round trips and recorded
six WooCommerce dependencies, but all four overall screens failed. Loaded
WordPress versions exactly matched their requests; PHP versions were 7.4.33 and
8.3.37. Both releases reproduced two browser 403s and the core autosaves-controller
line 167 null-parent diagnostics. The retained 6.7.12 / PHP 8.3 trace identifies
GET /wp/v2/template-parts/wooblocks//footer/autosaves and the corresponding header
endpoint. Only the pre-existing deliberate document 404s were classified as
expected; no new browser or PHP exception was introduced.

Artifacts independently verified these results and are downloaded to ignored
`.cache/editor-maintenance-671` and `.cache/editor-maintenance-6712`, with 14-day
Actions retention. Both required Theme Checks runs passed for the screened commit;
those checks do not override these failed publishing screens. Neither tested
maintenance release supplies a clean replacement for 6.7. Releases 6.7.2 through
6.7.11 were not screened, and no monotonic failure boundary or later-version
support floor is established. Complete editor acceptance remains open, PR #29 is
unmerged, and no diagnostic waiver or support change is approved.

#### WordPress 6.8 Candidate Screening

The user authorized investigation of a later release on 2026-12-04. The manual
publishing selector now also accepts exact WordPress 6.8, retaining the established
default matrix and both PHP candidates. This is a screening input only; neither
theme metadata nor support claims were changed.

Run 47322806970 screened commit 9ec762c91677455b5f4a438ec88d59d710d45d7b on
WordPress 6.8 with PHP 7.4.33 and 8.3.37. Both jobs passed under the unchanged
strict gates. Each completed 28 available editor round trips, recorded six
WooCommerce-dependent layouts as unavailable rather than passed, and completed
all four publishing journey groups, including 1280px/390px publishing, static
homepage switching, and editor/frontend persistence. Unexpected browser errors
were empty. Before/after-activation and final PHP logs and setup stderr were empty;
php-diagnostics.json reports pass, with no known-issue exception.

Downloaded artifacts independently verified the exact loaded WordPress/PHP
versions, theme commit, full layout inventory, journey completion, and raw logs.
They are retained for 14 days in Actions and downloaded under ignored
`.cache/editor-candidate-wp68`. This is the first clean later-release publishing
candidate in this investigation, not a declaration of a support floor or proof
of the precise upstream fix. Untested 6.7 patches, later 6.8 patches, intermediate
versions, and commerce on 6.8 are not certified by this result.

WordPress 6.7 remains an overall failed editor screen. The agreed original
cross-platform acceptance is therefore still open until the user decides whether
to adopt a different publishing baseline or another explicitly scoped policy.
No exception, core/theme runtime workaround, Local mutation, or merge was made.

### Recorded WooCommerce Screening Evidence

On 2026-12-03, branch commit cbd755a completed the storefront/editor browser
step in Actions run 47097865984 with WooCommerce 11.3.1, WordPress 7.1.5,
PHP 8.3, and the pinned Ubuntu 24.04 runner. The overall run failed because
PHP diagnostics recorded early translation loading for the WooCommerce domain
during setup. That run used the original strict gate, before the narrowly scoped
exception described below. This is a successful sampled browser step, not a passing
baseline or minimum-version declaration. Earlier runs exposed and corrected an
unsupported moving runner image and two browser-assertion defects.

Follow-up investigation on 2026-12-03 captured a PHP backtrace in disposable
Actions run 47101888955. The call chain is plugins_loaded, Jetpack Config,
Connection Manager, Nonce_Handler::init_schedule(), wp_schedule_event(),
wp_get_schedules(), WC_Install::cron_schedules(), and translation of WooCommerce's
schedule labels before init. The source is WooCommerce 11.3.1's bundled Jetpack
connection scheduling, not WooBlocks. The retained php-debug.log artifact contains
the stack. Earlier command-timing observations alone did not establish causation:
removing the metadata read and reversing activation order still reproduced it.
Both speculative explanations are rejected. Version verification now checks the
loaded WC_VERSION in the fixture and records it in fixtures.json; it rejects a
mismatch before writing fixture data. The original activation order is retained.
All temporary trace probes are removed. No plugin code, scheduling state, or PHP
diagnostic filters are altered to conceal the notice. That strict baseline failed.
Browser success does not certify this fresh-install lifecycle behavior.

The approved diagnostic exceptions classify exactly one occurrence as **pass with
known issue** only for WooCommerce 11.3.1 (`wc-11.3.1-jetpack-setup-i18n`) or
11.0.0 (`wc-11.0.0-jetpack-setup-i18n`), WordPress 7.1.5, and PHP 8.3.x.
The 11.0.0 case was approved separately after independent stack attribution;
no other historical release is accepted. Each requires the exact observed English notice,
WooCommerce domain, core source path and line, and UTC log prefix, occurring only
between the snapshots immediately before and after the theme-activation command.
This is the previously attributed first post-install bootstrap, not a general
exception for early translations. No new backtrace is collected on each run;
the exception relies on the recorded investigation and this restricted signature.
Any duplicate, changed message, other version combination, or entry outside that
phase fails. Missing or non-append-only evidence also fails. The complete original
PHP log is retained without clearing or filtering; an accepted notice produces an
Actions warning, job summary, and JSON record containing its original text.
All other nonempty PHP log entries fail, including warnings, deprecations, and
fatal errors. No plugin code, cron state, debug setting, or activation order is
changed by the exception. A successful workflow with this notice is not a clean
pass, an upstream fix, a minimum-version declaration, or full release acceptance.
Merged-main run 47107072593 at commit 8575aff on 2026-12-03 established the
accepted screening baseline with WordPress 7.1.5, WooCommerce 11.3.1 and PHP
8.3.37: sampled browser journeys passed, exactly one setup notice was accepted,
and no unexpected PHP entries were found. This remains pass with known issue.

Historical discovery evidence is recorded in tools/compatibility/RESEARCH.md.
The cross-version mini-cart screen opens the cart explicitly after navigation,
checks an accessible populated dialog, then verifies Escape dismissal and opener
focus, without requiring one release's aria-hidden serialization. With that
harness, 11.3.1 passes; 10.0.0 reproducibly fails Escape dismissal on the pinned
platform; 11.0.0 passed sampled browser journeys but its recorded runs failed on
the then-unaccepted PHP notice. After separate approval, fresh branch run
47131701038 at a92fd0f succeeded on WordPress 7.1.5 / PHP 8.3.37: all seven
sampled browser checks passed, with one accepted setup notice and no unexpected
PHP entries. This is pass with known issue, not full acceptance or a support floor.
Follow-up probes found focus on BODY for the 10.0.0 Escape event; a
probe-free check confirms focus does not enter the drawer within five seconds.
The screen now requires automatic drawer focus before Escape without forcing it.
Independent stacks attribute both older setup notices to bundled Jetpack nonce
scheduling, but neither older result establishes a support floor. Attribution
alone does not authorize exceptions; 10.0.0 remains unaccepted.
All temporary probes were removed; the underlying 10.0.0 focus failure
also reproduced with Twenty Twenty-Five 1.0 and a native Mini-Cart page in
disposable run 47128120192. It is not unique to WooBlocks, but the underlying
WooCommerce/WordPress interaction remains unresolved. No historical-version
support boundary or theme workaround is inferred from that control.

Run the classifier's in-memory boundary tests with
`node --test tools/compatibility/diagnostics.test.cjs`; the workflow also runs them
before classifying its retained evidence.

### Automated Checks

Development tools require Composer 2, PHP 7.4 or later, and Node 24.15 or later (or a supported Node version listed in package.json). From the theme repository:

```sh
composer install
npm ci
composer lint
npm run lint
```

Commit both lockfiles whenever dependencies change. CI uses `composer install` and `npm ci` to install locked dependencies. `composer lint:fix`, `npm run lint:css -- --fix`, and `npm run lint:js -- --fix` apply mechanical corrections; review their diffs before committing.

PHP_CodeSniffer runs the full WordPress standard over theme PHP. JavaScript and CSS use `@wordpress/scripts`; JavaScript checks include development scripts and automatically discover future theme source. An explicit message reports when no theme JavaScript exists. CSS permits WordPress/WooCommerce-owned class names without exempting theme classes. JSON validation downloads the WordPress 6.8 schema and fails on download, parsing, or validation errors.

The Theme Checks workflow runs on every pull request and push, and can be run manually. It checks PHP syntax on 7.4 and 8.3, standards on PHP 8.3, and Theme Check 20260901 on WordPress 6.8 and the stable release resolved at runtime (`latest`). Theme Check runs against a source-only theme copy in a disposable installation with no WooCommerce dependency; it does not use or change the Local site. Its native exit status gates CI, with advisory output retained in job logs. Tooling and dependency directories are not part of the checked runtime theme.

The CI theme copy includes readme.txt (license and copyright information) and screenshot.png (a genuine 1200 x 900 homepage capture). Keep these distribution files in the copy when changing the workflow; Theme Check requires them as well as the Author header in style.css. Update the screenshot when the theme's appearance changes.

To run the same Theme Check manually in a separate disposable WordPress installation with the theme present:

```sh
wp plugin install theme-check --version=20260901 --activate
wp theme-check run wooblocks
```

After connecting this repository to GitHub and obtaining the first workflow result, protect the default and release branches using a ruleset or branch protection: require pull requests, require the **Automated Checks** status, require branches to be up to date, and prohibit bypasses. The aggregate status fails if any constituent job fails, is cancelled, or is skipped. Protect release tags separately and make any future release/deployment workflow depend on successful checks for the exact commit. This repository currently has no release workflow; adding CI alone does not enforce merging or publication.

Automated checks are not functional tests or proof of full cross-version compatibility. They do not replace the launch checks below.

Offline validation can check PHP syntax, theme JSON, block comment structure, pattern references, dependency guards, safe URLs, and native template composition. This does not prove Gutenberg save/serialize validity or successful shopping behavior.

With WooCommerce installed, verify the following before launch:

- Open every template and pattern in the Site Editor; save and reload without invalid-block recovery prompts.
- Check real images, fonts, text contrast, and layout at mobile and desktop sizes.
- Navigate by keyboard through the mobile menu, submenu, search, cart drawer, and checkout. Check focus return and Escape behavior; verify the core skip link.
- Exercise simple and variable products, unavailable variations, cart quantity changes, removals, coupons, and empty-cart states.
- Check search, category pagination and sorting, tax display, shipping zones, and account endpoints.
- Place guest and signed-in test orders through configured sandbox gateways; check failed/cancelled payments, order received, and customer order access.
- Recheck gateway-specific controls and extension styles on the dark storefront. Payment-gateway compatibility is supplied by the gateway, not the theme.

The 2026-12-02 missing-content pass used the installed WordPress/WooCommerce source for in-memory checks and read-only browser checks of the local storefront at measured 1280px and 390px widths. It covered the existing unset logo, image-free editorial Covers, department links falling back to Shop, product image loading, and a no-match product search. Missing/stale page assignments and empty/error category queries were simulated without a site bootstrap; native missing-image checks stubbed data/media boundaries. This is not a fresh-install or exhaustive plugin-state audit. No content, assignments, saved menus, templates, or plugin settings were changed. Detailed evidence and remaining limitations are in PRODUCTION-TODO.md.
