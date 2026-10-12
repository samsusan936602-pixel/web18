/**
 * Cart logic — add, remove, update, render, count badge.
 */
const Cart = {
  getItems() { return API.getCart(); },

  count() { return this.getItems().reduce((s, i) => s + i.qty, 0); },

  add(productId, name, price, image, qty = 1, variant = null) {
    API.addToCart({ productId, name, price, image, qty, variant });
    this.updateBadge();
    Toast.show(`${name} added to cart!`, 'success');
    // Fly to cart animation
    const sourceImg = document.querySelector(`[data-product-img="${productId}"]`);
    if (sourceImg) Animations.flyToCart(sourceImg);
  },

  remove(itemId) {
    API.removeCartItem(itemId);
    this.updateBadge();
    this.render();
  },

  updateQty(itemId, qty) {
    if (qty < 1) { this.remove(itemId); return; }
    API.updateCartItem(itemId, { qty });
    this.updateBadge();
    this.render();
  },

  updateBadge() {
    const badge = document.querySelector('.cart-badge');
    if (badge) {
      const count = this.count();
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    }
  },

  total() {
    return this.getItems().reduce((s, i) => s + i.price * i.qty, 0);
  },

  async render() {
    const container = document.getElementById('cart-container');
    if (!container) return;
    if (this.getItems().length) {
      try { await API.getProductsFromStorage(); }
      catch {
        container.textContent = 'We could not refresh your cart prices. Please reload this page before checking out.';
        const summary = document.getElementById('cart-summary');
        if (summary) summary.style.display = 'none';
        return;
      }
    }
    const items = this.getItems();
    if (items.length === 0) {
      const layout = container.closest('.cart-layout');
      if (layout) {
        layout.innerHTML = `
          <div class="cart-empty">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
            <h2>Your cart is empty</h2>
            <p>Start shopping for your creative tools!</p>
            <a href="shop.html" class="btn btn-primary btn-lg">Browse Products</a>
          </div>`;
      }
      return;
    }
    container.innerHTML = items.map(item => `
      <div class="cart-item">
        <div class="cart-item-image"><img src="${item.image}" alt="${item.name}"></div>
        <div class="cart-item-info">
          <h4>${item.name}</h4>
          ${item.variant ? `<p>${Object.entries(item.variant).map(([k,v]) => `${k}: ${v}`).join(', ')}</p>` : '<p>Standard</p>'}
          <div class="qty-selector">
            <button class="qty-btn" onclick="Cart.updateQty('${item.id}', ${item.qty - 1})">-</button>
            <input class="qty-input" type="text" value="${item.qty}" readonly>
            <button class="qty-btn" onclick="Cart.updateQty('${item.id}', ${item.qty + 1})">+</button>
          </div>
        </div>
        <div class="cart-item-right">
          <div class="cart-item-price">$${(item.price * item.qty).toFixed(2)}</div>
          <button class="cart-item-remove" onclick="Cart.remove('${item.id}')">Remove</button>
        </div>
      </div>
    `).join('');

    const summary = document.getElementById('cart-summary');
    if (summary) {
      summary.style.display = 'block';
      const subtotal = this.total();
      const shipping = subtotal > 75 ? 0 : 7.99;
      const tax = subtotal * 0.029;
      const total = subtotal + shipping + tax;
      summary.innerHTML = `
        <h3>Order Summary</h3>
        <div class="summary-row"><span>Subtotal</span><span>$${subtotal.toFixed(2)}</span></div>
        <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? 'FREE' : '$' + shipping.toFixed(2)}</span></div>
        <div class="summary-row"><span>CO Sales Tax (2.9%)</span><span>$${tax.toFixed(2)}</span></div>
        <div class="summary-row total"><span>Total</span><span>$${total.toFixed(2)}</span></div>
        <a href="checkout.html" class="btn btn-primary btn-lg btn-block" style="margin-top:16px;">Proceed to Checkout</a>
        <p style="text-align:center;margin-top:12px;font-size:0.85rem;color:var(--text-light);">Free shipping on orders over $75</p>
      `;
    }
  },

  init() {
    this.updateBadge();
  },
};

document.addEventListener('DOMContentLoaded', () => Cart.init());
