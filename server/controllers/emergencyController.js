/**
 * Emergency Controller
 */
const Emergency = require("../models/Emergency");
const socketHandler = require("../sockets/socketHandler");

// @desc    Get all active or sorted emergencies
// @route   GET /api/emergencies
// @access  Public
const getEmergencies = async (req, res, next) => {
  try {
    const filters = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.region) filters.region = req.query.region;

    const emergencies = await Emergency.find(filters).sort({ createdAt: -1 });
    res.json(emergencies);
  } catch (error) {
    next(error);
  }
};

// @desc    Report a new emergency case
// @route   POST /api/emergencies
// @access  Public (Anyone can report emergencies for rapid response)
const reportEmergency = async (req, res, next) => {
  try {
    const { type, region, description, contact, urgency } = req.body;

    if (!type || !region || !description || !contact) {
      res.status(400);
      throw new Error("Please complete all required emergency fields");
    }

    const emergency = await Emergency.create({
      type,
      region,
      description,
      contact,
      urgency: urgency || "High",
      status: "Pending"
    });

    // Broadcast real-time alert via Socket.IO
    socketHandler.broadcastEmergency(emergency);
    socketHandler.broadcastNotification({
      title: `CRITICAL ALERT: ${type} in ${region}`,
      message: description
    });

    res.status(201).json(emergency);
  } catch (error) {
    next(error);
  }
};

// @desc    Update emergency details (NGO assignment, Volunteer assignment, Status)
// @route   PUT /api/emergencies/:id
// @access  Private (NGO/Admin/Volunteer)
const updateEmergency = async (req, res, next) => {
  try {
    const emergency = await Emergency.findById(req.params.id);

    if (!emergency) {
      res.status(404);
      throw new Error("Emergency record not found");
    }

    if (req.body.status) emergency.status = req.body.status;
    if (req.body.urgency) emergency.urgency = req.body.urgency;
    if (req.body.ngoId !== undefined) emergency.ngoId = req.body.ngoId;
    if (req.body.volunteerId !== undefined) emergency.volunteerId = req.body.volunteerId;

    const updatedEmergency = await emergency.save();

    // Notify of updates
    socketHandler.broadcastNotification({
      title: `Emergency Update`,
      message: `${emergency.type} emergency in ${emergency.region} is now ${emergency.status}.`
    });

    res.json(updatedEmergency);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEmergencies,
  reportEmergency,
  updateEmergency
};
