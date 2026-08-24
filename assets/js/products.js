/**
 * Products module — fetch, filter, render product cards & detail pages.
 */
const Products = {
  allProducts: [],

  async load() {
    if (this.allProducts.length) return this.allProducts;
    const data = await API.getProductsFromStorage();
    this.allProducts = data;
    return data;
  },

  async getAll() { return await this.load(); },

  async getById(id) {
    await this.load();
    return this.allProducts.find(p => p.id === id || p.slug === id);
  },

  async getByCategory(cat) {
    await this.load();
    return this.allProducts.filter(p => p.category === cat);
  },

  async getBySubcategory(cat, subcat) {
    await this.load();
    return this.allProducts.filter(p => p.category === cat && p.subcategory === subcat);
  },

  async search(query) {
    await this.load();
    const q = query.toLowerCase();
    return this.allProducts.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.tags.some(t => t.includes(q))
    );
  },

  async getFeatured(limit = 8) {
    await this.load();
    return this.allProducts
      .filter(p => p.tags.includes('featured') || p.tags.includes('bestseller'))
      .slice(0, limit);
  },

  async getNewArrivals(limit = 4) {
    await this.load();
    return this.allProducts
      .filter(p => p.tags.includes('new'))
      .slice(0, limit);
  },

  renderCard(product) {
    const badges = [];
    if (product.tags.includes('sale') && product.compareAtPrice > product.price) {
      badges.push(`<span class="badge badge-sale">Sale</span>`);
    }
    if (product.tags.includes('new')) badges.push(`<span class="badge badge-new">New</span>`);
    if (product.tags.includes('bestseller')) badges.push(`<span class="badge badge-best">Bestseller</span>`);
    if (product.tags.includes('featured')) badges.push(`<span class="badge badge-featured">Featured</span>`);
    const stars = '★'.repeat(Math.floor(product.rating)) + '☆'.repeat(5 - Math.floor(product.rating));
    const discount = product.compareAtPrice > product.price
      ? `<span class="price-original">$${product.compareAtPrice.toFixed(2)}</span>` : '';
    const img2 = product.images[1] || product.images[0];
    return `
      <div class="product-card reveal" data-product-id="${product.id}">
        <div class="product-image-wrap" onclick="window.location.href='product.html?id=${product.id}'">
          <div class="product-badges">${badges.join('')}</div>
          <div class="product-wishlist" onclick="event.stopPropagation(); Products.toggleWishlist('${product.id}', this)">
            <svg fill="${this.isWishlisted(product.id) ? 'var(--accent)' : 'none'}" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
          </div>
          <img class="product-image" src="${product.images[0]}" alt="${product.name}" loading="lazy">
          <div class="product-quick-add" onclick="event.stopPropagation(); Cart.add('${product.id}', ${JSON.stringify(product.name).replace(/"/g, '&quot;')}, ${product.price}, '${product.images[0]}', 1, null)">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
            Quick Add
          </div>
        </div>
        <div class="product-info">
          <div class="product-brand">${product.brand}</div>
          <div class="product-title">${product.name}</div>
          <div class="product-rating">
            <span class="stars">${stars}</span>
            <span class="rating-count">(${product.reviewCount})</span>
          </div>
          <div class="product-price">
            <span class="price-current">$${product.price.toFixed(2)}</span>
            ${discount}
          </div>
        </div>
      </div>`;
  },

  renderGrid(products) {
    return products.map(p => this.renderCard(p)).join('');
  },

  isWishlisted(id) {
    const wl = JSON.parse(localStorage.getItem('web18_wishlist') || '[]');
    return wl.includes(id);
  },

  toggleWishlist(id, el) {
    let wl = JSON.parse(localStorage.getItem('web18_wishlist') || '[]');
    if (wl.includes(id)) {
      wl = wl.filter(i => i !== id);
      el.classList.remove('active');
      Toast.show('Removed from wishlist', 'success');
    } else {
      wl.push(id);
      el.classList.add('active');
      Toast.show('Added to wishlist!', 'success');
    }
    localStorage.setItem('web18_wishlist', JSON.stringify(wl));
  },
};

const CATEGORY_MAP = {
  'sewing-tools': { name: 'Sewing Tools', icon: 'scissors' },
  'quilting': { name: 'Quilting', icon: 'grid' },
  'embroidery': { name: 'Embroidery', icon: 'circle' },
};

const SUBCATEGORY_MAP = {
  'scissors': 'Scissors',
  'measuring-tools': 'Measuring Tools',
  'thread-organizer': 'Thread Organizer',
  'cutting-mats': 'Cutting Mats',
  'rulers': 'Rulers',
  'storage': 'Storage',
  'hoops': 'Hoops',
  'thread-kits': 'Thread Kits',
  'accessories': 'Accessories',
};
