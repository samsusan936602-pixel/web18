const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const nginx = fs.readFileSync(path.join(root, 'deploy/nginx/chrisora.com.conf'), 'utf8');

test('ASV scan vhost includes anti-fingerprinting and security headers', () => {
  assert.match(nginx, /server_tokens\s+off;/);
  assert.match(nginx, /X-Content-Type-Options\s+"nosniff"/);
  assert.match(nginx, /Content-Security-Policy/);
  assert.match(nginx, /location = \/member\.php \{ return 410; \}/);
  assert.match(nginx, /location = \/wp-login\.php \{ return 410; \}/);
});

test('canonical alias redirects to the primary host', () => {
  assert.match(nginx, /server_name www\.chrisora\.com;[\s\S]*?return 301 https:\/\/chrisora\.com\$request_uri;/);
});
