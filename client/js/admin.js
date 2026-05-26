(function () {
  "use strict";

  async function getHeaders() {
    const session = JSON.parse(localStorage.getItem('helpunity_session'));
    const token = session ? session.token : null;
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }

  async function toggleBan(id) {
    try {
      const users = await (await fetch('/api/admin/users', { headers: await getHeaders() })).json();
      const user = users.find(u => (u._id || u.id) === id);
      const newStatus = user.status === "Banned" ? "Active" : "Banned";

      const response = await fetch(`/api/admin/users/${id}/status`, {
        method: 'PUT',
        headers: await getHeaders(),
        body: JSON.stringify({ status: newStatus })
      });

      if (response.ok) {
        HelpunityNotify.toast(`User status updated to ${newStatus}.`, "ok");
        render();
      }
    } catch (err) {
      console.error("Failed to toggle ban:", err);
    }
  }

  async function verifyNgo(id) {
    try {
      const response = await fetch(`/api/ngos/${id}`, {
        method: 'PUT',
        headers: await getHeaders(),
        body: JSON.stringify({ verified: true })
      });

      if (response.ok) {
        HelpunityNotify.toast("NGO verified.", "ok");
        render();
      }
    } catch (err) {
      console.error("Failed to verify NGO:", err);
    }
  }

  async function removeContent(collection, id) {
    try {
      let endpoint = "";
      if (collection === 'emergencies') endpoint = `/api/emergencies/${id}`;
      else if (collection === 'donations') endpoint = `/api/donations/${id}`;

      if (!endpoint) return;

      const response = await fetch(endpoint, {
        method: 'DELETE',
        headers: await getHeaders()
      });

      if (response.ok) {
        HelpunityNotify.toast(`Removed from ${collection}.`, "ok");
        render();
      }
    } catch (err) {
      console.error("Failed to remove content:", err);
    }
  }

  async function render() {
    const target = document.querySelector("#adminPanel");
    if (!target) return;

    try {
      const headers = await getHeaders();
      const [metrics, users, ngos, emergencies, logs] = await Promise.all([
        fetch('/api/admin/metrics', { headers }).then(r => r.json()),
        fetch('/api/admin/users', { headers }).then(r => r.json()),
        fetch('/api/ngos', { headers }).then(r => r.json()),
        fetch('/api/emergencies', { headers }).then(r => r.json()),
        fetch('/api/admin/logs', { headers }).then(r => r.json())
      ]);

      target.innerHTML = `
        <div class="grid grid-4">
          <div class="metric"><strong>${metrics.users}</strong><span>Users</span></div>
          <div class="metric"><strong>${metrics.ngos}</strong><span>NGOs</span></div>
          <div class="metric"><strong>${metrics.emergencies}</strong><span>Emergencies</span></div>
          <div class="metric"><strong>${metrics.donations}</strong><span>Donations</span></div>
        </div>
        <div class="section grid grid-2">
          <div class="table-panel">
            <table>
              <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Moderate</th></tr></thead>
              <tbody>${users.map((u)=>`<tr><td>${u.name}<div class="muted">${u.email}</div></td><td>${u.role}</td><td>${HelpunityUtils.statusPill(u.status)}</td><td><button class="tiny-btn" onclick="HelpunityAdmin.toggleBan('${u._id || u.id}')">${u.status === "Banned" ? "Unban" : "Ban"}</button></td></tr>`).join("")}</tbody>
            </table>
          </div>
          <div class="table-panel">
            <table>
              <thead><tr><th>NGO</th><th>Specialization</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>${ngos.map((n)=>`<tr><td>${n.name}<div class="muted">${n.region}</div></td><td>${n.specialization}</td><td>${HelpunityUtils.statusPill(n.verified ? "Verified" : "Pending")}</td><td><button class="tiny-btn" onclick="HelpunityAdmin.verifyNgo('${n._id || n.id}')">Verify</button></td></tr>`).join("")}</tbody>
            </table>
          </div>
        </div>
        <div class="section table-panel">
          <table>
            <thead><tr><th>Emergency</th><th>Region</th><th>Status</th><th>Remove</th></tr></thead>
            <tbody>${emergencies.map((e)=>`<tr><td>${e.type}</td><td>${e.region}</td><td>${HelpunityUtils.statusPill(e.status)}</td><td><button class="tiny-btn" onclick="HelpunityAdmin.removeContent('emergencies','${e._id || e.id}')">Remove</button></td></tr>`).join("")}</tbody>
          </table>
        </div>
        <div class="section table-panel" id="priorityTable"></div>
        <div class="section card">
          <h2>System logs</h2>
          <div class="activity-list">${logs.slice(0, 10).map((l)=>`<div class="activity-item">${l.message}<div class="muted">${HelpunityUtils.fmtDate(l.createdAt)}</div></div>`).join("")}</div>
        </div>`;

      if (window.HelpunityPriority) {
        HelpunityPriority.renderTable("#priorityTable");
      }
    } catch (err) {
      console.error("Admin render failed:", err);
      target.innerHTML = `<div class="error-message">Failed to load admin data from API. Please check your connection.</div>`;
    }
  }

  function init() {
    const user = HelpunityUtils.requireAuth(["Admin"]);
    if (!user) return;
    render();
  }

  document.addEventListener("DOMContentLoaded", init);
  window.HelpunityAdmin = { render, toggleBan, verifyNgo, removeContent };
})();
