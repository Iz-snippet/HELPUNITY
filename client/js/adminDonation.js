/**
 * Admin Donation Management Module
 * Handles donation approval, volunteer/NGO assignment, status updates
 */

let allDonations = [];

/**
 * Load all donations with filters
 */
async function loadDonations() {
  try {
    const session = JSON.parse(localStorage.getItem('helpunity_session'));
    const token = session ? session.token : null;
    if (!token) {
      alert('Please login as admin');
      return;
    }

    const approvalStatus = document.getElementById('approvalStatusFilter')?.value || '';
    const deliveryStatus = document.getElementById('deliveryStatusFilter')?.value || '';
    const region = document.getElementById('regionFilter')?.value || '';

    let url = '/api/admin/donations?';
    if (approvalStatus) url += `approvalStatus=${approvalStatus}&`;
    if (deliveryStatus) url += `deliveryStatus=${deliveryStatus}&`;
    if (region) url += `region=${region}`;

    const response = await fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) throw new Error('Failed to load donations');

    const donations = await response.json();
    allDonations = donations;

    displayDonations(donations);
    loadDonationStats();
  } catch (error) {
    console.error('Error loading donations:', error);
    alert('Failed to load donations');
  }
}

/**
 * Load and display donation statistics
 */
async function loadDonationStats() {
  try {
    const session = JSON.parse(localStorage.getItem('helpunity_session'));
    const token = session ? session.token : null;
    const response = await fetch('/api/admin/donations/stats/summary', {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) throw new Error('Failed to load stats');

    const stats = await response.json();

    document.getElementById('totalDonations').textContent = stats.totalDonations;
    document.getElementById('pendingApprovals').textContent = stats.approvalStats.pending;
    document.getElementById('approvedDonations').textContent = stats.approvalStats.approved;
    document.getElementById('rejectedDonations').textContent = stats.approvalStats.rejected;
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

/**
 * Display donations in table
 */
function displayDonations(donations) {
  const tbody = document.getElementById('donationsTableBody');

  if (!donations || donations.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 2rem;">No donations found</td></tr>';
    return;
  }

  tbody.innerHTML = donations.map(donation => `
    <tr>
      <td>
        <strong>${donation.itemName}</strong><br>
        <small class="muted">${donation.category}</small>
      </td>
      <td>
        <strong>${donation.userId?.name || 'Unknown'}</strong><br>
        <small>${donation.userId?.email || ''}</small>
      </td>
      <td>${donation.region}</td>
      <td>
        <span class="status-badge status-${donation.approvalStatus.toLowerCase().replace(/\s+/g, '-')}">
          ${donation.approvalStatus}
        </span>
      </td>
      <td>
        <span class="status-badge status-${donation.deliveryStatus.toLowerCase().replace(/\s+/g, '-')}">
          ${donation.deliveryStatus}
        </span>
      </td>
      <td>
        <div class="action-buttons">
          <button class="action-btn" onclick="openApprovalModal('${donation._id}')">Review</button>
          <button class="action-btn action-btn-secondary" onclick="openAssignmentModal('${donation._id}')">Assign</button>
        </div>
      </td>
    </tr>
  `).join('');
}

/**
 * Open approval review modal
 */
async function openApprovalModal(donationId) {
  try {
    const session = JSON.parse(localStorage.getItem('helpunity_session'));
    const token = session ? session.token : null;
    const response = await fetch(`/api/admin/donations/${donationId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) throw new Error('Failed to load donation');

    const donation = await response.json();
    const modal = document.getElementById('approvalModal');
    const content = document.getElementById('approvalContent');

    const urgencyColor = {
      'Low': '#4ade80',
      'Medium': '#fbbf24',
      'High': '#f87171'
    };

    content.innerHTML = `
      <div class="form-group">
        <label>Item: <strong>${donation.itemName}</strong></label>
      </div>
      <div class="form-group">
        <label>Description</label>
        <p class="muted">${donation.description}</p>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem;">
        <div>
          <label class="muted">Quantity</label>
          <p><strong>${donation.quantity}</strong></p>
        </div>
        <div>
          <label class="muted">Urgency</label>
          <span class="status-badge" style="background: ${urgencyColor[donation.urgency]}; color: white;">
            ${donation.urgency}
          </span>
        </div>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem;">
        <div>
          <label class="muted">Region</label>
          <p><strong>${donation.region}</strong></p>
        </div>
        <div>
          <label class="muted">Pickup Address</label>
          <p><strong>${donation.pickupAddress}</strong></p>
        </div>
      </div>
      <div class="form-group">
        <label>Donor Contact</label>
        <p><strong>${donation.contact}</strong></p>
      </div>
      <div class="form-group">
        <label>Approval Notes (optional)</label>
        <textarea id="approvalNotes" placeholder="Add notes about this donation"></textarea>
      </div>
      <div class="btn-group">
        <button class="btn" onclick="approveDonation('${donation._id}')">✓ Approve</button>
        <button class="btn btn-danger" onclick="openRejectModal('${donation._id}')">✗ Reject</button>
        <button class="btn btn-ghost" onclick="closeApprovalModal()">Cancel</button>
      </div>
    `;

    modal.classList.add('active');
  } catch (error) {
    console.error('Error loading donation:', error);
    alert('Failed to load donation details');
  }
}

/**
 * Approve a donation
 */
async function approveDonation(donationId) {
  try {
    const session = JSON.parse(localStorage.getItem('helpunity_session'));
    const token = session ? session.token : null;
    const notes = document.getElementById('approvalNotes')?.value || '';

    const response = await fetch(`/api/admin/donations/${donationId}/approve`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ notes })
    });

    if (!response.ok) throw new Error('Failed to approve donation');

    closeApprovalModal();
    showNotification('Donation approved successfully');
    loadDonations();
  } catch (error) {
    console.error('Error approving donation:', error);
    alert('Failed to approve donation');
  }
}

/**
 * Open reject confirmation modal
 */
function openRejectModal(donationId) {
  const reason = prompt('Please provide a reason for rejection:');
  if (reason) {
    rejectDonation(donationId, reason);
  }
}

/**
 * Reject a donation
 */
async function rejectDonation(donationId, reason) {
  try {
    const session = JSON.parse(localStorage.getItem('helpunity_session'));
    const token = session ? session.token : null;

    const response = await fetch(`/api/admin/donations/${donationId}/reject`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ reason })
    });

    if (!response.ok) throw new Error('Failed to reject donation');

    closeApprovalModal();
    showNotification('Donation rejected');
    loadDonations();
  } catch (error) {
    console.error('Error rejecting donation:', error);
    alert('Failed to reject donation');
  }
}

/**
 * Open assignment modal for volunteer/NGO assignment
 */
async function openAssignmentModal(donationId) {
  try {
    const session = JSON.parse(localStorage.getItem('helpunity_session'));
    const token = session ? session.token : null;
    const response = await fetch(`/api/admin/donations/${donationId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) throw new Error('Failed to load donation');

    const donation = await response.json();
    const modal = document.getElementById('assignmentModal');
    const content = document.getElementById('assignmentContent');

    // Load available volunteers and NGOs
    const volunteersResponse = await fetch(
      `/api/admin/volunteers/available?region=${donation.region}`,
      { headers: { 'Authorization': `Bearer ${token}` } }
    );

    const ngosResponse = await fetch(
      `/api/admin/ngos/for-assignment?region=${donation.region}`,
      { headers: { 'Authorization': `Bearer ${token}` } }
    );

    const volunteers = await volunteersResponse.json();
    const ngos = await ngosResponse.json();

    content.innerHTML = `
      <div class="form-group">
        <label><strong>${donation.itemName}</strong> - ${donation.region}</label>
      </div>

      <div class="form-group">
        <label>Status Update</label>
        <select id="statusSelect">
          <option value="">Select Status</option>
          <option value="Pending Approval">Pending Approval</option>
          <option value="Volunteer Assigned">Volunteer Assigned</option>
          <option value="Pickup In Progress">Pickup In Progress</option>
          <option value="Delivered">Delivered</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      <div class="form-group">
        <label>Assign Volunteer</label>
        <select id="volunteerSelect">
          <option value="">Select Volunteer</option>
          ${volunteers.map(v => `
            <option value="${v._id}">
              ${v.name} (${v.region}) - ⭐ ${v.points} pts
            </option>
          `).join('')}
        </select>
      </div>

      <div class="form-group">
        <label>Assign NGO</label>
        <select id="ngoSelect">
          <option value="">Select NGO</option>
          ${ngos.map(n => `
            <option value="${n._id}">
              ${n.name} (${n.region})
            </option>
          `).join('')}
        </select>
      </div>

      <div class="btn-group">
        <button class="btn" onclick="submitAssignments('${donation._id}')">Save Assignments</button>
        <button class="btn btn-ghost" onclick="closeAssignmentModal()">Cancel</button>
      </div>
    `;

    modal.classList.add('active');
  } catch (error) {
    console.error('Error loading assignment data:', error);
    alert('Failed to load assignment data');
  }
}

/**
 * Submit volunteer and NGO assignments
 */
async function submitAssignments(donationId) {
  try {
    const session = JSON.parse(localStorage.getItem('helpunity_session'));
    const token = session ? session.token : null;
    const volunteerId = document.getElementById('volunteerSelect')?.value;
    const ngoId = document.getElementById('ngoSelect')?.value;
    const status = document.getElementById('statusSelect')?.value;

    // Update status if selected
    if (status) {
      await fetch(`/api/admin/donations/${donationId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status })
      });
    }

    // Assign volunteer if selected
    if (volunteerId) {
      await fetch(`/api/admin/donations/${donationId}/assign-volunteer`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ volunteerId })
      });
    }

    // Assign NGO if selected
    if (ngoId) {
      await fetch(`/api/admin/donations/${donationId}/assign-ngo`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ngoId })
      });
    }

    closeAssignmentModal();
    showNotification('Assignments updated successfully');
    loadDonations();
  } catch (error) {
    console.error('Error updating assignments:', error);
    alert('Failed to update assignments');
  }
}

/**
 * Close modals
 */
function closeApprovalModal() {
  document.getElementById('approvalModal').classList.remove('active');
}

function closeAssignmentModal() {
  document.getElementById('assignmentModal').classList.remove('active');
}

/**
 * Show notification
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
 * Initialize admin donation page
 */
document.addEventListener('DOMContentLoaded', () => {
  loadDonations();
});

// Make functions globally available
window.loadDonations = loadDonations;
window.openApprovalModal = openApprovalModal;
window.closeApprovalModal = closeApprovalModal;
window.approveDonation = approveDonation;
window.rejectDonation = rejectDonation;
window.openAssignmentModal = openAssignmentModal;
window.closeAssignmentModal = closeAssignmentModal;
window.submitAssignments = submitAssignments;
window.openRejectModal = openRejectModal;
