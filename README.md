# 🚀 HELPUNITY Full-Stack Setup Guide

Welcome to the full-stack version of **HELPUNITY**, the professional humanitarian and community help platform! 

The project has been safely upgraded from a frontend-only prototype into a modular, production-ready full-stack application utilizing Node.js, Express.js, MongoDB (Mongoose), Socket.IO for real-time events, and Multer for secure donation image uploads.

---

## 📂 Project Architecture

The codebase is split into two cleanly separated folders inside the root `community/` directory:

```text
community/
│
├── client/                      # 💻 Frontend Assets (HTML, CSS, JS)
│   ├── css/                     # Sleek stylesheets (style.css, theme-dark, progress bars)
│   ├── js/                      # App logic (auth.js, donation.js, data.js for state management)
│   └── *.html                   # Application pages (index, register, dashboard, donor, ngo, volunteer, admin)
│
├── server/                      # ⚙️ Backend API Server (Node & Express)
│   ├── config/                  # Database connections (db.js)
│   ├── controllers/             # Endpoint logical handlers (auth, donation, emergency, ngo, volunteer)
│   ├── middleware/              # Auth guard, error catcher, Multer upload config
│   ├── models/                  # Mongoose MongoDB models (User, Donation, Emergency, NGO, Volunteer, Log)
│   ├── routes/                  # Express REST routes (auth, donations, emergencies, ngos, volunteers, admin)
│   ├── sockets/                 # Real-time event handler (socketHandler.js)
│   ├── uploads/                 # Storage folder for uploaded images
│   └── utils/                   # Helper functions (generateToken.js for JWT)
│
├── .env                         # Secret environment keys
├── .gitignore                   # Files excluded from git
├── package.json                 # Project dependencies & npm scripts
└── README.md                    # This instructions file
```

---

## 🛠️ Installation & Getting Started

### 1. Prerequisites
- **Node.js** (v16.x or higher installed)
- **MongoDB** (A local database running on port `27017` or a MongoDB Atlas Cloud connection)

### 2. Dependency Installation
Navigate to the `community/` folder in your terminal and run:
```bash
npm install
```
*This command will install Express, Mongoose, Socket.IO, JWT, Bcrypt, Multer, Morgan, and Nodemon.*

### 3. Environment Setup
A `.env` file has been created at the root level. Customize its parameters if needed:
```env
PORT=5000
MONGO_URI=mongodb+srv://admin:admin123@cluster0.helpunity.mongodb.net/helpunity?retryWrites=true&w=majority
JWT_SECRET=supersecret_helpunity_key_12345
NODE_ENV=development
```
> [!TIP]
> **Resilient Database Fallback:**
> If the remote MongoDB Atlas server is not reachable, the server will automatically fall back to your local MongoDB instance (`mongodb://127.0.0.1:27017/helpunity`). If that also fails, the backend will gracefully run in **Offline mode**, allowing the frontend to fully function using LocalStorage cache.

---

## ⚡ Execution Commands

Run these scripts from the `community/` directory:

| Script | Command | Purpose |
|:---|:---|:---|
| **`npm run dev`** | `nodemon server/server.js` | Starts server with automated file watching (Nodemon) for developer iteration. |
| **`npm run server`** | `nodemon server/server.js` | Alias for Nodemon server startup. |
| **`npm start`** | `node server/server.js` | Starts Express in static production mode without Nodemon. |

Open **[http://localhost:5000](http://localhost:5000)** in your web browser. The system will serve the frontend automatically.

---

## 🔄 Hybrid Sync Engine (Gradual Migration)

To achieve **zero breaking changes** to the existing frontend, we implemented a custom **Hybrid State Synchronizer** inside `client/js/data.js`:
- **Read Speed (Sync Cache):** LocalStorage is preserved as a lightning-fast local cache. Pages continue to pull collections (e.g. `HelpunityData.get("donations")`) synchronously to prevent UI freezes.
- **Background Hydration:** On startup, the client queries `/api/donations`, `/api/emergencies`, `/api/ngos`, `/api/volunteers`, hydrates the LocalStorage cache, and triggers a custom `helpunity-data-loaded` event to instantly refresh lists when the server responds.
- **Dynamic POST/PUT/DELETE:** Local actions automatically run async background API calls (`fetch()`) to save changes permanently to the MongoDB database.

---

## 🔒 Security Integrations
1. **Password Encryption:** User passwords are never saved in plain text. A Mongoose pre-save hook encrypts them using standard **Bcrypt.js** (10 salt rounds).
2. **REST API Authorization:** Protected routes (like donation uploads or status changes) require a valid `Bearer JWT` token. Token generation is handled securely via `jsonwebtoken`.
3. **Role Enforcement:** Route access can be limited to specific groups (e.g., `/api/admin` requires `Admin` status, NGO updates require `NGO` status) using custom middleware.

---

## 🌐 Real-time Alerts with Socket.IO

Real-time notifications are broadcast across the network automatically:
- **Emergency Reports:** Broadcasting citizen emergencies to the volunteer and NGO channels in real-time.
- **Matches and Points:** Real-time gamified volunteer level-up and points updates.
- **Socket helpers:** Easily custom-triggered from the backend `socketHandler.js` using `broadcastEmergency(data)`.

---

## ☁️ Deployment Instructions

### 1. MongoDB Atlas Setup
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a Database User with read/write access.
3. Whitelist access IP address `0.0.0.0/0` (Allow Access from Anywhere).
4. Copy the connection string and insert it into your `.env` as `MONGO_URI`.

### 2. Render Deployment (Express Server + Static Frontend)
1. Link your GitHub Repository to [Render](https://render.com).
2. Create a **Web Service**.
3. Configure settings:
   - **Root Directory:** `community`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. In **Environment Variables**, add:
   - `PORT`: `5000`
   - `MONGO_URI`: *Your Atlas Connection URL*
   - `JWT_SECRET`: *Your Secret Key*
   - `NODE_ENV`: `production`

---

## 🎓 Support & Troubleshooting
- **Local Fallback Mode:** If the server says `[Database Offline] Backend is running in offline mode`, double check if you have a local MongoDB service started on your computer (`mongod`).
- **Multer Upload File Size:** Multer limits individual image uploads to a generous **5MB** boundary. Larger images will be rejected.
