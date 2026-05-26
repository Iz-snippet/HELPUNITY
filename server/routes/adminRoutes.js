/**
 * Admin Routes
 */
const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Donation = require("../models/Donation");
const Emergency = require("../models/Emergency");
const NGO = require("../models/NGO");
const Volunteer = require("../models/Volunteer");
const Request = require("../models/Request");
const Log = require("../models/Log");
const { protect, authorize } = require("../middleware/authMiddleware");

// Enforce admin-only access for all endpoints in this file
router.use(protect);
router.use(authorize("Admin"));

// @desc    Get system-wide metrics and KPIs for the dashboard
// @route   GET /api/admin/metrics
router.get("/metrics", async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalDonations = await Donation.countDocuments();
    const totalEmergencies = await Emergency.countDocuments();
    const totalNgos = await NGO.countDocuments();
    const totalVolunteers = await Volunteer.countDocuments();
    const totalRequests = await Request.countDocuments();

    // Group donations by status
    const pendingDonations = await Donation.countDocuments({ status: "Pending" });
    const completedDonations = await Donation.countDocuments({ status: "Completed" });

    // Group emergencies by status
    const escalatedEmergencies = await Emergency.countDocuments({ status: "Escalated" });
    const resolvedEmergencies = await Emergency.countDocuments({ status: "Resolved" });

    res.json({
      users: totalUsers,
      donations: totalDonations,
      emergencies: totalEmergencies,
      ngos: totalNgos,
      volunteers: totalVolunteers,
      requests: totalRequests,
      donationsSummary: { pending: pendingDonations, completed: completedDonations },
      emergenciesSummary: { escalated: escalatedEmergencies, resolved: resolvedEmergencies }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get all users list
// @route   GET /api/admin/users
router.get("/users", async (req, res, next) => {
  try {
    const users = await User.find({}).select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    next(error);
  }
});

// @desc    Modify user status (Active/Banned)
// @route   PUT /api/admin/users/:id/status
router.put("/users/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status || !["Active", "Banned"].includes(status)) {
      res.status(400);
      throw new Error("Invalid status update provided");
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error("User record not found");
    }

    user.status = status;
    await user.save();

    await Log.create({
      message: `User status of ${user.name} changed to ${status} by admin`,
      targetId: user._id.toString()
    });

    res.json({ message: `User status successfully updated to ${status}`, user });
  } catch (error) {
    next(error);
  }
});

// @desc    Get all system logs
// @route   GET /api/admin/logs
router.get("/logs", async (req, res, next) => {
  try {
    const logs = await Log.find({}).sort({ createdAt: -1 }).limit(100);
    res.json(logs);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
