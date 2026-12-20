/* ============================================================
   SHAHNISA — account.js
   Sign in / create account (email + password, or Continue with
   Google) and the signed-in dashboard with real order history.
   ============================================================ */

let authMode = 'login';
// Kept across Sign in / Create account switches so nothing is retyped
const authValues = { name: '', email: '', password: '' };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EYE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6A17.4 17.4 0 0 0 2 12s3.6 7 10 7a10.4 10.4 0 0 0 5.4-1.5M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';

/** Where to go after signing in: the page the shopper came from, if any. */
function goAfterSignIn() {
  const dest = Api.takeAuthReturn();
  if (dest) { location.href = dest; return true; }
  return false;
}

async function renderAuthGate(errorMessage) {
  const isLogin = authMode === 'login';
  const root = document.getElementById('accountRoot');
  root.innerHTML = `
    <div class="auth-wrap">
      <h1 class="auth-title">${isLogin ? 'Sign in' : 'Create your account'}</h1>
      <p class="auth-sub">${isLogin ? 'See your orders and check out faster.' : 'Save your details for faster checkout and track your orders.'}</p>
      <div class="auth-card">
        <div id="googleSlot"></div>
        <form id="authForm" novalidate>
          ${isLogin ? '' : `
            <div class="field" id="f-name">
              <label for="authName">Full name</label>
              <input type="text" id="authName" autocomplete="name" autocapitalize="words" enterkeyhint="next" value="${escapeAttr(authValues.name)}">
              <div class="field-error">Enter your name.</div>
            </div>`}
          <div class="field" id="f-email">
            <label for="authEmail">Email</label>
            <input type="email" id="authEmail" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" enterkeyhint="next" value="${escapeAttr(authValues.email)}">
            <div class="field-error">Enter a valid email address.</div>
          </div>
          <div class="field" id="f-password">
            <label for="authPassword">Password</label>
            <div class="password-wrap">
              <input type="password" id="authPassword" autocomplete="${isLogin ? 'current-password' : 'new-password'}" enterkeyhint="go" value="${escapeAttr(authValues.password)}">
              <button type="button" class="password-toggle" id="passwordToggle" aria-label="Show password" aria-pressed="false">${EYE_SVG}</button>
            </div>
            <div class="field-error">Use at least 6 characters.</div>
            ${isLogin ? '' : '<div class="field-hint">At least 6 characters.</div>'}
          </div>
          <div class="auth-error" id="authError" role="alert" ${errorMessage ? '' : 'hidden'}>${errorMessage ? escapeHtml(errorMessage) : ''}</div>
          <button type="submit" class="btn btn-primary btn-block" id="authSubmit">${isLogin ? 'Sign in' : 'Create account'}</button>
        </form>
        <p class="auth-switch">
          ${isLogin ? 'New to Shahnisa?' : 'Already have an account?'}
          <button type="button" id="authSwitch">${isLogin ? 'Create an account' : 'Sign in'}</button>
        </p>
      </div>
    </div>
  `;

  // Remember what's typed so switching modes keeps it
  [['authName', 'name'], ['authEmail', 'email'], ['authPassword', 'password']].forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => { authValues[key] = el.value; });
  });

  document.getElementById('authSwitch').addEventListener('click', () => {
    authMode = isLogin ? 'signup' : 'login';
    renderAuthGate();
    document.getElementById(authMode === 'signup' && !authValues.name ? 'authName' : 'authEmail')?.focus();
  });

  const pass = document.getElementById('authPassword');
  const toggle = document.getElementById('passwordToggle');
  toggle.addEventListener('click', () => {
    const show = pass.type === 'password';
    pass.type = show ? 'text' : 'password';
    toggle.innerHTML = show ? EYE_OFF_SVG : EYE_SVG;
    toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    toggle.setAttribute('aria-pressed', String(show));
  });

  // Validate a field once the shopper has left it, then live as they fix it
  const checks = {
    'f-name': () => (document.getElementById('authName')?.value.trim().length || 0) > 0,
    'f-email': () => EMAIL_RE.test(document.getElementById('authEmail').value.trim()),
    'f-password': () => document.getElementById('authPassword').value.length >= 6,
  };
  Object.entries(checks).forEach(([fid, test]) => {
    const field = document.getElementById(fid);
    const input = field?.querySelector('input');
    if (!input) return;
    input.addEventListener('blur', () => { if (input.value) field.classList.toggle('has-error', !test()); });
    input.addEventListener('input', () => { if (field.classList.contains('has-error')) field.classList.toggle('has-error', !test()); });
  });

  document.getElementById('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    let ok = true;
    Object.entries(checks).forEach(([fid, test]) => {
      const field = document.getElementById(fid);
      if (!field) return;
      const valid = test();
      field.classList.toggle('has-error', !valid);
      if (!valid && ok) { field.querySelector('input').focus(); ok = false; }
    });
    if (!ok) return;

    const errorEl = document.getElementById('authError');
    errorEl.hidden = true;
    const submit = document.getElementById('authSubmit');
    submit.disabled = true;
    submit.textContent = isLogin ? 'Signing in' : 'Creating your account';

    const email = document.getElementById('authEmail').value.trim();
    const password = document.getElementById('authPassword').value;
    try {
      if (isLogin) await Api.login(email, password);
      else await Api.signup(document.getElementById('authName').value.trim(), email, password);
    } catch (err) {
      console.error('Auth failed', err);
      if (err.code === 'exists') {
        // Already registered: switch to Sign in with the email kept
        authMode = 'login';
        authValues.password = '';
        await renderAuthGate(err.message);
        document.getElementById('authPassword').focus();
        return;
      }
      errorEl.textContent = err.message || 'Something went wrong. Please try again.';
      errorEl.hidden = false;
      submit.disabled = false;
      submit.textContent = isLogin ? 'Sign in' : 'Create account';
      if (err.code === 'wrong-password') { pass.select(); pass.focus(); }
      return;
    }
    authValues.password = '';
    showToast(isLogin ? 'Welcome back' : 'Your account is ready. Welcome to Shahnisa');
    if (!goAfterSignIn()) await renderDashboard();
  });

  // Google button only once the backend has Google sign-in switched on
  const providers = await Api.getAuthProviders();
  const slot = document.getElementById('googleSlot');
  if (providers.google && slot) {
    slot.innerHTML = `${googleButtonHTML()}<div class="auth-divider"><span>or use your email</span></div>`;
    // Google returns to account.html; come back to the page the shopper started from
    const ret = Api.takeAuthReturn();
    if (ret) Api.setAuthReturn(ret);
    wireGoogleButtons(slot, ret);
  }
}

async function renderDashboard() {
  const session = Api.getSession();
  let orders = [];
  try {
    orders = await Api.getOrderHistory();
  } catch (err) {
    console.error('Could not load order history', err);
  }
  const root = document.getElementById('accountRoot');

  root.innerHTML = `
    <div class="account-layout">
      <div class="account-nav">
        <button class="active" data-panel="orders">Order History</button>
        <button data-panel="details">Account Details</button>
        <button id="logoutBtn">Sign Out</button>
      </div>
      <div>
        <div id="panel-orders">
          <h2 style="margin-bottom:1.5rem;">Order History</h2>
          ${orders.length ? orders.map(o => `
            <div class="order-row">
              <div>
                <div class="order-row-id">${o.orderId}</div>
                <div class="order-row-date">${new Date(o.placedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} &middot; ${o.items.length} item${o.items.length > 1 ? 's' : ''}</div>
              </div>
              <span class="order-status">Processing</span>
              <div class="price">${Api.money(o.totals.total)}</div>
            </div>
          `).join('') : `<p style="color:var(--ink-muted);">No orders yet. Once you place one, it'll show up here.</p><a href="shop.html" class="btn btn-outline" style="margin-top:1.5rem;">Shop All</a>`}
        </div>
        <div id="panel-details" style="display:none;">
          <h2 style="margin-bottom:1.5rem;">Account Details</h2>
          <p style="font-size:var(--fs-1); color:var(--ink-soft);"><strong>Email:</strong> ${escapeHtml(session.email)}</p>
          ${session.name ? `<p style="font-size:var(--fs-1); color:var(--ink-soft); margin-top:0.5rem;"><strong>Name:</strong> ${escapeHtml(session.name)}</p>` : ''}
        </div>
      </div>
    </div>
  `;

  document.querySelectorAll('.account-nav button[data-panel]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.account-nav button[data-panel]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('panel-orders').style.display = btn.getAttribute('data-panel') === 'orders' ? 'block' : 'none';
      document.getElementById('panel-details').style.display = btn.getAttribute('data-panel') === 'details' ? 'block' : 'none';
    });
  });

  document.getElementById('logoutBtn').addEventListener('click', () => {
    Api.logout();
    authMode = 'login';
    showToast('Signed out');
    renderAuthGate();
    updateCartAccountLink();
  });
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const escapeAttr = escapeHtml;

document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(location.search);

  // Coming back from Google (?code=…&state=…, or ?error=… if cancelled)
  if (params.has('state') && (params.has('code') || params.has('error'))) {
    showPageLoader('your account');
    await Api.ready();
    try {
      await Api.completeGoogleSignIn(location.search);
      history.replaceState(null, '', 'account.html');
      if (goAfterSignIn()) return;
      hidePageLoader();
      showToast('Welcome to Shahnisa');
      updateCartAccountLink();
      await renderDashboard();
    } catch (err) {
      console.error('Google sign-in failed', err);
      history.replaceState(null, '', 'account.html');
      hidePageLoader();
      await renderAuthGate(err.code === 'google-cancelled' ? err.message : 'Google sign-in did not finish. Please try again.');
    }
    return;
  }

  // ?return=checkout.html etc.: come back there after signing in
  if (params.get('return')) Api.setAuthReturn(params.get('return'));
  if (params.get('mode') === 'signup') authMode = 'signup';

  await Api.ready();
  if (Api.getSession()) {
    if (goAfterSignIn()) return;
    await renderDashboard();
  } else {
    await renderAuthGate();
  }
});
