/**
 * Event Management Module
 * Handles event CRUD, registration, and display
 */

let currentEventTab = 'upcoming';
let allEvents = [];
let myEvents = [];
let savedEvents = [];

/**
 * Load all events from API
 */
async function loadEvents() {
  try {
    const search = document.getElementById('eventSearch')?.value || '';
    const category = document.getElementById('categoryFilter')?.value || '';
    const status = document.getElementById('statusFilter')?.value || '';

    let url = '/api/events?';
    if (category) url += `category=${category}&`;
    if (status) url += `status=${status}&`;
    if (search) url += `q=${search}`;

    const response = await fetch(url);
    const events = await response.json();

    allEvents = events;
    displayEvents(events);
  } catch (error) {
    console.error('Error loading events:', error);
    showEmptyState();
  }
}

/**
 * Switch between event tabs
 */
function switchEventTab(tab) {
  currentEventTab = tab;

  // Update active tab button
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  event.target.classList.add('active');

  // Load appropriate events
  if (tab === 'upcoming') {
    displayEvents(allEvents);
  } else if (tab === 'my-events') {
    loadMyEvents();
  } else if (tab === 'saved') {
    loadSavedEvents();
  }
}

/**
 * Load user's registered events
 */
async function loadMyEvents() {
  try {
    const token = JSON.parse(localStorage.getItem('helpunity_session')) && JSON.parse(localStorage.getItem('helpunity_session')).token;
    if (!token) {
      alert('Please login to view your events');
      return;
    }

    const response = await fetch('/api/events', {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) throw new Error('Failed to load events');

    const events = await response.json();
    const currentUser = HelpunityUtils.currentUser();

    // Filter events where current user is registered
    myEvents = events.filter(e => e.registeredUsers?.includes(currentUser?.id));
    displayEvents(myEvents);
  } catch (error) {
    console.error('Error loading my events:', error);
    showEmptyState();
  }
}

/**
 * Load saved/bookmarked events
 */
async function loadSavedEvents() {
  try {
    const token = JSON.parse(localStorage.getItem('helpunity_session')) && JSON.parse(localStorage.getItem('helpunity_session')).token;
    if (!token) {
      alert('Please login to view saved events');
      return;
    }

    const response = await fetch('/api/events/saved/my-events', {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) throw new Error('Failed to load saved events');

    savedEvents = await response.json();
    displayEvents(savedEvents);
  } catch (error) {
    console.error('Error loading saved events:', error);
    showEmptyState();
  }
}

/**
 * Display events in grid
 */
function displayEvents(events) {
  const container = document.getElementById('eventsContainer');
  const emptyState = document.getElementById('emptyState');

  if (!events || events.length === 0) {
    showEmptyState();
    return;
  }

  container.innerHTML = '';
  emptyState.style.display = 'none';

  events.forEach(event => {
    const card = createEventCard(event);
    container.appendChild(card);
  });
}

/**
 * Create event card element
 */
function createEventCard(event) {
  const card = document.createElement('div');
  card.className = 'event-card';

  const eventDate = new Date(event.eventDate);
  const registrationPercent = event.volunteersNeeded > 0
    ? Math.min(100, (event.registeredVolunteers / event.volunteersNeeded) * 100)
    : 0;

  const currentUser = HelpunityUtils.currentUser();
  const isRegistered = event.registeredUsers?.includes(currentUser?.id);
  const isSaved = event.savedByUsers?.includes(currentUser?.id);

  card.innerHTML = `
    <div class="event-image">
      📅
    </div>
    <div class="event-content">
      <span class="event-category">${event.category}</span>
      <h3>${event.title}</h3>
      <p class="muted">${event.description.substring(0, 100)}...</p>

      <div class="event-meta">
        <div class="event-meta-item">
          <span class="event-meta-label">📍 Location</span>
          <span class="event-meta-value">${event.location}</span>
        </div>
        <div class="event-meta-item">
          <span class="event-meta-label">📅 Date & Time</span>
          <span class="event-meta-value">${eventDate.toLocaleDateString()} ${event.eventTime}</span>
        </div>
        <div class="event-meta-item">
          <span class="event-meta-label">👤 Organizer</span>
          <span class="event-meta-value">${event.organizerName}</span>
        </div>
        <div class="event-meta-item">
          <span class="event-meta-label">📞 Contact</span>
          <span class="event-meta-value">${event.contactInfo}</span>
        </div>
      </div>

      ${event.volunteersNeeded > 0 ? `
        <div class="event-progress">
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${registrationPercent}%"></div>
          </div>
          <div class="progress-text">
            ${event.registeredVolunteers} / ${event.volunteersNeeded} volunteers registered
          </div>
        </div>
      ` : ''}

      <div class="event-footer">
        <button class="btn ${isRegistered ? 'btn-secondary' : ''}" 
                onclick="toggleEventRegistration('${event._id}', ${isRegistered})">
          ${isRegistered ? '✓ Registered' : 'Register'}
        </button>
        <button class="btn ${isSaved ? 'btn-secondary' : 'btn-outline'}" 
                onclick="toggleSaveEvent('${event._id}', ${isSaved})">
          ${isSaved ? '★ Saved' : '☆ Save'}
        </button>
      </div>
    </div>
  `;

  return card;
}

/**
 * Register/unregister for event
 */
async function toggleEventRegistration(eventId, isRegistered) {
  try {
    const token = JSON.parse(localStorage.getItem('helpunity_session')) && JSON.parse(localStorage.getItem('helpunity_session')).token;
    if (!token) {
      alert('Please login to register for events');
      return;
    }

    const endpoint = isRegistered ? 'unregister' : 'register';
    const response = await fetch(`/api/events/${eventId}/${endpoint}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) throw new Error('Registration failed');

    // Reload events
    if (currentEventTab === 'my-events') {
      await loadMyEvents();
    } else {
      await loadEvents();
    }

    showNotification(isRegistered ? 'Unregistered from event' : 'Registered for event');
  } catch (error) {
    console.error('Error registering for event:', error);
    alert('Failed to register for event');
  }
}

/**
 * Save/unsave event
 */
async function toggleSaveEvent(eventId, isSaved) {
  try {
    const token = JSON.parse(localStorage.getItem('helpunity_session')) && JSON.parse(localStorage.getItem('helpunity_session')).token;
    if (!token) {
      alert('Please login to save events');
      return;
    }

    const endpoint = isSaved ? 'unsave' : 'save';
    const response = await fetch(`/api/events/${eventId}/${endpoint}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) throw new Error('Save action failed');

    // Reload events
    if (currentEventTab === 'saved') {
      await loadSavedEvents();
    } else {
      await loadEvents();
    }

    showNotification(isSaved ? 'Event removed from saved' : 'Event saved');
  } catch (error) {
    console.error('Error saving event:', error);
    alert('Failed to save event');
  }
}

/**
 * Show empty state message
 */
function showEmptyState() {
  const container = document.getElementById('eventsContainer');
  const emptyState = document.getElementById('emptyState');
  container.innerHTML = '';
  emptyState.style.display = 'block';
}

/**
 * Show notification toast
 */
function showNotification(message) {
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    bottom: 2rem;
    right: 2rem;
    background: var(--success);
    color: white;
    padding: 1rem 2rem;
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    z-index: 2000;
    animation: slideInLeft 0.3s ease-out;
  `;
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.style.animation = 'slideInRight 0.3s ease-out';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}


/**
 * Initialize event page
 */
document.addEventListener('DOMContentLoaded', () => {
  loadEvents();

  // Add event listeners to filters
  const searchInput = document.getElementById('eventSearch');
  const categoryFilter = document.getElementById('categoryFilter');
  const statusFilter = document.getElementById('statusFilter');

  if (searchInput) {
    searchInput.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') loadEvents();
    });
  }

  if (categoryFilter) {
    categoryFilter.addEventListener('change', loadEvents);
  }

  if (statusFilter) {
    statusFilter.addEventListener('change', loadEvents);
  }
});

// Make functions globally available
window.loadEvents = loadEvents;
window.switchEventTab = switchEventTab;
window.toggleEventRegistration = toggleEventRegistration;
window.toggleSaveEvent = toggleSaveEvent;
