# Sandbox Order Acceptance

## Status

Implemented on 2026-12-14; no provider/browser/platform pass is established.
Branch, commit, push, and PR publication were authorized separately on that date.
The workflow has not been dispatched. No credentials have been configured and
the Local database is untouched. Keep the production task open
until fresh exact-revision CI evidence and the user's manual confirmation pass.

Local follow-up validation on 2026-12-14: 62 combined order/cart-account tests
pass, including 25 unsafe fixture-input cases before mutation. Malformed stored
gateway settings now fail the snapshot guard without PHP warnings. The guard
tests mock WordPress boundaries and substitute the PHP version in memory; they
do not boot WordPress or establish actual platform compatibility. Scoped ESLint,
PHP syntax, WordPress PHPCS, and whitespace checks pass. The editor still cannot
resolve the external WP_CLI type; no production stub is introduced.

This is a separate opt-in workflow, not an expansion of the zero-order
cart/account screen. It does not change runtime theme code, historical support
evidence, or the existing version-specific PHP diagnostic exceptions. Unexpected
diagnostics fail, including activation notices on the new patch versions.

## Agreed Matrix

| WooCommerce | Stripe Gateway | WordPress | PHP |
| --- | --- | --- | --- |
| 11.0.2 | 11.2.0 | 7.1.5 | 8.3.x |
| 11.3.2 | 11.3.0 | 7.1.5 | 8.3.x |

Plain permalinks, Chromium at 1280px and 390px, guest and existing signed-in
customer. Each performs ordinary card success, authenticated card success,
decline followed by retry, and explicit authentication cancellation followed by
retry: 16 journeys per combination, 32 total. Closing the browser is not a
cancellation. Missing native cancellation controls block that scenario.

Use one physical product at quantity two: USD 200.00 subtotal, USD 10.00
non-taxable shipping, USD 20.00 tax, USD 230.00 total, automatic capture.
Check saved order, provider intent/charge, native signed webhook processing,
stock reduction, recovery, confirmation reload, customer order history/details,
and native guest/unrelated-customer access protection. No custom authorization
or payment implementation is introduced.

## Before Any Dispatch

Protected environment setup and dispatch require separate approval.
Use a dedicated disposable Stripe test environment with no real customer data
or other concurrent tests. The runner rejects live keys and live-mode evidence.
The two jobs run serially because the CLI forwards account-wide events.

The user must enter `STRIPE_TEST_SECRET_KEY` and `STRIPE_TEST_PUBLISHABLE_KEY`
directly into a protected GitHub environment named `stripe-sandbox`, with required
reviewers and trusted-branch restrictions. Never send them through chat, command
arguments, PRs, or committed files. Recheck provider permissions and current
security advisories before authorizing a run. Select and review an exact Stripe
CLI release; supply its numeric version in the workflow's `stripe_cli` input.
The example in that input is not a verified dependency recommendation.

The CLI uses the test key through its environment and obtains a job-local signing
secret. Real sandbox events are forwarded to the gateway's native `wc-api=wc_stripe`
endpoint. The observer records only successful event/intent IDs after native
gateway processing; the runner retrieves the genuine event and intent from
Stripe and reconciles their identities and amounts. It does not trigger synthetic
events or intercept payment requests. Native deferred processing is polled for
up to four minutes while due cron events run.

This proves only the forwarded local delivery path, not public production
webhook hosting. Browser/provider selectors are intentionally strict: changed
Stripe fields, unsupported cancellation, authentication problems, missing events,
or setup failures must fail rather than generate fabricated evidence.

## Evidence And Remaining Acceptance

Only a complete, allowlisted `order-results.json` is uploaded, for 14 days.
No Playwright traces, screenshots, storage states, raw provider objects,
authorization headers, order keys, raw URLs, or private setup/server/listener
logs are uploaded. Failed runs withhold raw diagnostics and do not produce a
passing artifact; private debugging requires a separately reviewed approach.
Fixture JSON and private snapshots are not release evidence.

Local synthetic boundary tests validate the gate, not Stripe, webhook delivery,
browser selectors, actual order persistence, or real screen-reader behavior.
The report says `automated pass; manual acceptance pending`, never full release
acceptance. After a fresh matrix pass, request the user's manual screen-reader
and visual checks for success, decline, authentication cancellation, recovery,
and customer order details on representative desktop/mobile screens. Record
exact commit, versions, run IDs, limitations, and whether manual results are
user-reported. Keep the release checkbox open until this evidence is accepted.

Wallets, saved cards, subscriptions, coupons, variations, refunds, delayed/manual
capture, email delivery, public webhook hosting, webhook outage/replay fault
injection, real-funds settlement, and universal gateway support are excluded.

## Primary-Source Preflight

- WooCommerce's December 10 security advisory, updated December 11, lists
  11.0.2 and 11.3.2 as patched releases:
  https://developer.woocommerce.com/2026/12/10/security-update-for-woocommerce-9-8-7-11-3-1/
- Stripe Gateway tagged metadata requires WooCommerce 11.0 for 11.2.0 and
  WooCommerce 11.1 for 11.3.0:
  https://github.com/woocommerce/woocommerce-gateway-stripe/blob/11.2.0/woocommerce-gateway-stripe.php
  https://github.com/woocommerce/woocommerce-gateway-stripe/blob/11.3.0/woocommerce-gateway-stripe.php
- Native webhook handler and post-processing observer hook:
  https://github.com/woocommerce/woocommerce-gateway-stripe/blob/11.3.0/includes/class-wc-stripe-webhook-handler.php
  https://github.com/woocommerce/woocommerce-gateway-stripe/blob/11.2.0/includes/class-wc-stripe-webhook-handler.php
