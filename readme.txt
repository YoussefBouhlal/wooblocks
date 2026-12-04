=== WooBlocks ===
Requires at least: 6.8
Tested up to: 7.1
Requires PHP: 7.4
Version: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

== Description ==

A standalone editorial fashion block theme with native WooCommerce support.
Commerce requires WooCommerce 11.0.0 or later, installed and configured separately.
Earlier WooCommerce versions are outside the supported commerce range; this
documented minimum does not block their installation or activation.
WooCommerce's own WordPress/PHP requirements also apply. The minimum was screened
on WordPress 7.1.5 / PHP 8.3.37 with an attributed setup notice (pass with known
issue), not a clean upstream pass or full release acceptance. See README.md for
the support policy, exact evidence, and remaining launch checks.
Without WooCommerce, the shipped homepage displays configured static page
content or recent posts. Recognizable commerce blocks and legacy shortcodes
are suppressed, with shopping-unavailable messages for store interfaces.
Saved layouts retain precedence; custom shopping copy and links are not rewritten.
See README.md for setup, development checks, and the functional launch checklist.

WordPress 6.8 and PHP 7.4 are the publishing minimums, approved on 2026-12-04.
Earlier WordPress releases are outside the supported publishing range. Functional
publishing and editor screening passed on WordPress 6.8 and 7.1.5, each with PHP
7.4.33 and 8.3.37, without active plugins. WordPress 6.7, 6.7.1, and 6.7.12 failed
the later editor diagnostic gate; their earlier narrower passes do not establish
current support. See README.md for exact evidence and limitations.
This is not complete release acceptance; the Tested up to header does not certify
every PHP/WordPress combination. Commerce platform requirements remain separate.

== Copyright ==

WooBlocks, Copyright 2026 Youssef Bouhlal.
WooBlocks is distributed under the terms of the GNU General Public License,
version 2 or later for its own contributions, except the gallery bridge below,
which is distributed under GNU GPL version 3 or later. Distribution including
that bridge must honor its GPLv3-or-later terms; the theme's GPLv2-or-later
declaration does not offer GPLv2-only permission for that resource. Bundled
fonts retain their separate OFL terms.

Photography is not bundled. Supply appropriately licensed photography through
the WordPress editor before launch.

== Bundled Resource Inventory ==

Audited: 2026-11-30. Status: scoped resource-credit audit complete on the
recorded declarations, user confirmations, and conservative gallery attribution.
This is not independent rights verification or overall release clearance.

A bundled resource is material distributed with WooBlocks. This provisional
inventory follows the source-only theme copy in .github/workflows/checks.yml,
not a release ZIP manifest. It covers 63 files, grouped below. Reconcile it
with the actual extracted release ZIP before submission; additions need credits
and a source/license check of their own. Font credits follow this inventory.
Updated 2026-12-02 to include the archive empty-state pattern, authored for
WooBlocks under the theme terms below; no external material was added.

Theme source and documentation:
Files: functions.php, style.css, theme.json, README.md, readme.txt.
Declared copyright: 2026 Youssef Bouhlal.
Declared license: GNU GPL version 2 or later.
License: https://www.gnu.org/licenses/gpl-2.0.html
Local source history begins at 3b0886b5c90bc2d38af4b09b07819202a1cf10c5.
This declaration does not establish rights to third-party material. The
storefront-design confirmation and conservative gallery-code attribution are
recorded below.

Storefront styles and compatibility scripts:
Files: assets/css/storefront.css; assets/js/cart-focus.js,
assets/js/gallery-motion.js, assets/js/payment-accessibility.js,
assets/js/quantity-labels.js.
Source: WooBlocks theme source and local Git history.
The theme's declared copyright/license applies to its own contributions;
gallery-motion.js is credited separately below under GPLv3 or later.

Bundled license documents:
Files: assets/licenses/WordPress-GPL-2.0.txt,
assets/licenses/WooCommerce-GPL-3.0.txt.
Sources: app/public/license.txt and the installed WooCommerce license.txt,
copied verbatim on 2026-11-30, including their notices and full GPL texts.
The WordPress document supplies the GPLv2 text for the theme's own declaration;
its notices describe WordPress, not a claim that WordPress code is bundled.
The WooCommerce document retains contributor, WooThemes, and Jigoshop notices
and supplies the full GPLv3 text applicable to the gallery bridge. License-text
copyrights and verbatim-copy permissions remain as stated in those documents.
WordPress document SHA-256:
49e97f629ce763abb2f8f1f13da74cb5a8a9a72a0e72a7477d1540c98cef5141
WooCommerce document SHA-256:
03fdcdce033d6d7c061234e447195bf50fdaf3724708eb712dd4d90a6279ba12

Template parts:
Files: parts/header.html, parts/footer.html.
Source: WooBlocks theme source and local Git history.
Declared copyright/license: theme terms above; the storefront-design rights
confirmation is recorded below.

Patterns:
Files under patterns/: 404-content.php, account.php, archive-no-results.php, catalog.php,
categories.php, comments.php, faq.php, footer.php, header.php, hero.php,
index-heading.php, index-no-results.php, new-arrivals.php, promotion.php,
search-form.php, search-no-results.php, story.php.
Source: WooBlocks theme source and local Git history.
Declared copyright/license: theme terms above; the storefront-copy and design
rights confirmation is recorded below.

Templates:
Files under templates/: 404.html, account.html, archive-product.html,
archive.html, commerce.html, front-page.html, index.html, page-no-title.html,
page.html, product-search-results.html, search.html, single-product.html,
single.html, taxonomy-product_cat.html, taxonomy-product_tag.html.
Source: WooBlocks theme source and local Git history.
Declared copyright/license: theme terms above; the storefront-design rights
confirmation is recorded below.

Font source record:
File: assets/fonts/SOURCES.json.
Source: the recorded publisher downloads and notices, assembled for WooBlocks.
Declared copyright/license for the record: theme terms above. This does not
replace the OFL terms of the recorded font files and notices.

Screenshot:
File: screenshot.png (1200 x 900).
SHA-256: cb78afe47bd4679074bd4521ea74faa3fb30a7a696b0ab52b2258dcc0c86d1ed
Source: local WooBlocks homepage capture supplied by the user on 2026-12-03
as block-themes.local_.png. The user reported using Chrome; the browser version
and exact capture time were not supplied. Installed unchanged after verifying
the PNG dimensions and visually reviewing the complete header, hero and its
shopping buttons, and beginning of the next section. No photography, optional
logo, admin bar, browser chrome, or open overlay appears. The native page
scrollbar remains visible. WooBlocks is the capture site's configured title,
not a hard-coded theme wordmark. The temporary title was restored afterward.
Declared copyright/license: theme terms above; the user's existing storefront
design/copy creation-or-permission confirmation is recorded below. Capture
authorship/tool provenance is user-reported, not independently observed; the
file dimensions, hash, and visible composition were independently checked.
This replaces the older screenshot introduced in local commit
57eab47bc1f9aec701933ce0e6c898d16a001cbb and its 2026-11-30 provenance record.

== Provenance Evidence And Gallery Attribution ==

Storefront design and copy:
The local WooNext storefront shares hero copy, named color values, and the
Anton/Archivo/Pinyon Script combination with WooBlocks. Its README identifies
https://github.com/imranhsayed/woo-next and claims MIT licensing, but the
referenced LICENSE.md is absent locally and the attempted upstream master
LICENSE.md lookup returned 404 on 2026-11-30. This does not establish that no
license exists elsewhere. WooNext's storefront-redesign 4.0 release notes
attribute the design to wordpress/demo-project/WooNext-Storefront-Redesign,
which was not located within this workspace. An upstream project's license
claim does not establish rights to later redesign contributions. Do not infer
MIT coverage for the prototype from this upstream README alone.

Local history follow-up on 2026-11-30: WooNext commit
2a6b4c9f1c9487aba7e969575c04efc864c816c2, dated 2026-11-15 and authored as
Imran Sayed, introduced the storefront-redesign release notes. Its README
already contained the MIT declaration and LICENSE.md link. No tracked license
text or named prototype files were found by the local history/path checks.
Commit authorship and a general README declaration do not establish ownership
of the prototype or permission from its actual rights holder.

User confirmation on 2026-11-30: when asked whether they created the prototype
and its copy or obtained permission to redistribute and modify them, the user
answered yes. This records the confirmed creation-or-permission statement;
it does not distinguish those alternatives, identify an additional author,
or supply a separate third-party license text. No third-party exceptions were
separately reported. For this scoped audit, the earlier missing permission
confirmation is resolved on that user-reported basis, not by independently
verifying ownership or extending WooNext's MIT declaration. Existing third-party
notices, including the font notices, remain separate and unchanged.

Gallery reduced-motion bridge:
File: assets/js/gallery-motion.js, introduced in local commit
37b7d5f0f775a1ba619550f4aee31224ff07d201 on 2026-11-25.
Its gallery setup and event handling closely parallel WooCommerce's
assets/js/frontend/single-product.js, ProductGallery.prototype.openPhotoswipe.
This is evidence to investigate adaptation, not proof of the original source
revision. The installed WooCommerce license identifies Copyright 2015 by the
contributors and GNU GPL version 3 or later:
https://github.com/woocommerce/woocommerce
https://www.gnu.org/licenses/gpl-3.0.html
On 2026-11-30 the user approved conservatively treating the bridge as an
adaptation, without asserting a proven historical source version. The bridge
now retains contributor/WooThemes and Jigoshop credits and is distributed
under GNU GPL version 3 or later (SPDX: GPL-3.0-or-later), not GPLv2-only.
WooBlocks modifications: Copyright 2026 Youssef Bouhlal. Modified 2026-11-25
for reduced-motion interception, zero-duration gallery/zoom animations, and
native focus/video synchronization; attribution notice added 2026-11-30.
Full upstream notices and GPLv3 text: assets/licenses/WooCommerce-GPL-3.0.txt.
The attribution change does not change executable code or assert ownership
of upstream contributions. Retaining notices is the approved conservative
treatment, not proof of the original revision or a legal certification.

Local comparison reference checked on 2026-11-30: the installed plugin header
reports WooCommerce 11.3.1. This identifies the inspected local copy, not the
bridge's original upstream version or an independently authenticated release.
SHA-256 of the inspected assets/js/frontend/single-product.js:
27a3143118c1e5d4c6fb0b2bd0a106ab112425fe11bfb2b4d1271aa0291711ca
SHA-256 of the inspected WooCommerce license.txt:
03fdcdce033d6d7c061234e447195bf50fdaf3724708eb712dd4d90a6279ba12
SHA-256 of this theme's assets/js/gallery-motion.js before the notice:
608b5009472ac872f2377847e677f404d45eba6ac80403ca6f538eb949a1970b
SHA-256 with the 2026-11-30 attribution notice:
f95c6742decb7c147ebe5bf95c71e100027de8ef3ea000c2ec7de053fbf5d550
Matching slider-index selection, caption handling, timeToIdle, and gallery
focus/video event handling support a conservative adaptation review. These
hashes make the comparison reproducible; they do not prove the historical
source. The approved treatment retains the full local upstream notice set.

The scoped all-resource task is complete on the evidence and confirmations
above. No resource was removed or replaced; the approved gallery-specific
terms and notices do not replace the fonts' licenses or other upstream terms.
The CI assets copy automatically includes both full GPL documents. Reconcile
these credits against the extracted final release ZIP and retain all notices.
Fresh-install tests, screenshot refresh, and overall release clearance remain
separate tasks. Any new third-party material requires its own source and terms.

== Resources Not Bundled ==

WordPress and WooCommerce are installed separately. Core block icons and
WooCommerce's mini-cart icon are rendered by those dependencies; no separate
icon artwork or icon library is included in the inventory. The gallery bridge
uses WooCommerce-provided jQuery, PhotoSwipe, its default UI, and gallery/slider
APIs; copies of those libraries are not included in this theme's assets.
This exclusion does not exempt any adapted code inside the bridge from credits.

Editorial Cover images are unassigned; product images and merchant logos are
site content, not bundled media. No bundled photography or standalone logo
files were found. Merchant media needs its own redistribution permission if
included in a future package or screenshot.

Development dependencies, node_modules, vendor, lockfiles, scripts, lint
configuration, caches, repository metadata, GLOSSARY.md, and PRODUCTION-TODO.md
are outside the provisional CI theme copy. Git ignore rules alone do not
exclude them from a future ZIP. Release packaging is a separate open task.

== Audit References ==

WordPress requires a resource list and source, copyright, and license credits:
https://make.wordpress.org/themes/handbook/review/required/
Its accepted bundled-font licenses explicitly include SIL OFL:
https://make.wordpress.org/themes/handbook/review/resources/
The theme-review font exception is distinct from GPL license compatibility:
https://make.wordpress.org/themes/handbook/get-involved/onboarding-for-new-reviewers/licensing-assets/
Checked 2026-11-30. These references do not establish asset authorship or
guarantee directory acceptance; source and permission evidence are still needed.

== Bundled Fonts ==

All three families are redistributed under the SIL Open Font License 1.1,
an accepted bundled-font license under the WordPress.org Theme Directory's
font rules. This font exception is not a claim that OFL is GPL-compatible.
The fonts retain their OFL terms; the theme's GPL license does not replace
them. Full license and copyright notices accompany each family. No
theme-specific font modifications have been made.

Archivo, Copyright 2020 The Archivo Project Authors.
Project: https://github.com/Omnibus-Type/Archivo
Files: assets/fonts/archivo/*.woff2 (normal and italic, weights 100-900).
License: assets/fonts/archivo/OFL.txt

Anton, Copyright 2020 The Anton Project Authors.
Project: https://github.com/googlefonts/AntonFont.git
Files: assets/fonts/anton/*.woff2 (normal, weight 400).
License: assets/fonts/anton/OFL.txt

Pinyon Script, Copyright 2024 The Pinyon Project Authors.
Project: https://github.com/SorkinType/Pinyon
Files: assets/fonts/pinyon-script/*.woff2 (normal, weight 400).
License: assets/fonts/pinyon-script/OFL.txt

WOFF2 files were obtained from Google Fonts on 2026-11-27, retaining all
published Latin, Latin Extended, and Vietnamese subsets and Unicode ranges.
The source stylesheet, individual file URLs, and SHA-256 hashes are recorded in
assets/fonts/SOURCES.json. Google Fonts is a development-time source only;
the theme serves the bundled fonts from the site's own origin.

License notices were obtained from google/fonts revision
95f4904fc8bcf26d3420fe315560c96417c6dec7, under ofl/archivo/OFL.txt,
ofl/anton/OFL.txt, and ofl/pinyonscript/OFL.txt respectively:
https://github.com/google/fonts/tree/95f4904fc8bcf26d3420fe315560c96417c6dec7/ofl
