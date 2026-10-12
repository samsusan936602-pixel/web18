# CHRISORA payment deployment

This store serves HTML/CSS/JS through Nginx and a dedicated Node.js payment service on 127.0.0.1:4200. It is a guest checkout; the old localStorage account demo is not used to authorize payments or view payment orders.

## Payment boundary

- Checkout uses our own form, not an iframe. Accept.js sends card details directly to the gateway. The server only accepts opaqueData tokens.
- Gateway names do not appear in customer-facing labels or errors. Network requests and script URLs remain observable in browser developer tools.
- No direct ZEN charge is created: the configured Authorize.net merchant processor handles routing. Charging both would risk duplicate charges.
- Server-side catalog prices, quantities and variants are validated. The existing USD calculation remains standard shipping 7.99, free strictly above 75, and the existing 2.9% tax calculation. This is not a new destination tax engine.
- A unique order reference expires after 15 minutes. The server commits a single-use claim before charging. Timeout leaves an unresolved order; it never retries a charge automatically. Unknown transactions without an ID require merchant reconciliation.
- Authorize/capture, settlement and refunds are distinct states. No application state proves a bank payout.

## Files and services

- Service: `/etc/systemd/system/chrisora-payments.service`
- Runtime: `/opt/chrisora-payments/current/server/server.cjs`
- Protected environment: `/etc/chrisora-payments.env`, root-only, mode 600
- Orders/queue/audit: `/var/lib/chrisora-payments/orders.sqlite`, service account only
- Minimal transition log: `/var/lib/chrisora-payments/payment-events.ndjson`
- Nginx includes: `/etc/nginx/snippets/chrisora-payments-locations.conf` and `/etc/nginx/snippets/chrisora-checkout-headers.conf`
- Pre-deployment backups: `/var/backups/chrisora/20260909T091241Z-payments` and `/var/backups/chrisora/20260909T092158Z-payments`

## Webhooks and merchant checks

Endpoint: `/api/payments/webhook`. Registered events: authcapture.created, void.created, refund.created, fraud.held, fraud.approved, fraud.declined.

Validate the unmodified request body with HMAC-SHA512 using the signature-key text, compare digest bytes in constant time. Live gateway ping confirmed this encoding; decoding the key as hexadecimal rejected its signature. Never log raw callbacks or payment requests. Verified notifications enter a durable queue and return 200; the worker queries current transaction details and checks invoice, transaction ID and amount before updating orders. The browser polls the owner-protected status endpoint every 10 seconds while verification is pending.

`server/preflight.cjs` performs authenticateTestRequest and getMerchantDetailsRequest without charging. `server/webhook-admin.cjs` manages only the webhook for this store. Neither script submits payment transactions. Run these with the protected server environment loaded, never with secrets as CLI arguments.

## Script inventory and change review

Checkout loads only first-party `api.js`, `checkout.js`, and official `https://js.authorize.net/v1/Accept.js`, which loads its AcceptCore.js dependency. The official library is loaded from the provider, not mirrored. Google font CSS/font resources are permitted; there is no tag manager on checkout. `Cache-Control: no-store, no-transform` prevents edge analytics injection; checkout has a dedicated CSP without unsafe-inline/unsafe-eval. First-party changes require code review, the payment tests, and browser validation; provider script changes must be reviewed as part of ongoing payment-page integrity monitoring. This document alone is not an implemented tamper-alerting service or a PCI attestation.

## Verification and limits

Production authentication, live mode, matching public client key, configured processor, USD and four card brands were checked. A real gateway webhook ping returned success after signature correction. Browser tests reached a real server-priced order and loaded the payment form. Dialog transitions were exercised with browser network mocks that prevented real tokenization/charges. Unit/integration tests cover tampered prices, quantities, ownership, origin, expiry, concurrency, timeouts, signed/forged callbacks, queue deduplication, callback-driven order status and refunds.

No real card charge, capture, settlement or payout was performed by this deployment. The merchant must confirm card-not-present permissions, AFDS settings, and unused required form fields in the merchant portal. New ASV/attestation evidence is still required for any compliance conclusion.

## Rollback

Stop payment intake first by setting PAYMENTS_ENABLED=false in the protected environment and restarting chrisora-payments. Keep the order database and logs. Restore the desired Nginx/site backup, validate `nginx -t`, then reload. If restoring old source, also restore the saved previous-release symlink and systemd unit as applicable; do not delete paid orders or disable unrelated domains. The backups contain sensitive configuration and must remain root-only.
