/**
 * Volunteer Mongoose Model Schema
 */
const mongoose = require("mongoose");

const volunteerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    region: {
      type: String,
      required: true
    },
    available: {
      type: Boolean,
      default: true
    },
    points: {
      type: Number,
      default: 0
    },
    badges: {
      type: [String],
      default: []
    },
    tasksCompleted: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

const Volunteer = mongoose.model("Volunteer", volunteerSchema);
module.exports = Volunteer;
