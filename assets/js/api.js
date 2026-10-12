/**
 * API Layer — All data calls go through this module.
 * Static mode: localStorage + products.json fallback.
 * Backend integration: change baseURL to '/api/v1'.
 */
const API = {
  baseURL: '/api/v1',
  staticMode: true,
  catalogRevision: '20261009-prices',
  _catalog: null,
  _catalogRequest: null,

  // Payment APIs always use the server, independently of the legacy catalog demo.
  async paymentRequest(path, body) {
    const response = await fetch('/api/payments' + path, {
      method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(path.endsWith('/pay') ? 55000 : 15000),
    });
    let result;
    try { result = await response.json(); } catch { result = { error: 'The request could not be completed. Please try again.' }; }
    if (!response.ok) {
      const error = new Error(result.error || 'Payment is unavailable.');
      error.field = result.field; error.order = result.order; error.status = response.status; throw error;
    }
    return result;
  },

  async request(path, options = {}) {
    if (this.staticMode) {
      return this.staticRequest(path, options);
    }
    const res = await fetch(`${this.baseURL}${path}`, {
      headers: { 'Content-Type': 'application/json', ...options.headers },
      ...options,
    });
    if (!res.ok) throw new Error(`API Error: ${res.status}`);
    return res.json();
  },

  async staticRequest(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const body = options.body ? JSON.parse(options.body) : {};

    // Products
    if (path.startsWith('/products') && method === 'GET') {
      const id = path.match(/\/products\/(.+)/);
      if (id) {
        const products = await this.getProductsFromStorage();
        return products.find(p => p.id === id[1] || p.slug === id[1]) || null;
      }
      const products = await this.getProductsFromStorage();
      let filtered = [...products];
      const params = new URLSearchParams(path.split('?')[1] || '');
      const cat = params.get('category');
      const subcat = params.get('subcategory');
      const search = params.get('search');
      const sort = params.get('sort');
      const page = parseInt(params.get('page') || '1');
      const limit = parseInt(params.get('limit') || '12');
      if (cat) filtered = filtered.filter(p => p.category === cat);
      if (subcat) filtered = filtered.filter(p => p.subcategory === subcat);
      if (search) {
        const q = search.toLowerCase();
        filtered = filtered.filter(p =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
        );
      }
      if (sort === 'price-asc') filtered.sort((a, b) => a.price - b.price);
      if (sort === 'price-desc') filtered.sort((a, b) => b.price - a.price);
      if (sort === 'rating') filtered.sort((a, b) => b.rating - a.rating);
      if (sort === 'newest') filtered.sort((a, b) => b.id.localeCompare(a.id));
      const total = filtered.length;
      const start = (page - 1) * limit;
      const items = filtered.slice(start, start + limit);
      return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    // Categories
    if (path === '/categories' && method === 'GET') {
      return [
        { id: 'sewing-tools', name: 'Sewing Tools', icon: 'scissors',
          subcategories: [
            { id: 'scissors', name: 'Scissors' },
            { id: 'measuring-tools', name: 'Measuring Tools' },
            { id: 'thread-organizer', name: 'Thread Organizer' },
          ]
        },
        { id: 'quilting', name: 'Quilting', icon: 'grid',
          subcategories: [
            { id: 'cutting-mats', name: 'Cutting Mats' },
            { id: 'rulers', name: 'Rulers' },
            { id: 'storage', name: 'Storage' },
          ]
        },
        { id: 'embroidery', name: 'Embroidery', icon: 'circle',
          subcategories: [
            { id: 'hoops', name: 'Hoops' },
            { id: 'thread-kits', name: 'Thread Kits' },
            { id: 'accessories', name: 'Accessories' },
          ]
        },
      ];
    }

    // Cart
    if (path === '/cart' && method === 'GET') return this.getCart();
    if (path === '/cart' && method === 'POST') return this.addToCart(body);
    if (path.startsWith('/cart/') && method === 'PUT') return this.updateCartItem(path.split('/')[2], body);
    if (path.startsWith('/cart/') && method === 'DELETE') return this.removeCartItem(path.split('/')[2]);

    // Auth
    if (path === '/auth/login' && method === 'POST') return this.mockLogin(body);
    if (path === '/auth/register' && method === 'POST') return this.mockRegister(body);
    if (path === '/user/profile' && method === 'GET') return this.getProfile();
    if (path === '/user/orders' && method === 'GET') return this.getOrders();

    // Checkout
    if (path === '/checkout' && method === 'POST') throw new Error('Use secure checkout.');

    // Newsletter
    if (path === '/newsletter' && method === 'POST') return { success: true, message: 'Subscribed!' };

    return null;
  },

  async getProductsFromStorage() {
    // Refresh once per page; a previous browser catalog must not pin old prices forever.
    if (!this._catalogRequest) {
      this._catalogRequest = (async () => {
        const res = await fetch('/assets/data/products.json?v=' + this.catalogRevision, { cache: 'no-store' });
        if (!res.ok) throw new Error('Unable to refresh product prices. Please reload the page.');
        const data = await res.json();
        if (!Array.isArray(data) || data.some(p => !p.id || !Number.isFinite(p.price) || p.price <= 0)) throw new Error('Product prices are unavailable. Please reload the page.');
        this._catalog = data;
        try { localStorage.setItem('web18_products', JSON.stringify(data)); } catch { /* Catalog rendering does not depend on a writable cache. */ }
        this.getCart();
        return data;
      })().catch(error => { this._catalogRequest = null; throw error; });
    }
    return this._catalogRequest;
  },

  // === Cart (localStorage) ===
  newCartId() {
    return globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  },
  getCart() {
    const cart = JSON.parse(localStorage.getItem('web18_cart') || '[]');
    if (!Array.isArray(cart)) return [];
    const seen = new Set(); let migrated = false;
    for (const item of cart) {
      if (!item.id || seen.has(item.id)) { item.id = this.newCartId(); migrated = true; }
      seen.add(item.id);
      const product = this._catalog?.find(p => p.id === item.productId);
      if (product && item.price !== product.price) { item.price = product.price; migrated = true; }
    }
    if (migrated) this.saveCart(cart);
    return cart;
  },
  saveCart(cart) {
    localStorage.setItem('web18_cart', JSON.stringify(cart));
    return cart;
  },
  addToCart({ productId, name, price, image, qty, variant }) {
    price = this._catalog?.find(p => p.id === productId)?.price ?? price;
    const cart = this.getCart();
    const existing = cart.find(i => i.productId === productId && JSON.stringify(i.variant) === JSON.stringify(variant));
    if (existing) {
      existing.qty += qty || 1;
    } else {
      cart.push({ id: this.newCartId(), productId, name, price, image, qty: qty || 1, variant });
    }
    return this.saveCart(cart);
  },
  updateCartItem(itemId, { qty }) {
    const cart = this.getCart();
    const item = cart.find(i => i.id === itemId);
    if (item) item.qty = qty;
    return this.saveCart(cart);
  },
  removeCartItem(itemId) {
    let cart = this.getCart();
    cart = cart.filter(i => i.id !== itemId);
    return this.saveCart(cart);
  },

  // === Auth (localStorage mock) ===
  mockLogin({ email, password }) {
    const users = JSON.parse(localStorage.getItem('web18_users') || '[]');
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) throw new Error('Invalid credentials');
    const token = btoa(JSON.stringify({ id: user.id, email: user.email, exp: Date.now() + 86400000 }));
    localStorage.setItem('web18_token', token);
    const { password: _, ...safeUser } = user;
    return { token, user: safeUser };
  },
  mockRegister({ name, email, password }) {
    const users = JSON.parse(localStorage.getItem('web18_users') || '[]');
    if (users.find(u => u.email === email)) throw new Error('Email already registered');
    const user = { id: Date.now().toString(), name, email, password, createdAt: new Date().toISOString() };
    users.push(user);
    localStorage.setItem('web18_users', JSON.stringify(users));
    const token = btoa(JSON.stringify({ id: user.id, email: user.email, exp: Date.now() + 86400000 }));
    localStorage.setItem('web18_token', token);
    const { password: _, ...safeUser } = user;
    return { token, user: safeUser };
  },
  getProfile() {
    const token = localStorage.getItem('web18_token');
    if (!token) throw new Error('Not authenticated');
    const payload = JSON.parse(atob(token));
    const users = JSON.parse(localStorage.getItem('web18_users') || '[]');
    const user = users.find(u => u.id === payload.id);
    if (!user) throw new Error('User not found');
    const { password: _, ...safeUser } = user;
    return safeUser;
  },
  getOrders() {
    return JSON.parse(localStorage.getItem('web18_orders') || '[]');
  },
  // === Public API Methods ===
  getProducts(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/products${query ? '?' + query : ''}`);
  },
  getProduct(id) { return this.request(`/products/${id}`); },
  getCategories() { return this.request('/categories'); },
};
