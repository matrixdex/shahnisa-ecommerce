/* ============================================================
   SHAHNISA — account.js
   The signed-in account page: orders and profile. Logged-out
   visitors are sent to signin.html. Google sign-in and the reset
   email link also arrive here (their registered return address)
   and are finished or handed on to signin.html.
   ============================================================ */

const NOTICE_KEY = 'shahnisa_signin_notice';

function setTitle(text) {
  const el = document.getElementById('accountTitle');
  if (el) el.textContent = text;
  document.title = `${text} | Shahnisa`;
}

function toSignIn() {
  location.replace('signin.html?return=account.html');
}

async function renderDashboard() {
  setTitle('Account');
  const session = Api.getSession();
  const root = document.getElementById('accountRoot');
  const [orders, details] = await Promise.all([
    Api.getOrderHistory().catch(err => { console.error('Could not load orders', err); return []; }),
    Api.getAccountDetails().catch(() => null),
  ]);

  const name = details ? [details.first_name, details.last_name].filter(Boolean).join(' ') : (session.name || '');
  const addresses = (details && details.addresses) || [];
  const addr = addresses.find(a => a.is_default_shipping) || addresses[addresses.length - 1];
  const phone = (details && details.phone) || (addr && addr.phone) || '';
  const addrLines = addr ? [
    [addr.first_name, addr.last_name].filter(Boolean).join(' '),
    addr.address_1, addr.address_2,
    [addr.city, addr.province, addr.postal_code].filter(Boolean).join(', '),
  ].filter(Boolean) : [];

  const fmtDate = iso => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  root.innerHTML = `
    <div class="account-dash">
      <section class="account-card account-orders" aria-labelledby="ordersHeading">
        <h2 id="ordersHeading">Orders</h2>
        ${orders.length ? orders.map(o => `
          <div class="order-card">
            <div class="order-card-main">
              <div class="order-no">${escapeHtml(o.orderId)}</div>
              <div class="order-meta">${fmtDate(o.placedAt)} &middot; ${o.items.length} item${o.items.length === 1 ? '' : 's'}</div>
            </div>
            <div class="price">${Api.money(o.totals.total)}</div>
            <span class="order-status">${escapeHtml(o.status)}</span>
          </div>`).join('') : `
          <div class="account-empty">
            <p>No orders yet</p>
            <a href="shop.html" class="btn btn-fill">Shop Now</a>
          </div>`}
      </section>
      <aside class="account-card account-details" aria-labelledby="detailsHeading">
        <h2 id="detailsHeading">Profile</h2>
        <dl>
          ${name ? `<div><dt>Name</dt><dd>${escapeHtml(name)}</dd></div>` : ''}
          <div><dt>Email</dt><dd>${escapeHtml(session.email)}</dd></div>
          ${phone ? `<div><dt>Phone</dt><dd>${escapeHtml(phone)}</dd></div>` : ''}
          ${addrLines.length ? `<div><dt>Shipping address</dt><dd>${addrLines.map(escapeHtml).join('<br>')}</dd></div>` : ''}
        </dl>
        <button type="button" class="btn btn-primary btn-block" id="logoutBtn">Sign out</button>
      </aside>
    </div>
  `;

  document.getElementById('logoutBtn').addEventListener('click', () => {
    Api.logout();
    location.replace('signin.html');
  });
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const escapeAttr = escapeHtml;

document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(location.search);

  // From the reset email: the new-password screen is on signin.html
  if (params.get('reset_token')) { location.replace('signin.html' + location.search); return; }

  // Coming back from Google (?code=…&state=…, or ?error=… if cancelled)
  if (params.has('state') && (params.has('code') || params.has('error'))) {
    showPageLoader('account');
    await Api.ready();
    try {
      await Api.completeGoogleSignIn(location.search);
      history.replaceState(null, '', 'account.html');
      const dest = Api.takeAuthReturn();
      if (dest && dest !== 'account.html') { location.replace(dest); return; }
      hidePageLoader();
      showToast('Welcome to Shahnisa');
      updateCartAccountLink();
      await renderDashboard();
    } catch (err) {
      console.error('Google sign-in failed', err);
      const known = ['google-cancelled', 'account-exists'].includes(err.code);
      try {
        sessionStorage.setItem(NOTICE_KEY, JSON.stringify({
          error: known ? err.message : 'Google sign-in did not finish. Please try again.',
          email: err.email || '',
          focusPassword: err.code === 'account-exists',
        }));
      } catch (e) { /* ignore */ }
      location.replace('signin.html');
    }
    return;
  }

  // Logged out: straight to Sign in (no wait when there is no saved sign-in)
  if (!localStorage.getItem('shahnisa_medusa_token')) { toSignIn(); return; }
  showPageLoader('account');
  await Api.ready();
  if (!Api.getSession()) { toSignIn(); return; }
  hidePageLoader();
  await renderDashboard();
});
