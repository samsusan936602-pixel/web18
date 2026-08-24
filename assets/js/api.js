/**
 * API Layer — All data calls go through this module.
 * Static mode: localStorage + products.json fallback.
 * Backend integration: change baseURL to '/api/v1'.
 */
const API = {
  baseURL: '/api/v1',
  staticMode: true,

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
    if (path === '/checkout' && method === 'POST') return this.mockCheckout(body);

    // Newsletter
    if (path === '/newsletter' && method === 'POST') return { success: true, message: 'Subscribed!' };

    return null;
  },

  async getProductsFromStorage() {
    const cached = localStorage.getItem('web18_products');
    if (cached) {
      try { return JSON.parse(cached); } catch { /* fall through */ }
    }
    const res = await fetch('assets/data/products.json');
    const data = await res.json();
    localStorage.setItem('web18_products', JSON.stringify(data));
    return data;
  },

  // === Cart (localStorage) ===
  getCart() {
    return JSON.parse(localStorage.getItem('web18_cart') || '[]');
  },
  saveCart(cart) {
    localStorage.setItem('web18_cart', JSON.stringify(cart));
    return cart;
  },
  addToCart({ productId, name, price, image, qty, variant }) {
    const cart = this.getCart();
    const existing = cart.find(i => i.productId === productId && JSON.stringify(i.variant) === JSON.stringify(variant));
    if (existing) {
      existing.qty += qty || 1;
    } else {
      cart.push({ id: Date.now().toString(), productId, name, price, image, qty: qty || 1, variant });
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
  mockCheckout(data) {
    const orders = JSON.parse(localStorage.getItem('web18_orders') || '[]');
    const order = {
      id: 'ORD-' + Date.now(),
      ...data,
      status: 'processing',
      createdAt: new Date().toISOString(),
    };
    orders.unshift(order);
    localStorage.setItem('web18_orders', JSON.stringify(orders));
    localStorage.removeItem('web18_cart');
    return { success: true, orderId: order.id };
  },

  // === Public API Methods ===
  getProducts(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/products${query ? '?' + query : ''}`);
  },
  getProduct(id) { return this.request(`/products/${id}`); },
  getCategories() { return this.request('/categories'); },
};
