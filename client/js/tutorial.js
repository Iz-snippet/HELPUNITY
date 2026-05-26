(function () {
  "use strict";

  const progressKey = "helpunity_tutorial_completed";
  let index = 0;
  let activeSteps = [];

  const baseSteps = [
    { selector: ".site-header", title: "Navigation Menu", text: "Use this menu to move between dashboards, donations, emergency response, analytics, settings, and role-specific tools." },
    { selector: ".hero, .page-title", title: "Page Purpose", text: "Each page starts with a clear title or hero area explaining what you can do here." },
    { selector: ".metric", title: "Dashboard Cards", text: "Impact cards summarize donations, meals, volunteers, emergencies, NGOs, and people helped." },
    { selector: "#donationForm, a[href='donation.html']", title: "Donation Process", text: "Donors can add supplies with category, quantity, urgency, pickup address, and image preview." },
    { selector: "#emergencyForm, a[href='emergency.html']", title: "Emergency System", text: "SOS alerts are treated as high priority and routed quickly to NGOs and volunteers." },
    { selector: ".chart-box, a[href='analytics.html']", title: "Analytics", text: "Analytics visualizes trends, priority distribution, volunteer activity, emergency frequency, and impact." },
    { selector: ".toast-wrap, #recentActivity, .activity-list", title: "Notifications", text: "Notifications and activity feeds explain matches, assignments, pickups, and completed work." },
    { selector: "#navLinks", title: "Role-Based Features", text: "After login, your role controls the navigation and dashboard features shown to you." },
    { selector: "#assistantButton", title: "Assistant", text: "Use this floating assistant anytime to ask questions, restart this tour, or load demo data." }
  ];

  function availableSteps() {
    return baseSteps.map((step) => {
      const selector = step.selector.split(",").map((s) => s.trim()).find((s) => document.querySelector(s));
      return selector ? Object.assign({}, step, { selector }) : null;
    }).filter(Boolean);
  }

  function start(force) {
    activeSteps = availableSteps();
    if (!activeSteps.length) return;
    index = 0;
    render();
    if (force) localStorage.removeItem(progressKey);
  }

  function clear() {
    document.querySelectorAll(".tour-highlight").forEach((el) => el.classList.remove("tour-highlight"));
    const overlay = document.querySelector(".tour-overlay");
    const card = document.querySelector(".tour-card");
    if (overlay) overlay.remove();
    if (card) card.remove();
  }

  function finish() {
    clear();
    localStorage.setItem(progressKey, "true");
  }

  function render() {
    clear();
    const step = activeSteps[index];
    if (!step) return finish();
    const target = document.querySelector(step.selector);
    if (target) {
      target.classList.add("tour-highlight");
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    const overlay = document.createElement("div");
    overlay.className = "tour-overlay";
    const card = document.createElement("div");
    card.className = "tour-card";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", "Helpunity guided tour");
    card.innerHTML = `
      <h3>${step.title}</h3>
      <p>${step.text}</p>
      <div class="muted">Step ${index + 1} of ${activeSteps.length}</div>
      <div class="tour-actions">
        <button class="ghost-btn" type="button" data-tour="skip">Skip</button>
        <button class="ghost-btn" type="button" data-tour="prev">Previous</button>
        <button class="btn" type="button" data-tour="next">${index === activeSteps.length - 1 ? "Finish" : "Next"}</button>
      </div>`;
    document.body.appendChild(overlay);
    document.body.appendChild(card);
    card.querySelector("[data-tour='skip']").addEventListener("click", finish);
    card.querySelector("[data-tour='prev']").addEventListener("click", () => { index = Math.max(0, index - 1); render(); });
    card.querySelector("[data-tour='next']").addEventListener("click", () => {
      if (index >= activeSteps.length - 1) finish();
      else { index += 1; render(); }
    });
    document.addEventListener("keydown", keyHandler);
  }

  function keyHandler(event) {
    if (!document.querySelector(".tour-card")) return document.removeEventListener("keydown", keyHandler);
    if (event.key === "Escape") finish();
    if (event.key === "ArrowRight") { index = Math.min(activeSteps.length - 1, index + 1); render(); }
    if (event.key === "ArrowLeft") { index = Math.max(0, index - 1); render(); }
  }

  function firstVisit() {
    if (localStorage.getItem(progressKey)) return;
    setTimeout(() => start(), 1200);
  }

  document.addEventListener("DOMContentLoaded", firstVisit);
  window.HelpunityTutorial = { start, restart: () => start(true), finish };
})();
