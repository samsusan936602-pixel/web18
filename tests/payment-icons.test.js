const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const checkout = fs.readFileSync(path.join(root, 'checkout.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'assets/js/app.js'), 'utf8');
const styles = fs.readFileSync(path.join(root, 'assets/css/style.css'), 'utf8');
const responsive = fs.readFileSync(path.join(root, 'assets/css/responsive.css'), 'utf8');
const iconDir = path.join(root, 'assets/images/icons');

test('checkout uses the shared payment icon component without inline sizing', () => {
  assert.match(checkout, /class="payment-icons payment-icons--checkout"/);
  assert.doesNotMatch(checkout, /class="payment-icon"[^>]*style=/);
});

test('footer uses the compact payment icon component', () => {
  assert.match(app, /class="payment-icons payment-icons--footer"/);
});

test('payment icons have fixed card dimensions and a four-column mobile layout', () => {
  assert.match(styles, /\.payment-icons\s*\{[^}]*display:\s*grid;/s);
  assert.match(styles, /\.payment-icons\s*\{[^}]*grid-template-columns:\s*repeat\(8,\s*52px\);/s);
  assert.match(styles, /\.payment-icon\s*\{[^}]*width:\s*52px;[^}]*height:\s*34px;/s);
  assert.match(styles, /\.payment-icons--checkout\s*\{[^}]*grid-template-columns:\s*repeat\(8,\s*58px\);/s);
  assert.match(responsive, /\.payment-icons--checkout\s*\{[^}]*grid-template-columns:\s*repeat\(4,\s*58px\);/s);
  assert.match(responsive, /\.payment-icons--footer\s*\{[^}]*grid-template-columns:\s*repeat\(4,\s*52px\);/s);
});

test('payment SVG assets use recognizable brand artwork and no broken placeholder marks', () => {
  const shoppay = fs.readFileSync(path.join(iconDir, 'shoppay.svg'), 'utf8');
  const applepay = fs.readFileSync(path.join(iconDir, 'applepay.svg'), 'utf8');
  const googlepay = fs.readFileSync(path.join(iconDir, 'googlepay.svg'), 'utf8');

  assert.match(shoppay, /Shop\s*Pay|ShopPay|shop-pay/i);
  assert.match(shoppay, /data:image\/png;base64,/);
  assert.doesNotMatch(shoppay, />OC</i);
  assert.doesNotMatch(shoppay, /<path d="M179 120c-30 0-54 24-54 54/i);
  assert.match(applepay, /Apple\s*Pay|apple-pay/i);
  assert.match(googlepay, /Google\s*Pay|google-pay/i);
});
