/**
 * Admin Donation Management Controller
 * Handles approval workflow, volunteer assignment, NGO assignment
 */
const Donation = require("../models/Donation");
const User = require("../models/User");
const NGO = require("../models/NGO");
const Notification = require("../models/Notification");
const socketHandler = require("../sockets/socketHandler");

// @desc    Get all donations with approval status
// @route   GET /api/admin/donations
// @access  Private (Admin)
const getAllDonations = async (req, res, next) => {
  try {
    const filters = {};

    if (req.query.approvalStatus) filters.approvalStatus = req.query.approvalStatus;
    if (req.query.deliveryStatus) filters.deliveryStatus = req.query.deliveryStatus;
    if (req.query.region) filters.region = req.query.region;
    if (req.query.urgency) filters.urgency = req.query.urgency;

    const donations = await Donation.find(filters)
      .populate("userId", "name email phone region avatar")
      .populate("assignedVolunteer", "name email phone availability points")
      .populate("assignedNGO", "name region specialization")
      .sort({ createdAt: -1 });

    res.json(donations);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single donation for admin review
// @route   GET /api/admin/donations/:id
// @access  Private (Admin)
const getDonationDetails = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate("userId", "name email phone region avatar")
      .populate("assignedVolunteer", "name email phone availability points completedTasks")
      .populate("assignedNGO", "name region specialization verificationStatus");

    if (!donation) {
      res.status(404);
      throw new Error("Donation not found");
    }

    res.json(donation);
  } catch (error) {
    next(error);
  }
};

// @desc    Approve a donation
// @route   PUT /api/admin/donations/:id/approve
// @access  Private (Admin)
const approveDonation = async (req, res, next) => {
  try {
    const { notes } = req.body;
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      res.status(404);
      throw new Error("Donation not found");
    }

    donation.approvalStatus = "Approved";
    donation.deliveryStatus = "Pending Approval";
    donation.approvalNotes = notes || "";
    donation.approvedAt = new Date();

    await donation.save();

    // Notify donor
    await Notification.create({
      userId: donation.userId,
      type: "Donation Approved",
      title: "Donation Approved",
      message: `Your donation of "${donation.itemName}" has been approved and is being processed.`,
      relatedId: donation._id,
      relatedModel: "Donation",
      priority: "High",
      actionUrl: `/donation/${donation._id}`
    });

    // Emit real-time update
    socketHandler.io.emit("donation:approved", donation);

    res.json({
      success: true,
      message: "Donation approved successfully",
      donation
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject a donation
// @route   PUT /api/admin/donations/:id/reject
// @access  Private (Admin)
const rejectDonation = async (req, res, next) => {
  try {
    const { reason } = req.body;

    if (!reason) {
      res.status(400);
      throw new Error("Rejection reason is required");
    }

    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      res.status(404);
      throw new Error("Donation not found");
    }

    donation.approvalStatus = "Rejected";
    donation.rejectionReason = reason;
    donation.rejectedAt = new Date();

    await donation.save();

    // Notify donor
    await Notification.create({
      userId: donation.userId,
      type: "Donation Rejected",
      title: "Donation Request Rejected",
      message: `Your donation has been rejected. Reason: ${reason}`,
      relatedId: donation._id,
      relatedModel: "Donation",
      priority: "High",
      actionUrl: `/donation/${donation._id}`
    });

    socketHandler.io.emit("donation:rejected", donation);

    res.json({
      success: true,
      message: "Donation rejected",
      donation
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Assign volunteer to donation
// @route   PUT /api/admin/donations/:id/assign-volunteer
// @access  Private (Admin)
const assignVolunteer = async (req, res, next) => {
  try {
    const { volunteerId } = req.body;

    if (!volunteerId) {
      res.status(400);
      throw new Error("Volunteer ID is required");
    }

    const donation = await Donation.findById(req.params.id);
    const volunteer = await User.findById(volunteerId);

    if (!donation) {
      res.status(404);
      throw new Error("Donation not found");
    }

    if (!volunteer) {
      res.status(404);
      throw new Error("Volunteer not found");
    }

    if (volunteer.role !== "Volunteer") {
      res.status(400);
      throw new Error("Selected user is not a volunteer");
    }

    donation.assignedVolunteer = volunteerId;
    donation.deliveryStatus = "Volunteer Assigned";
    await donation.save();

    // Notify volunteer
    await Notification.create({
      userId: volunteerId,
      type: "Volunteer Assigned",
      title: "New Pickup Assignment",
      message: `You have been assigned to pickup "${donation.itemName}" from ${donation.region}`,
      relatedId: donation._id,
      relatedModel: "Donation",
      priority: "High",
      actionUrl: `/donation/${donation._id}`
    });

    // Notify donor
    await Notification.create({
      userId: donation.userId,
      type: "Volunteer Assigned",
      title: "Volunteer Assigned",
      message: `A volunteer has been assigned to collect your donation.`,
      relatedId: donation._id,
      relatedModel: "Donation",
      actionUrl: `/donation/${donation._id}`
    });

    socketHandler.io.emit("donation:volunteerAssigned", donation);

    res.json({
      success: true,
      message: "Volunteer assigned successfully",
      donation
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Assign NGO to donation
// @route   PUT /api/admin/donations/:id/assign-ngo
// @access  Private (Admin)
const assignNGO = async (req, res, next) => {
  try {
    const { ngoId } = req.body;

    if (!ngoId) {
      res.status(400);
      throw new Error("NGO ID is required");
    }

    const donation = await Donation.findById(req.params.id);
    const ngo = await NGO.findById(ngoId);

    if (!donation) {
      res.status(404);
      throw new Error("Donation not found");
    }

    if (!ngo) {
      res.status(404);
      throw new Error("NGO not found");
    }

    donation.assignedNGO = ngoId;
    await donation.save();

    // Notify NGO
    const ngoUsers = await User.find({ _id: ngo.ownerUserId });
    for (let user of ngoUsers) {
      await Notification.create({
        userId: user._id,
        type: "NGO Assigned",
        title: "New Donation Assigned",
        message: `A donation of "${donation.itemName}" has been assigned to your organization.`,
        relatedId: donation._id,
        relatedModel: "Donation",
        actionUrl: `/donation/${donation._id}`
      });
    }

    socketHandler.io.emit("donation:ngoAssigned", donation);

    res.json({
      success: true,
      message: "NGO assigned successfully",
      donation
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update donation delivery status
// @route   PUT /api/admin/donations/:id/status
// @access  Private (Admin/Assigned Volunteer)
const updateDeliveryStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!status) {
      res.status(400);
      throw new Error("Status is required");
    }

    const validStatuses = [
      "Pending Approval",
      "Volunteer Assigned",
      "Pickup In Progress",
      "Delivered",
      "Completed"
    ];

    if (!validStatuses.includes(status)) {
      res.status(400);
      throw new Error("Invalid status");
    }

    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      res.status(404);
      throw new Error("Donation not found");
    }

    const oldStatus = donation.deliveryStatus;
    donation.deliveryStatus = status;

    if (status === "Completed") {
      donation.status = "Completed";
    }

    await donation.save();

    // Notify relevant users
    await Notification.create({
      userId: donation.userId,
      type: "Status Updated",
      title: "Donation Status Updated",
      message: `Your donation status changed from ${oldStatus} to ${status}`,
      relatedId: donation._id,
      relatedModel: "Donation",
      actionUrl: `/donation/${donation._id}`
    });

    if (donation.assignedVolunteer) {
      await Notification.create({
        userId: donation.assignedVolunteer,
        type: "Status Updated",
        title: "Donation Status Updated",
        message: `Status for "${donation.itemName}" changed to ${status}`,
        relatedId: donation._id,
        relatedModel: "Donation",
        actionUrl: `/donation/${donation._id}`
      });
    }

    socketHandler.io.emit("donation:statusUpdated", donation);

    res.json({
      success: true,
      message: "Donation status updated",
      donation
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get available volunteers for assignment
// @route   GET /api/admin/volunteers/available
// @access  Private (Admin)
const getAvailableVolunteers = async (req, res, next) => {
  try {
    const { region } = req.query;

    let filters = {
      role: "Volunteer",
      status: "Active",
      availability: { $ne: "Not Available" }
    };

    if (region) {
      filters.region = region;
    }

    const volunteers = await User.find(filters).select(
      "name email phone region availability points completedTasks avatar skills"
    );

    res.json(volunteers);
  } catch (error) {
    next(error);
  }
};

// @desc    Get NGOs for assignment (with auto-suggestion based on region)
// @route   GET /api/admin/ngos/for-assignment
// @access  Private (Admin)
const getNGOsForAssignment = async (req, res, next) => {
  try {
    const { region, category } = req.query;

    let filters = { status: "Active" };

    if (region) {
      filters.region = region;
    }

    if (category) {
      filters.specialization = category;
    }

    const ngos = await NGO.find(filters).select(
      "name region specialization verificationStatus phone email"
    );

    res.json(ngos);
  } catch (error) {
    next(error);
  }
};

// @desc    Get donation statistics for admin dashboard
// @route   GET /api/admin/donations/stats/summary
// @access  Private (Admin)
const getDonationStats = async (req, res, next) => {
  try {
    const totalDonations = await Donation.countDocuments();
    const pendingApproval = await Donation.countDocuments({
      approvalStatus: "Pending Approval"
    });
    const approved = await Donation.countDocuments({
      approvalStatus: "Approved"
    });
    const rejected = await Donation.countDocuments({
      approvalStatus: "Rejected"
    });
    const completed = await Donation.countDocuments({
      deliveryStatus: "Completed"
    });

    // Group by urgency
    const urgencyBreakdown = await Donation.aggregate([
      {
        $group: {
          _id: "$urgency",
          count: { $sum: 1 }
        }
      }
    ]);

    // Group by region
    const regionBreakdown = await Donation.aggregate([
      {
        $group: {
          _id: "$region",
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      totalDonations,
      approvalStats: {
        pending: pendingApproval,
        approved,
        rejected
      },
      deliveryStats: {
        completed
      },
      urgencyBreakdown,
      regionBreakdown
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllDonations,
  getDonationDetails,
  approveDonation,
  rejectDonation,
  assignVolunteer,
  assignNGO,
  updateDeliveryStatus,
  getAvailableVolunteers,
  getNGOsForAssignment,
  getDonationStats
};
