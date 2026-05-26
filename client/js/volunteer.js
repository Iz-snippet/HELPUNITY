(function () {
  "use strict";
  // Volunteer workflow tracks availability, queued assignments, delivery completion, points, and badges.
  function profile() {
    const user = HelpunityUtils.requireAuth(["Volunteer", "Admin"]);
    if (!user) return null;
    let volunteer = HelpunityData.get("volunteers").find((v) => v.userId === user.id);
    if (!volunteer && user.role === "Volunteer") volunteer = HelpunityData.add("volunteers", { userId: user.id, name: user.name, region: user.region, available: true, points: 0, badges: [], tasksCompleted: 0 });
    return volunteer;
  }
  function toggleAvailability() {
    const vol = profile();
    if (!vol) return;
    HelpunityData.update("volunteers", vol.id, { available: !vol.available });
    render();
  }
  function completeTask(kind, id) {
    const vol = profile();
    if (!vol) return;
    const collection = kind === "emergency" ? "emergencies" : kind === "request" ? "requests" : "donations";
    HelpunityData.update(collection, id, { status: kind === "emergency" ? "Resolved" : "Delivered" });
    const nextPoints = Number(vol.points || 0) + (kind === "emergency" ? 50 : 25);
    const badges = new Set(vol.badges || []);
    if (nextPoints >= 100) badges.add("Community Builder");
    if (kind === "emergency") badges.add("Rapid Responder");
    HelpunityData.update("volunteers", vol.id, { points: nextPoints, tasksCompleted: Number(vol.tasksCompleted || 0) + 1, badges: Array.from(badges) });
    HelpunityNotify.create("Delivery completed", "Volunteer task marked complete.");
    render();
  }
  function render() {
    const target = document.querySelector("#volunteerDashboard");
    if (!target) return;
    const vol = profile();
    if (!vol) return;
    const donations = HelpunityData.get("donations").filter((d) => d.volunteerId === vol.id && !["Delivered", "Completed"].includes(d.status));
    const requests = HelpunityData.get("requests").filter((r) => r.volunteerId === vol.id && !["Delivered", "Completed"].includes(r.status));
    const emergencies = HelpunityData.get("emergencies").filter((e) => e.volunteerId === vol.id && !["Resolved", "Completed"].includes(e.status));
    target.innerHTML = `
      <div class="grid grid-4">
        <div class="metric"><strong>${vol.available ? "On" : "Off"}</strong><span>Availability</span></div>
        <div class="metric"><strong>${vol.points || 0}</strong><span>Points</span></div>
        <div class="metric"><strong>${vol.tasksCompleted || 0}</strong><span>Completed tasks</span></div>
        <div class="metric"><strong>${(vol.badges || []).length}</strong><span>Badges</span></div>
      </div>
      <div class="section"><button class="btn" onclick="HelpunityVolunteer.toggleAvailability()">Toggle availability</button></div>
      <div class="table-panel"><table><thead><tr><th>Task</th><th>Region</th><th>Status</th><th>Action</th></tr></thead><tbody>
        ${donations.map((d) => row("donation", d.id, d.itemName, d.region, d.status)).join("")}
        ${requests.map((r) => row("request", r.id, r.category, r.region, r.status)).join("")}
        ${emergencies.map((e) => row("emergency", e.id, e.type, e.region, e.status)).join("")}
      </tbody></table></div>
      <div class="section"><h2>Badges</h2><p>${(vol.badges || []).map((b) => `<span class="pill">${b}</span>`).join(" ") || "No badges yet."}</p></div>`;
  }
  function row(kind, id, name, region, status) {
    return `<tr><td>${name}</td><td>${region}</td><td>${HelpunityUtils.statusPill(status)}</td><td><button class="tiny-btn" onclick="HelpunityVolunteer.completeTask('${kind}','${id}')">Complete</button></td></tr>`;
  }
  document.addEventListener("DOMContentLoaded", render);
  window.HelpunityVolunteer = { render, toggleAvailability, completeTask };
})();
