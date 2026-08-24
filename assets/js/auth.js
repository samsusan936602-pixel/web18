/**
 * Auth logic — login, register, logout, profile, route guards.
 */
const Auth = {
  isLoggedIn() {
    const token = localStorage.getItem('web18_token');
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token));
      return payload.exp > Date.now();
    } catch {
      return false;
    }
  },

  getToken() { return localStorage.getItem('web18_token'); },

  async login(email, password) {
    try {
      const result = await API.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      return result;
    } catch (e) {
      throw e;
    }
  },

  async register(name, email, password) {
    try {
      const result = await API.request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      return result;
    } catch (e) {
      throw e;
    }
  },

  logout() {
    localStorage.removeItem('web18_token');
    window.location.href = 'index.html';
  },

  async getProfile() {
    if (!this.isLoggedIn()) return null;
    try {
      return await API.request('/user/profile');
    } catch {
      return null;
    }
  },

  async getOrders() {
    if (!this.isLoggedIn()) return [];
    try {
      return await API.request('/user/orders');
    } catch {
      return [];
    }
  },

  updateAuthUI() {
    const authLink = document.querySelector('.nav-auth-link');
    if (!authLink) return;
    if (this.isLoggedIn()) {
      authLink.href = 'account.html';
      authLink.innerHTML = `<svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="24" height="24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>`;
    } else {
      authLink.href = 'login.html';
      authLink.innerHTML = `<svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="24" height="24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>`;
    }
  },

  requireAuth() {
    if (!this.isLoggedIn()) {
      window.location.href = 'login.html?redirect=' + encodeURIComponent(window.location.href);
      return false;
    }
    return true;
  },

  init() {
    this.updateAuthUI();
  },
};

document.addEventListener('DOMContentLoaded', () => Auth.init());
