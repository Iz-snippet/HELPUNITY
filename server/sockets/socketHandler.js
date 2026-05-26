/**
 * Socket.IO Real-time Events Handler
 */
const { Server } = require("socket.io");

let io = null;

const init = (server) => {
  // Initialize Socket.IO server with CORS enabled
  io = new Server(server, {
    cors: {
      origin: "*", // Allow all client connections
      methods: ["GET", "POST", "PUT", "DELETE"]
    }
  });

  io.on("connection", (socket) => {
    console.log(`[Socket.IO] New client connected: ${socket.id}`);

    // Listen for simple room joins (e.g., role-specific channels)
    socket.on("join_room", (roomName) => {
      socket.join(roomName);
      console.log(`[Socket.IO] Socket ${socket.id} joined room: ${roomName}`);
    });

    socket.on("disconnect", () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });

  console.log("[Socket.IO] Realtime socket server initialized");
  return io;
};

// Real-time helper utilities to broadcast events across different channels
const broadcastEmergency = (emergency) => {
  if (io) {
    io.emit("emergency_alert", emergency);
    console.log(`[Socket.IO Broadcast] Emergency broadcasted: ${emergency.type}`);
  }
};

const broadcastDonation = (donation) => {
  if (io) {
    io.emit("donation_notification", donation);
    console.log(`[Socket.IO Broadcast] Donation broadcasted: ${donation.itemName}`);
  }
};

const broadcastVolunteerUpdate = (volunteer) => {
  if (io) {
    io.emit("volunteer_update", volunteer);
    console.log(`[Socket.IO Broadcast] Volunteer points updated: ${volunteer.name}`);
  }
};

const broadcastNotification = (notification) => {
  if (io) {
    io.emit("notification", notification);
    console.log(`[Socket.IO Broadcast] Notification broadcasted: ${notification.title}`);
  }
};

module.exports = {
  init,
  get io() { return io; },
  broadcastEmergency,
  broadcastDonation,
  broadcastVolunteerUpdate,
  broadcastNotification
};
