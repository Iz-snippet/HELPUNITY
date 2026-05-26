/**
 * Request Mongoose Model Schema
 */
const mongoose = require("mongoose");

const requestSchema = new mongoose.Schema(
  {
    requesterName: {
      type: String,
      required: true,
      default: "Community representative"
    },
    category: {
      type: String,
      required: true,
      default: "Food"
    },
    region: {
      type: String,
      required: true
    },
    description: {
      type: String,
      required: true
    },
    urgency: {
      type: String,
      required: true,
      enum: ["Low", "Medium", "High"],
      default: "Medium"
    },
    status: {
      type: String,
      required: true,
      enum: ["Pending", "Pickup Assigned", "Accepted", "Completed"],
      default: "Pending"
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

const Request = mongoose.model("Request", requestSchema);
module.exports = Request;
