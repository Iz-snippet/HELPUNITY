(function () {
  "use strict";
  // Admin moderation covers users, NGO verification, emergency cleanup, logs, and region metrics.
  function toggleBan(id) {
    const user = HelpunityUtils.findById("users", id);
    HelpunityData.update("users", id, { status: user.status === "Banned" ? "Active" : "Banned" });
    render();
  }
  function verifyNgo(id) {
    HelpunityData.update("ngos", id, { verified: true });
    render();
  }
  function updateRegion(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    const regions = HelpunityData.get("regions");
    const next = regions.map((r) => r.id === data.id ? Object.assign({}, r, { hungerPercentage: Number(data.hungerPercentage), povertyRate: Number(data.povertyRate), emergencyCases: Number(data.emergencyCases) }) : r);
    HelpunityData.set("regions", next);
    HelpunityNotify.toast("Region metrics updated.", "ok");
    render();
  }
  function removeContent(collection, id) {
    HelpunityData.remove(collection, id);
    render();
  }
  function render() {
    const target = document.querySelector("#adminPanel");
    if (!target) return;
    const users = HelpunityData.get("users");
    const ngos = HelpunityData.get("ngos");
    const emergencies = HelpunityData.get("emergencies");
    const logs = HelpunityData.get("logs").slice(0, 10);
    target.innerHTML = `
      <div class="grid grid-4">
        <div class="metric"><strong>${users.length}</strong><span>Users</span></div>
        <div class="metric"><strong>${ngos.filter(n=>n.verified).length}</strong><span>Verified NGOs</span></div>
        <div class="metric"><strong>${emergencies.length}</strong><span>Emergencies</span></div>
        <div class="metric"><strong>${HelpunityData.get("donations").length}</strong><span>Donations</span></div>
      </div>
      <div class="section grid grid-2">
        <div class="table-panel"><table><thead><tr><th>User</th><th>Role</th><th>Status</th><th>Moderate</th></tr></thead><tbody>${users.map((u)=>`<tr><td>${u.name}<div class="muted">${u.email}</div></td><td>${u.role}</td><td>${HelpunityUtils.statusPill(u.status)}</td><td><button class="tiny-btn" onclick="HelpunityAdmin.toggleBan('${u.id}')">${u.status === "Banned" ? "Unban" : "Ban"}</button></td></tr>`).join("")}</tbody></table></div>
        <div class="table-panel"><table><thead><tr><th>NGO</th><th>Specialization</th><th>Status</th><th>Action</th></tr></thead><tbody>${ngos.map((n)=>`<tr><td>${n.name}<div class="muted">${n.region}</div></td><td>${n.specialization}</td><td>${HelpunityUtils.statusPill(n.verified ? "Verified" : "Pending")}</td><td><button class="tiny-btn" onclick="HelpunityAdmin.verifyNgo('${n.id}')">Verify</button></td></tr>`).join("")}</tbody></table></div>
      </div>
      <div class="section table-panel"><table><thead><tr><th>Emergency</th><th>Region</th><th>Status</th><th>Remove</th></tr></thead><tbody>${emergencies.map((e)=>`<tr><td>${e.type}</td><td>${e.region}</td><td>${HelpunityUtils.statusPill(e.status)}</td><td><button class="tiny-btn" onclick="HelpunityAdmin.removeContent('emergencies','${e.id}')">Remove</button></td></tr>`).join("")}</tbody></table></div>
      <div class="section table-panel" id="priorityTable"></div>
      <div class="section card"><h2>System logs</h2><div class="activity-list">${logs.map((l)=>`<div class="activity-item">${l.message}<div class="muted">${HelpunityUtils.fmtDate(l.createdAt)}</div></div>`).join("")}</div></div>`;
    HelpunityPriority.renderTable("#priorityTable");
  }
  function init() {
    const user = HelpunityUtils.requireAuth(["Admin"]);
    if (!user) return;
    const form = document.querySelector("#regionForm");
    if (form) form.addEventListener("submit", (event) => { event.preventDefault(); updateRegion(form); });
    render();
  }
  document.addEventListener("DOMContentLoaded", init);
  window.HelpunityAdmin = { render, toggleBan, verifyNgo, removeContent };
})();
