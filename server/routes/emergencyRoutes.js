/**
 * Emergency Routes
 */
const express = require("express");
const router = express.Router();
const { getEmergencies, reportEmergency, updateEmergency } = require("../controllers/emergencyController");
const { protect } = require("../middleware/authMiddleware");

router.route("/")
  .get(getEmergencies)
  .post(reportEmergency);

router.route("/:id")
  .put(protect, updateEmergency);

module.exports = router;
