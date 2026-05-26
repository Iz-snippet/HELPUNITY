/**
 * NGO Routes
 */
const express = require("express");
const router = express.Router();
const { getNgos, getNgoById, updateNgo } = require("../controllers/ngoController");
const { protect } = require("../middleware/authMiddleware");

router.route("/")
  .get(getNgos);

router.route("/:id")
  .get(getNgoById)
  .put(protect, updateNgo);

module.exports = router;
