/**
 * Main app logic — shared navigation, footer, toast, helpers.
 */

// === Toast ===
const Toast = {
  show(message, type = 'info') {
    const container = document.querySelector('.toast-container') || this.createContainer();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success'
      ? '<svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color:var(--success);flex-shrink:0;"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>'
      : type === 'error'
      ? '<svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color:var(--error);flex-shrink:0;"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>'
      : '<svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color:var(--accent);flex-shrink:0;"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>';
    toast.innerHTML = `${icon}<span style="font-size:0.88rem;color:var(--text);">${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  },
  createContainer() {
    const c = document.createElement('div');
    c.className = 'toast-container';
    document.body.appendChild(c);
    return c;
  },
};

// === Payment Icons — real brand SVG files ===
const PAYMENT_ICONS = `
  <img class="payment-icon" src="assets/images/icons/visa.svg" alt="Visa" title="Visa">
  <img class="payment-icon" src="assets/images/icons/mastercard.svg" alt="Mastercard" title="Mastercard">
  <img class="payment-icon" src="assets/images/icons/amex.svg" alt="American Express" title="Amex">
  <img class="payment-icon" src="assets/images/icons/discover.svg" alt="Discover" title="Discover">
  <img class="payment-icon" src="assets/images/icons/paypal.svg" alt="PayPal" title="PayPal">
  <img class="payment-icon" src="assets/images/icons/applepay.svg" alt="Apple Pay" title="Apple Pay">
  <img class="payment-icon" src="assets/images/icons/googlepay.svg" alt="Google Pay" title="Google Pay">
  <img class="payment-icon" src="assets/images/icons/shoppay.svg" alt="Shop Pay" title="Shop Pay">
`;

// === Navbar Component ===
function renderNavbar(activePage = '') {
  return `
  <div class="announcement-bar">
    <span>FREE SHIPPING on orders over $75</span>
    <span style="opacity:0.6;">—</span>
    <a href="shop.html?sort=newest">Shop New Arrivals</a>
  </div>
  <nav class="navbar" id="mainNavbar">
    <div class="navbar-inner">
      <a href="index.html" class="logo">
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2">
          <ellipse cx="16" cy="8" rx="5" ry="3"/>
          <path d="M11 8v16a5 3 0 0010 0V8"/>
          <path d="M11 14h10M11 20h10"/>
        </svg>
        Web<span>18</span>
      </a>
      <ul class="nav-links">
        <li><a href="index.html" class="${activePage === 'home' ? 'active' : ''}">Home</a></li>
        <li><a href="shop.html" class="${activePage === 'shop' ? 'active' : ''}">Shop</a></li>
        <li><a href="category.html?cat=sewing-tools" class="${activePage === 'sewing' ? 'active' : ''}">Sewing Tools</a></li>
        <li><a href="category.html?cat=quilting" class="${activePage === 'quilting' ? 'active' : ''}">Quilting</a></li>
        <li><a href="category.html?cat=embroidery" class="${activePage === 'embroidery' ? 'active' : ''}">Embroidery</a></li>
        <li><a href="about.html" class="${activePage === 'about' ? 'active' : ''}">About</a></li>
        <li><a href="contact.html" class="${activePage === 'contact' ? 'active' : ''}">Contact</a></li>
      </ul>
      <div class="nav-icons">
        <div class="nav-search-toggle" onclick="App.toggleSearch()" aria-label="Search" style="position:relative;display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:var(--radius-full);cursor:pointer;color:var(--text);transition:all 0.2s;">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="22" height="22"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
        </div>
        <a href="login.html" class="nav-icon" aria-label="Account">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
        </a>
        <a href="cart.html" class="nav-icon" aria-label="Cart">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
          <span class="cart-badge" style="display:none;">0</span>
        </a>
        <div class="mobile-toggle" onclick="App.toggleMobileMenu()">
          <span></span><span></span><span></span>
        </div>
      </div>
    </div>
  </nav>
  <div class="mobile-menu-overlay" onclick="App.toggleMobileMenu()"></div>
  <div class="mobile-menu" id="mobileMenu">
    <nav>
      <a href="index.html" onclick="App.toggleMobileMenu()">Home</a>
      <a href="shop.html" onclick="App.toggleMobileMenu()">Shop All</a>
      <a href="category.html?cat=sewing-tools" onclick="App.toggleMobileMenu()">Sewing Tools</a>
      <a href="category.html?cat=quilting" onclick="App.toggleMobileMenu()">Quilting</a>
      <a href="category.html?cat=embroidery" onclick="App.toggleMobileMenu()">Embroidery</a>
      <a href="about.html" onclick="App.toggleMobileMenu()">About Us</a>
      <a href="contact.html" onclick="App.toggleMobileMenu()">Contact</a>
      <a href="account.html" onclick="App.toggleMobileMenu()">My Account</a>
      <a href="policies.html" onclick="App.toggleMobileMenu()">Policies</a>
    </nav>
  </div>`;
}

// === Footer Component ===
function renderFooter() {
  return `
  <footer class="footer">
    <div class="footer-grid">
      <div class="footer-brand">
        <a href="index.html" class="logo">Web<span>18</span></a>
        <p>Tools For Creative Makers. Premium sewing, quilting & embroidery supplies for makers who care about quality. Based in Denver, Colorado.</p>
        <address class="footer-company-info" aria-label="Company information">
          <strong>CHRISORA LLC</strong>
          <span>2000 S Colorado Blvd Suite 2, Denver, CO 80222</span>
          <a href="mailto:support@chrisora.com">support@chrisora.com</a>
          <a href="https://chrisora.com">chrisora.com</a>
        </address>
      </div>
      <div class="footer-col">
        <h5>Shop</h5>
        <ul>
          <li><a href="shop.html">All Products</a></li>
          <li><a href="category.html?cat=sewing-tools">Sewing Tools</a></li>
          <li><a href="category.html?cat=quilting">Quilting</a></li>
          <li><a href="category.html?cat=embroidery">Embroidery</a></li>
          <li><a href="shop.html?sort=newest">New Arrivals</a></li>
          <li><a href="shop.html?sort=price-asc">Sale</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h5>Support</h5>
        <ul>
          <li><a href="contact.html">Contact Us</a></li>
          <li><a href="policies.html#shipping">Shipping Info</a></li>
          <li><a href="policies.html#returns">Returns (7 Days)</a></li>
          <li><a href="policies.html#privacy">Privacy Policy</a></li>
          <li><a href="policies.html#terms">Terms of Service</a></li>
          <li><a href="policies.html#accessibility">Accessibility</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h5>Company</h5>
        <ul>
          <li><a href="about.html">About Us</a></li>
          <li><a href="account.html">My Account</a></li>
          <li><a href="policies.html#cookies">Cookie Policy</a></li>
          <li><a href="policies.html#privacy">CCPA Notice</a></li>
          <li><a href="policies.html#accessibility">ADA Statement</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <p class="footer-copy">&copy; 2026 CHRISORA LLC. All rights reserved.</p>
      <div class="payment-icons payment-icons--footer">${PAYMENT_ICONS}</div>
    </div>
  </footer>
  <button class="scroll-top" aria-label="Scroll to top">
    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18"/></svg>
  </button>`;
}

// === App ===
const App = {
  init() {
    this.injectNavbar();
    this.injectFooter();
    Cart.init();
    Auth.init();
  },
  injectNavbar() {
    const el = document.getElementById('navbar');
    if (el) el.innerHTML = renderNavbar(document.body.dataset.page || '');
    // Scroll effect
    const navbar = document.getElementById('mainNavbar');
    if (navbar) {
      window.addEventListener('scroll', () => {
        if (window.scrollY > 50) navbar.classList.add('scrolled');
        else navbar.classList.remove('scrolled');
      });
    }
  },
  injectFooter() {
    const el = document.getElementById('footer');
    if (el) el.innerHTML = renderFooter();
    // Scroll-to-top
    const btn = document.querySelector('.scroll-top');
    if (btn) {
      window.addEventListener('scroll', () => {
        if (window.scrollY > 400) btn.classList.add('visible');
        else btn.classList.remove('visible');
      });
      btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    }
  },
  toggleMobileMenu() {
    document.getElementById('mobileMenu')?.classList.toggle('open');
    document.querySelector('.mobile-menu-overlay')?.classList.toggle('open');
  },

  toggleSearch() {
    let bar = document.getElementById('navSearchBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'navSearchBar';
      bar.style.cssText = 'position:absolute;top:100%;left:0;right:0;background:var(--bg);border-bottom:1px solid var(--border);padding:12px 20px;display:flex;gap:8px;z-index:1001;box-shadow:var(--shadow-sm);';
      bar.innerHTML = '<input type="text" id="navSearchInput" placeholder="Search products..." style="flex:1;padding:10px 16px;border:2px solid var(--border-dark);border-radius:var(--radius-sm);font-size:0.95rem;outline:none;background:var(--card);color:var(--text);"><button onclick="App.doSearch()" style="padding:10px 20px;background:var(--accent);color:#fff;border:none;border-radius:var(--radius-sm);font-weight:600;cursor:pointer;text-transform:uppercase;font-size:0.85rem;">Search</button>';
      document.querySelector('.navbar').appendChild(bar);
      setTimeout(() => document.getElementById('navSearchInput')?.focus(), 50);
    } else {
      bar.remove();
    }
  },

  doSearch() {
    const q = document.getElementById('navSearchInput')?.value?.trim();
    if (q) window.location.href = 'shop.html?search=' + encodeURIComponent(q);
  },
  getQueryParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  },
  formatPrice(price) {
    return '$' + parseFloat(price).toFixed(2);
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
