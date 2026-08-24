const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const sourceExtensions = new Set(['.html', '.js', '.json', '.md']);

function collectSourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === '.git' || entry.name === 'test-results' || entry.name === 'tests') return [];

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return collectSourceFiles(fullPath);
    return sourceExtensions.has(path.extname(entry.name)) ? [fullPath] : [];
  });
}

test('site source does not contain non-USD currency markers', () => {
  const disallowedCurrency = /[¥￥€£₩₹₽₺₴]|\b(CNY|RMB|EUR|GBP|JPY|KRW|INR|CAD|AUD)\b/;
  const offenders = collectSourceFiles(root).filter((file) =>
    disallowedCurrency.test(fs.readFileSync(file, 'utf8'))
  );

  assert.deepEqual(offenders, []);
});

test('product and order price surfaces use dollar-prefixed formatting', () => {
  const productsJs = fs.readFileSync(path.join(root, 'assets/js/products.js'), 'utf8');
  const cartJs = fs.readFileSync(path.join(root, 'assets/js/cart.js'), 'utf8');
  const appJs = fs.readFileSync(path.join(root, 'assets/js/app.js'), 'utf8');
  const productHtml = fs.readFileSync(path.join(root, 'product.html'), 'utf8');
  const checkoutHtml = fs.readFileSync(path.join(root, 'checkout.html'), 'utf8');
  const accountHtml = fs.readFileSync(path.join(root, 'account.html'), 'utf8');

  assert.match(productsJs, /\$\$\{product\.price\.toFixed\(2\)\}/);
  assert.match(productsJs, /\$\$\{product\.compareAtPrice\.toFixed\(2\)\}/);
  assert.match(productHtml, /\$\$\{product\.price\.toFixed\(2\)\}/);
  assert.match(productHtml, /\$\$\{product\.compareAtPrice\.toFixed\(2\)\}/);
  assert.match(cartJs, /\$\$\{\(item\.price \* item\.qty\)\.toFixed\(2\)\}/);
  assert.match(appJs, /return '\$' \+ parseFloat\(price\)\.toFixed\(2\);/);
  assert.match(checkoutHtml, /textContent = '\$' \+ subtotal\.toFixed\(2\);/);
  assert.match(checkoutHtml, /textContent = shipping === 0 \? 'FREE' : '\$' \+ shipping\.toFixed\(2\);/);
  assert.match(accountHtml, /\$\$\{o\.total\.toFixed\(2\)\}/);
});
