/**
 * Notification Routes
 */
const express = require("express");
const router = express.Router();
const {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  createNotification,
  cleanupOldNotifications
} = require("../controllers/notificationController");
const { protect, authorize } = require("../middleware/authMiddleware");

// All notification routes require authentication
router.use(protect);

// User notification endpoints
router.get("/", getNotifications);
router.get("/unread/count", getUnreadCount);
router.put("/:id/read", markAsRead);
router.put("/read/all", markAllAsRead);
router.delete("/:id", deleteNotification);

// Admin-only endpoints
router.post("/create", authorize("Admin"), createNotification);
router.post("/cleanup", authorize("Admin"), cleanupOldNotifications);

module.exports = router;
