(function () {
  "use strict";

  function validPhone(phone) { return /^[0-9+\-\s]{10,15}$/.test(phone || ""); }

  async function register(form) {
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    if (!data.name || !data.email || !data.password || !data.role || !data.phone) {
      return HelpunityNotify.toast("Please complete every required field.", "danger");
    }
    if (data.password.length < 6) {
      return HelpunityNotify.toast("Password must be at least 6 characters.", "danger");
    }
    if (!validPhone(data.phone)) {
      return HelpunityNotify.toast("Enter a valid phone number.", "danger");
    }

    try {
      console.log("[Auth API] Sending registration request to backend server...");
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData.message || "Registration failed");
      }

      // Sync user info locally so HelpunityUtils.currentUser() continues to function
      const userRecord = {
        id: responseData.id,
        name: responseData.name,
        email: responseData.email,
        phone: responseData.phone,
        role: responseData.role,
        region: responseData.region,
        status: responseData.status
      };
      
      const localUsers = HelpunityData.get("users") || [];
      if (!localUsers.some(u => u.email.toLowerCase() === userRecord.email.toLowerCase())) {
        localUsers.push(userRecord);
        HelpunityData.set("users", localUsers);
      }

      // Save user session with JWT token
      HelpunityData.set("session", {
        userId: responseData.id,
        token: responseData.token,
        startedAt: new Date().toISOString()
      });

      HelpunityNotify.toast("Welcome to Helpunity.", "ok");
      
      // Delay slightly for toast to display, then redirect
      setTimeout(() => {
        location.href = HelpunityUtils.roleHome(responseData.role);
      }, 500);

    } catch (error) {
      console.error("[Auth API Error] Registration failed:", error);
      HelpunityNotify.toast(error.message || "Registration failed. Try again.", "danger");
    }
  }

  async function login(form) {
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    if (!data.email || !data.password) {
      return HelpunityNotify.toast("Please enter both email and password.", "danger");
    }

    try {
      console.log("[Auth API] Sending login request to backend...");
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData.message || "Invalid credentials");
      }

      // Sync user locally
      const userRecord = {
        id: responseData.id,
        name: responseData.name,
        email: responseData.email,
        phone: responseData.phone,
        role: responseData.role,
        region: responseData.region,
        status: responseData.status
      };

      const localUsers = HelpunityData.get("users") || [];
      const userIndex = localUsers.findIndex(u => u.email.toLowerCase() === userRecord.email.toLowerCase());
      if (userIndex > -1) {
        localUsers[userIndex] = userRecord;
      } else {
        localUsers.push(userRecord);
      }
      HelpunityData.set("users", localUsers);

      // Set user session with JWT token
      HelpunityData.set("session", {
        userId: responseData.id,
        token: responseData.token,
        startedAt: new Date().toISOString()
      });

      HelpunityNotify.toast("Welcome back to Helpunity.", "ok");

      setTimeout(() => {
        location.href = HelpunityUtils.roleHome(responseData.role);
      }, 500);

    } catch (error) {
      console.error("[Auth API Error] Login failed:", error);
      HelpunityNotify.toast(error.message || "Invalid email or password.", "danger");
    }
  }

  function init() {
    const loginForm = document.querySelector("#loginForm");
    const registerForm = document.querySelector("#registerForm");
    const demo = document.querySelector("#loadDemoBtn");
    
    if (loginForm) {
      loginForm.addEventListener("submit", (event) => {
        event.preventDefault();
        login(loginForm);
      });
    }
    
    if (registerForm) {
      registerForm.addEventListener("submit", (event) => {
        event.preventDefault();
        register(registerForm);
      });
    }
    
    if (demo) {
      demo.addEventListener("click", () => {
        HelpunityData.loadDemoData();
        HelpunityNotify.toast("Demo data loaded locally.", "ok");
      });
    }

    const user = HelpunityUtils.currentUser();
    if (user && ["login.html", "register.html"].includes(HelpunityUtils.pageName())) {
      location.href = HelpunityUtils.roleHome(user.role);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
  window.HelpunityAuth = { login, register };
})();
