/**
 * Donation Routes
 */
const express = require("express");
const router = express.Router();
const { getDonations, createDonation, updateDonation, deleteDonation } = require("../controllers/donationController");
const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

// Public list & filter endpoint
router.get("/", getDonations);

// Protected endpoints
router.post("/", protect, upload.single("image"), createDonation);
router.put("/:id", protect, updateDonation);
router.delete("/:id", protect, deleteDonation);

module.exports = router;
