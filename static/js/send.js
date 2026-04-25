/* =============================================================================
   send.js — Send Notification Page Logic
   Loaded only on templates/send.html.
   Handles:
     - Delivery type toggle (Immediate / Scheduled)
     - Recipient mode toggle (Single / Bulk)
     - Live email preview update
     - Bulk email tag rendering
     - Character counter
     - Form validation + fetch submission
============================================================================= */


/* ─────────────────────────────────────────────────────────────
   STATE
───────────────────────────────────────────────────────────── */
let deliveryType   = 'immediate';  // 'immediate' | 'scheduled'
let recipientMode  = 'single';     // 'single' | 'bulk'


/* ─────────────────────────────────────────────────────────────
   DELIVERY TYPE TOGGLE
───────────────────────────────────────────────────────────── */

/** @param {'immediate'|'scheduled'} type */
function setDeliveryType(type) {
  deliveryType = type;

  // Update toggle button styles
  document.getElementById('btn-immediate').classList.toggle('toggle-btn--active', type === 'immediate');
  document.getElementById('btn-scheduled').classList.toggle('toggle-btn--active', type === 'scheduled');

  // Show/hide the schedule date-time picker
  document.getElementById('js-schedule-group').style.display =
    type === 'scheduled' ? 'block' : 'none';

  // Update button label
  document.getElementById('js-send-btn-text').textContent =
    type === 'scheduled' ? 'SCHEDULE NOTIFICATION' : 'SEND NOTIFICATION';
}


/* ─────────────────────────────────────────────────────────────
   RECIPIENT MODE TOGGLE
───────────────────────────────────────────────────────────── */

/** @param {'single'|'bulk'} mode */
function setRecipientMode(mode) {
  recipientMode = mode;

  // Update pill button styles
  document.getElementById('pill-single').classList.toggle('mode-pill--active', mode === 'single');
  document.getElementById('pill-bulk').classList.toggle('mode-pill--active',   mode === 'bulk');

  // Show/hide the correct input
  document.getElementById('wrap-single').style.display = mode === 'single' ? 'block' : 'none';
  document.getElementById('wrap-bulk').style.display   = mode === 'bulk'   ? 'block' : 'none';

  // Clear tags when switching away from bulk
  if (mode === 'single') clearEmailTags();
}


/* ─────────────────────────────────────────────────────────────
   LIVE EMAIL PREVIEW
   Called by oninput on subject + message fields.
───────────────────────────────────────────────────────────── */
function updatePreview() {
  const subject = document.getElementById('f-subject').value   || 'Subject will appear here…';
  const message = document.getElementById('f-message').value   || 'Your message will appear here…';

  document.getElementById('js-preview-subject').textContent = subject;
  document.getElementById('js-preview-message').textContent = message;
}


/* ─────────────────────────────────────────────────────────────
   CHARACTER COUNTER
───────────────────────────────────────────────────────────── */

/** @param {HTMLTextAreaElement} textarea */
function updateCharCount(textarea) {
  document.getElementById('js-char-count').textContent = textarea.value.length;
}


/* ─────────────────────────────────────────────────────────────
   EMAIL TAG RENDERING  (bulk mode)
   Parses the bulk textarea and shows each address as a tag chip.
───────────────────────────────────────────────────────────── */
function renderEmailTags() {
  const raw    = document.getElementById('f-bulk-emails').value;
  const emails = parseEmails(raw);
  const container = document.getElementById('js-email-tags');

  container.innerHTML = emails
    .map(e => `<span class="email-tag">${escapeHtml(e)}</span>`)
    .join('');
}

function clearEmailTags() {
  const container = document.getElementById('js-email-tags');
  if (container) container.innerHTML = '';
}

/**
 * Split a raw string of emails (newlines or commas) into a clean array.
 * @param {string} raw
 * @returns {string[]}
 */
function parseEmails(raw) {
  return raw
    .replace(/\n/g, ',')
    .split(',')
    .map(e => e.trim())
    .filter(e => e.length > 0);
}

/** Simple HTML escape to prevent XSS in tags */
function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}


/* ─────────────────────────────────────────────────────────────
   FEEDBACK MESSAGE
───────────────────────────────────────────────────────────── */

/** @param {string} text @param {'success'|'error'} type */
function showSendMsg(text, type) {
  const el = document.getElementById('js-send-msg');
  el.textContent  = text;
  el.className    = `send-msg send-msg--${type}`;
  el.style.display = 'block';
  // Smooth scroll into view so user sees it
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}


/* ─────────────────────────────────────────────────────────────
   FORM SUBMIT
───────────────────────────────────────────────────────────── */
function submitSend() {
  const subject = document.getElementById('f-subject').value.trim();
  const message = document.getElementById('f-message').value.trim();

  // Collect recipients based on active mode
  let recipientsRaw;
  if (recipientMode === 'single') {
    recipientsRaw = document.getElementById('f-single-email').value.trim();
  } else {
    recipientsRaw = document.getElementById('f-bulk-emails').value.trim();
  }

  // ── Validate ──────────────────────────────────────
  if (!subject) {
    showSendMsg('Please enter a subject.', 'error'); return;
  }
  if (!message) {
    showSendMsg('Please enter a message.', 'error'); return;
  }
  if (!recipientsRaw) {
    showSendMsg('Please enter at least one recipient email.', 'error'); return;
  }

  // Build payload
  const payload = {
    subject,
    message,
    recipients : recipientsRaw,
    type       : deliveryType,
  };

  if (deliveryType === 'scheduled') {
    const schedTime = document.getElementById('f-schedule-time').value;
    if (!schedTime) {
      showSendMsg('Please choose a scheduled date and time.', 'error'); return;
    }
    // Basic future-time check
    if (new Date(schedTime) <= new Date()) {
      showSendMsg('Scheduled time must be in the future.', 'error'); return;
    }
    payload.scheduled_at = schedTime;
  }

  // ── Send ──────────────────────────────────────────
  const btn = document.getElementById('js-send-btn');
  btn.classList.add('send-btn--loading');
  btn.disabled = true;

  fetch('/send', {
    method  : 'POST',
    headers : { 'Content-Type': 'application/json' },
    body    : JSON.stringify(payload),
  })
    .then(r => r.json())
    .then(data => {
      btn.classList.remove('send-btn--loading');
      btn.disabled = false;

      if (data.success) {
        showSendMsg('✅ ' + data.message, 'success');
        resetForm();
      } else {
        showSendMsg('❌ ' + (data.message || 'Something went wrong.'), 'error');
      }
    })
    .catch(() => {
      btn.classList.remove('send-btn--loading');
      btn.disabled = false;
      showSendMsg('❌ Network error. Please try again.', 'error');
    });
}


/* ─────────────────────────────────────────────────────────────
   RESET FORM  (called after successful send)
───────────────────────────────────────────────────────────── */
function resetForm() {
  document.getElementById('f-subject').value      = '';
  document.getElementById('f-message').value      = '';
  document.getElementById('f-single-email').value = '';
  document.getElementById('f-bulk-emails').value  = '';
  document.getElementById('f-schedule-time').value = '';
  document.getElementById('js-char-count').textContent = '0';
  clearEmailTags();
  updatePreview();   // reset live preview
}


/* ─────────────────────────────────────────────────────────────
   ATTACH BULK EVENT LISTENER  after DOM loads
───────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const bulkEl = document.getElementById('f-bulk-emails');
  if (bulkEl) bulkEl.addEventListener('input', renderEmailTags);
});
