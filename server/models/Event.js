/**
 * Event Mongoose Model Schema
 * For managing community events, volunteer drives, fundraisers, etc.
 */
const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true
    },
    category: {
      type: String,
      required: [true, "Event category is required"],
      enum: [
        "Food Distribution",
        "Blood Donation",
        "Flood Relief",
        "Awareness Campaign",
        "Volunteer Meetup",
        "Fundraising",
        "Medical Camp",
        "Education Drive",
        "Community Cleanup",
        "Other"
      ]
    },
    description: {
      type: String,
      required: [true, "Event description is required"],
      trim: true
    },
    image: {
      type: String,
      default: ""
    },
    location: {
      type: String,
      required: [true, "Event location is required"],
      trim: true
    },
    region: {
      type: String,
      required: [true, "Region is required"]
    },
    organizerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    organizerName: {
      type: String,
      required: [true, "Organizer name is required"]
    },
    contactInfo: {
      type: String,
      required: [true, "Contact info is required"]
    },
    eventDate: {
      type: Date,
      required: [true, "Event date is required"]
    },
    eventTime: {
      type: String,
      required: [true, "Event time is required"]
    },
    volunteersNeeded: {
      type: Number,
      required: [true, "Number of volunteers needed is required"],
      min: [0, "Volunteers needed must be non-negative"]
    },
    registeredVolunteers: {
      type: Number,
      default: 0
    },
    registeredUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ],
    registrationDeadline: {
      type: Date,
      required: [true, "Registration deadline is required"]
    },
    status: {
      type: String,
      enum: ["Upcoming", "Ongoing", "Completed", "Cancelled"],
      default: "Upcoming"
    },
    attendeeCount: {
      type: Number,
      default: 0
    },
    sharedCount: {
      type: Number,
      default: 0
    },
    savedByUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ],
    createdBy: {
      type: String,
      enum: ["Admin", "NGO"],
      default: "Admin"
    }
  },
  {
    timestamps: true
  }
);

// Index for faster queries
eventSchema.index({ eventDate: 1 });
eventSchema.index({ status: 1 });
eventSchema.index({ region: 1 });

const Event = mongoose.model("Event", eventSchema);
module.exports = Event;
