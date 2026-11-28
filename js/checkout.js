/* ============================================================
   SHAHNISA — checkout.js
   Single-page checkout. Shipping methods, tax and totals come
   from the real Medusa cart (see api.js). "Pay Online" is real
   Razorpay Standard Checkout (see Api.placeOrder); "Cash on
   Delivery" skips it entirely.
   ============================================================ */

let selectedShipping = 'standard';
let selectedPayment = 'online';
let shippingOptionsList = [];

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
  if (selectedPayment === 'online') {
    el.innerHTML = `<p style="font-size:1rem; color:var(--ink-muted);">Clicking "Place Order" opens a secure Razorpay window. Pay by card, UPI, netbanking or wallet there.</p>`;
  } else {
    el.innerHTML = `<p style="font-size:1rem; color:var(--ink-muted);">Pay in cash when your order is delivered. A small COD handling fee may apply in a live store.</p>`;
  }
}

function wirePaymentTabs() {
  document.querySelectorAll('#paymentTabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#paymentTabs .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedPayment = btn.getAttribute('data-pay');
      renderPaymentFields();
    });
  });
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

function validateForm() {
  let ok = true;
  const checks = [
    ['f-email', () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(document.getElementById('email').value.trim())],
    ['f-phone', () => /^\d{10}$/.test(document.getElementById('phone').value.trim())],
    ['f-name', () => document.getElementById('fullName').value.trim().length > 0],
    ['f-address1', () => required('f-address1')],
    ['f-city', () => required('f-city')],
    ['f-state', () => required('f-state')],
    ['f-pincode', () => /^\d{6}$/.test(document.getElementById('pincode').value.trim())]
  ];

  checks.forEach(([id, test]) => {
    const valid = test();
    markField(id, valid);
    if (!valid) ok = false;
  });

  if (!ok) {
    document.querySelector('.field.has-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  return ok;
}

async function handleSubmit(e) {
  e.preventDefault();
  if (!validateForm()) return;

  const btn = document.getElementById('placeOrderBtn');
  btn.disabled = true;
  btn.textContent = 'Placing your order…';

  const lines = Cart.get();
  const totals = await Api.getCartTotals();

  const orderPayload = {
    items: lines,
    contact: { email: document.getElementById('email').value.trim(), phone: document.getElementById('phone').value.trim() },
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
    paymentMethod: selectedPayment,
    totals
  };

  try {
    const order = await Api.placeOrder(orderPayload);
    Cart.clear();
    location.href = `order-confirmation.html?order=${order.orderId}`;
  } catch (err) {
    console.error('Could not place order', err);
    showToast(err.message || 'Could not place your order. Please try again.');
    btn.disabled = false;
    btn.textContent = 'Place Order';
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  await Api.ready();
  if (!Cart.get().length) { renderEmptyCheckout(); return; }

  // Signed-in customers land here (from Buy Now or the cart drawer) with
  // their email already known — fill it in rather than making them retype
  // it, same as any real checkout would.
  const session = Api.getSession();
  const emailField = document.getElementById('email');
  if (session?.email && emailField && !emailField.value) emailField.value = session.email;

  // Paint the order summary immediately — the cart's already loaded from
  // Api.ready(), and getCartTotals() just reads it (no network call), so
  // there's no reason to make shoppers wait on shipping-method setup
  // before they see what's in their cart.
  renderSummary(await Api.getCartTotals());
  renderPaymentFields();
  wirePaymentTabs();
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
