/**
 * Volunteer Controller
 */
const Volunteer = require("../models/Volunteer");

// @desc    Get all volunteers (useful for leaderboards)
// @route   GET /api/volunteers
// @access  Public
const getVolunteers = async (req, res, next) => {
  try {
    const volunteers = await Volunteer.find({}).sort({ points: -1 }).populate("userId", "name email phone region");
    res.json(volunteers);
  } catch (error) {
    next(error);
  }
};

// @desc    Update volunteer details (e.g., availability)
// @route   PUT /api/volunteers/:id
// @access  Private (Volunteer owner or Admin)
const updateVolunteer = async (req, res, next) => {
  try {
    const volunteer = await Volunteer.findById(req.params.id);

    if (!volunteer) {
      res.status(404);
      throw new Error("Volunteer profile not found");
    }

    // Authorization: User profile owner or Admin
    if (volunteer.userId.toString() !== req.user._id.toString() && req.user.role !== "Admin") {
      res.status(403);
      throw new Error("You do not have permission to edit this volunteer profile");
    }

    if (req.body.available !== undefined) volunteer.available = req.body.available;
    if (req.body.region) volunteer.region = req.body.region;
    
    // Only Admin can adjust points or grant custom badges
    if (req.user.role === "Admin") {
      if (req.body.points !== undefined) volunteer.points = Number(req.body.points);
      if (req.body.badges) volunteer.badges = req.body.badges;
      if (req.body.tasksCompleted !== undefined) volunteer.tasksCompleted = Number(req.body.tasksCompleted);
    }

    const updatedVolunteer = await volunteer.save();
    res.json(updatedVolunteer);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getVolunteers,
  updateVolunteer
};
