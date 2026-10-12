# Payment review — 2026-09-09

## Verified scope

CHRISORA storefront, catalog/cart, dedicated Node payment API, Nginx routing/CSP, merchant API authentication and live configuration, signed webhook delivery and status reconciliation. No actual card charge or settlement was initiated.

## Findings corrected

1. Rapid cart additions reused millisecond IDs: browser reproduced 99 items with only 96 unique IDs. Use random IDs and migrate existing duplicates without dropping items. Browser retest: 99 items / 99 unique IDs.
2. Backend rejected quantities above 20 even when product stock allowed more. Validate against catalog stock; keep amount and input-size safety bounds.
3. An expired server claim returned a ready order and could leave the dialog locked. Persist expired status and restore the review flow.
4. HTML rate-limit responses and pre-submit failures could be treated as indefinitely uncertain. Preserve HTTP status without exposing response bodies; permit a fresh review for explicit pre-submit rejections. Genuine ambiguous charge timeouts remain locked against duplicate charges.
5. Slow or failed tokenization could leave a pending dialog, and late callbacks could submit after a retry. Add a 30-second tokenization timeout and discard late callbacks; wait for the payment library handshake and distinguish service errors from card validation errors.
6. Address limits exceeded gateway schema limits. Align first/last name, city, state and postal-code limits and normalize US state/country case.
7. Cloudflare edge addresses shared the customer limiter. Trust published Cloudflare CIDRs only for original visitor identity; separate the signed webhook endpoint from customer rate limiting.
8. Older unresolved orders could monopolize the first 20 reconciliation slots. Schedule checks fairly across pending orders.
9. Quick-add product variants lacked defaults in saved orders. Select the same first option as the detail page, retain explicit choices, display choices in review and include them in gateway metadata.
10. Larger baskets exceeded application line-count limits. Support the full catalog; when gateway metadata is summarized, preserve the complete order locally and exact merchandise/tax/shipping totals.

## Evidence

- Catalog: 99 products, 99 unique IDs, all prices and stocks positive, no missing image files or empty variant options.
- Public image checks: 97 initial successes; two network timeouts succeeded on focused retries. All 99 unique product images returned HTTP 200 with image content types.
- Browser: render and click all 99 quick-add controls; cart retained all items; real server quote for all 99 items returned 2,078.59 USD and exposed the payment form. No payment submitted.
- Browser: payment library ready; no payment iframe. Simulated tokenization timeout restored review and ignored a late callback without a payment request. Simulated HTML HTTP 429 restored review with an explicit dialog.
- Merchant API: authentication valid, test mode off, public client key matches, processor configured, USD and four supported card brands.
- Intentionally invalid non-card token reached token validation and was rejected with no transaction ID. This is not proof of a successful authorization.
- Real signed gateway ping succeeded against the reviewed deployment using a temporary inactive diagnostic webhook, removed afterward. Main six-event webhook remained active.
- Automated regression suite: 34 tests passing at the end of the review; includes cart migration, gateway amount assembly, expiry, ownership, duplicates, uncertain outcomes, callback-driven status and refunds.

## Deployment

Service: chrisora-payments, listening on 127.0.0.1:4200. Nginx tested before reload. Service runs as a dedicated unprivileged account. Order database and transition logs remain outside the public directory. Native SQLite backup is used because the system Python sqlite module lacks its backup API.

Latest complete pre-change backup: `/var/backups/chrisora/20260909T100954Z-payments` (Nginx, site, consistent order database and prior release pointer). Earlier review backup: `/var/backups/chrisora/20260909T100111Z-payments`.

## Remaining verification boundary

Website inventory is verified against the merchant-provided catalog; this is not an independent physical stock audit. Only a real authorized purchase can confirm issuer approval, capture, settlement and payout. Merchant portal required-field settings, card-not-present underwriting permissions and processor/issuer risk decisions are not proven by authentication alone. An ambiguous charge with no transaction ID and no webhook requires merchant reconciliation before a new attempt. No PCI/ASV pass is claimed.
