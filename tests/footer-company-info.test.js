const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const appJs = fs.readFileSync(path.join(root, 'assets/js/app.js'), 'utf8');
const styleCss = fs.readFileSync(path.join(root, 'assets/css/style.css'), 'utf8');
const responsiveCss = fs.readFileSync(path.join(root, 'assets/css/responsive.css'), 'utf8');

test('footer shows public CHRISORA company contact details', () => {
  assert.match(appJs, /CHRISORA LLC/);
  assert.match(appJs, /2000 S Colorado Blvd Suite 2, Denver, CO 80222/);
  assert.match(appJs, /mailto:support@chrisora\.com/);
  assert.match(appJs, /https:\/\/chrisora\.com/);
  assert.match(appJs, /&copy; 2026 CHRISORA LLC\. All rights reserved\./);
});

test('footer company block is styled as compact legal contact info', () => {
  assert.match(styleCss, /\.footer-company-info\s*\{[^}]*display:\s*grid;[^}]*font-style:\s*normal;/s);
  assert.match(styleCss, /\.footer-company-info strong\s*\{[^}]*text-transform:\s*uppercase;/s);
  assert.match(responsiveCss, /\.scroll-top\s*\{[^}]*left:\s*auto;[^}]*right:\s*16px;/s);
});

test('private identity and tax details are not exposed in site source', () => {
  const sensitivePatterns = [
    /149020284/,
    /42-4110097/,
    /03\/24\/1997/,
    /3319 WOODBRIAR DR/,
    /Score:\s*787/,
    /CHRISTOPHER JOSE/i,
    /GUZMAN/i,
  ];

  const siteFiles = [
    'index.html',
    'shop.html',
    'category.html',
    'product.html',
    'cart.html',
    'checkout.html',
    'login.html',
    'register.html',
    'account.html',
    'about.html',
    'contact.html',
    'policies.html',
    'assets/js/app.js',
    'assets/js/api.js',
    'assets/js/cart.js',
    'assets/js/products.js',
    'assets/css/style.css',
    'assets/css/responsive.css',
  ];

  const source = siteFiles
    .map((file) => fs.readFileSync(path.join(root, file), 'utf8'))
    .join('\n');

  sensitivePatterns.forEach((pattern) => assert.doesNotMatch(source, pattern));
});
