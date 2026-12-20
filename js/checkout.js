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

/** The selected shipping country (ISO 2, lower case). */
function country() {
  return (document.getElementById('country')?.value || 'in').toLowerCase();
}
const isIndia = () => country() === 'in';

/** India: accepts "+91 98765 43210", "098765 43210", "98765-43210" and returns
    the 10 digits. Elsewhere: keeps a leading + and the digits. */
function normalisePhone(value) {
  const raw = String(value || '').trim();
  if (!isIndia()) return (raw.startsWith('+') ? '+' : '') + raw.replace(/\D/g, '');
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

/** Fills the country list with every country the store ships to, India first. */
async function populateCountries() {
  const select = document.getElementById('country');
  let codes = ['in'];
  try { codes = await Api.getCountries(); } catch (err) { console.error('Could not load countries', err); }
  const names = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
  const name = code => { try { return (names && names.of(code.toUpperCase())) || code.toUpperCase(); } catch (e) { return code.toUpperCase(); } };
  const current = country();
  const sorted = codes.filter(c => c !== 'in').map(c => [c, name(c)]).sort((a, b) => a[1].localeCompare(b[1]));
  if (codes.includes('in')) sorted.unshift(['in', name('in')]);
  select.innerHTML = sorted.map(([c, n]) => `<option value="${c}">${escapeHtml(n)}</option>`).join('');
  select.value = codes.includes(current) ? current : (codes.includes('in') ? 'in' : codes[0]);
}

/** Labels and formats for the selected country (India uses PIN codes and 10-digit mobiles). */
function applyCountryRules() {
  const india = isIndia();
  const pin = document.getElementById('pincode');
  const phone = document.getElementById('phone');
  document.getElementById('pincodeLabel').innerHTML = india ? 'PIN Code' : 'Postal code <span class="optional">(if your country uses one)</span>';
  pin.placeholder = india ? '6-digit PIN code' : 'Postal code';
  pin.maxLength = india ? 6 : 10;
  pin.inputMode = india ? 'numeric' : 'text';
  document.getElementById('pincodeError').textContent = india ? 'Enter a valid 6-digit PIN code.' : 'Enter a valid postal code.';
  document.getElementById('stateLabel').innerHTML = india ? 'State' : 'State / Province <span class="optional">(optional)</span>';
  phone.placeholder = india ? '10-digit mobile number' : 'Phone with country code';
  phone.setAttribute('autocomplete', india ? 'tel-national' : 'tel');
  document.getElementById('phoneError').textContent = india ? 'Enter a valid 10-digit phone number.' : 'Enter a valid phone number with country code.';
  // Re-check fields the shopper already filled in under the new rules
  FIELD_CHECKS.forEach(([id, test]) => {
    const field = document.getElementById(id);
    if (field && field.classList.contains('has-error')) markField(id, test());
  });
}

/** Loads the shipping options for the selected country and picks one. */
async function loadShippingForCountry() {
  const seq = ++shippingSeq;
  setShippingBusy(true);
  try {
    await Api.setShippingCountry(country());
    if (seq !== shippingSeq) return;
    const options = await Api.getShippingMethods();
    if (seq !== shippingSeq) return;
    shippingOptionsList = options;
    if (!shippingOptionsList.some(m => m.code === selectedShipping)) {
      selectedShipping = shippingOptionsList[0] ? shippingOptionsList[0].code : null;
    }
    renderShippingMethods();
    if (selectedShipping) await applyShippingAndRefresh(seq);
    else setShippingBusy(false);
  } catch (err) {
    if (seq === shippingSeq) setShippingBusy(false);
    throw err;
  }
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
    ${t.tax ? `<div class="row"><span>GST</span><span>${Api.money(t.tax)}</span></div>` : ''}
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
  const setCountry = code => {
    const select = document.getElementById('country');
    if (code && [...select.options].some(o => o.value === code.toLowerCase())) select.value = code.toLowerCase();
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
      setCountry(addr.country_code);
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
    setCountry(a.countryCode);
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
      if (shippingBusy || card.getAttribute('data-ship') === selectedShipping) return;
      selectedShipping = card.getAttribute('data-ship');
      renderShippingMethods();
      await applyShippingAndRefresh();
    });
  });
}

// Each shipping change gets a number; only the latest one may update the page,
// and Pay stays off until it has finished (so the total paid is the total shown).
let shippingSeq = 0;
let shippingBusy = false;
function setShippingBusy(busy) {
  shippingBusy = busy;
  // One shipping change at a time, so the cart on the server always matches the page
  const select = document.getElementById('country');
  if (select) select.disabled = busy;
  document.getElementById('shippingMethods')?.classList.toggle('is-busy', busy);
  const btn = document.getElementById('placeOrderBtn');
  if (!btn) return;
  btn.disabled = busy;
  btn.textContent = busy ? 'Updating shipping' : payLabel();
}

async function applyShippingAndRefresh(seq = ++shippingSeq) {
  setShippingBusy(true);
  try {
    const totals = await Api.selectShippingMethod(selectedShipping);
    if (seq !== shippingSeq) return;
    setShippingBusy(false);
    renderSummary(totals);
  } catch (err) {
    if (seq !== shippingSeq) return;
    setShippingBusy(false);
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
  ['f-phone', () => (isIndia() ? /^\d{10}$/ : /^\+?\d{6,15}$/).test(normalisePhone(document.getElementById('phone').value))],
  ['f-name', () => document.getElementById('fullName').value.trim().length > 0],
  ['f-address1', () => required('f-address1')],
  ['f-city', () => required('f-city')],
  ['f-state', () => !isIndia() || required('f-state')],
  ['f-pincode', () => {
    const v = document.getElementById('pincode').value.trim();
    return isIndia() ? /^\d{6}$/.test(v) : (!v || /^[A-Za-z0-9 -]{2,10}$/.test(v));
  }]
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
      countryCode: country(),
      country: document.getElementById('country').selectedOptions[0]?.textContent || ''
    },
    shippingMethod: selectedShipping,
    totals
  };

  try {
    const order = await Api.placeOrder(orderPayload);
    Cart.clear();
    btn.textContent = 'Order placed';
    // A signed-in customer's address and phone are saved to their account by
    // the backend when the order is placed (order-placed-save-address subscriber)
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

  // Countries, then the shopper's saved details (which can set the country),
  // then the shipping options for that country
  await populateCountries();
  await prefillDetails().catch(err => console.error('Could not prefill details', err));
  applyCountryRules();
  document.getElementById('country').addEventListener('change', async () => {
    applyCountryRules();
    try {
      await loadShippingForCountry();
    } catch (err) {
      console.error('Could not load shipping options', err);
      showToast('Could not load shipping options. Please try again.');
    }
  });
  try {
    await loadShippingForCountry();
  } catch (err) {
    console.error('Could not load shipping methods', err);
    showToast('Could not load shipping options. Please try again.');
  }
});
