(function () {
  "use strict";
  // NGO workflow moves donations through acceptance, pickup assignment, transit, and delivery statuses.
  function ownedNgo() {
    const user = HelpunityUtils.requireAuth(["NGO", "Admin"]);
    if (!user) return null;
    return HelpunityData.get("ngos").find((ngo) => ngo.ownerUserId === user.id) || HelpunityData.get("ngos")[0] || null;
  }
  function updateDonation(id, status) {
    HelpunityData.update("donations", id, { status });
    if (status === "Pickup Assigned") HelpunityMatching.autoAssign("donations", id, false);
    HelpunityNotify.create("Donation workflow updated", `Donation marked ${status}.`);
    render();
  }
  function render() {
    const target = document.querySelector("#ngoDashboard");
    if (!target) return;
    const ngo = ownedNgo();
    const donations = HelpunityData.get("donations").filter((d) => !ngo || d.ngoId === ngo.id || d.status === "Pending");
    const delivered = donations.filter((d) => ["Delivered", "Completed"].includes(d.status));
    target.innerHTML = `
      <div class="grid grid-4">
        <div class="metric"><strong>${ngo ? ngo.name : "NGO"}</strong><span>${ngo && ngo.verified ? "Verified" : "Pending verification"}</span></div>
        <div class="metric"><strong>${donations.length}</strong><span>Nearby donations</span></div>
        <div class="metric"><strong>${delivered.length}</strong><span>Distributed</span></div>
        <div class="metric"><strong>${donations.reduce((s,d)=>s+HelpunityUtils.peopleHelped(d.quantity),0)}</strong><span>Potential beneficiaries</span></div>
      </div>
      <div class="table-panel section"><table><thead><tr><th>Donation</th><th>Region</th><th>Priority</th><th>Status</th><th>Workflow</th></tr></thead><tbody>
      ${donations.map((d) => `<tr><td><strong>${d.itemName}</strong><div class="muted">${d.category}</div></td><td>${d.region}</td><td>${HelpunityUtils.priorityPill(d.urgency)}</td><td>${HelpunityUtils.statusPill(d.status)}</td><td class="toolbar">
        <button class="tiny-btn" onclick="HelpunityNgo.updateDonation('${d.id}','Accepted')">Accept</button>
        <button class="tiny-btn" onclick="HelpunityNgo.updateDonation('${d.id}','Pickup Assigned')">Assign</button>
        <button class="tiny-btn" onclick="HelpunityNgo.updateDonation('${d.id}','In Transit')">Transit</button>
        <button class="tiny-btn" onclick="HelpunityNgo.updateDonation('${d.id}','Delivered')">Deliver</button>
        <button class="tiny-btn" onclick="HelpunityNgo.updateDonation('${d.id}','Rejected')">Reject</button>
      </td></tr>`).join("")}
      </tbody></table></div>`;
  }
  document.addEventListener("DOMContentLoaded", render);
  window.HelpunityNgo = { render, updateDonation };
})();
