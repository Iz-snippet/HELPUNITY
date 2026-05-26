(function () {
  "use strict";

  // Shared DOM, formatting, filtering, navigation, theme, and role-guard helpers.
  function $(selector, root) { return (root || document).querySelector(selector); }
  function $all(selector, root) { return Array.from((root || document).querySelectorAll(selector)); }
  function fmtDate(value) { return value ? new Date(value).toLocaleDateString() : "Not set"; }
  function num(value) { return Number(value || 0); }
  function title(value) { return String(value || "").replace(/\b\w/g, (m) => m.toUpperCase()); }
  function currentUser() {
    const session = HelpunityData.get("session");
    if (!session) return null;
    return HelpunityData.get("users").find((user) => user.id === session.userId) || null;
  }
  function roleHome(role) {
    return { Donor: "donor.html", Volunteer: "volunteer.html", NGO: "ngo.html", Admin: "admin.html" }[role] || "dashboard.html";
  }
  function pageName() {
    return (location.pathname.split("/").pop() || "index.html").toLowerCase();
  }
  function peopleHelped(quantity) {
    return Math.round(num(quantity) / 0.5);
  }
  function statusPill(value) {
    const v = String(value || "Pending");
    return `<span class="pill ${v.toLowerCase().replace(/\s+/g, "-")}">${v}</span>`;
  }
  function priorityPill(value) {
    const v = String(value || "Low");
    return `<span class="pill ${v.toLowerCase()}">${v}</span>`;
  }
  function findById(collection, id) {
    return HelpunityData.get(collection).find((item) => item.id === id);
  }
  function filterRecords(records, filters) {
    return records.filter((record) => {
      const text = JSON.stringify(record).toLowerCase();
      if (filters.q && !text.includes(filters.q.toLowerCase())) return false;
      if (filters.region && record.region !== filters.region) return false;
      if (filters.category && record.category !== filters.category) return false;
      if (filters.status && record.status !== filters.status) return false;
      if (filters.urgency && record.urgency !== filters.urgency) return false;
      if (filters.ngoId && record.ngoId !== filters.ngoId) return false;
      if (filters.date && fmtDate(record.createdAt) !== fmtDate(filters.date)) return false;
      return true;
    });
  }
  function setupTheme() {
    const settings = HelpunityData.get("settings");
    document.body.classList.toggle("theme-dark", settings.theme === "dark");
  }
  function enhanceMotion() {
    if (!document.querySelector(".scroll-progress")) {
      const progress = document.createElement("div");
      progress.className = "scroll-progress";
      document.body.appendChild(progress);
    }
    const updateProgress = () => {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      const percent = height > 0 ? (window.scrollY / height) * 100 : 0;
      const progress = document.querySelector(".scroll-progress");
      if (progress) progress.style.width = `${Math.min(100, percent)}%`;
    };
    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();

    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = $all(".section, .card, .metric, .form-panel, .table-panel, .page-title");
    if (reduced || !("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("fade-in"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("fade-in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach((item) => {
      item.classList.add("fade-ready");
      observer.observe(item);
    });
  }
  function animateCounters(root) {
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    $all("[data-count]", root || document).forEach((item) => {
      const target = Number(item.dataset.count || 0);
      if (!Number.isFinite(target)) return;
      if (reduced) { item.textContent = String(target); return; }
      const start = performance.now();
      const duration = 900;
      const step = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        item.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  function nav() {
    const user = currentUser();
    const target = $("#navLinks");
    if (!target) return;
    const publicLinks = [
      ["Home", "index.html"], ["Events", "event.html"], ["Analytics", "analytics.html"], ["Emergency", "emergency.html"], ["Help", "help.html"], ["Login", "login.html"], ["Register", "register.html"]
    ];
    const roleLinks = {
      Donor: [["Dashboard", "donor.html"], ["Donate", "donation.html"], ["Events", "event.html"], ["Requests", "requests.html"], ["Notifications", "notifications.html"], ["Leaderboard", "leaderboard.html"], ["Help", "help.html"], ["Profile", "profile.html"], ["Settings", "settings.html"]],
      Volunteer: [["Dashboard", "volunteer.html"], ["Events", "event.html"], ["Requests", "requests.html"], ["Emergency", "emergency.html"], ["Notifications", "notifications.html"], ["Leaderboard", "leaderboard.html"], ["Help", "help.html"], ["Profile", "profile.html"]],
      NGO: [["Dashboard", "ngo.html"], ["Donations", "donation.html"], ["Events", "event.html"], ["Requests", "requests.html"], ["Emergency", "emergency.html"], ["Notifications", "notifications.html"], ["Analytics", "analytics.html"], ["Help", "help.html"], ["Profile", "profile.html"]],
      Admin: [["Admin", "admin.html"], ["Donations", "admin-donations.html"], ["Events", "event.html"], ["Analytics", "analytics.html"], ["Emergency", "emergency.html"], ["Notifications", "notifications.html"], ["Leaderboard", "leaderboard.html"], ["Help", "help.html"], ["Settings", "settings.html"]]
    };
    const links = user ? roleLinks[user.role] || publicLinks : publicLinks;
    const active = pageName();
    target.innerHTML = links.map(([label, href]) => `<a class="${active === href ? "active" : ""}" href="${href}">${label}</a>`).join("") +
      (user ? `<button id="logoutBtn" class="ghost-btn" type="button">Logout</button>` : "");
    const navEl = target.closest(".nav");
    if (navEl && !navEl.querySelector(".nav-toggle")) {
      const toggle = document.createElement("button");
      toggle.className = "nav-toggle";
      toggle.type = "button";
      toggle.setAttribute("aria-label", "Toggle navigation menu");
      toggle.innerHTML = "<span></span>";
      navEl.insertBefore(toggle, target);
      toggle.addEventListener("click", () => navEl.classList.toggle("menu-open"));
    }
    $all("a", target).forEach((link) => link.addEventListener("click", () => {
      if (navEl) navEl.classList.remove("menu-open");
    }));
    const logout = $("#logoutBtn");
    if (logout) logout.addEventListener("click", () => { HelpunityData.set("session", null); location.href = "index.html"; });
  }
  function requireAuth(roles) {
    const user = currentUser();
    if (!user) { location.href = "login.html"; return null; }
    if (roles && !roles.includes(user.role)) { location.href = roleHome(user.role); return null; }
    return user;
  }
  function initShell() {
    setupTheme();
    nav();
    if (!document.querySelector(".toast-wrap")) {
      const wrap = document.createElement("div");
      wrap.className = "toast-wrap";
      document.body.appendChild(wrap);
    }
    enhanceMotion();
  }
  document.addEventListener("DOMContentLoaded", initShell);
  window.HelpunityUtils = { $, $all, fmtDate, num, title, currentUser, roleHome, pageName, peopleHelped, statusPill, priorityPill, findById, filterRecords, requireAuth, initShell, setupTheme, animateCounters };
})();
