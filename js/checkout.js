/* ============================================================
   SHAHNISA — checkout.js
   Single-page checkout. Shipping methods, tax and totals come
   from the real Medusa cart (see api.js). Payment is
   Razorpay Standard Checkout (see Api.placeOrder).
   ============================================================ */

let selectedShipping = 'standard';
let shippingOptionsList = [];
let currentTotal = null;

function payLabel() {
  return currentTotal != null ? `Pay ${Api.money(currentTotal)}` : 'Place Order';
}

/** Accepts "+91 98765 43210", "098765 43210", "98765-43210" and returns the 10 digits. */
function normalisePhone(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

function renderEmptyCheckout() {
  document.getElementById('checkoutContainer').innerHTML = `
    <div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 3.5h2.6l2.2 11.2a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.2l1.6-7.3H6.1"/><circle cx="9.6" cy="19.8" r="1.4" fill="currentColor" stroke="none"/><circle cx="17.2" cy="19.8" r="1.4" fill="currentColor" stroke="none"/></svg>
      <h3>Your cart is empty</h3>
      <p>Add something beautiful before checking out.</p>
      <a href="shop.html" class="btn btn-fill">Shop All</a>
    </div>`;
}

function renderSummary(totals) {
  const lines = Cart.get();
  const linesEl = document.getElementById('summaryLines');
  linesEl.innerHTML = lines.map(l => `
    <div class="summary-line" data-line="${l.lineId}">
      <div class="summary-line-thumb">${lineThumb(l)}</div>
      <div>
        <div class="summary-line-name">${l.name}</div>
        <div class="summary-line-meta">${[l.color, l.size].filter(Boolean).join(' &middot; ')}</div>
        <div class="summary-line-qty-row">
          <div class="qty-stepper">
            <button data-qty-down aria-label="Decrease quantity">&minus;</button>
            <span>${l.qty}</span>
            <button data-qty-up aria-label="Increase quantity">+</button>
          </div>
          <button class="summary-line-remove" data-remove aria-label="Remove from cart">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/></svg>
          </button>
        </div>
      </div>
      <div class="summary-line-price">${Api.money(l.price * l.qty)}</div>
    </div>
  `).join('');

  linesEl.querySelectorAll('[data-line]').forEach(row => {
    const lineId = row.getAttribute('data-line');
    const line = lines.find(l => l.lineId === lineId);
    row.querySelector('[data-qty-up]').addEventListener('click', () => Cart.updateQty(lineId, line.qty + 1));
    row.querySelector('[data-qty-down]').addEventListener('click', () => Cart.updateQty(lineId, line.qty - 1));
    row.querySelector('[data-remove]').addEventListener('click', () => Cart.remove(lineId));
  });

  const t = totals;
  const totalsEl = document.getElementById('summaryTotals');
  totalsEl.innerHTML = `
    <div class="row"><span>Subtotal</span><span>${Api.money(t.subtotal)}</span></div>
    ${t.discount ? `<div class="row discount"><span>Discount</span><span>&minus;${Api.money(t.discount)}</span></div>` : ''}
    <div class="row"><span>Shipping</span><span>${t.shippingCost === 0 ? 'Free' : Api.money(t.shippingCost)}</span></div>
    <div class="row"><span>Tax (GST 5%)</span><span>${Api.money(t.tax)}</span></div>
    <div class="row total"><span>Total</span><span>${Api.money(t.total)}</span></div>
  `;
  currentTotal = t.total;
  const btn = document.getElementById('placeOrderBtn');
  if (btn && !btn.disabled) btn.textContent = payLabel();
}

/** Top of the form: sign-in options for guests, or who is signed in. */
async function renderAccountBar() {
  const bar = document.getElementById('checkoutAccount');
  if (!bar) return;
  const session = Api.getSession();
  if (session) {
    bar.innerHTML = `<p>Signed in as <strong>${escapeHtml(session.email)}</strong>. We filled in your saved details.</p>`;
    bar.hidden = false;
    return;
  }
  const providers = await Api.getAuthProviders();
  bar.innerHTML = `
    <p>Have an account? <a href="account.html?return=checkout.html">Sign in</a> to check out faster, or continue as a guest.</p>
    ${providers.google ? googleButtonHTML() : ''}`;
  bar.hidden = false;
  wireGoogleButtons(bar, 'checkout.html');
}

/** Fills empty fields from the signed-in account, or from this device's last order. */
async function prefillDetails() {
  const set = (id, value) => {
    const el = document.getElementById(id);
    if (el && !el.value && value) el.value = value;
  };
  const customer = await Api.getAccountDetails();
  if (customer) {
    const addresses = customer.addresses || [];
    const addr = addresses.find(a => a.is_default_shipping) || addresses[addresses.length - 1];
    set('email', customer.email);
    set('fullName', [customer.first_name, customer.last_name].filter(Boolean).join(' ') ||
      (addr && [addr.first_name, addr.last_name].filter(Boolean).join(' ')));
    set('phone', normalisePhone(customer.phone || (addr && addr.phone)));
    if (addr) {
      set('address1', addr.address_1);
      set('address2', addr.address_2);
      set('city', addr.city);
      set('state', addr.province);
      set('pincode', addr.postal_code);
    }
    return;
  }
  const last = Api.getLastOrder();
  if (last) {
    set('email', last.contact && last.contact.email);
    set('phone', last.contact && last.contact.phone);
    const a = last.shippingAddress || {};
    set('fullName', a.fullName);
    set('address1', a.address1);
    set('address2', a.address2);
    set('city', a.city);
    set('state', a.state);
    set('pincode', a.pincode);
  }
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function renderShippingMethods() {
  const el = document.getElementById('shippingMethods');
  el.innerHTML = shippingOptionsList.map(m => `
    <label class="radio-card ${selectedShipping === m.code ? 'selected' : ''}" data-ship="${m.code}">
      <div class="radio-card-left">
        <input type="radio" name="shipping" value="${m.code}" ${selectedShipping === m.code ? 'checked' : ''}>
        <div><div class="label">${m.label}</div><div class="sub">${m.sub}</div></div>
      </div>
      <div class="amount">${Api.money(m.cost)}</div>
    </label>
  `).join('');
  el.querySelectorAll('[data-ship]').forEach(card => {
    card.addEventListener('click', async () => {
      selectedShipping = card.getAttribute('data-ship');
      renderShippingMethods();
      await applyShippingAndRefresh();
    });
  });
}

async function applyShippingAndRefresh() {
  try {
    const totals = await Api.selectShippingMethod(selectedShipping);
    renderSummary(totals);
  } catch (err) {
    console.error('Could not select shipping method', err);
    showToast('Could not update shipping. Please try again.');
  }
}

function renderPaymentFields() {
  const el = document.getElementById('paymentFields');
  el.innerHTML = `<p style="font-size:var(--fs-1); color:var(--ink-muted);">Clicking "Place Order" opens a secure Razorpay window. Pay by card, UPI, netbanking or wallet there.</p>`;
}

function wirePromo() {
  document.getElementById('promoApply').addEventListener('click', async () => {
    const code = document.getElementById('promoInput').value.trim().toUpperCase();
    if (!code) return;
    const applied = await Api.applyPromoCode(code);
    showToast(applied ? `Code applied: ${code}` : 'That code is not valid');
    renderSummary(await Api.getCartTotals());
  });
}

/* ── Validation helpers ── */
function markField(id, valid) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.toggle('has-error', !valid);
}
function required(id) {
  const val = document.getElementById(id.replace('f-', ''))?.value.trim();
  return !!val;
}

const FIELD_CHECKS = [
  ['f-email', () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(document.getElementById('email').value.trim())],
  ['f-phone', () => /^\d{10}$/.test(normalisePhone(document.getElementById('phone').value))],
  ['f-name', () => document.getElementById('fullName').value.trim().length > 0],
  ['f-address1', () => required('f-address1')],
  ['f-city', () => required('f-city')],
  ['f-state', () => required('f-state')],
  ['f-pincode', () => /^\d{6}$/.test(document.getElementById('pincode').value.trim())]
];

/** Checks a field when the shopper leaves it, then live while they fix it. */
function wireFieldChecks() {
  FIELD_CHECKS.forEach(([id, test]) => {
    const field = document.getElementById(id);
    const input = field && field.querySelector('input');
    if (!input) return;
    input.addEventListener('blur', () => {
      if (id === 'f-phone' && input.value) input.value = normalisePhone(input.value) || input.value;
      if (input.value.trim()) markField(id, test());
    });
    input.addEventListener('input', () => { if (field.classList.contains('has-error')) markField(id, test()); });
  });
}

function validateForm() {
  let ok = true;
  FIELD_CHECKS.forEach(([id, test]) => {
    const valid = test();
    markField(id, valid);
    if (!valid) ok = false;
  });

  if (!ok) {
    const first = document.querySelector('.field.has-error');
    first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    first?.querySelector('input')?.focus({ preventScroll: true });
  }
  return ok;
}

async function handleSubmit(e) {
  e.preventDefault();
  if (!validateForm()) return;

  const btn = document.getElementById('placeOrderBtn');
  btn.disabled = true;
  btn.textContent = 'Opening secure payment';

  const lines = Cart.get();
  const totals = await Api.getCartTotals();

  const orderPayload = {
    items: lines,
    contact: { email: document.getElementById('email').value.trim(), phone: normalisePhone(document.getElementById('phone').value) },
    shippingAddress: {
      fullName: document.getElementById('fullName').value.trim(),
      address1: document.getElementById('address1').value.trim(),
      address2: document.getElementById('address2').value.trim(),
      city: document.getElementById('city').value.trim(),
      state: document.getElementById('state').value.trim(),
      pincode: document.getElementById('pincode').value.trim(),
      country: document.getElementById('country').value
    },
    shippingMethod: selectedShipping,
    totals
  };

  try {
    const order = await Api.placeOrder(orderPayload);
    Cart.clear();
    btn.textContent = 'Order placed';
    if (Api.getSession()) {
      // Save this address to the account for next time (never holds up the shopper for long)
      const a = orderPayload.shippingAddress;
      const parts = a.fullName.split(/\s+/);
      const saving = Api.saveAddressToAccount({
        first_name: parts[0] || a.fullName, last_name: parts.slice(1).join(' '),
        address_1: a.address1, address_2: a.address2, city: a.city, province: a.state,
        postal_code: a.pincode, country_code: 'in', phone: orderPayload.contact.phone,
      }).catch(err => console.error('Could not save the address', err));
      await Promise.race([saving, new Promise(r => setTimeout(r, 1500))]);
    }
    location.href = `order-confirmation.html?order=${order.orderId}`;
  } catch (err) {
    console.error('Could not place order', err);
    showToast(err.message || 'Could not place your order. Please try again.');
    btn.disabled = false;
    btn.textContent = payLabel();
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  await Api.ready();
  if (!Cart.get().length) { renderEmptyCheckout(); return; }

  // Signed-in customers get their saved details; returning guests get the
  // details from their last order on this device. Neither waits on the other.
  renderAccountBar();
  prefillDetails().catch(err => console.error('Could not prefill details', err));
  wireFieldChecks();

  // Paint the order summary immediately — the cart's already loaded from
  // Api.ready(), and getCartTotals() just reads it (no network call), so
  // there's no reason to make shoppers wait on shipping-method setup
  // before they see what's in their cart.
  renderSummary(await Api.getCartTotals());
  renderPaymentFields();
  wirePromo();
  document.getElementById('checkoutForm').addEventListener('submit', handleSubmit);

  // Changing/removing a line from the order summary itself (qty stepper,
  // trash icon) goes through Cart.updateQty()/Cart.remove() same as the
  // cart drawer — both fire this event once the change (and the totals
  // that depend on it) are settled, so just re-render from it.
  window.addEventListener('cart:updated', async () => {
    if (!Cart.get().length) { renderEmptyCheckout(); return; }
    renderSummary(await Api.getCartTotals());
  });

  // Shipping options (and the totals update from picking a default one)
  // load in the background and just re-render the summary once ready.
  try {
    shippingOptionsList = await Api.getShippingMethods();
    renderShippingMethods();
    await applyShippingAndRefresh();
  } catch (err) {
    console.error('Could not load shipping methods', err);
    showToast('Could not load shipping options. Please try again.');
  }
});
