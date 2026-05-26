/**
 * Request Routes
 */
const express = require("express");
const router = express.Router();
const {
  getRequests,
  createRequest,
  updateRequest,
  deleteRequest
} = require("../controllers/requestController");
const { protect, authorize } = require("../middleware/authMiddleware");

router.route("/")
  .get(getRequests)
  .post(createRequest);

router.route("/:id")
  .put(protect, updateRequest)
  .delete(protect, authorize("Admin"), deleteRequest);

module.exports = router;
