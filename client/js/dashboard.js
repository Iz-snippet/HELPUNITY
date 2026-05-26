(function () {
  "use strict";
  // Impact cards aggregate LocalStorage collections into donor, landing, profile, and analytics summaries.
  function impact() {
    const donations = HelpunityData.get("donations");
    const food = donations.filter((d) => d.category === "Food").reduce((sum, d) => sum + HelpunityUtils.num(d.quantity), 0);
    return {
      totalDonations: donations.length,
      meals: Math.round((food * 0.10) / 0.5),
      activeVolunteers: HelpunityData.get("volunteers").filter((v) => v.available).length,
      emergenciesResolved: HelpunityData.get("emergencies").filter((e) => ["Resolved", "Completed"].includes(e.status)).length,
      ngos: HelpunityData.get("ngos").length,
      peopleHelped: donations.reduce((sum, d) => sum + HelpunityUtils.peopleHelped(d.quantity), 0)
    };
  }
  function renderMetrics(selector) {
    const target = document.querySelector(selector);
    if (!target) return;
    const i = impact();
    const items = [["Total donations", i.totalDonations], ["Meals distributed", i.meals], ["Active volunteers", i.activeVolunteers], ["Emergencies resolved", i.emergenciesResolved], ["NGOs participating", i.ngos], ["People helped", i.peopleHelped]];
    target.innerHTML = items.map(([label, value]) => `<div class="metric"><strong data-count="${value}">${value}</strong><span>${label}</span></div>`).join("");
    HelpunityUtils.animateCounters(target);
  }
  function renderLanding() {
    renderMetrics("#landingMetrics");
    HelpunityNotify.renderFeed("#recentActivity", 5);
    HelpunityPriority.renderTable("#priorityTable");
  }
  document.addEventListener("DOMContentLoaded", renderLanding);
  window.HelpunityDashboard = { impact, renderMetrics };
})();
