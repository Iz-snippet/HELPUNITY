/**
 * Volunteer Routes
 */
const express = require("express");
const router = express.Router();
const { getVolunteers, updateVolunteer } = require("../controllers/volunteerController");
const { protect } = require("../middleware/authMiddleware");

router.route("/")
  .get(getVolunteers);

router.route("/:id")
  .put(protect, updateVolunteer);

module.exports = router;
