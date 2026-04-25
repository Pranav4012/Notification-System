/* =============================================================================
   history.js — Notification History Page Logic
   Loaded only on templates/history.html.
   Handles:
     - Deleting individual notification records via the DELETE API
     - Slide-out animation before removing the DOM element
     - Showing an "empty" message if the last item is deleted
============================================================================= */


/**
 * Delete a notification record by ID.
 * Calls DELETE /api/notification/<id>, then animates the row out.
 *
 * @param {number} notifId - The notification's database ID
 */
function deleteNotification(notifId) {
  // Confirm before deleting
  if (!confirm('Delete this notification record? This cannot be undone.')) return;

  fetch(`/api/notification/${notifId}`, { method: 'DELETE' })
    .then(r => r.json())
    .then(data => {
      if (data.success) {
        animateRemove(notifId);
      } else {
        alert('Could not delete: ' + (data.message || 'Unknown error'));
      }
    })
    .catch(() => alert('Network error. Please try again.'));
}


/**
 * Animate the notification item out of the list, then remove it from the DOM.
 * If the list becomes empty, show a simple "no results" message.
 *
 * @param {number} notifId
 */
function animateRemove(notifId) {
  const item = document.getElementById(`notif-${notifId}`);
  if (!item) return;

  // Add the CSS class that triggers the slide-right + fade transition
  // (defined in history.css as .history-item--removing)
  item.classList.add('history-item--removing');

  // Remove the element after the transition finishes (~300 ms)
  setTimeout(() => {
    item.remove();
    checkEmpty();
  }, 320);
}


/**
 * After deletion, check if the list is now empty.
 * If so, replace the list with a simple "nothing here" message.
 */
function checkEmpty() {
  const list = document.getElementById('js-history-list');
  if (!list) return;

  if (list.children.length === 0) {
    list.innerHTML = `
      <div class="card empty-card">
        <div class="empty-state">
          <div class="empty-state__icon">📭</div>
          <h3 class="empty-state__title">All clear!</h3>
          <p class="empty-state__text">No notifications left in this view.</p>
        </div>
      </div>
    `;
  }
}
