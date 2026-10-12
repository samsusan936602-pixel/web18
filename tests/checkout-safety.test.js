const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const checkout = fs.readFileSync(path.join(root, 'checkout.html'), 'utf8');
const policies = fs.readFileSync(path.join(root, 'policies.html'), 'utf8');
const contact = fs.readFileSync(path.join(root, 'contact.html'), 'utf8');

test('checkout does not collect card data without a configured payment processor', () => {
  assert.doesNotMatch(checkout, /name="cardNumber"/);
  assert.doesNotMatch(checkout, /name="cvv"/);
  assert.doesNotMatch(checkout, /mockCheckout/);
  assert.match(checkout, /id="secure-payment" hidden/);
  assert.doesNotMatch(checkout, /<iframe|\son\w+=|<script>/i);
  assert.match(checkout, /support@chrisora\.com/i);
});

test('payment policy does not claim PCI compliance before a payment processor is connected', () => {
  assert.doesNotMatch(policies, /Web18 is PCI DSS .*compliant/i);
  assert.match(policies, /sent directly from your browser to our payment provider/i);
});

test('public contact page uses the configured CHRISORA support details', () => {
  assert.match(contact, /mailto:support@chrisora\.com/);
  assert.match(contact, /tel:\+13322696689/);
  assert.doesNotMatch(contact, /support@web18\.com/);
  assert.doesNotMatch(contact, /Message sent! We'll get back/i);
  assert.match(contact, /Opening your email app/i);
});

test('public page titles use the CHRISORA brand', () => {
  const pages = [
    'index.html', 'shop.html', 'category.html', 'product.html', 'cart.html',
    'checkout.html', 'login.html', 'register.html', 'account.html', 'about.html',
    'contact.html', 'policies.html',
  ];

  pages.forEach((page) => {
    const source = fs.readFileSync(path.join(root, page), 'utf8');
    assert.doesNotMatch(source.match(/<title>[\s\S]*?<\/title>/i)?.[0] ?? '', /Web18/i, page);
    assert.match(source.match(/<title>[\s\S]*?<\/title>/i)?.[0] ?? '', /CHRISORA/i, page);
  });
});
