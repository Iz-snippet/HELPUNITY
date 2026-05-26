/**
 * NGO Controller
 */
const NGO = require("../models/NGO");

// @desc    Get all NGOs
// @route   GET /api/ngos
// @access  Public
const getNgos = async (req, res, next) => {
  try {
    const ngos = await NGO.find({}).populate("ownerUserId", "name email phone");
    res.json(ngos);
  } catch (error) {
    next(error);
  }
};

// @desc    Get NGO details by ID
// @route   GET /api/ngos/:id
// @access  Public
const getNgoById = async (req, res, next) => {
  try {
    const ngo = await NGO.findById(req.params.id).populate("ownerUserId", "name email phone");
    if (!ngo) {
      res.status(404);
      throw new Error("NGO record not found");
    }
    res.json(ngo);
  } catch (error) {
    next(error);
  }
};

// @desc    Update NGO parameters
// @route   PUT /api/ngos/:id
// @access  Private (NGO owner or Admin)
const updateNgo = async (req, res, next) => {
  try {
    const ngo = await NGO.findById(req.params.id);

    if (!ngo) {
      res.status(404);
      throw new Error("NGO record not found");
    }

    // Authorization: Owner or Admin
    if (ngo.ownerUserId.toString() !== req.user._id.toString() && req.user.role !== "Admin") {
      res.status(403);
      throw new Error("You do not have permission to update this NGO profile");
    }

    if (req.body.name) ngo.name = req.body.name;
    if (req.body.region) ngo.region = req.body.region;
    if (req.body.specialization) ngo.specialization = req.body.specialization;
    
    // Only Admin can verify or modify NGO score
    if (req.user.role === "Admin") {
      if (req.body.verified !== undefined) ngo.verified = req.body.verified;
      if (req.body.score !== undefined) ngo.score = Number(req.body.score);
    }

    const updatedNgo = await ngo.save();
    res.json(updatedNgo);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNgos,
  getNgoById,
  updateNgo
};
