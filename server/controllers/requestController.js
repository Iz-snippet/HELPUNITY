/**
 * Request Controller
 * Manages community help requests
 */
const Request = require("../models/Request");
const NGO = require("../models/NGO");
const Volunteer = require("../models/Volunteer");

// @desc    Get all requests (with optional filters)
// @route   GET /api/requests
// @access  Public
const getRequests = async (req, res, next) => {
  try {
    const filters = {};
    if (req.query.region) filters.region = req.query.region;
    if (req.query.category) filters.category = req.query.category;
    if (req.query.status) filters.status = req.query.status;

    const requests = await Request.find(filters).sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new help request
// @route   POST /api/requests
// @access  Public (Community members can request help)
const createRequest = async (req, res, next) => {
  try {
    const { requesterName, category, region, description, urgency } = req.body;

    if (!region || !description || !category) {
      res.status(400);
      throw new Error("Please provide category, region, and description");
    }

    const request = await Request.create({
      requesterName: requesterName || "Community representative",
      category,
      region,
      description,
      urgency: urgency || "Medium",
      status: "Pending"
    });

    res.status(201).json(request);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a request (status, assigned NGO or Volunteer)
// @route   PUT /api/requests/:id
// @access  Private (NGO/Admin/Volunteer)
const updateRequest = async (req, res, next) => {
  try {
    const request = await Request.findById(req.params.id);

    if (!request) {
      res.status(404);
      throw new Error("Request not found");
    }

    if (req.body.status) request.status = req.body.status;
    if (req.body.ngoId !== undefined) request.ngoId = req.body.ngoId;
    if (req.body.volunteerId !== undefined) request.volunteerId = req.body.volunteerId;

    const updatedRequest = await request.save();
    res.json(updatedRequest);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a request
// @route   DELETE /api/requests/:id
// @access  Private (Admin)
const deleteRequest = async (req, res, next) => {
  try {
    const request = await Request.findById(req.params.id);

    if (!request) {
      res.status(404);
      throw new Error("Request not found");
    }

    await Request.deleteOne({ _id: req.params.id });
    res.json({ message: "Request removed" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRequests,
  createRequest,
  updateRequest,
  deleteRequest
};
