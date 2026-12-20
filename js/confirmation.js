/* ============================================================
   SHAHNISA — confirmation.js
   Reads the last placed order (dummy backend, localStorage) and
   renders a thank-you summary. Redirects home if there's nothing
   to show (e.g. page opened directly with no order placed).
   ============================================================ */

function renderConfirmation(order) {
  const t = order.totals;
  const addr = order.shippingAddress;
  const placed = new Date(order.placedAt);

  document.getElementById('confirmRoot').innerHTML = `
    <div class="confirm-hero reveal visible">
      <div class="confirm-check">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
      <h1 style="font-size:var(--fs-4);">Your order is confirmed</h1>
      <p style="color:var(--ink-muted); margin-top:0.75rem;">We emailed a confirmation to <strong>${order.contact.email}</strong>. We will be in touch over email and phone (if provided) with further details.</p>
      <div class="confirm-order-id">Order ${order.orderId} &middot; placed ${placed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
    </div>

    <div class="confirm-steps">
      <div class="confirm-step"><div class="num">1</div><h4>Order received</h4><p>We received your order and your payment.</p></div>
      <div class="confirm-step"><div class="num">2</div><h4>Getting ready</h4><p>Ready pieces are sent within 2–4 days. Pieces in the atelier take significantly longer.</p></div>
      <div class="confirm-step"><div class="num">3</div><h4>On its way</h4><p>We tell you when we send your order.</p></div>
    </div>

    <div class="checkout-layout" style="grid-template-columns: 1fr; gap:2rem;">
      <div class="order-summary" style="position:static;">
        <h2>Order Summary</h2>
        <div>
          ${order.items.map(l => `
            <div class="summary-line">
              <div class="summary-line-thumb">${patternCard(l.stitch)}<span class="qty-badge">${l.qty}</span></div>
              <div>
                <div class="summary-line-name">${l.name}</div>
                <div class="summary-line-meta">${[l.color, l.size].filter(Boolean).join(' &middot; ')}</div>
              </div>
              <div class="summary-line-price">${Api.money(l.price * l.qty)}</div>
            </div>
          `).join('')}
        </div>
        <div class="summary-totals">
          <div class="row"><span>Subtotal</span><span>${Api.money(t.subtotal)}</span></div>
          ${t.discount ? `<div class="row discount"><span>Discount</span><span>&minus;${Api.money(t.discount)}</span></div>` : ''}
          <div class="row"><span>Shipping</span><span>${t.shippingCost === 0 ? 'Free' : Api.money(t.shippingCost)}</span></div>
          ${t.tax ? `<div class="row"><span>GST</span><span>${Api.money(t.tax)}</span></div>` : ''}
          <div class="row total"><span>Total Paid</span><span>${Api.money(t.total)}</span></div>
        </div>
      </div>

      <div>
        <h2 style="font-size:var(--fs-1); margin-bottom:1rem;">Shipping To</h2>
        <p style="font-size:var(--fs-1); color:var(--ink-soft); line-height:1.8;">
          ${addr.fullName}<br>
          ${addr.address1}${addr.address2 ? ', ' + addr.address2 : ''}<br>
          ${[addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')}<br>
          ${addr.country}
        </p>
      </div>
    </div>

    <div class="text-center" style="margin-top:3rem;">
      <a href="shop.html" class="btn btn-fill">Continue Shopping</a>
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  const order = Api.getLastOrder();
  if (!order) {
    location.href = 'index.html';
    return;
  }
  renderConfirmation(order);
});
