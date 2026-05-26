(function () {
  "use strict";

  const storageKey = "helpunity_assistant_opened";
  const faq = {
    "how do i donate": "Open Donate, fill item name, quantity, category, urgency, region, pickup address, and contact number. You can upload an image, then Helpunity suggests an NGO and volunteer.",
    "donations": "Donations support food, clothes, medicine, books, shelter, and emergency supplies. The matching engine routes them using region, category, urgency, and priority score.",
    "how do ngos accept requests": "NGOs use the NGO dashboard to review nearby donations and requests, accept or reject them, assign pickup, mark transit, and confirm delivery.",
    "ngo": "NGO users coordinate supplies, verify donation status, assign volunteers, and track impact summaries.",
    "how do volunteers work": "Volunteers toggle availability, receive suggested tasks, complete deliveries, earn points, and unlock badges.",
    "volunteer": "Volunteer tasks come from donation, community request, and emergency workflows. Completing tasks increases points and rankings.",
    "what is emergency mode": "Emergency mode creates high-priority SOS alerts for flood, fire, hunger, medical, disaster, or shelter crisis cases. These always rank above regular requests.",
    "emergency": "Use Emergency Response to create SOS alerts, assign rapid NGO support, assign volunteers, and resolve incidents.",
    "how does smart matching work": "Smart matching compares region, NGO specialization, category, urgency, volunteer availability, and priority score. Emergency requests receive the highest rank.",
    "matching": "The best NGO and volunteer are chosen from local data using simulated scoring. Estimated people helped is quantity divided by 0.5.",
    "how are priorities calculated": "PriorityScore = 0.5 x HungerPercentage + 0.3 x PovertyRate + 0.2 x EmergencyCases. High is 70+, Medium is 40-69, Low is below 40.",
    "priority": "Priority labels help identify regions where hunger, poverty, and emergencies need faster response.",
    "analytics": "Analytics uses LocalStorage records to show donation trends, NGO contribution, volunteer activity, emergency frequency, priority distribution, and monthly impact.",
    "load demo data": "Click Load Demo Data on the home, login, admin, analytics, or settings page to explore realistic users, NGOs, volunteers, donations, requests, and emergencies.",
    "contact admin": "Open the Admin page with an admin account to moderate users, verify NGOs, update region metrics, and inspect logs."
  };

  function pageContext() {
    const page = HelpunityUtils.pageName();
    const user = HelpunityUtils.currentUser();
    const donations = HelpunityData.get("donations");
    const requests = HelpunityData.get("requests");
    const emergencies = HelpunityData.get("emergencies");
    const role = user ? user.role : "Visitor";
    const guidance = {
      "index.html": "This is your overview of Helpunity: mission, impact, hunger intelligence, activity, and entry points for registration or SOS.",
      "login.html": "Need help signing in? Load demo data if you want sample accounts, then use the credentials shown on the page.",
      "register.html": "Choose the role that matches your work: Donor, Volunteer, NGO, or Admin. Your role controls the dashboard and navigation.",
      "donation.html": "Upload donation details here. Food, clothes, medicine, books, shelter, and emergency supplies can be matched automatically.",
      "donor.html": donations.length ? "Review your donation history, NGO matches, volunteer assignments, and completed contributions." : "You have not created any donations yet. Try adding your first donation.",
      "volunteer.html": "Toggle availability, complete assigned deliveries, and earn contribution points and badges.",
      "ngo.html": "Review nearby donations, accept supplies, assign volunteers, and move deliveries through the workflow.",
      "requests.html": requests.length ? "Track community help requests and their NGO or volunteer assignment status." : "No community requests yet. Create one for food, shelter, medicine, emergency support, or clothes.",
      "emergency.html": emergencies.length ? "Emergency alerts are highlighted and routed rapidly to NGOs and volunteers." : "Try adding your first emergency SOS to see rapid assignment.",
      "analytics.html": "Use analytics to understand donation trends, volunteer activity, emergency frequency, and monthly impact.",
      "leaderboard.html": "This page celebrates donors and volunteers based on people helped, points, and badges.",
      "admin.html": "Admins can verify NGOs, moderate users, remove problematic content, update region metrics, and monitor logs.",
      "profile.html": "Update your profile, avatar, region, and view activity history.",
      "settings.html": "Control theme, notifications, demo data, export/import, and reset options.",
      "help.html": "Search guides, FAQs, tutorials, and troubleshooting for every Helpunity workflow."
    }[page] || "I can guide you through this page and suggest your next action.";
    return { page, user, role, donations, requests, emergencies, guidance };
  }

  function createWidget() {
    if (document.querySelector("#assistantButton")) return;
    const button = document.createElement("button");
    button.id = "assistantButton";
    button.className = "assistant-button";
    button.type = "button";
    button.setAttribute("aria-label", "Open Helpunity assistant");
    button.textContent = "?";

    const panel = document.createElement("section");
    panel.id = "assistantPanel";
    panel.className = "assistant-panel";
    panel.setAttribute("aria-label", "Helpunity assistant chat");
    panel.innerHTML = `
      <div class="assistant-head">
        <div class="assistant-title"><div class="assistant-avatar">H</div><div><strong>Helpunity Assistant</strong><div style="font-size:.82rem;opacity:.82">Beginner guide</div></div></div>
        <button class="assistant-close" type="button" aria-label="Close assistant">x</button>
      </div>
      <div id="assistantMessages" class="assistant-messages" tabindex="0"></div>
      <div class="assistant-actions">
        <button class="assistant-chip" type="button" data-ask="Start Tutorial">Start Tutorial</button>
        <button class="assistant-chip" type="button" data-ask="How Donations Work">How Donations Work</button>
        <button class="assistant-chip" type="button" data-ask="Emergency Help">Emergency Help</button>
        <button class="assistant-chip" type="button" data-ask="NGO Guide">NGO Guide</button>
        <button class="assistant-chip" type="button" data-ask="Volunteer Guide">Volunteer Guide</button>
        <button class="assistant-chip" type="button" data-ask="Analytics Help">Analytics Help</button>
        <button class="assistant-chip" type="button" data-ask="Contact Admin">Contact Admin</button>
        <button class="assistant-chip" type="button" data-ask="Load Demo Data">Load Demo Data</button>
        <div class="assistant-input"><input id="assistantInput" placeholder="Ask about Helpunity"><button class="btn" id="assistantSend" type="button">Send</button></div>
      </div>`;
    document.body.appendChild(panel);
    document.body.appendChild(button);

    button.addEventListener("click", toggle);
    panel.querySelector(".assistant-close").addEventListener("click", close);
    panel.querySelectorAll("[data-ask]").forEach((item) => item.addEventListener("click", () => handleAsk(item.dataset.ask)));
    panel.querySelector("#assistantSend").addEventListener("click", sendInput);
    panel.querySelector("#assistantInput").addEventListener("keydown", (event) => {
      if (event.key === "Enter") sendInput();
    });
    if (!localStorage.getItem(storageKey)) {
      setTimeout(() => {
        open();
        bot(`Welcome to Helpunity. I am your platform assistant. I can help you learn donations, volunteer tasks, NGO operations, emergency handling, and analytics.`);
        bot(pageContext().guidance);
        localStorage.setItem(storageKey, "true");
      }, 800);
    }
  }

  function messages() { return document.querySelector("#assistantMessages"); }
  function panel() { return document.querySelector("#assistantPanel"); }
  function open() { const item = panel(); if (item) item.classList.add("open"); }
  function close() { const item = panel(); if (item) item.classList.remove("open"); }
  function toggle() { const item = panel(); if (item) item.classList.toggle("open"); }

  function add(text, who) {
    const wrap = messages();
    if (!wrap) return;
    const item = document.createElement("div");
    item.className = `assistant-msg ${who}`;
    item.textContent = text;
    wrap.appendChild(item);
    wrap.scrollTop = wrap.scrollHeight;
  }

  function bot(text) {
    const wrap = messages();
    if (!wrap) return;
    const typing = document.createElement("div");
    typing.className = "assistant-typing";
    typing.innerHTML = "<span></span><span></span><span></span>";
    wrap.appendChild(typing);
    wrap.scrollTop = wrap.scrollHeight;
    setTimeout(() => {
      typing.remove();
      add(text, "bot");
    }, 520 + Math.min(700, text.length * 8));
  }

  function user(text) { add(text, "user"); }

  function replyFor(text) {
    const query = text.toLowerCase().trim();
    if (query.includes("tutorial") || query.includes("tour")) return "__tour__";
    if (query.includes("demo")) return "__demo__";
    if (query.includes("admin")) return faq["contact admin"];
    const key = Object.keys(faq).find((item) => query.includes(item) || item.includes(query));
    if (key) return faq[key];
    if (query.includes("where") || query.includes("page") || query.includes("navigate")) return "Use the navigation menu at the top. Your role changes which dashboard links appear. You can also open Help Center for guided steps.";
    return `${pageContext().guidance} You can ask me: how do I donate, what is emergency mode, how does smart matching work, or start tutorial.`;
  }

  function handleAsk(text) {
    open();
    user(text);
    const answer = replyFor(text);
    if (answer === "__tour__") {
      bot("Starting the guided walkthrough. Use Next, Previous, or Skip at any time.");
      if (window.HelpunityTutorial) setTimeout(() => window.HelpunityTutorial.start(), 650);
      return;
    }
    if (answer === "__demo__") {
      HelpunityData.loadDemoData();
      bot("Demo data is loaded. You can explore sample donors, NGOs, volunteers, donations, requests, emergencies, analytics, and notifications now.");
      return;
    }
    bot(answer);
  }

  function sendInput() {
    const input = document.querySelector("#assistantInput");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    handleAsk(text);
  }

  function smartSuggestions() {
    const context = pageContext();
    const suggestions = [];
    if (!context.user) suggestions.push("You are browsing as a visitor. Register or log in to unlock role-based dashboards.");
    if (!context.donations.length) suggestions.push("No donations exist yet. Load demo data or add the first donation.");
    if (context.page === "volunteer.html" && !HelpunityData.get("volunteers").some((v) => v.available)) suggestions.push("No volunteers are available. Toggle availability to receive tasks.");
    if (context.page === "ngo.html" && context.donations.some((d) => !d.volunteerId)) suggestions.push("Some donations do not have volunteers assigned yet.");
    if (context.page === "analytics.html" && !context.donations.length) suggestions.push("Analytics becomes more useful after adding donations or loading demo data.");
    if (suggestions.length && localStorage.getItem(storageKey)) setTimeout(() => bot(suggestions[0]), 1300);
  }

  function watchInactivity() {
    let prompted = false;
    let timer = null;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (prompted || !localStorage.getItem(storageKey)) return;
        prompted = true;
        open();
        bot("Still exploring? I can guide you through this page, explain a form, or start the tutorial.");
      }, 45000);
    };
    ["click", "keydown", "scroll", "touchstart"].forEach((eventName) => window.addEventListener(eventName, reset, { passive: true }));
    reset();
  }

  function addTooltips() {
    const tips = [
      [".metric", "This impact card is calculated from LocalStorage records."],
      [".btn", "Primary action button. Use it to continue the current workflow."],
      [".ghost-btn", "Secondary action or navigation helper."],
      ["#donationForm", "Add item details, pickup information, urgency, and optional image."],
      ["#emergencyForm", "Create a high-priority SOS for rapid NGO and volunteer assignment."],
      ["#requestForm", "Submit a community help request for NGO coordination."],
      [".chart-box", "Analytics chart generated from local app data using Chart.js."],
      [".nav-links", "Navigation changes based on your current role."],
      [".table-panel", "Use tables to review, filter, and update platform records."]
    ];
    tips.forEach(([selector, tip]) => {
      document.querySelectorAll(selector).forEach((el) => {
        if (!el.dataset.tip) {
          el.dataset.tip = tip;
          if (!el.hasAttribute("tabindex") && !["A", "BUTTON", "INPUT", "SELECT", "TEXTAREA"].includes(el.tagName)) el.tabIndex = 0;
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    createWidget();
    addTooltips();
    smartSuggestions();
    watchInactivity();
  });

  window.HelpunityAssistant = { open, close, ask: handleAsk, faq, context: pageContext };
})();
