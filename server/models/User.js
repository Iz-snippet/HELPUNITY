/**
 * User Mongoose Model Schema
 */
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"]
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"]
    },
    role: {
      type: String,
      required: [true, "Role is required"],
      enum: ["Admin", "NGO", "Volunteer", "Donor"]
    },
    region: {
      type: String,
      default: "Central Colony"
    },
    status: {
      type: String,
      enum: ["Active", "Banned"],
      default: "Active"
    },
    avatar: {
      type: String,
      default: ""
    },
    // Volunteer-specific fields
    availability: {
      type: String,
      enum: ["Full-time", "Part-time", "Weekends Only", "Not Available"],
      default: "Not Available"
    },
    points: {
      type: Number,
      default: 0,
      description: "Reputation/gamification points for volunteers"
    },
    completedTasks: {
      type: Number,
      default: 0
    },
    skills: [
      {
        type: String,
        description: "Skills of the volunteer"
      }
    ],
    // Admin-specific fields
    adminPermissions: [
      {
        type: String,
        enum: [
          "Manage Donations",
          "Manage Events",
          "Manage Users",
          "Manage NGOs",
          "View Analytics",
          "System Settings"
        ]
      }
    ],
    // Common fields
    bio: {
      type: String,
      default: ""
    },
    lastLoginAt: {
      type: Date,
      default: null
    },
    notificationPreferences: {
      emailNotifications: {
        type: Boolean,
        default: true
      },
      smsNotifications: {
        type: Boolean,
        default: false
      },
      pushNotifications: {
        type: Boolean,
        default: true
      }
    }
  },
  {
    timestamps: true
  }
);

// Encrypt password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method for login authentication
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", userSchema);
module.exports = User;
