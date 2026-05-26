(function () {
  "use strict";
  // Emergency and community request workflows share rapid matching and status tracking.
  function create(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    if (!data.type || !data.region || !data.description || !data.contact) return HelpunityNotify.toast("Complete the SOS form.", "danger");
    const record = HelpunityData.add("emergencies", Object.assign(data, { urgency: "High", status: "Escalated" }));
    HelpunityMatching.autoAssign("emergencies", record.id, true);
    HelpunityNotify.create("Emergency escalated", `${data.type} SOS created for ${data.region}.`);
    form.reset();
    render();
  }
  function status(id, value) {
    HelpunityData.update("emergencies", id, { status: value });
    render();
  }
  function render() {
    const target = document.querySelector("#emergencyTable");
    if (!target) return;
    const records = HelpunityUtils.filterRecords(HelpunityData.get("emergencies"), {
      q: document.querySelector("#searchInput") && document.querySelector("#searchInput").value,
      region: document.querySelector("#regionFilter") && document.querySelector("#regionFilter").value,
      status: document.querySelector("#statusFilter") && document.querySelector("#statusFilter").value
    });
    target.innerHTML = `<table><thead><tr><th>SOS</th><th>Region</th><th>Assignments</th><th>Status</th><th>Escalation</th></tr></thead><tbody>` +
      records.map((e) => {
        const ngo = HelpunityUtils.findById("ngos", e.ngoId);
        const vol = HelpunityUtils.findById("volunteers", e.volunteerId);
        return `<tr><td><strong>${e.type}</strong><div class="muted">${e.description}</div></td><td>${e.region}</td><td>${ngo ? ngo.name : "Rapid NGO pending"}<div class="muted">${vol ? vol.name : "Volunteer pending"}</div></td><td>${HelpunityUtils.statusPill(e.status)}</td><td class="toolbar"><button class="tiny-btn" onclick="HelpunityEmergency.status('${e.id}','Responding')">Respond</button><button class="tiny-btn" onclick="HelpunityEmergency.status('${e.id}','Resolved')">Resolve</button></td></tr>`;
      }).join("") + `</tbody></table>`;
  }
  function init() {
    const form = document.querySelector("#emergencyForm");
    if (form) form.addEventListener("submit", (event) => { event.preventDefault(); create(form); });
    ["#searchInput", "#regionFilter", "#statusFilter"].forEach((selector) => { const el = document.querySelector(selector); if (el) el.addEventListener("input", render); });
    render();
  }
  document.addEventListener("DOMContentLoaded", init);
  window.HelpunityEmergency = { create, status, render };

  function createRequest(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    if (!data.requesterName || !data.category || !data.region || !data.description || !data.urgency) return HelpunityNotify.toast("Complete the request form.", "danger");
    const record = HelpunityData.add("requests", Object.assign(data, { status: "Pending" }));
    HelpunityMatching.autoAssign("requests", record.id, data.urgency === "High");
    HelpunityNotify.create("Community request created", `${data.category} request routed for ${data.region}.`);
    form.reset();
    renderRequests();
  }

  function requestStatus(id, value) {
    HelpunityData.update("requests", id, { status: value });
    renderRequests();
  }

  function renderRequests() {
    const target = document.querySelector("#requestTable");
    if (!target) return;
    const records = HelpunityUtils.filterRecords(HelpunityData.get("requests"), {
      q: document.querySelector("#searchInput") && document.querySelector("#searchInput").value,
      region: document.querySelector("#regionFilter") && document.querySelector("#regionFilter").value,
      category: document.querySelector("#categoryFilter") && document.querySelector("#categoryFilter").value,
      status: document.querySelector("#statusFilter") && document.querySelector("#statusFilter").value,
      urgency: document.querySelector("#urgencyFilter") && document.querySelector("#urgencyFilter").value
    });
    target.innerHTML = `<table><thead><tr><th>Request</th><th>Region</th><th>Priority</th><th>Assignments</th><th>Status</th><th>Actions</th></tr></thead><tbody>` +
      records.map((r) => {
        const ngo = HelpunityUtils.findById("ngos", r.ngoId);
        const vol = HelpunityUtils.findById("volunteers", r.volunteerId);
        return `<tr><td><strong>${r.category}</strong><div class="muted">${r.description}</div></td><td>${r.region}</td><td>${HelpunityUtils.priorityPill(r.urgency)}</td><td>${ngo ? ngo.name : "NGO pending"}<div class="muted">${vol ? vol.name : "Volunteer pending"}</div></td><td>${HelpunityUtils.statusPill(r.status)}</td><td class="toolbar"><button class="tiny-btn" onclick="HelpunityRequests.status('${r.id}','Accepted')">Accept</button><button class="tiny-btn" onclick="HelpunityRequests.status('${r.id}','Pickup Assigned')">Assign</button><button class="tiny-btn" onclick="HelpunityRequests.status('${r.id}','Completed')">Complete</button></td></tr>`;
      }).join("") + `</tbody></table>`;
  }

  function initRequests() {
    const form = document.querySelector("#requestForm");
    if (form) form.addEventListener("submit", (event) => { event.preventDefault(); createRequest(form); });
    ["#searchInput", "#regionFilter", "#categoryFilter", "#statusFilter", "#urgencyFilter"].forEach((selector) => { const el = document.querySelector(selector); if (el) el.addEventListener("input", renderRequests); });
    renderRequests();
  }
  document.addEventListener("DOMContentLoaded", initRequests);
  window.HelpunityRequests = { create: createRequest, status: requestStatus, render: renderRequests };
})();
