/**
 * Animations controller — scroll reveal, parallax, navbar scroll, etc.
 */
const Animations = {
  init() {
    this.scrollReveal();
    this.navbarScroll();
    this.scrollTop();
    this.parallax();
  },

  scrollReveal() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  },

  navbarScroll() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;
    let lastScroll = 0;
    window.addEventListener('scroll', () => {
      const scroll = window.scrollY;
      if (scroll > 50) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
      lastScroll = scroll;
    });
  },

  scrollTop() {
    const btn = document.querySelector('.scroll-top');
    if (!btn) return;
    window.addEventListener('scroll', () => {
      if (window.scrollY > 400) {
        btn.classList.add('visible');
      } else {
        btn.classList.remove('visible');
      }
    });
    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  },

  parallax() {
    const elements = document.querySelectorAll('.parallax');
    if (!elements.length) return;
    window.addEventListener('scroll', () => {
      const scroll = window.scrollY;
      elements.forEach(el => {
        const speed = parseFloat(el.dataset.speed || '0.3');
        el.style.transform = `translateY(${scroll * speed}px)`;
      });
    });
  },

  flyToCart(sourceEl) {
    const cartIcon = document.querySelector('.nav-cart-icon');
    if (!cartIcon || !sourceEl) return;
    const sourceRect = sourceEl.getBoundingClientRect();
    const cartRect = cartIcon.getBoundingClientRect();
    const flyEl = document.createElement('img');
    flyEl.src = sourceEl.src;
    flyEl.className = 'fly-to-cart';
    flyEl.style.left = sourceRect.left + 'px';
    flyEl.style.top = sourceRect.top + 'px';
    flyEl.style.width = sourceRect.width + 'px';
    flyEl.style.height = sourceRect.height + 'px';
    document.body.appendChild(flyEl);
    requestAnimationFrame(() => {
      flyEl.style.left = cartRect.left + 'px';
      flyEl.style.top = cartRect.top + 'px';
      flyEl.style.width = '32px';
      flyEl.style.height = '32px';
      flyEl.style.opacity = '0.3';
    });
    setTimeout(() => flyEl.remove(), 800);
  },

  countUp(el, target, duration = 1500) {
    const start = 0;
    const startTime = performance.now();
    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const value = Math.floor(start + (target - start) * progress);
      el.textContent = value;
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
};

document.addEventListener('DOMContentLoaded', () => Animations.init());
