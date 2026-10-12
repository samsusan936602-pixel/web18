const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function loadAPI(fetch) {
  const storage = new Map([
    ['web18_products', JSON.stringify([{ id: 'test-product', price: 39.99 }])],
    ['web18_cart', JSON.stringify([{ id: 'saved-item', productId: 'test-product', name: 'Saved tool', price: 39.99, qty: 2, variant: { Size: 'Large' } }])],
  ]);
  const context = vm.createContext({ fetch, localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) }, console });
  vm.runInContext(fs.readFileSync(require.resolve('../assets/js/api.js'), 'utf8'), context);
  return { api: vm.runInContext('API', context), storage };
}

test('legacy catalog and saved cart prices refresh without removing quantity or options', async () => {
  let calls = 0;
  const current = [{ id: 'test-product', price: 74.99 }];
  const { api, storage } = loadAPI(async () => { calls++; return { ok: true, json: async () => current }; });
  const [a, b] = await Promise.all([api.getProductsFromStorage(), api.getProductsFromStorage()]);
  assert.equal(a[0].price, 74.99);
  assert.equal(b[0].price, 74.99);
  assert.equal(calls, 1);
  const cart = JSON.parse(JSON.stringify(api.getCart()));
  assert.deepEqual(cart, [{ id: 'saved-item', productId: 'test-product', name: 'Saved tool', price: 74.99, qty: 2, variant: { Size: 'Large' } }]);
  assert.equal(JSON.parse(storage.get('web18_cart'))[0].price, 74.99);
  api.addToCart({ productId: 'test-product', name: 'Saved tool', price: 39.99, qty: 1, variant: { Size: 'Large' } });
  assert.equal(api.getCart()[0].price, 74.99);
  assert.equal(api.getCart()[0].qty, 3);
});

test('catalog HTTP failure cannot silently display the permanently cached price, and can be retried', async () => {
  let calls = 0;
  const { api, storage } = loadAPI(async () => ++calls === 1 ? { ok: false } : { ok: true, json: async () => [{ id: 'test-product', price: 74.99 }] });
  await assert.rejects(() => api.getProductsFromStorage());
  assert.equal(JSON.parse(storage.get('web18_cart'))[0].qty, 2);
  assert.equal((await api.getProductsFromStorage())[0].price, 74.99);
});
