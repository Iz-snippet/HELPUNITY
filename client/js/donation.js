(function () {
  "use strict";
  let editingId = "";

  // Get current active session token for API authorization
  function getAuthToken() {
    try {
      const session = JSON.parse(localStorage.getItem("helpunity_session"));
      return session ? session.token : "";
    } catch (e) {
      return "";
    }
  }

  // Frontend local image compression (for legacy preview display)
  function compressImage(file, done) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 720 / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        done(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function validate(data) {
    if (!data.itemName || !data.quantity || !data.pickupAddress || !data.contact || !data.category || !data.urgency || !data.region) return "Please complete every required donation field.";
    if (Number(data.quantity) <= 0) return "Quantity must be greater than zero.";
    if (!/^[0-9+\-\s]{10,15}$/.test(data.contact)) return "Enter a valid contact number.";
    return "";
  }

  async function save(form) {
    const user = HelpunityUtils.requireAuth(["Donor", "NGO", "Admin"]);
    if (!user) return;

    const data = Object.fromEntries(new FormData(form).entries());
    const error = validate(data);
    if (error) return HelpunityNotify.toast(error, "danger");

    const token = getAuthToken();
    const headers = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    try {
      if (editingId) {
        // --- API UPDATE PATH ---
        console.log(`[Donation API] Updating donation ${editingId} in backend...`);
        const response = await fetch(`/api/donations/${editingId}`, {
          method: "PUT",
          headers: {
            ...headers,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(data)
        });

        if (!response.ok) throw new Error("Could not update donation");
        HelpunityNotify.toast("Donation successfully updated.", "ok");
      } else {
        // --- API CREATE PATH WITH REAL FILE UPLOAD ---
        console.log("[Donation API] Creating new donation with multipart form upload...");
        
        const formPayload = new FormData(form);
        const fileInput = document.querySelector("#donationImage");
        if (fileInput && fileInput.files[0]) {
          formPayload.set("image", fileInput.files[0]); // Multer expects 'image' key
        }

        const response = await fetch("/api/donations", {
          method: "POST",
          headers,
          body: formPayload // Browser handles Content-Type boundaries for multipart/form-data
        });

        if (!response.ok) throw new Error("Could not register donation");
        HelpunityNotify.toast("Donation registered and auto-matched.", "ok");
      }

      // Reset UI state
      form.reset();
      editingId = "";
      const preview = document.querySelector("#imagePreview");
      if (preview) {
        preview.removeAttribute("src");
        preview.dataset.image = "";
      }

      // Re-hydrate local caches from database and re-render
      if (window.HelpunityData && typeof window.HelpunityData.loadDataFromBackend === "function") {
        await window.HelpunityData.loadDataFromBackend();
      } else {
        render();
      }

    } catch (err) {
      console.error("[Donation API Error] Save failed:", err);
      HelpunityNotify.toast(err.message || "Failed to save donation.", "danger");
    }
  }

  function edit(id) {
    const item = HelpunityUtils.findById("donations", id);
    const form = document.querySelector("#donationForm");
    if (!item || !form) return;
    editingId = id;
    ["itemName", "quantity", "description", "pickupAddress", "contact", "expiryDate", "urgency", "category", "region"].forEach((name) => {
      if (form.elements[name]) form.elements[name].value = item[name] || "";
    });
    const preview = document.querySelector("#imagePreview");
    if (preview && item.image) {
      preview.src = item.image;
      preview.dataset.image = item.image;
    }
    scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(id) {
    if (!confirm("Delete this donation?")) return;

    const token = getAuthToken();
    const headers = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    try {
      console.log(`[Donation API] Deleting donation ${id} from backend...`);
      const response = await fetch(`/api/donations/${id}`, {
        method: "DELETE",
        headers
      });

      if (!response.ok) throw new Error("Failed to delete donation");
      
      HelpunityNotify.toast("Donation deleted.", "ok");
      
      // Hydrate & Render
      if (window.HelpunityData && typeof window.HelpunityData.loadDataFromBackend === "function") {
        await window.HelpunityData.loadDataFromBackend();
      } else {
        render();
      }
    } catch (err) {
      console.error("[Donation API Error] Delete failed:", err);
      HelpunityNotify.toast("Could not delete donation.", "danger");
    }
  }

  async function setStatus(id, status) {
    const token = getAuthToken();
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    try {
      console.log(`[Donation API] Setting status of ${id} to ${status}...`);
      const response = await fetch(`/api/donations/${id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ status })
      });

      if (!response.ok) throw new Error("Failed to update status");

      HelpunityNotify.toast(`Donation status updated to ${status}.`, "ok");
      
      if (window.HelpunityData && typeof window.HelpunityData.loadDataFromBackend === "function") {
        await window.HelpunityData.loadDataFromBackend();
      } else {
        render();
      }
    } catch (err) {
      console.error("[Donation API Error] Status change failed:", err);
      HelpunityNotify.toast("Could not update donation status.", "danger");
    }
  }

  function filters() {
    return {
      q: document.querySelector("#searchInput") && document.querySelector("#searchInput").value,
      region: document.querySelector("#regionFilter") && document.querySelector("#regionFilter").value,
      category: document.querySelector("#categoryFilter") && document.querySelector("#categoryFilter").value,
      status: document.querySelector("#statusFilter") && document.querySelector("#statusFilter").value,
      urgency: document.querySelector("#urgencyFilter") && document.querySelector("#urgencyFilter").value
    };
  }

  function render() {
    const target = document.querySelector("#donationTable");
    if (!target) return;
    const user = HelpunityUtils.currentUser();
    let records = HelpunityData.get("donations");
    if (document.body.dataset.mine === "true" && user) records = records.filter((item) => item.userId === user.id);
    records = HelpunityUtils.filterRecords(records, filters());
    target.innerHTML = `<table><thead><tr><th>Item</th><th>Category</th><th>Region</th><th>Qty</th><th>Match</th><th>Status</th><th>Actions</th></tr></thead><tbody>` +
      records.map((item) => {
        const ngo = HelpunityUtils.findById("ngos", item.ngoId);
        const vol = HelpunityUtils.findById("volunteers", item.volunteerId);
        return `<tr>
          <td><strong>${item.itemName}</strong><div class="muted">${item.description || ""}</div>${item.image ? `<img class="image-preview" src="${item.image}" alt="${item.itemName}">` : ""}</td>
          <td>${item.category}<br>${HelpunityUtils.priorityPill(item.urgency)}</td>
          <td>${item.region}</td>
          <td>${item.quantity}<div class="muted">${HelpunityUtils.peopleHelped(item.quantity)} people</div></td>
          <td>${ngo ? ngo.name : "No NGO yet"}<div class="muted">${vol ? vol.name : "No volunteer yet"}</div></td>
          <td>${HelpunityUtils.statusPill(item.status)}</td>
          <td class="toolbar"><button class="tiny-btn" onclick="HelpunityDonation.edit('${item.id}')">Edit</button><button class="tiny-btn" onclick="HelpunityDonation.setStatus('${item.id}','Completed')">Complete</button><button class="tiny-btn" onclick="HelpunityDonation.remove('${item.id}')">Delete</button></td>
        </tr>`;
      }).join("") + `</tbody></table>`;
  }

  function init() {
    const form = document.querySelector("#donationForm");
    const image = document.querySelector("#donationImage");
    const preview = document.querySelector("#imagePreview");
    if (form) form.addEventListener("submit", (event) => { event.preventDefault(); save(form); });
    if (image && preview) image.addEventListener("change", () => {
      const file = image.files[0];
      if (!file) return;
      compressImage(file, (dataUrl) => { preview.src = dataUrl; preview.dataset.image = dataUrl; });
    });
    ["#searchInput", "#regionFilter", "#categoryFilter", "#statusFilter", "#urgencyFilter"].forEach((selector) => {
      const el = document.querySelector(selector);
      if (el) el.addEventListener("input", render);
    });

    // Listen for hybrid sync notifications to automatically refresh table values
    document.addEventListener("helpunity-data-loaded", (e) => {
      if (e.detail.collection === "donations" || e.detail.collection === "ngos" || e.detail.collection === "volunteers") {
        render();
      }
    });

    render();
  }
  document.addEventListener("DOMContentLoaded", init);
  window.HelpunityDonation = { render, edit, remove, setStatus };
})();
