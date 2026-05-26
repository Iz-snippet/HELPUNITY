/**
 * HELPUNITY Main Application Server Entry Point
 */
const express = require("express");
const http = require("http");
const path = require("path");
const cors = require("cors");
const dotenv = require("dotenv");

// Load Environment variables from .env
dotenv.config();

const connectDB = async () => {
  // Import db connection helper
  const connect = require("./config/db");
  await connect();
};

// Start Express Application
const app = express();
const server = http.createServer(app);

// Initialize Socket.IO Handler
const socketHandler = require("./sockets/socketHandler");
socketHandler.init(server);

// Logging middleware in development mode
if (process.env.NODE_ENV !== "production") {
  const morgan = require("morgan");
  app.use(morgan("dev"));
}

// standard Express middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve Uploaded Images statically
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API Route Registrations
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/donations", require("./routes/donationRoutes"));
app.use("/api/events", require("./routes/eventRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/emergencies", require("./routes/emergencyRoutes"));
app.use("/api/ngos", require("./routes/ngoRoutes"));
app.use("/api/volunteers", require("./routes/volunteerRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/admin/donations", require("./routes/adminDonationRoutes"));
app.use("/api/requests", require("./routes/requestRoutes"));

// Serve Frontend client statically
app.use(express.static(path.join(__dirname, "..", "client")));

// Fallback to client homepage or index.html for undefined routes
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "client", "index.html"));
});

// Import global error handlers
const { notFound, errorHandler } = require("./middleware/errorMiddleware");
app.use(notFound);
app.use(errorHandler);

// Establish database connection and start listening
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    server.listen(PORT, () => {
      console.log(`[Server] Express server running in ${process.env.NODE_ENV || "development"} mode on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error(`[Server Launch Error] Failed to boot: ${error.message}`);
  }
};

startServer();
