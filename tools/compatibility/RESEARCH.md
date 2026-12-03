# WooCommerce Version Discovery

Investigation date: 2026-12-03. The selected minimum supported WooCommerce version
is 11.0.0. This is a support-policy decision, not proof that every older release
fails or that broader release acceptance is complete.
Source presence is not proof of equivalent behavior, editor persistence, or full
compatibility. Historical releases are disposable test candidates, not deployment
recommendations.

## Baseline And Candidate Evidence

- Theme commit `8575aff5d29bc93199af4669da20fb4cf66b93d6`, WooCommerce
  11.3.1, WordPress 7.1.5, PHP 8.3.37: Actions run `47107072593` succeeded
  with the documented setup known issue (one accepted notice, zero unexpected
  entries). This is sampled screening, not complete acceptance.
- The same commit with WooCommerce 10.0.0: run `47109128472` failed at the
  mini-cart assertion requiring `aria-hidden="false"`. Its log showed an open
  drawer with `role="dialog"` but no aria-hidden attribute. PHP diagnostics also
  failed on early WooCommerce translation loading; the 11.3.1 exception does
  not apply and attribution is not established for this candidate.
- The 10.0.0 drawer source uses `role="dialog"` and returns null after closing,
  rather than setting aria-hidden on the drawer. The harness was corrected
  to check accessible-dialog presence/dismissal and focus return. Both versions
  were rerun at `9a00eb542ac64bd913b1510640507dd84675dd8e`. This does not change theme
  runtime code or certify the theme's focus bridge on older implementations.

## Corrected Harness Results

All three candidates below used theme/harness commit
`9a00eb542ac64bd913b1510640507dd84675dd8e`, WordPress 7.1.5 and PHP 8.3.37.

| WooCommerce   | Run           | Browser step                                               | PHP diagnostics / overall                    |
| ------------- | ------------- | ---------------------------------------------------------- | -------------------------------------------- |
| 11.3.1        | `47109787937` | Pass                                                       | Pass with the existing known issue / success |
| 10.0.0        | `47109781288` | Open populated dialog remained exposed after Escape        | One unaccepted notice / failure              |
| 10.0.0 repeat | `47110234239` | Same Escape assertion failed                               | Failure                                      |
| 11.0.0        | `47110242174` | All seven sampled steps passed; no captured browser errors | One unaccepted notice / failure              |

The 10.0.0 failure is reproducible in this combination. The follow-up below narrows
it to missing automatic drawer focus; ownership remains unresolved.
Later browser steps were not reached. It does not prove a monotonic version
boundary or that every 10.x release fails. Independently captured stacks now
attribute the setup notices, but do not extend the 11.3.1 exception.
No older candidate passed the overall gate. Original logs, screenshots/traces,
and version records are in the run artifacts, subject to 14-day retention.

## Focus And Setup Attribution Follow-Up

Diagnostic commit `a7ca850` ran 10.0.0 in `47122560775` and 11.0.0 in
`47122568427`. The 10.0.0 focus probe observed BODY before Escape and an
unprevented Escape outside the drawer. The 11.0.0 probe observed the drawer's
close button before Escape. The tagged 10.0.0 overlay handles Escape only when
the event reaches it; this explains the missed handler, not the original cause
of missing focus. Source:
https://github.com/woocommerce/woocommerce/blob/10.0.0/plugins/woocommerce/client/blocks/assets/js/base/components/drawer/index.tsx

Both independent setup stacks show this caller chain:

```text
plugins_loaded -> Jetpack Config -> Connection Manager
   -> Nonce_Handler::init_schedule -> wp_schedule_event -> wp_get_schedules
   -> WC_Install::cron_schedules -> __ -> early WooCommerce translation notice
```

This attributes these particular notices to WooCommerce's bundled Jetpack
scheduling, not theme translation calls. It does not authorize an exception for
either historical version. Sources are setup-trace.json in the two diagnostic
run artifacts:

- https://github.com/YoussefBouhlal/wooblocks/actions/runs/47122560775
- https://github.com/YoussefBouhlal/wooblocks/actions/runs/47122568427

The probe requested DEBUG_BACKTRACE_IGNORE_ARGS, but inspection found argument
fields retained by WP-CLI's handling. Do not publish the raw stacks or treat them
as argument-free. Artifacts remain sensitive disposable test evidence; only
class/function/path fields were used here. Normal error reporting was retained.

All probes were removed at `d8a8bde`. The screen now waits for automatic focus
inside the populated drawer before sending Escape; it never forces focus.
Probe-free 10.0.0 run `47123290342` failed this focus precondition after five
seconds, rejecting the short-race hypothesis. Probe-free 11.0.0 run `47123299417`
passed browser checks but still failed PHP diagnostics. Baseline 11.3.1 run
`47123342062` succeeded with its existing known issue. These are observations
on WordPress 7.1.5 / PHP 8.3, not general claims about all older installations.
No theme runtime, scheduling state, or exception rules changed.

Run sources:

- https://github.com/YoussefBouhlal/wooblocks/actions/runs/47107072593
- https://github.com/YoussefBouhlal/wooblocks/actions/runs/47109128472
- https://github.com/woocommerce/woocommerce/blob/10.0.0/plugins/woocommerce/client/blocks/assets/js/base/components/drawer/index.tsx

## Historical API Samples

| Theme dependency               | Tagged primary-source observation                                                | Consequence                                                                                                                     |
| ------------------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Catalog Sorting `useLabel`     | Absent in 9.4.3 block schema; boolean in 10.0.0 schema                           | 9.4.3 cannot be assumed to preserve the shipped label setting. Exact introduction and rendered impact still need investigation. |
| Mini-Cart `addToCartBehaviour` | String attribute present in 9.4.3                                                | Attribute presence alone does not establish `open_drawer` behavior.                                                             |
| Named New Arrivals collection  | Collection definition present in 9.4.3 with date ordering and a seven-day preset | The theme supplies its own query; preset presence does not prove equivalent query/editor semantics.                             |
| Drawer semantics               | 10.0.0 uses a mounted dialog and unmounts on close                               | Do not require newer aria-hidden serialization in cross-version tests.                                                          |

Primary source URLs:

- https://github.com/woocommerce/woocommerce/blob/9.4.3/plugins/woocommerce-blocks/assets/js/blocks/catalog-sorting/block.json
- https://github.com/woocommerce/woocommerce/blob/10.0.0/plugins/woocommerce/client/blocks/assets/js/blocks/catalog-sorting/block.json
- https://github.com/woocommerce/woocommerce/blob/9.4.3/plugins/woocommerce-blocks/assets/js/blocks/mini-cart/block.json
- https://github.com/woocommerce/woocommerce/blob/9.4.3/plugins/woocommerce-blocks/assets/js/blocks/product-collection/collections/new-arrivals.tsx

## Selected Support Floor And Remaining Acceptance

On 2026-12-03, the user selected WooCommerce 11.0.0 as the minimum supported
version and ended narrower historical discovery for this task. Earlier versions
are outside the supported commerce range by policy, not because every such
release was demonstrated to fail. This boundary is documented in both shipped
readmes; it does not block plugin installation or activation.

Merged-main run 47132733924 confirms the sampled 11.0.0 result described below.
The minimum-version definition task is complete. Broader acceptance of editor
round trips, gallery behavior, accessibility, commerce transactions, the intended
WordPress/PHP matrix, and the extracted release ZIP remains separate and open.
The advertised publishing minimum is separate from the commerce stack; each
WooCommerce release's own platform requirements still apply. Neither approved
setup-notice exception extends automatically to other versions.

## Theme Control Comparison

On 2026-12-03, disposable run `47125434745` at `4af50e9` compared fresh pages
with unchanged WooBlocks, its cart-focus script disabled, and all requested
WooBlocks-owned static JS/CSS disabled. Every populated drawer failed automatic
focus and Escape dismissal. These controls do not remove theme markup, generated
global styles, or server-side behavior, so a full theme comparison followed.

Run `47126154049` was inconclusive: the temporary Twenty Twenty-Five control
matched two Mini-Cart buttons and stopped before recording an outcome. Its empty
cart observation was not used as focus evidence. The repaired control explicitly
waited for the Store API to contain Screening shirt, then selected the Mini-Cart
inside main on a separate page containing the native block.

Run `47128120192` at `9bd9bba` completed that control with Twenty Twenty-Five
1.0 active, WooCommerce 10.0.0, WordPress 7.1.5, and PHP 8.3.37. The native
populated dialog again failed automatic focus within five seconds and remained
exposed after Escape. Its default-theme-control.json records focused=false and
dismissed=false. This is a focused control experiment, not a successful full
default-theme screen. It changed neither PHP exception policy nor the Local site.

The default-theme reproduction establishes that this failure is not unique to
WooBlocks. It does not prove that WooBlocks has no additional focus defects or
identify whether the underlying cause belongs to WooCommerce, WordPress, or their
historical-version interaction. Do not infer that every 10.x release is technically
incompatible; those releases are now outside the selected support range by policy.
No focus was forced and no runtime workaround was introduced. All temporary
control code and default-theme installation steps were removed after collection.

Primary run evidence (artifacts expire after 14 days):

- https://github.com/YoussefBouhlal/wooblocks/actions/runs/47125434745
- https://github.com/YoussefBouhlal/wooblocks/actions/runs/47126154049
- https://github.com/YoussefBouhlal/wooblocks/actions/runs/47128120192

## Separately Approved 11.0.0 Setup Known Issue

On 2026-12-03, the user approved a separate exception for WooCommerce 11.0.0
on WordPress 7.1.5 / PHP 8.3.x, identified as wc-11.0.0-jetpack-setup-i18n.
The independent attribution above remains the basis for this decision. Retained
phase logs from runs 47110242174 and 47122568427 each contain exactly one
matching activation-phase notice, an empty pre-activation log, and no later PHP
entries. The original classifier rejected both; the approved change accepts
that exact signature without changing the logs, platform pins, or workflow.

Both accepted versions exercise the full boundary suite: 38 tests pass, including
rejection of 10.0.0, adjacent/intermediate releases, other platforms, duplicates,
changed signatures, wrong phases, unexpected entries, and inconsistent snapshots.
The JSON identifier and Actions warning distinguish 11.0.0 from 11.3.1.
This is pass with known issue, not a clean upstream pass.

Fresh branch run 47131701038 at a92fd0f25808302794b03da21be11564e7cdce91
succeeded on WordPress 7.1.5 / WooCommerce 11.0.0 / PHP 8.3.37. All seven
sampled browser checks passed with no captured browser errors. The diagnostic
record identifies wc-11.0.0-jetpack-setup-i18n, exactly one accepted notice,
and zero unexpected entries. Original phase logs and browser evidence are
retained in the run artifact for 14 days. Required Theme Checks also passed
for this revision.

PR #25 merged as a1e6bab3d06c9604e2120598a68829452d3ebebc. Merged-main run
47132733924 succeeded on the same WordPress 7.1.5 / WooCommerce 11.0.0 /
PHP 8.3.37 combination: seven sampled browser checks passed with zero captured
errors, one accepted setup notice, and zero unexpected PHP entries. This is
pass with known issue, not a clean upstream pass or full acceptance. The later
11.0.0 support-floor decision is recorded above; it does not expand this evidence.

Primary run evidence:

- https://github.com/YoussefBouhlal/wooblocks/actions/runs/47131701038
- https://github.com/YoussefBouhlal/wooblocks/actions/runs/47132733924
