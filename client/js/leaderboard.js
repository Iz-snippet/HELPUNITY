(function () {
  "use strict";
  // Social contribution rankings are derived from volunteer points and donor beneficiary estimates.
  function render() {
    const target = document.querySelector("#leaderboardTable");
    if (!target) return;
    const volunteers = HelpunityData.get("volunteers").sort((a, b) => Number(b.points || 0) - Number(a.points || 0));
    const donors = HelpunityData.get("users").filter((u) => u.role === "Donor").map((user) => {
      const total = HelpunityData.get("donations").filter((d) => d.userId === user.id).reduce((sum, d) => sum + HelpunityUtils.peopleHelped(d.quantity), 0);
      return Object.assign({}, user, { total });
    }).sort((a, b) => b.total - a.total);
    target.innerHTML = `<div class="grid grid-2"><div class="table-panel"><table><thead><tr><th>Volunteer</th><th>Points</th><th>Badges</th></tr></thead><tbody>${volunteers.map((v) => `<tr><td>${v.name}</td><td>${v.points || 0}</td><td>${(v.badges || []).join(", ") || "New helper"}</td></tr>`).join("")}</tbody></table></div><div class="table-panel"><table><thead><tr><th>Donor</th><th>People helped</th><th>Region</th></tr></thead><tbody>${donors.map((d) => `<tr><td>${d.name}</td><td>${d.total}</td><td>${d.region}</td></tr>`).join("")}</tbody></table></div></div>`;
  }
  document.addEventListener("DOMContentLoaded", render);
})();
