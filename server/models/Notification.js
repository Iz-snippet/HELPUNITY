/**
 * Notification Mongoose Model Schema
 * For managing real-time and historical notifications
 */
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    type: {
      type: String,
      enum: [
        "Donation Approved",
        "Donation Rejected",
        "Volunteer Assigned",
        "NGO Assigned",
        "Event Created",
        "Event Registered",
        "Pickup Completed",
        "Status Updated",
        "New Assignment",
        "Urgent Update"
      ],
      required: true
    },
    title: {
      type: String,
      required: [true, "Notification title is required"]
    },
    message: {
      type: String,
      required: [true, "Notification message is required"]
    },
    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      description: "ID of related donation, event, volunteer, etc."
    },
    relatedModel: {
      type: String,
      enum: ["Donation", "Event", "Volunteer", "NGO", "User"],
      description: "Type of model the notification is related to"
    },
    read: {
      type: Boolean,
      default: false
    },
    readAt: {
      type: Date,
      default: null
    },
    icon: {
      type: String,
      default: "bell"
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium"
    },
    actionUrl: {
      type: String,
      description: "URL to navigate to when notification is clicked"
    }
  },
  {
    timestamps: true
  }
);

// Index for efficient queries
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ read: 1 });
notificationSchema.index({ userId: 1, read: 1 });

const Notification = mongoose.model("Notification", notificationSchema);
module.exports = Notification;
