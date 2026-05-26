(function () {
  "use strict";

  // Original local notifications
  function toast(message, type) {
    const wrap = document.querySelector(".toast-wrap") || document.body.appendChild(Object.assign(document.createElement("div"), { className: "toast-wrap" }));
    const item = document.createElement("div");
    item.className = "toast";
    item.style.background = type === "danger" ? "#b92d2d" : type === "ok" ? "#1d8f75" : "#17322d";
    item.textContent = message;
    wrap.appendChild(item);
    setTimeout(() => item.remove(), 3600);
  }

  function create(title, message) {
    const note = HelpunityData.add("notifications", { title, message, read: false });
    const settings = HelpunityData.get("settings");
    if (settings.notifications !== false) toast(title, "ok");
    return note;
  }

  function unreadCount() {
    return HelpunityData.get("notifications").filter((note) => !note.read).length;
  }

  function renderFeed(targetSelector, limit) {
    const target = document.querySelector(targetSelector);
    if (!target) return;
    const notes = HelpunityData.get("notifications").slice(0, limit || 8);
    target.innerHTML = notes.length ? notes.map((note) => `
      <div class="activity-item">
        <strong>${note.title}</strong>
        <div class="muted">${note.message}</div>
        <small>${HelpunityUtils.fmtDate(note.createdAt)}</small>
      </div>`).join("") : `<div class="activity-item muted">No notifications yet.</div>`;
  }

  window.HelpunityNotify = { toast, create, unreadCount, renderFeed };
})();

/**
 * Server-based Notification Module
 * Handles real-time notifications from the backend
 */

let allNotifications = [];
let currentFilter = 'all';

/**
 * Load notifications from server
 */
async function loadNotifications() {
  try {
    const session = JSON.parse(localStorage.getItem('helpunity_session'));
    const token = session ? session.token : null;
    if (!token) return;

    const response = await fetch('/api/notifications', {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) throw new Error('Failed to load notifications');

    const data = await response.json();
    allNotifications = data.notifications || [];

    updateNotificationStats(data.unreadCount);
    displayNotifications(allNotifications);
  } catch (error) {
    console.error('Error loading notifications:', error);
  }
}

/**
 * Update notification statistics
 */
function updateNotificationStats(unreadCount) {
  const totalElement = document.getElementById('totalNotifications');
  const unreadElement = document.getElementById('unreadCount');

  if (totalElement) totalElement.textContent = allNotifications.length;
  if (unreadElement) unreadElement.textContent = unreadCount;

  // Update navbar notification badge if exists
  const navBadge = document.getElementById('notificationBadge');
  if (navBadge) {
    navBadge.textContent = unreadCount;
    navBadge.style.display = unreadCount > 0 ? 'inline-block' : 'none';
  }
}

/**
 * Display notifications
 */
function displayNotifications(notifications) {
  const container = document.getElementById('notificationsList');
  if (!container) return;

  if (!notifications || notifications.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📬</div>
        <h3>No notifications</h3>
        <p class="muted">You're all caught up!</p>
      </div>
    `;
    return;
  }

  container.innerHTML = notifications.map(notif => createNotificationElement(notif)).join('');
}

/**
 * Create notification element HTML
 */
function createNotificationElement(notif) {
  const date = new Date(notif.createdAt);
  const timeAgo = getTimeAgo(date);

  const icons = {
    'Donation Approved': '✓',
    'Donation Rejected': '✗',
    'Volunteer Assigned': '👤',
    'NGO Assigned': '🏢',
    'Event Created': '📅',
    'Event Registered': '📝',
    'Pickup Completed': '✓',
    'Status Updated': '📊',
    'New Assignment': '📌',
    'Urgent Update': '⚠️'
  };

  const priorityClass = `priority-${notif.priority.toLowerCase()}`;

  return `
    <div class="notification-item ${notif.read ? '' : 'unread'} ${priorityClass}" 
         onclick="markNotificationAsRead('${notif._id}')" style="cursor: pointer;">
      <div class="notification-icon">
        ${icons[notif.type] || '📬'}
      </div>
      <div class="notification-content">
        <div class="notification-header">
          <h4 class="notification-title">${notif.title}</h4>
          <span class="notification-time">${timeAgo}</span>
        </div>
        <p class="notification-message">${notif.message}</p>
        <div>
          <span class="notification-badge">${notif.type}</span>
          <span class="notification-badge" style="background: ${getPriorityColor(notif.priority)};">
            ${notif.priority}
          </span>
        </div>
        ${notif.actionUrl ? `
          <div class="notification-actions">
            <button class="notification-btn" onclick="navigateToAction('${notif.actionUrl}', event)">
              View Details
            </button>
            <button class="notification-btn notification-btn-secondary" onclick="deleteNotification('${notif._id}', event)">
              Delete
            </button>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

/**
 * Get time ago string
 */
function getTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  let interval = Math.floor(seconds / 31536000);
  if (interval >= 1) return interval + 'y ago';

  interval = Math.floor(seconds / 2592000);
  if (interval >= 1) return interval + 'mo ago';

  interval = Math.floor(seconds / 86400);
  if (interval >= 1) return interval + 'd ago';

  interval = Math.floor(seconds / 3600);
  if (interval >= 1) return interval + 'h ago';

  interval = Math.floor(seconds / 60);
  if (interval >= 1) return interval + 'm ago';

  return 'just now';
}

/**
 * Get priority color
 */
function getPriorityColor(priority) {
  const colors = {
    'High': '#f87171',
    'Medium': '#fbbf24',
    'Low': '#4ade80'
  };
  return colors[priority] || '#6b7280';
}

/**
 * Filter notifications
 */
function filterNotifications(filter) {
  currentFilter = filter;

  // Update active filter button
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  event.target.classList.add('active');

  // Filter and display notifications
  let filtered = allNotifications;

  if (filter === 'unread') {
    filtered = allNotifications.filter(n => !n.read);
  } else if (filter === 'donation') {
    filtered = allNotifications.filter(n => n.type.includes('Donation') || n.type.includes('Pickup'));
  } else if (filter === 'event') {
    filtered = allNotifications.filter(n => n.type.includes('Event'));
  } else if (filter === 'volunteer') {
    filtered = allNotifications.filter(n => n.type.includes('Volunteer') || n.type.includes('Assignment'));
  }

  displayNotifications(filtered);
}

/**
 * Mark single notification as read
 */
async function markNotificationAsRead(notificationId) {
  try {
    const session = JSON.parse(localStorage.getItem('helpunity_session'));
    const token = session ? session.token : null;
    if (!token) return;

    await fetch(`/api/notifications/${notificationId}/read`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    loadNotifications();
  } catch (error) {
    console.error('Error marking notification as read:', error);
  }
}

/**
 * Mark all notifications as read
 */
async function markAllAsRead() {
  try {
    const session = JSON.parse(localStorage.getItem('helpunity_session'));
    const token = session ? session.token : null;
    if (!token) return;

    await fetch('/api/notifications/read/all', {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    loadNotifications();
  } catch (error) {
    console.error('Error marking all as read:', error);
  }
}

/**
 * Delete notification
 */
async function deleteNotification(notificationId, event) {
  event.stopPropagation();

  try {
    const session = JSON.parse(localStorage.getItem('helpunity_session'));
    const token = session ? session.token : null;
    if (!token) return;

    await fetch(`/api/notifications/${notificationId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    loadNotifications();
  } catch (error) {
    console.error('Error deleting notification:', error);
  }
}

/**
 * Navigate to action URL
 */
function navigateToAction(url, event) {
  event.stopPropagation();
  window.location.href = url;
}

/**
 * Get unread notification count
 */
async function getUnreadCount() {
  try {
    const session = JSON.parse(localStorage.getItem('helpunity_session'));
    const token = session ? session.token : null;
    if (!token) return 0;

    const response = await fetch('/api/notifications/unread/count', {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) throw new Error('Failed to get unread count');

    const data = await response.json();
    return data.unreadCount;
  } catch (error) {
    console.error('Error getting unread count:', error);
    return 0;
  }
}

/**
 * Show toast notification
 */
function showToastNotification(message, type = 'info') {
  const toast = document.createElement('div');
  toast.style.cssText = `
    position: fixed;
    bottom: 2rem;
    right: 2rem;
    background: ${type === 'success' ? 'var(--success)' : type === 'error' ? 'var(--danger)' : 'var(--primary)'};
    color: white;
    padding: 1rem 2rem;
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    z-index: 3000;
    animation: slideInLeft 0.3s ease-out;
  `;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideInRight 0.3s ease-out';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/**
 * Initialize notifications on page load
 */
document.addEventListener('DOMContentLoaded', () => {
  // Only load if we're on the notifications page
  if (document.getElementById('notificationsList')) {
    loadNotifications();
  }

  // Optionally refresh notifications periodically
  setInterval(() => {
    if (document.getElementById('notificationsList')) {
      loadNotifications();
    }
  }, 30000); // Every 30 seconds
});

// Make functions globally available
window.loadNotifications = loadNotifications;
window.filterNotifications = filterNotifications;
window.markNotificationAsRead = markNotificationAsRead;
window.markAllAsRead = markAllAsRead;
window.deleteNotification = deleteNotification;
window.navigateToAction = navigateToAction;
window.getUnreadCount = getUnreadCount;
window.showToastNotification = showToastNotification;

