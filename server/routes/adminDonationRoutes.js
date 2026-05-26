/**
 * Admin Donation Management Routes
 */
const express = require("express");
const router = express.Router();
const {
  getAllDonations,
  getDonationDetails,
  approveDonation,
  rejectDonation,
  assignVolunteer,
  assignNGO,
  updateDeliveryStatus,
  getAvailableVolunteers,
  getNGOsForAssignment,
  getDonationStats
} = require("../controllers/adminDonationController");
const { protect, authorize } = require("../middleware/authMiddleware");

// All admin donation routes require authentication and admin role
router.use(protect);
router.use(authorize("Admin"));

// Donation management endpoints
router.get("/", getAllDonations);
router.get("/stats/summary", getDonationStats);
router.get("/:id", getDonationDetails);

// Approval workflow
router.put("/:id/approve", approveDonation);
router.put("/:id/reject", rejectDonation);

// Assignment workflow
router.put("/:id/assign-volunteer", assignVolunteer);
router.put("/:id/assign-ngo", assignNGO);

// Status management
router.put("/:id/status", updateDeliveryStatus);

// Helper endpoints for assignment UI
router.get("/volunteers/available", getAvailableVolunteers);
router.get("/ngos/for-assignment", getNGOsForAssignment);

module.exports = router;
