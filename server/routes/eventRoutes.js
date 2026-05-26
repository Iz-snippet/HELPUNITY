/**
 * Event Routes
 */
const express = require("express");
const router = express.Router();
const {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  registerForEvent,
  unregisterFromEvent,
  saveEvent,
  unsaveEvent,
  getSavedEvents
} = require("../controllers/eventController");
const { protect, authorize } = require("../middleware/authMiddleware");

// Public routes
router.get("/", getEvents);
router.get("/saved/my-events", protect, getSavedEvents);
router.get("/:id", getEventById);

// Protected routes for registered users
router.post("/:id/register", protect, registerForEvent);
router.post("/:id/unregister", protect, unregisterFromEvent);
router.post("/:id/save", protect, saveEvent);
router.post("/:id/unsave", protect, unsaveEvent);

// Protected routes for Admin/NGO
router.post("/", protect, authorize("Admin", "NGO"), createEvent);
router.put("/:id", protect, authorize("Admin", "NGO"), updateEvent);
router.delete("/:id", protect, authorize("Admin", "NGO"), deleteEvent);

module.exports = router;
