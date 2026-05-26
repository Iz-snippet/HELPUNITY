(function () {
  "use strict";

  const guides = [
    { category: "Getting Started", title: "What is Helpunity?", text: "Helpunity is a frontend-only humanitarian coordination simulation for donations, NGOs, volunteers, requests, emergencies, and analytics." },
    { category: "Getting Started", title: "Load Demo Data", text: "Use Load Demo Data to explore sample donors, NGOs, volunteers, donations, requests, emergencies, notifications, and analytics." },
    { category: "Donations", title: "How do I donate?", text: "Open Donate, enter item details, category, quantity, urgency, region, contact number, pickup address, and optional image. The app suggests an NGO and volunteer." },
    { category: "Donations", title: "What can I donate?", text: "Food, clothes, medicine, books, shelter materials, and emergency supplies are supported." },
    { category: "NGO", title: "How do NGOs accept requests?", text: "NGOs use their dashboard to review donations, accept or reject them, assign pickup, mark transit, and complete delivery." },
    { category: "Volunteer", title: "How do volunteers work?", text: "Volunteers toggle availability, receive tasks, complete deliveries, earn points, unlock badges, and appear in rankings." },
    { category: "Emergency", title: "What is emergency mode?", text: "Emergency mode creates SOS alerts for flood, fire, hunger, medical, disaster, and shelter crisis cases. They always rank highest." },
    { category: "Analytics", title: "How do analytics work?", text: "Charts summarize local data for donations, NGO contribution, volunteer activity, emergency frequency, priority distribution, and monthly impact." },
    { category: "Matching", title: "How does smart matching work?", text: "The simulated engine compares region, NGO specialization, category, urgency, volunteer availability, and priority score." },
    { category: "Matching", title: "How are priorities calculated?", text: "PriorityScore = 0.5 x HungerPercentage + 0.3 x PovertyRate + 0.2 x EmergencyCases." },
    { category: "Troubleshooting", title: "Charts are blank", text: "Charts use Chart.js CDN. If you are offline, fallback analytics cards and tables will still work." },
    { category: "Troubleshooting", title: "I do not see role pages", text: "Log in or register with the role you want. Navigation changes based on Donor, Volunteer, NGO, or Admin." }
  ];

  function render() {
    const target = document.querySelector("#helpResults");
    if (!target) return;
    const query = (document.querySelector("#helpSearch").value || "").toLowerCase();
    const category = document.querySelector("#helpCategory").value;
    const filtered = guides.filter((item) => {
      const text = `${item.category} ${item.title} ${item.text}`.toLowerCase();
      return (!query || text.includes(query)) && (!category || item.category === category);
    });
    target.innerHTML = filtered.map((item) => `
      <article class="help-item">
        <span class="pill">${item.category}</span>
        <h3>${item.title}</h3>
        <p class="muted">${item.text}</p>
      </article>`).join("") || `<div class="help-item">No guide found. Try searching donation, emergency, matching, volunteer, NGO, or analytics.</div>`;
  }

  function init() {
    const search = document.querySelector("#helpSearch");
    const category = document.querySelector("#helpCategory");
    if (!search || !category) return;
    search.addEventListener("input", render);
    category.addEventListener("input", render);
    document.querySelector("#restartTour").addEventListener("click", () => window.HelpunityTutorial && window.HelpunityTutorial.restart());
    render();
  }

  document.addEventListener("DOMContentLoaded", init);
  window.HelpunityHelpCenter = { guides, render };
})();
