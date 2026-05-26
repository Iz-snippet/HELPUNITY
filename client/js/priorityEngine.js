(function () {
  "use strict";
  // Hunger intelligence formula requested for ranking regions by humanitarian priority.
  function score(region) {
    return Math.round((0.5 * Number(region.hungerPercentage || 0)) + (0.3 * Number(region.povertyRate || 0)) + (0.2 * Number(region.emergencyCases || 0)));
  }
  function level(value) {
    if (value >= 70) return "High";
    if (value >= 40) return "Medium";
    return "Low";
  }
  function rankedRegions() {
    return HelpunityData.get("regions")
      .map((region) => Object.assign({}, region, { priorityScore: score(region), priorityLevel: level(score(region)) }))
      .sort((a, b) => b.priorityScore - a.priorityScore);
  }
  function renderTable(selector) {
    const target = document.querySelector(selector);
    if (!target) return;
    const rows = rankedRegions();
    target.innerHTML = `<table><thead><tr><th>Rank</th><th>Region</th><th>Hunger</th><th>Poverty</th><th>Emergencies</th><th>Score</th><th>Level</th></tr></thead><tbody>` +
      rows.map((r, i) => `<tr><td>${i + 1}</td><td>${r.name}</td><td>${r.hungerPercentage}%</td><td>${r.povertyRate}%</td><td>${r.emergencyCases}</td><td>${r.priorityScore}</td><td>${HelpunityUtils.priorityPill(r.priorityLevel)}</td></tr>`).join("") +
      `</tbody></table>`;
  }
  window.HelpunityPriority = { score, level, rankedRegions, renderTable };
})();
