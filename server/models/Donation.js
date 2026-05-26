/**
 * Donation Mongoose Model Schema
 */
const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    itemName: {
      type: String,
      required: [true, "Item name is required"],
      trim: true
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      default: "Food"
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"]
    },
    region: {
      type: String,
      required: [true, "Region is required"]
    },
    urgency: {
      type: String,
      required: [true, "Urgency level is required"],
      enum: ["Low", "Medium", "High"],
      default: "Medium"
    },
    status: {
      type: String,
      required: true,
      enum: ["Pending", "Pickup Assigned", "Delivered", "Completed"],
      default: "Pending"
    },
    // New admin approval workflow
    approvalStatus: {
      type: String,
      enum: ["Pending Approval", "Approved", "Rejected"],
      default: "Pending Approval"
    },
    deliveryStatus: {
      type: String,
      enum: ["Pending Approval", "Volunteer Assigned", "Pickup In Progress", "Delivered", "Completed"],
      default: "Pending Approval"
    },
    description: {
      type: String,
      trim: true
    },
    pickupAddress: {
      type: String,
      required: [true, "Pickup address is required"]
    },
    contact: {
      type: String,
      required: [true, "Contact number is required"]
    },
    expiryDate: {
      type: Date
    },
    image: {
      type: String,
      default: ""
    },
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NGO",
      default: null
    },
    assignedNGO: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NGO",
      default: null
    },
    volunteerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    assignedVolunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    rejectionReason: {
      type: String,
      default: ""
    },
    approvalNotes: {
      type: String,
      default: ""
    },
    approvedAt: {
      type: Date,
      default: null
    },
    rejectedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Virtual field for 'title' to match standard terminology while maintaining frontend 'itemName' compatibility
donationSchema.virtual("title").get(function () {
  return this.itemName;
});

donationSchema.virtual("donor").get(function () {
  return this.userId;
});

// Configure schemas to include virtuals when returning JSON
donationSchema.set("toJSON", { virtuals: true });
donationSchema.set("toObject", { virtuals: true });

const Donation = mongoose.model("Donation", donationSchema);
module.exports = Donation;
