/* =============================================================================
   auth.js — Login & Register Page Logic
   Loaded only on templates/auth.html.
   Handles:
     - Tab switching (Login ↔ Register) without page reload
     - Form validation (client-side, fast feedback)
     - Fetch-based form submission (no full page reload)
     - Feedback message display
============================================================================= */


/* ─────────────────────────────────────────────────────────────
   TAB SWITCHING
   Swaps the visible form and updates button states.
───────────────────────────────────────────────────────────── */

/**
 * Switch the visible form between "login" and "register".
 * @param {'login'|'register'} tab
 */
function switchTab(tab) {
  // Toggle form visibility
  document.getElementById('form-login').style.display    = tab === 'login'    ? 'flex' : 'none';
  document.getElementById('form-register').style.display = tab === 'register' ? 'flex' : 'none';

  // Update active tab button style
  document.getElementById('tab-login').classList.toggle('auth-tab--active',    tab === 'login');
  document.getElementById('tab-register').classList.toggle('auth-tab--active', tab === 'register');

  // Update card title + subtitle
  const titleEl    = document.getElementById('js-card-title');
  const bubbleEl   = document.getElementById('js-bubble');
  if (tab === 'login') {
    titleEl.textContent  = 'OPERATOR LOGIN';
    bubbleEl.innerHTML   = 'Welcome back, Operator! ⚡<br>Ready to send signals?';
  } else {
    titleEl.textContent  = 'NEW RECRUIT';
    bubbleEl.innerHTML   = 'Join the system, recruit! 🌟<br>Let\'s power up together!';
  }

  // Clear any existing message
  hideMessage();
}


/* ─────────────────────────────────────────────────────────────
   FEEDBACK MESSAGE HELPERS
───────────────────────────────────────────────────────────── */

/** @param {string} text @param {'success'|'error'} type */
function showMessage(text, type) {
  const el = document.getElementById('js-auth-msg');
  el.textContent  = text;
  el.className    = `auth-msg auth-msg--${type}`;
  el.style.display = 'block';
}

function hideMessage() {
  const el = document.getElementById('js-auth-msg');
  el.style.display = 'none';
  el.className     = 'auth-msg';
}


/* ─────────────────────────────────────────────────────────────
   BUTTON LOADING STATE
───────────────────────────────────────────────────────────── */

/** @param {HTMLButtonElement} btn @param {boolean} loading */
function setLoading(btn, loading) {
  if (loading) {
    btn.classList.add('auth-btn--loading');
    btn.disabled = true;
  } else {
    btn.classList.remove('auth-btn--loading');
    btn.disabled = false;
  }
}


/* ─────────────────────────────────────────────────────────────
   LOGIN FORM SUBMIT
───────────────────────────────────────────────────────────── */
function submitLogin() {
  hideMessage();

  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;

  // Client-side validation
  if (!username || !password) {
    showMessage('Please fill in both fields.', 'error');
    return;
  }

  const btn = document.getElementById('btn-login');
  setLoading(btn, true);

  // Build form data
  const body = new FormData();
  body.append('username', username);
  body.append('password', password);

  fetch('/login', { method: 'POST', body })
    .then(r => r.json())
    .then(data => {
      setLoading(btn, false);
      if (data.success) {
        showMessage('Access granted! Redirecting…', 'success');
        setTimeout(() => { window.location.href = '/dashboard'; }, 900);
      } else {
        showMessage(data.message || 'Login failed.', 'error');
      }
    })
    .catch(() => {
      setLoading(btn, false);
      showMessage('Network error. Please try again.', 'error');
    });
}


/* ─────────────────────────────────────────────────────────────
   REGISTER FORM SUBMIT
───────────────────────────────────────────────────────────── */
function submitRegister() {
  hideMessage();

  const username = document.getElementById('reg-username').value.trim();
  const email    = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const confirm  = document.getElementById('reg-confirm').value;

  // ── Client-side validation ─────────────────────
  if (!username || !email || !password || !confirm) {
    showMessage('All fields are required.', 'error');
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showMessage('Please enter a valid email address.', 'error');
    return;
  }
  if (password.length < 6) {
    showMessage('Password must be at least 6 characters.', 'error');
    return;
  }
  if (password !== confirm) {
    showMessage('Passwords do not match.', 'error');
    return;
  }

  const btn = document.getElementById('btn-register');
  setLoading(btn, true);

  const body = new FormData();
  body.append('username', username);
  body.append('email',    email);
  body.append('password', password);
  body.append('confirm',  confirm);

  fetch('/register', { method: 'POST', body })
    .then(r => r.json())
    .then(data => {
      setLoading(btn, false);
      if (data.success) {
        showMessage(data.message + ' Redirecting to login…', 'success');
        setTimeout(() => {
          switchTab('login');
          hideMessage();
        }, 1800);
      } else {
        showMessage(data.message || 'Registration failed.', 'error');
      }
    })
    .catch(() => {
      setLoading(btn, false);
      showMessage('Network error. Please try again.', 'error');
    });
}


/* ─────────────────────────────────────────────────────────────
   KEYBOARD SHORTCUT — Enter submits the active form
───────────────────────────────────────────────────────────── */
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;

  // Avoid triggering on textareas
  if (document.activeElement.tagName === 'TEXTAREA') return;

  const activeTab = window.__authMode === 'register' ? 'register' : 'login';
  const loginVisible = document.getElementById('form-login').style.display !== 'none';

  if (loginVisible) {
    submitLogin();
  } else {
    submitRegister();
  }
});


/* ─────────────────────────────────────────────────────────────
   INIT — set correct tab on page load
───────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  // window.__authMode is set inline in auth.html by Jinja
  if (window.__authMode === 'register') {
    // Tabs are already set by server-rendered HTML; just keep in sync
    document.getElementById('tab-register').classList.add('auth-tab--active');
    document.getElementById('tab-login').classList.remove('auth-tab--active');
  }
});
