/* ============================================================
   SHAHNISA — main.js
   Shared UI wiring used on every page: header cart badge, cart
   drawer, mobile nav, search overlay, toasts, scroll reveal,
   and the stitch-icon placeholder system.
   ============================================================ */

/* ── Stitch icon library ──────────────────────────────────────
   Used everywhere a real product photo isn't available yet. Each
   card shows the stitch name as line art instead of a blank box. */
const STITCH_ICONS = {
  'Bakhiya': '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M24 6C14 6 8 16 8 24c0 10 7 18 16 18s16-8 16-18C40 16 34 6 24 6z"/><path d="M24 10c-6 3-10 9-10 14M24 10c6 3 10 9 10 14" stroke-dasharray="2 3"/></svg>',
  'Jaali': '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M8 8h32v32H8z"/><path d="M8 16h32M8 24h32M8 32h32M16 8v32M24 8v32M32 8v32"/></svg>',
  'Murri': '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><ellipse cx="16" cy="18" rx="4" ry="6" transform="rotate(-20 16 18)"/><ellipse cx="26" cy="14" rx="4" ry="6" transform="rotate(10 26 14)"/><ellipse cx="34" cy="24" rx="4" ry="6" transform="rotate(60 34 24)"/><ellipse cx="20" cy="30" rx="4" ry="6" transform="rotate(-40 20 30)"/><ellipse cx="30" cy="36" rx="4" ry="6" transform="rotate(20 30 36)"/></svg>',
  'Phanda': '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="16" cy="16" r="3.4"/><circle cx="28" cy="12" r="3.4"/><circle cx="36" cy="24" r="3.4"/><circle cx="24" cy="26" r="3.4"/><circle cx="14" cy="30" r="3.4"/><circle cx="30" cy="36" r="3.4"/></svg>',
  'Taipchi': '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M6 30c4-10 8-16 12-16s6 8 10 8 6-10 10-10 4 6 4 6" stroke-dasharray="3 3"/></svg>',
  'Keel Kangan': '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M6 24c3-8 6-8 9 0s6 8 9 0 6-8 9 0 6 8 9 0"/></svg>',
  'Ghas Patti': '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M8 36 L16 12 M12 36 L20 16 M16 36 L24 12 M20 36 L28 16 M24 36 L32 12 M28 36 L36 16"/></svg>',
  'Hool': '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="18" cy="18" r="3"/><circle cx="30" cy="16" r="3"/><circle cx="34" cy="30" r="3"/><circle cx="18" cy="32" r="3"/><path d="M18 18 30 16 34 30 18 32Z" stroke-dasharray="1 3"/></svg>',
  'Bijli': '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M26 6 12 26h10l-4 16 18-22H24z"/></svg>',
  'default': '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M24 6C14 6 8 16 8 24c0 10 7 18 16 18s16-8 16-18C40 16 34 6 24 6z"/></svg>'
};

function stitchIcon(stitch) {
  return STITCH_ICONS[stitch] || STITCH_ICONS['default'];
}

/** Builds the placeholder markup used everywhere a product photo would go. */
function patternCard(stitch) {
  return `<div class="pattern-card">${stitchIcon(stitch)}<span class="stitch-name">${stitch}</span></div>`;
}

/** Real product photo when one's been uploaded in the admin, falling back
    to the pattern-card placeholder for products that don't have one yet. */
function productMedia(p, index = 0) {
  const src = p.images && p.images[index];
  return src
    ? `<img class="product-photo" src="${sizedPhoto(p, src, 960)}"${photoSrcset(p, src)} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" alt="${p.name || ''}" loading="lazy" decoding="async">`
    : patternCard(p.stitch);
}

/** The WebP copy of photo `src` at width `w` (480 or 960) when one has been
    generated (product.metadata.imageSizes), otherwise the original upload. */
function sizedPhoto(p, src, w) {
  const s = p && p.imageSizes && p.imageSizes[src];
  return (s && s[w]) || src;
}

/** ` srcset="…480w, …960w"` for photo `src`, or '' when no WebP copies exist. */
function photoSrcset(p, src) {
  const s = p && p.imageSizes && p.imageSizes[src];
  return s && s[480] && s[960] ? ` srcset="${s[480]} 480w, ${s[960]} 960w"` : '';
}

/** Cart/order-summary line thumbnail — Medusa's own small "thumbnail" image
    (snapshotted onto the line item when it was added), not the full PDP
    gallery. Falls back to the pattern-card placeholder if none was set. */
function lineThumb(l) {
  return l.thumbnail
    ? `<img class="product-photo" src="${l.thumbnail}" alt="${l.name || ''}" loading="lazy">`
    : patternCard(l.stitch);
}

/* ── Page loader ───────────────────────────────────────────── */
/** Covers the page (below the header) with the home page's paisley stitch,
    looping, centred in the viewport, with "Loading <what>" under it.
    `what` is 'piece', 'products' or 'collection'. */
function showPageLoader(what) {
  hidePageLoader(true);
  const el = document.createElement('div');
  el.className = 'page-loader';
  el.id = 'pageLoader';
  el.setAttribute('role', 'status');
  el.style.background = getComputedStyle(document.body).backgroundColor;
  el.innerHTML = `
    <svg viewBox="0 0 200 260" fill="none" aria-hidden="true">
      <path class="pl-path" pathLength="1" d="M100,14 C146,14 168,60 156,104 C147,138 118,152 104,184 C95,204 103,222 122,226 C104,238 74,231 70,208 C66,185 84,167 98,149 C112,131 108,103 84,94 C65,87 49,99 53,118 C42,104 46,79 70,73 C90,68 99,49 88,36 C93,26 100,14 100,14 Z"/>
      <circle class="pl-dot" cx="100" cy="14" r="3.4"/>
      <circle class="pl-dot" cx="53" cy="118" r="3.4"/>
      <circle class="pl-dot" cx="122" cy="226" r="3.4"/>
    </svg>
    <p class="page-loader-label">Loading ${what}</p>`;
  document.body.appendChild(el);
}

/** Fades the page loader out (or removes it at once when `instant`). */
function hidePageLoader(instant) {
  const el = document.getElementById('pageLoader');
  if (!el) return;
  el.removeAttribute('id');
  if (instant) { el.remove(); return; }
  el.classList.add('done');
  setTimeout(() => el.remove(), 300);
}

/* ── Toasts ────────────────────────────────────────────────── */
function ensureToastStack() {
  let stack = document.querySelector('.toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'toast-stack';
    document.body.appendChild(stack);
  }
  return stack;
}
function showToast(message) {
  const stack = ensureToastStack();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  stack.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 400);
  }, 2400);
}

/* ── Cart drawer ───────────────────────────────────────────── */
let _cartSig = '', _cartOpenedAt = 0, _cartRenderTimer = 0;
const CART_ANIM_MS = 900;
function renderCartDrawer() {
  const lines = Cart.get();
  const itemsEl = document.getElementById('cartItems');
  const footEl = document.getElementById('cartDrawerFoot');
  if (!itemsEl) return;
  // Rebuilding the lines (and re-decoding their thumbnails) while the drawer is
  // unfolding is what makes it drop frames — skip no-op renders, and hold a
  // changed one until the open animation has finished.
  const sig = JSON.stringify(lines);
  if (sig === _cartSig) return;
  const sinceOpen = performance.now() - _cartOpenedAt;
  if (sinceOpen < CART_ANIM_MS) {
    clearTimeout(_cartRenderTimer);
    _cartRenderTimer = setTimeout(renderCartDrawer, CART_ANIM_MS - sinceOpen + 20);
    return;
  }
  _cartSig = sig;

  if (!lines.length) {
    itemsEl.innerHTML = `<div class="cart-empty">Your cart is empty<br><a href="shop.html" class="btn btn-fill" style="margin-top:1.4rem;">Start shopping</a></div>`;
    if (footEl) footEl.style.display = 'none';
    return;
  }
  if (footEl) footEl.style.display = 'block';

  itemsEl.innerHTML = lines.map(l => `
    <div class="cart-line" data-line="${l.lineId}">
      <div class="cart-line-thumb">${lineThumb(l)}</div>
      <div>
        <div class="cart-line-name">${l.name}</div>
        <div class="cart-line-meta">${[l.color, l.size].filter(Boolean).join(' &middot; ')}</div>
        <div class="cart-line-qty">
          <div class="qty-stepper">
            <button data-qty-down aria-label="Decrease quantity">&minus;</button>
            <span>${l.qty}</span>
            <button data-qty-up aria-label="Increase quantity">+</button>
          </div>
        </div>
        <button class="cart-line-remove" data-remove>Remove</button>
      </div>
      <div class="cart-line-price">${Api.money(l.price * l.qty)}</div>
    </div>
  `).join('');

  const subtotalEl = document.getElementById('cartSubtotal');
  if (subtotalEl) subtotalEl.textContent = Api.money(Cart.subtotal());

  itemsEl.querySelectorAll('[data-line]').forEach(row => {
    const lineId = row.getAttribute('data-line');
    const line = lines.find(l => l.lineId === lineId);
    row.querySelector('[data-qty-up]').addEventListener('click', () => Cart.updateQty(lineId, line.qty + 1));
    row.querySelector('[data-qty-down]').addEventListener('click', () => Cart.updateQty(lineId, line.qty - 1));
    row.querySelector('[data-remove]').addEventListener('click', () => Cart.remove(lineId));
  });
}

/** The cart drawer is the only place account access lives now (the header
    icon is gone) — this keeps the "Sign In" / "Account" label next to
    "Your Cart" honest whether or not a session is already hydrated. */
function updateCartAccountLink() {
  const link = document.getElementById('cartAccountLink');
  if (!link) return;
  const signedIn = !!Api.getSession();
  const label = signedIn ? 'Account' : 'Sign In';
  link.textContent = label;
  // Signing in from any page brings the shopper back to that page
  const page = location.pathname.split('/').pop() || 'index.html';
  const href = signedIn ? 'account.html'
    : (['account.html', 'signin.html'].includes(page) ? 'signin.html' : `signin.html?return=${encodeURIComponent(page + location.search)}`);
  link.setAttribute('href', href);
  const mobileLink = document.getElementById('mobileAccountLink');
  if (mobileLink) { mobileLink.textContent = label; mobileLink.setAttribute('href', href); }
}

/* ── Continue with Google ─────────────────────────────────── */
const GOOGLE_G_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

function googleButtonHTML() {
  return `<button type="button" class="google-btn" data-google-signin>${GOOGLE_G_SVG}<span>Continue with Google</span></button>`;
}

/** Wires every [data-google-signin] button inside `root`; `returnTo` is the page to come back to. */
function wireGoogleButtons(root, returnTo) {
  root.querySelectorAll('[data-google-signin]').forEach(btn => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.querySelector('span').textContent = 'Opening Google';
      try {
        await Api.startGoogleSignIn(returnTo);
      } catch (err) {
        console.error('Could not start Google sign-in', err);
        showToast('Google sign-in is not available right now. Please use your email.');
        btn.disabled = false;
        btn.querySelector('span').textContent = 'Continue with Google';
      }
    });
  });
}

function updateCartBadge() {
  const badge = document.getElementById('cartBadge');
  if (!badge) return;
  const count = Cart.count();
  badge.textContent = count;
  badge.style.display = count > 0 ? 'flex' : 'none';
}

/** The drawer unfolds from whatever opened it (header icon, the menu's Cart button) — or from the
    header's cart icon when something else does, like adding a product. */
function openCartDrawer(trigger) {
  const drawer = document.getElementById('cartDrawer');
  if (!drawer) return;
  setUnfoldOrigin(drawer, (trigger && trigger.getBoundingClientRect) ? trigger : document.querySelector('.site-header [data-open-cart]'));
  _cartOpenedAt = performance.now();
  renderCartDrawer(); // settle the contents first so nothing is rebuilt mid-animation
  drawer.classList.add('open');
  document.getElementById('cartBackdrop')?.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeCartDrawer() {
  document.getElementById('cartDrawer')?.classList.remove('open');
  document.getElementById('cartBackdrop')?.classList.remove('open');
  document.body.style.overflow = '';
}

/** Call this after Cart.add() anywhere in the site. */
function addToCartFlow(product, variant, qty) {
  // Cart.add()'s returned promise rejects on a failed server sync (already
  // surfaced via its own toast) — caught here only to avoid an unhandled
  // rejection, since this flow doesn't navigate and has nothing further to do.
  Cart.add(product, variant, qty).catch(() => {});
  showToast(`Added to cart: ${product.name}`);
  openCartDrawer();
}

/* ── Search overlay ────────────────────────────────────────── */
async function wireSearch() {
  const overlay = document.getElementById('searchOverlay');
  if (!overlay) return;
  const input = document.getElementById('searchInput');
  const results = document.getElementById('searchResults');
  let catalog = [];

  document.querySelectorAll('[data-open-search]').forEach(btn => btn.addEventListener('click', async () => {
    overlay.classList.add('open');
    input.focus();
    if (!catalog.length) catalog = await Api.getProducts();
  }));
  document.querySelectorAll('[data-close-search]').forEach(btn => btn.addEventListener('click', () => overlay.classList.remove('open')));

  input?.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { results.innerHTML = ''; return; }
    const matches = catalog.filter(p =>
      p.name.toLowerCase().includes(q) || p.stitch.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    ).slice(0, 8);
    if (!matches.length) {
      results.innerHTML = `<div class="search-empty">No results for "${input.value}". Try a stitch name like Jaali or Bakhiya.</div>`;
      return;
    }
    results.innerHTML = matches.map(p => `
      <a class="search-result-row" href="product.html?slug=${p.slug}">
        <div class="search-result-thumb">${productMedia(p)}</div>
        <div>
          <div class="search-result-name">${p.name}</div>
          <div class="search-result-meta">${Api.money(p.price)}</div>
        </div>
      </a>
    `).join('');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') overlay.classList.remove('open');
  });
}

/** Sets where an overlay unfolds from (--ox/--oy, relative to the overlay's own box) and the radius
    needed to reach its farthest corner (--r), so the whole transition is spent revealing the panel. */
function setUnfoldOrigin(panel, trigger) {
  if (!trigger || !trigger.getBoundingClientRect) return;
  const t = trigger.getBoundingClientRect();
  const box = panel.getBoundingClientRect(); // both panels are position:fixed, so the box is known while closed
  const x = t.left + t.width / 2 - box.left;
  const y = t.top + t.height / 2 - box.top;
  const r = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
  panel.style.setProperty('--ox', `${x}px`);
  panel.style.setProperty('--oy', `${y}px`);
  panel.style.setProperty('--r', `${Math.ceil(r) + 2}px`);
}

/* ── Mobile nav ────────────────────────────────────────────── */
/* Full-screen menu that unfolds from the hamburger (see .mobile-nav in
   style.css). The motion is CSS transitions, so a second tap mid-animation
   reverses from wherever the circle currently is. This only handles state:
   origin point, scroll lock, focus, Escape, and closing on resize. */
function wireMobileNav() {
  const toggle = document.getElementById('navToggle');
  const panel = document.getElementById('mobileNav');
  if (!toggle || !panel) return;
  const root = document.documentElement;
  const desktop = window.matchMedia('(min-width: 861px)');

  function setOpen(open, { restoreFocus = true } = {}) {
    if (open === panel.classList.contains('open')) return;
    if (open) {
      setUnfoldOrigin(panel, toggle);
    }
    panel.classList.toggle('open', open);
    panel.toggleAttribute('inert', !open);
    panel.setAttribute('aria-hidden', String(!open));
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    root.classList.toggle('nav-open', open);
    if (open) panel.querySelector('a')?.focus({ preventScroll: true });
    else if (restoreFocus) toggle.focus({ preventScroll: true });
  }

  toggle.addEventListener('click', () => setOpen(!panel.classList.contains('open')));
  panel.querySelectorAll('[data-close-mobile-nav]').forEach(el => el.addEventListener('click', () => setOpen(false, { restoreFocus: false })));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel.classList.contains('open')) setOpen(false);
    // keep Tab inside the open menu (toggle + its links)
    if (e.key === 'Tab' && panel.classList.contains('open')) {
      const stops = [toggle, ...panel.querySelectorAll('a[href], button')];
      const first = stops[0], last = stops[stops.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  desktop.addEventListener('change', (e) => { if (e.matches) setOpen(false, { restoreFocus: false }); });
}

/* ── Scroll reveal ─────────────────────────────────────────── */
function wireReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!els.length) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  els.forEach(el => observer.observe(el));
}

/* ── Shared product card (home carousel, shop grid, related products) ── */
function productCardHTML(p) {
  const tag = p.isNew ? '<span class="product-tag new">New</span>' : '';
  return `
    <a href="product.html?slug=${p.slug}" class="product-card">
      <div class="product-media">
        ${tag}
        ${productMedia(p)}
      </div>
      <div class="product-info">
        <h3>${p.name}</h3>
        <div class="price">${Api.money(p.price)}</div>
        <div class="product-card-actions">
          <button class="btn btn-icon-cart" data-add-to-cart="${p.id}" type="button" aria-label="Add to cart">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 3.5h2.6l2.2 11.2a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.2l1.6-7.3H6.1"/><circle cx="9.6" cy="19.8" r="1.4" fill="currentColor" stroke="none"/><circle cx="17.2" cy="19.8" r="1.4" fill="currentColor" stroke="none"/><path d="M13.4 9.3v4.6M11.1 11.6h4.6" stroke-width="1.5"/></svg>
          </button>
          <button class="btn btn-fill btn-sm" data-buy-now="${p.id}" type="button">Buy Now</button>
        </div>
      </div>
    </a>
  `;
}

/** Wires the always-visible "Add to Cart"/"Buy Now" buttons within a container
    to act on the default variant (first color/size) — both stop the click from
    following the card's own link to the product page. Cart.add() enforces the
    per-item quantity cap on its own, so no cap check is needed here. */
function wireProductCardActions(container, products) {
  container.querySelectorAll('[data-add-to-cart]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const product = products.find(p => p.id === btn.getAttribute('data-add-to-cart'));
      if (!product) return;
      addToCartFlow(product, { color: product.colors[0], size: product.sizes[0] }, 1);
    });
  });
  container.querySelectorAll('[data-buy-now]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const product = products.find(p => p.id === btn.getAttribute('data-buy-now'));
      if (!product) return;
      const originalLabel = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Preparing…';
      try {
        await Cart.add(product, { color: product.colors[0], size: product.sizes[0] }, 1);
        location.href = 'checkout.html';
      } catch (err) {
        btn.disabled = false;
        btn.textContent = originalLabel;
      }
    });
  });
}

/* ── Init shared chrome (runs once header/footer partials load) ── */
document.addEventListener('partials:loaded', () => {
  updateCartBadge();
  renderCartDrawer();
  updateCartAccountLink();
  Api.ready().then(updateCartAccountLink); // session may still be hydrating
  wireMobileNav();
  wireSearch();

  document.getElementById('cartBackdrop')?.addEventListener('click', closeCartDrawer);
  document.querySelectorAll('[data-open-cart]').forEach(btn => btn.addEventListener('click', () => openCartDrawer(btn)));
  document.querySelectorAll('[data-close-cart]').forEach(btn => btn.addEventListener('click', closeCartDrawer));

  // Highlight the current page's nav link (path AND category query param must match)
  const here = location.pathname.split('/').pop() || 'index.html';
  const hereCategory = new URLSearchParams(location.search).get('category') || '';
  document.querySelectorAll('.nav-links a, .mobile-nav a').forEach(a => {
    const href = a.getAttribute('href') || '';
    const [hrefPath, hrefQuery] = href.split('#')[0].split('?');
    const hrefCategory = new URLSearchParams(hrefQuery || '').get('category') || '';
    if (hrefPath === here && hrefCategory === hereCategory) a.classList.add('active');
  });

  window.addEventListener('cart:updated', () => {
    updateCartBadge();
    renderCartDrawer();
    updateCartAccountLink();
  });

  document.dispatchEvent(new Event('chrome:ready'));
});

document.addEventListener('DOMContentLoaded', wireReveal);

/* Back arrow on sub-pages: step back through history when we arrived from this site,
   otherwise follow its href to the parent page. */
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('[data-back]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) {
    e.preventDefault();
    history.back();
  }
});
