(function () {
  "use strict";
  // Chart.js is optional; fallback cards render when the CDN is unavailable offline.
  function grouped(collection, field) {
    return HelpunityData.get(collection).reduce((acc, item) => {
      const key = item[field] || "Unknown";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
  }
  function monthlyDonations() {
    const result = {};
    HelpunityData.get("donations").forEach((d) => {
      const key = new Date(d.createdAt).toLocaleString(undefined, { month: "short" });
      result[key] = (result[key] || 0) + Number(d.quantity || 0);
    });
    return result;
  }
  function chart(id, type, labels, data, label, fill) {
    const canvas = document.getElementById(id);
    if (!canvas || !window.Chart) return false;
    new Chart(canvas, {
      type,
      data: { labels, datasets: [{ label, data, fill: !!fill, tension: .35, backgroundColor: ["#1d8f75", "#ffb45c", "#d84848", "#2eb89a", "#6f8fdf", "#8bcf75"], borderColor: "#1d8f75" }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }
    });
    return true;
  }
  function fallback() {
    const target = document.querySelector("#analyticsFallback");
    if (!target) return;
    const impact = HelpunityDashboard.impact();
    target.innerHTML = `<div class="grid grid-3">${Object.entries(impact).map(([k,v])=>`<div class="metric"><strong>${v}</strong><span>${HelpunityUtils.title(k)}</span></div>`).join("")}</div>`;
  }
  function render() {
    HelpunityDashboard.renderMetrics("#analyticsMetrics");
    const categories = grouped("donations", "category");
    const priorities = HelpunityPriority.rankedRegions().reduce((acc, r) => { acc[r.priorityLevel] = (acc[r.priorityLevel] || 0) + 1; return acc; }, {});
    const volunteers = HelpunityData.get("volunteers");
    const emergencies = grouped("emergencies", "type");
    const months = monthlyDonations();
    const ok = [
      chart("barChart", "bar", Object.keys(categories), Object.values(categories), "Donations"),
      chart("pieChart", "pie", Object.keys(priorities), Object.values(priorities), "Priority"),
      chart("doughnutChart", "doughnut", volunteers.map(v=>v.name), volunteers.map(v=>v.tasksCompleted || 0), "Volunteer activity"),
      chart("lineChart", "line", Object.keys(emergencies), Object.values(emergencies), "Emergency frequency"),
      chart("areaChart", "line", Object.keys(months), Object.values(months), "Monthly impact", true)
    ].every(Boolean);
    if (!ok) fallback();
  }
  document.addEventListener("DOMContentLoaded", render);
})();
