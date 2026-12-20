/* ============================================================
   SHAHNISA — account.js
   Sign in / create account (email + password, or Continue with
   Google), forgot / reset password, and the signed-in account
   page with real orders and saved details.
   ============================================================ */

// 'login' | 'signup' | 'forgot' | 'reset'
let authMode = 'login';
// Kept across mode switches so nothing is retyped
const authValues = { name: '', email: '', password: '' };
// From the reset email link (?reset_token=…&email=…)
let resetToken = null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TITLES = { login: 'Sign in', signup: 'Create account', forgot: 'Forgot password', reset: 'New password' };

const EYE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6A17.4 17.4 0 0 0 2 12s3.6 7 10 7a10.4 10.4 0 0 0 5.4-1.5M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';

function setTitle(text) {
  const el = document.getElementById('accountTitle');
  if (el) el.textContent = text;
  document.title = `${text} | Shahnisa`;
}

/** Where to go after signing in: the page the shopper came from, if any. */
function goAfterSignIn() {
  const dest = Api.takeAuthReturn();
  if (dest) { location.href = dest; return true; }
  return false;
}

function fieldHTML({ id, fieldId, label, type = 'text', autocomplete, extra = '', value = '', error, hint }) {
  return `
    <div class="field" id="${fieldId}">
      <label for="${id}">${label}</label>
      <input type="${type}" id="${id}" autocomplete="${autocomplete}" ${extra} value="${escapeAttr(value)}">
      <div class="field-error">${error}</div>
      ${hint ? `<div class="field-hint">${hint}</div>` : ''}
    </div>`;
}

function passwordFieldHTML({ autocomplete, label = 'Password', hint }) {
  return `
    <div class="field" id="f-password">
      <label for="authPassword">${label}</label>
      <div class="password-wrap">
        <input type="password" id="authPassword" autocomplete="${autocomplete}" enterkeyhint="go" value="${escapeAttr(authValues.password)}">
        <button type="button" class="password-toggle" id="passwordToggle" aria-label="Show password" aria-pressed="false">${EYE_SVG}</button>
      </div>
      <div class="field-error">Use at least 6 characters.</div>
      ${hint ? `<div class="field-hint">${hint}</div>` : ''}
    </div>`;
}

const emailField = () => fieldHTML({
  id: 'authEmail', fieldId: 'f-email', label: 'Email', type: 'email', autocomplete: 'email',
  extra: 'inputmode="email" autocapitalize="off" spellcheck="false" enterkeyhint="next"',
  value: authValues.email, error: 'Enter a valid email address.',
});

async function renderAuthGate(errorMessage, notice) {
  const mode = authMode;
  setTitle(TITLES[mode]);
  const root = document.getElementById('accountRoot');

  let body = '';
  if (mode === 'login' || mode === 'signup') {
    body = `
      ${mode === 'signup' ? fieldHTML({
        id: 'authName', fieldId: 'f-name', label: 'Full name', autocomplete: 'name',
        extra: 'autocapitalize="words" enterkeyhint="next"', value: authValues.name, error: 'Enter your name.',
      }) : ''}
      ${emailField()}
      ${passwordFieldHTML({ autocomplete: mode === 'login' ? 'current-password' : 'new-password', hint: mode === 'signup' ? 'At least 6 characters.' : '' })}
      ${mode === 'login' ? '<div class="field-link-row"><button type="button" class="link-btn" id="forgotLink">Forgot password?</button></div>' : ''}`;
  } else if (mode === 'forgot') {
    body = `
      <p class="auth-note">Enter the email you signed up with. We will email you a link to choose a new password.</p>
      ${emailField()}`;
  } else if (mode === 'reset') {
    body = `
      <p class="auth-note">Choose a new password for <strong>${escapeHtml(authValues.email)}</strong>.</p>
      ${passwordFieldHTML({ autocomplete: 'new-password', label: 'New password', hint: 'At least 6 characters.' })}`;
  }

  const submitLabel = { login: 'Sign in', signup: 'Create account', forgot: 'Send reset link', reset: 'Save new password' }[mode];
  const switchRow = {
    login: 'New to Shahnisa? <button type="button" data-mode="signup">Create an account</button>',
    signup: 'Already have an account? <button type="button" data-mode="login">Sign in</button>',
    forgot: 'Remembered it? <button type="button" data-mode="login">Back to sign in</button>',
    reset: '<button type="button" data-mode="login">Back to sign in</button>',
  }[mode];

  root.innerHTML = `
    <div class="auth-wrap">
      <div class="auth-card">
        <div id="googleSlot"></div>
        ${notice ? `<p class="auth-note" role="status">${escapeHtml(notice)}</p>` : ''}
        <form id="authForm" novalidate>
          ${body}
          <div class="auth-error" id="authError" role="alert" ${errorMessage ? '' : 'hidden'}>${errorMessage ? escapeHtml(errorMessage) : ''}</div>
          <button type="submit" class="btn btn-primary btn-block" id="authSubmit">${submitLabel}</button>
        </form>
        <p class="auth-switch">${switchRow}</p>
      </div>
    </div>
  `;

  // Remember what's typed so switching modes keeps it
  [['authName', 'name'], ['authEmail', 'email'], ['authPassword', 'password']].forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => { authValues[key] = el.value; });
  });

  root.querySelectorAll('[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      authMode = btn.getAttribute('data-mode');
      renderAuthGate();
      const focusId = authMode === 'signup' && !authValues.name ? 'authName' : 'authEmail';
      document.getElementById(focusId)?.focus();
    });
  });
  document.getElementById('forgotLink')?.addEventListener('click', () => {
    authMode = 'forgot';
    renderAuthGate();
    document.getElementById('authEmail')?.focus();
  });

  const pass = document.getElementById('authPassword');
  const toggle = document.getElementById('passwordToggle');
  toggle?.addEventListener('click', () => {
    const show = pass.type === 'password';
    pass.type = show ? 'text' : 'password';
    toggle.innerHTML = show ? EYE_OFF_SVG : EYE_SVG;
    toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    toggle.setAttribute('aria-pressed', String(show));
  });

  // Validate a field once the shopper has left it, then live as they fix it
  const checks = {
    'f-name': () => (document.getElementById('authName')?.value.trim().length || 0) > 0,
    'f-email': () => EMAIL_RE.test(document.getElementById('authEmail')?.value.trim() || ''),
    'f-password': () => (document.getElementById('authPassword')?.value.length || 0) >= 6,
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
    submit.textContent = { login: 'Signing in', signup: 'Creating your account', forgot: 'Sending', reset: 'Saving' }[mode];

    const email = (document.getElementById('authEmail')?.value || authValues.email).trim();
    const password = document.getElementById('authPassword')?.value || '';
    try {
      if (mode === 'login') await Api.login(email, password);
      else if (mode === 'signup') await Api.signup(document.getElementById('authName').value.trim(), email, password);
      else if (mode === 'forgot') {
        await Api.requestPasswordReset(email);
        authMode = 'login';
        await renderAuthGate(null, 'If an account uses this email, we sent a link to choose a new password. Check your inbox.');
        return;
      } else if (mode === 'reset') await Api.resetPassword(resetToken, authValues.email, password);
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
      if (err.code === 'reset-expired') {
        authMode = 'forgot';
        authValues.password = '';
        await renderAuthGate(err.message);
        return;
      }
      errorEl.textContent = err.message || 'Something went wrong. Please try again.';
      errorEl.hidden = false;
      submit.disabled = false;
      submit.textContent = submitLabel;
      if (err.code === 'wrong-password' && pass) { pass.select(); pass.focus(); }
      return;
    }
    authValues.password = '';
    resetToken = null;
    showToast({ login: 'Welcome back', signup: 'Your account is ready. Welcome to Shahnisa', reset: 'Password updated' }[mode]);
    updateCartAccountLink();
    if (!goAfterSignIn()) await renderDashboard();
  });

  // Google button on Sign in / Create account, once Google sign-in is switched on
  if (mode !== 'login' && mode !== 'signup') return;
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
  setTitle('Your account');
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
            <p>No orders yet. Once you place one, it will show here.</p>
            <a href="shop.html" class="btn btn-primary">Shop All</a>
          </div>`}
      </section>
      <aside class="account-card account-details" aria-labelledby="detailsHeading">
        <h2 id="detailsHeading">Details</h2>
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
    authMode = 'login';
    showToast('Signed out');
    updateCartAccountLink();
    renderAuthGate();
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
      authMode = 'login';
      if (err.email) authValues.email = err.email;
      const known = ['google-cancelled', 'account-exists'].includes(err.code);
      if (err.code === 'account-exists') showToast(err.message);
      await renderAuthGate(known ? err.message : 'Google sign-in did not finish. Please try again.');
      if (err.code === 'account-exists') document.getElementById('authPassword')?.focus();
    }
    return;
  }

  // From the reset email: ?reset_token=…&email=…
  if (params.get('reset_token')) {
    resetToken = params.get('reset_token');
    authValues.email = params.get('email') || '';
    history.replaceState(null, '', 'account.html');
    authMode = 'reset';
    await Api.ready();
    await renderAuthGate();
    document.getElementById('authPassword')?.focus();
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
