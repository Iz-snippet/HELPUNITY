/**
 * Emergency Mongoose Model Schema
 */
const mongoose = require("mongoose");

const emergencySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: [true, "Emergency type is required"],
      trim: true
    },
    region: {
      type: String,
      required: [true, "Region is required"]
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true
    },
    contact: {
      type: String,
      required: [true, "Contact info is required"]
    },
    status: {
      type: String,
      required: true,
      enum: ["Escalated", "Responding", "Resolved", "Pending"],
      default: "Pending"
    },
    urgency: {
      type: String,
      required: true,
      enum: ["Low", "Medium", "High"],
      default: "High"
    },
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NGO",
      default: null
    },
    volunteerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  {
    timestamps: true
  }
);

const Emergency = mongoose.model("Emergency", emergencySchema);
module.exports = Emergency;
