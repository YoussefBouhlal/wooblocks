# WooCommerce Version Discovery

Investigation date: 2026-12-03. No minimum supported version is declared.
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
  rather than setting aria-hidden on the drawer. The harness is being corrected
  to check accessible-dialog presence/dismissal and focus return. Both versions
  must be rerun before accepting that correction. This does not change theme
  runtime code or certify the theme's focus bridge on older implementations.

Run sources:

- https://github.com/YoussefBouhlal/wooblocks/actions/runs/47107072593
- https://github.com/YoussefBouhlal/wooblocks/actions/runs/47109128472
- https://github.com/woocommerce/woocommerce/blob/10.0.0/plugins/woocommerce/client/blocks/assets/js/base/components/drawer/index.tsx

## Historical API Samples

| Theme dependency | Tagged primary-source observation | Consequence |
| --- | --- | --- |
| Catalog Sorting `useLabel` | Absent in 9.4.3 block schema; boolean in 10.0.0 schema | 9.4.3 cannot be assumed to preserve the shipped label setting. Exact introduction and rendered impact still need investigation. |
| Mini-Cart `addToCartBehaviour` | String attribute present in 9.4.3 | Attribute presence alone does not establish `open_drawer` behavior. |
| Named New Arrivals collection | Collection definition present in 9.4.3 with date ordering and a seven-day preset | The theme supplies its own query; preset presence does not prove equivalent query/editor semantics. |
| Drawer semantics | 10.0.0 uses a mounted dialog and unmounts on close | Do not require newer aria-hidden serialization in cross-version tests. |

Primary source URLs:

- https://github.com/woocommerce/woocommerce/blob/9.4.3/plugins/woocommerce-blocks/assets/js/blocks/catalog-sorting/block.json
- https://github.com/woocommerce/woocommerce/blob/10.0.0/plugins/woocommerce/client/blocks/assets/js/blocks/catalog-sorting/block.json
- https://github.com/woocommerce/woocommerce/blob/9.4.3/plugins/woocommerce-blocks/assets/js/blocks/mini-cart/block.json
- https://github.com/woocommerce/woocommerce/blob/9.4.3/plugins/woocommerce-blocks/assets/js/blocks/product-collection/collections/new-arrivals.tsx

## Next Discriminating Checks

1. Rerun 10.0.0 and 11.3.1 against the same corrected harness commit.
2. Distinguish any remaining theme, plugin, platform, and harness failures.
   Keep unexpected diagnostics failing; do not generalize the baseline exception.
3. Locate the introduction of `useLabel`, then inspect actual label rendering,
   gallery bridge APIs, Legacy Template, block schemas, and saved editor behavior
   around the resulting candidate boundary.
4. Test narrower candidates only after interpreting the preceding result. Keep
   WordPress/PHP fixed where supported and record the exact combination.

The advertised publishing minimum is separate from the commerce stack. No older
release has passed the overall screen yet, and no support policy is selected.