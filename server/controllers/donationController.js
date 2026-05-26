/**
 * Donation Controller
 */
const Donation = require("../models/Donation");
const NGO = require("../models/NGO");
const Volunteer = require("../models/Volunteer");
const socketHandler = require("../sockets/socketHandler");

// @desc    Get all donations (with optional filters)
// @route   GET /api/donations
// @access  Public (or Protected depending on client design)
const getDonations = async (req, res, next) => {
  try {
    const filters = {};

    // Apply filtering based on query params
    if (req.query.userId) filters.userId = req.query.userId;
    if (req.query.category) filters.category = req.query.category;
    if (req.query.region) filters.region = req.query.region;
    if (req.query.status) filters.status = req.query.status;
    if (req.query.urgency) filters.urgency = req.query.urgency;
    if (req.query.ngoId) filters.ngoId = req.query.ngoId;
    if (req.query.volunteerId) filters.volunteerId = req.query.volunteerId;

    let donations = await Donation.find(filters).sort({ createdAt: -1 });

    // Handle full-text search fallback
    if (req.query.q) {
      const search = req.query.q.toLowerCase();
      donations = donations.filter((item) => {
        return (
          item.itemName.toLowerCase().includes(search) ||
          (item.description && item.description.toLowerCase().includes(search))
        );
      });
    }

    res.json(donations);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new donation
// @route   POST /api/donations
// @access  Private (Registered Donors/NGOs/Admins)
const createDonation = async (req, res, next) => {
  try {
    const { itemName, category, quantity, region, urgency, description, pickupAddress, contact, expiryDate } = req.body;

    if (!itemName || !quantity || !pickupAddress || !contact || !category || !urgency || !region) {
      res.status(400);
      throw new Error("Please complete all required fields");
    }

    // Set image path if a file was uploaded, otherwise default to empty string
    let imageUrl = "";
    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
    }

    const donation = await Donation.create({
      userId: req.user._id,
      itemName,
      category,
      quantity: Number(quantity),
      region,
      urgency,
      description: description || "",
      pickupAddress,
      contact,
      expiryDate: expiryDate ? new Date(expiryDate) : null,
      image: imageUrl,
      status: "Pending"
    });

    // Auto-match NGO based on region or specialization (Simple priority system)
    const matchingNgo = await NGO.findOne({
      specialization: category,
      region: region
    });

    if (matchingNgo) {
      donation.ngoId = matchingNgo._id.toString();
      donation.status = "Pickup Assigned";
      await donation.save();
    }

    // Broadcast Socket.IO event for real-time updates
    socketHandler.broadcastDonation(donation);
    socketHandler.broadcastNotification({
      title: "New Donation Registered",
      message: `${quantity}x ${itemName} donated in ${region}.`
    });

    res.status(201).json(donation);
  } catch (error) {
    next(error);
  }
};

// @desc    Update donation details (status, assigned NGO or Volunteer)
// @route   PUT /api/donations/:id
// @access  Private
const updateDonation = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      res.status(404);
      throw new Error("Donation record not found");
    }

    // Update fields if provided
    if (req.body.itemName) donation.itemName = req.body.itemName;
    if (req.body.category) donation.category = req.body.category;
    if (req.body.quantity) donation.quantity = Number(req.body.quantity);
    if (req.body.region) donation.region = req.body.region;
    if (req.body.urgency) donation.urgency = req.body.urgency;
    if (req.body.description) donation.description = req.body.description;
    if (req.body.pickupAddress) donation.pickupAddress = req.body.pickupAddress;
    if (req.body.contact) donation.contact = req.body.contact;
    if (req.body.expiryDate) donation.expiryDate = new Date(req.body.expiryDate);
    if (req.body.ngoId !== undefined) donation.ngoId = req.body.ngoId;
    if (req.body.volunteerId !== undefined) donation.volunteerId = req.body.volunteerId;

    if (req.body.status) {
      donation.status = req.body.status;
      
      // If completed, broadcast notification
      if (req.body.status === "Completed") {
        // Award points to volunteer if assigned
        if (donation.volunteerId) {
          const volunteer = await Volunteer.findById(donation.volunteerId);
          if (volunteer) {
            volunteer.points += 50;
            volunteer.tasksCompleted += 1;
            if (volunteer.points >= 200 && !volunteer.badges.includes("Active Helper")) {
              volunteer.badges.push("Active Helper");
            }
            await volunteer.save();
            socketHandler.broadcastVolunteerUpdate(volunteer);
          }
        }
      }
      
      socketHandler.broadcastNotification({
        title: "Donation Status Updated",
        message: `Donation '${donation.itemName}' is now ${donation.status}.`
      });
    }

    const updatedDonation = await donation.save();
    res.json(updatedDonation);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a donation
// @route   DELETE /api/donations/:id
// @access  Private
const deleteDonation = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      res.status(404);
      throw new Error("Donation record not found");
    }

    // Only allow donation creator or Admin to delete
    if (donation.userId.toString() !== req.user._id.toString() && req.user.role !== "Admin") {
      res.status(403);
      throw new Error("You do not have permission to delete this donation");
    }

    await Donation.deleteOne({ _id: req.params.id });
    res.json({ message: "Donation record successfully deleted" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDonations,
  createDonation,
  updateDonation,
  deleteDonation
};
