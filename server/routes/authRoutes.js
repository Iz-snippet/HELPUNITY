/**
 * Authentication Routes
 */
const express = require("express");
const router = express.Router();
const { registerUser, loginUser, getCurrentUser } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

// Public endpoints
router.post("/register", registerUser);
router.post("/login", loginUser);

// Protected endpoints
router.get("/me", protect, getCurrentUser);

module.exports = router;
