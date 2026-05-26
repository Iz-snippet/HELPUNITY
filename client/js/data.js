(function () {
  "use strict";

  // Centralized LocalStorage database with hybrid background API synchronization.
  const keys = {
    users: "helpunity_users",
    session: "helpunity_session",
    regions: "helpunity_regions",
    donations: "helpunity_donations",
    ngos: "helpunity_ngos",
    volunteers: "helpunity_volunteers",
    requests: "helpunity_requests",
    emergencies: "helpunity_emergencies",
    notifications: "helpunity_notifications",
    logs: "helpunity_logs",
    settings: "helpunity_settings"
  };

  const defaults = {
    users: [],
    session: null,
    regions: [],
    donations: [],
    ngos: [],
    volunteers: [],
    requests: [],
    emergencies: [],
    notifications: [],
    logs: [],
    settings: { theme: "light", notifications: true }
  };

  // Helper function to extract JWT Auth Token if user is logged in
  function getAuthToken() {
    try {
      const session = JSON.parse(localStorage.getItem(keys.session));
      return session ? session.token : "";
    } catch (e) {
      return "";
    }
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function ensure() {
    Object.keys(keys).forEach((name) => {
      if (localStorage.getItem(keys[name]) === null) {
        localStorage.setItem(keys[name], JSON.stringify(defaults[name]));
      }
    });
  }

  function get(collection) {
    ensure();
    try {
      const raw = localStorage.getItem(keys[collection]);
      return raw === null ? clone(defaults[collection]) : JSON.parse(raw);
    } catch (error) {
      console.warn("Helpunity storage read failed", collection, error);
      return clone(defaults[collection]);
    }
  }

  function set(collection, value) {
    localStorage.setItem(keys[collection], JSON.stringify(value));
    return value;
  }

  function id(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  // --- HYBRID BACKGROUND API WORKFLOWS ---
  // These async helpers run in the background to sync LocalStorage changes with the MongoDB database.

  async function postToBackend(collection, record) {
    const token = getAuthToken();
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    try {
      let endpoint = "";
      let payload = { ...record };

      if (collection === "donations") {
        endpoint = "/api/donations";
        // Convert client-side ID to MongoDB ID if it doesn't match standard MongoDB length
        delete payload._id;
      } else if (collection === "emergencies") {
        endpoint = "/api/emergencies";
        delete payload._id;
      } else if (collection === "requests") {
        endpoint = "/api/requests";
      }

      if (!endpoint) return;

      const response = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const savedRecord = await response.json();
        console.log(`[API Sync Success] Saved ${collection} to backend database.`, savedRecord);
        
        // Update local storage record with real MongoDB ID if applicable
        if (savedRecord.id || savedRecord._id) {
          const list = get(collection);
          const updatedList = list.map(item => item.id === record.id ? { ...item, id: savedRecord.id || savedRecord._id, _id: savedRecord._id } : item);
          set(collection, updatedList);
          
          // Trigger a custom event to re-render tables with the updated backend data
          document.dispatchEvent(new CustomEvent("helpunity-data-loaded", { detail: { collection } }));
        }
      }
    } catch (error) {
      console.warn(`[API Sync Failed] Could not POST ${collection} to backend server.`, error);
    }
  }

  async function putToBackend(collection, recordId, changes) {
    const token = getAuthToken();
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    try {
      let endpoint = "";
      if (collection === "donations") {
        endpoint = `/api/donations/${recordId}`;
      } else if (collection === "emergencies") {
        endpoint = `/api/emergencies/${recordId}`;
      } else if (collection === "ngos") {
        endpoint = `/api/ngos/${recordId}`;
      } else if (collection === "volunteers") {
        endpoint = `/api/volunteers/${recordId}`;
      }

      if (!endpoint) return;

      const response = await fetch(endpoint, {
        method: "PUT",
        headers,
        body: JSON.stringify(changes)
      });

      if (response.ok) {
        console.log(`[API Sync Success] Updated ${collection} in backend. ID: ${recordId}`);
      }
    } catch (error) {
      console.warn(`[API Sync Failed] Could not PUT ${collection} changes to backend.`, error);
    }
  }

  async function deleteFromBackend(collection, recordId) {
    const token = getAuthToken();
    const headers = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    try {
      let endpoint = "";
      if (collection === "donations") {
        endpoint = `/api/donations/${recordId}`;
      }

      if (!endpoint) return;

      const response = await fetch(endpoint, {
        method: "DELETE",
        headers
      });

      if (response.ok) {
        console.log(`[API Sync Success] Deleted ${collection} from backend. ID: ${recordId}`);
      }
    } catch (error) {
      console.warn(`[API Sync Failed] Could not DELETE ${collection} from backend.`, error);
    }
  }

  // --- END OF HYBRID BACKEND WORKFLOWS ---

  function add(collection, item) {
    const list = get(collection);
    const record = Object.assign({ id: id(collection), createdAt: new Date().toISOString() }, item);
    list.unshift(record);
    set(collection, list);
    log(`Created ${collection} record`, record.id);

    // Sync with backend API in the background
    postToBackend(collection, record);

    return record;
  }

  function update(collection, recordId, changes) {
    const list = get(collection);
    const next = list.map((item) => item.id === recordId ? Object.assign({}, item, changes, { updatedAt: new Date().toISOString() }) : item);
    set(collection, next);
    log(`Updated ${collection} record`, recordId);

    // Sync with backend API in the background
    putToBackend(collection, recordId, changes);

    return next.find((item) => item.id === recordId);
  }

  function remove(collection, recordId) {
    const list = get(collection).filter((item) => item.id !== recordId);
    set(collection, list);
    log(`Removed ${collection} record`, recordId);

    // Sync with backend API in the background
    deleteFromBackend(collection, recordId);
  }

  function log(message, targetId) {
    const logs = get("logs");
    logs.unshift({ id: id("log"), message, targetId: targetId || "", createdAt: new Date().toISOString() });
    set("logs", logs.slice(0, 300));
  }

  function clearAll() {
    Object.values(keys).forEach((key) => localStorage.removeItem(key));
    ensure();
  }

  function exportAll() {
    const payload = {};
    Object.keys(keys).forEach((name) => payload[name] = get(name));
    return payload;
  }

  function importAll(payload) {
    Object.keys(keys).forEach((name) => {
      if (Object.prototype.hasOwnProperty.call(payload, name)) {
        set(name, payload[name]);
      }
    });
    ensure();
  }

  // Fetch full state from backend Express server to hydrate LocalStorage
  async function loadDataFromBackend() {
    console.log("[Data Sync] Fetching latest server states for offline hydration...");
    const token = getAuthToken();
    const headers = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const endpoints = {
      donations: "/api/donations",
      emergencies: "/api/emergencies",
      ngos: "/api/ngos",
      volunteers: "/api/volunteers"
    };

    for (const [collection, url] of Object.entries(endpoints)) {
      try {
        const response = await fetch(url, { headers });
        if (response.ok) {
          const data = await response.json();
          // Map backend standard mongodb ID to client 'id' attribute
          const mappedData = data.map(item => ({
            ...item,
            id: item._id || item.id
          }));
          set(collection, mappedData);
          console.log(`[Data Sync] Hydrated '${collection}' from backend:`, mappedData.length);
          
          // Dispatch DOM notification so table renderers know new data is ready
          document.dispatchEvent(new CustomEvent("helpunity-data-loaded", { detail: { collection } }));
        }
      } catch (err) {
        console.warn(`[Data Sync Failed] Could not retrieve server data for ${collection}. Fallback to LocalStorage.`);
      }
    }
  }

  function loadDemoData() {
    const now = new Date();
    const regions = [
      { id: "region_north", name: "North Ward", hungerPercentage: 82, povertyRate: 68, emergencyCases: 74 },
      { id: "region_east", name: "East Settlement", hungerPercentage: 61, povertyRate: 54, emergencyCases: 39 },
      { id: "region_river", name: "Riverside Camp", hungerPercentage: 74, povertyRate: 72, emergencyCases: 91 },
      { id: "region_central", name: "Central Colony", hungerPercentage: 34, povertyRate: 41, emergencyCases: 18 },
      { id: "region_south", name: "South Block", hungerPercentage: 49, povertyRate: 38, emergencyCases: 28 }
    ];
    const users = [
      { id: "u_admin", name: "Admin Hope", email: "admin@helpunity.local", password: "admin123", phone: "9876543210", role: "Admin", region: "Central Colony", status: "Active", avatar: "" },
      { id: "u_donor", name: "Diya Donor", email: "donor@helpunity.local", password: "donor123", phone: "9876543211", role: "Donor", region: "North Ward", status: "Active", avatar: "" },
      { id: "u_vol", name: "Vikram Volunteer", email: "volunteer@helpunity.local", password: "volunteer123", phone: "9876543212", role: "Volunteer", region: "Riverside Camp", status: "Active", avatar: "" },
      { id: "u_ngo", name: "Nisha NGO", email: "ngo@helpunity.local", password: "ngo123", phone: "9876543213", role: "NGO", region: "East Settlement", status: "Active", avatar: "" }
    ];
    const ngos = [
      { id: "ngo_food", name: "Hope Kitchens", ownerUserId: "u_ngo", region: "North Ward", specialization: "Food", verified: true, score: 96 },
      { id: "ngo_med", name: "Care Bridge", ownerUserId: "u_ngo", region: "Riverside Camp", specialization: "Medicine", verified: true, score: 91 },
      { id: "ngo_shelter", name: "Shelter Circle", ownerUserId: "u_ngo", region: "East Settlement", specialization: "Shelter", verified: false, score: 80 }
    ];
    const volunteers = [
      { id: "vol_1", userId: "u_vol", name: "Vikram Volunteer", region: "Riverside Camp", available: true, points: 420, badges: ["Rapid Responder", "100 Meals"], tasksCompleted: 18 },
      { id: "vol_2", userId: "vol_demo_2", name: "Asha Rao", region: "North Ward", available: true, points: 260, badges: ["Medicine Runner"], tasksCompleted: 10 },
      { id: "vol_3", userId: "vol_demo_3", name: "Kabir Shah", region: "East Settlement", available: false, points: 190, badges: ["Weekend Helper"], tasksCompleted: 8 }
    ];
    const donations = [
      donation("u_donor", "Rice sacks", "Food", 80, "North Ward", "High", "Pending", -4),
      donation("u_donor", "Winter blankets", "Clothes", 45, "Riverside Camp", "Medium", "Pickup Assigned", -3),
      donation("u_donor", "First aid kits", "Medicine", 30, "Riverside Camp", "High", "Delivered", -2),
      donation("demo", "School books", "Books", 120, "Central Colony", "Low", "Completed", -9)
    ];
    const requests = [
      request("Food", "North Ward", "Community kitchen needs dry ration for 90 families.", "High", "Accepted", -2),
      request("Medicine", "Riverside Camp", "Fever medicine and oral rehydration salts needed.", "High", "Pickup Assigned", -1),
      request("Shelter", "East Settlement", "Tarpaulin sheets for temporary shelter.", "Medium", "Pending", -5)
    ];
    const emergencies = [
      emergency("Flood", "Riverside Camp", "Water entered low-lying homes near the canal.", "Escalated", -1),
      emergency("Hunger", "North Ward", "Children reporting missed meals for two days.", "Responding", -2)
    ];
    const notifications = [
      note("NGO notified for Rice sacks", "Donation match found for Hope Kitchens."),
      note("Volunteer assigned", "Asha Rao can pick up supplies in North Ward."),
      note("Emergency escalated", "Riverside Camp flood alert is now high priority.")
    ];

    function date(days) {
      const d = new Date(now);
      d.setDate(d.getDate() + days);
      return d.toISOString();
    }
    function donation(userId, itemName, category, quantity, region, urgency, status, days) {
      return { id: id("donation"), userId, itemName, category, quantity, region, urgency, status, description: `${itemName} available for distribution.`, pickupAddress: `${region} community center`, contact: "9876543210", expiryDate: date(12), image: "", ngoId: "", volunteerId: "", createdAt: date(days) };
    }
    function request(category, region, description, urgency, status, days) {
      return { id: id("request"), requesterName: "Community representative", category, region, description, urgency, status, ngoId: "", volunteerId: "", createdAt: date(days) };
    }
    function emergency(type, region, description, status, days) {
      return { id: id("emergency"), type, region, description, contact: "9876543210", status, urgency: "High", ngoId: "ngo_med", volunteerId: "vol_1", createdAt: date(days) };
    }
    function note(title, message) {
      return { id: id("note"), title, message, read: false, createdAt: date(0) };
    }

    set("regions", regions);
    set("users", users);
    set("ngos", ngos);
    set("volunteers", volunteers);
    set("donations", donations);
    set("requests", requests);
    set("emergencies", emergencies);
    set("notifications", notifications);
    set("logs", [{ id: id("log"), message: "Demo data loaded", targetId: "demo", createdAt: new Date().toISOString() }]);

    // Trigger POST routines in the background to initialize backend collections if database is empty
    donations.forEach(item => postToBackend("donations", item));
    emergencies.forEach(item => postToBackend("emergencies", item));

    return exportAll();
  }

  ensure();

  // Perform a background synchronization check on startup
  loadDataFromBackend();

  window.HelpunityData = { keys, get, set, add, update, remove, clearAll, exportAll, importAll, loadDemoData, id, log, loadDataFromBackend };
})();
