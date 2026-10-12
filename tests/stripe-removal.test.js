const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const policies = fs.readFileSync(path.join(root, 'policies.html'), 'utf8');

test('site source has no Stripe payment-provider references', () => {
  assert.doesNotMatch(policies, /Stripe\s*\/\s*PayPal|Stripe,? PayPal|Stripe payment/i);
  assert.doesNotMatch(policies, /paymentintent|checkout session|pk_live|sk_live/i);
});
