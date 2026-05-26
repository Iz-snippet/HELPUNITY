/**
 * NGO Mongoose Model Schema
 */
const mongoose = require("mongoose");

const ngoSchema = new mongoose.Schema(
  {
    ownerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    name: {
      type: String,
      required: [true, "NGO name is required"],
      trim: true
    },
    region: {
      type: String,
      required: [true, "Region is required"]
    },
    specialization: {
      type: String,
      required: [true, "Specialization is required"],
      default: "Food"
    },
    verified: {
      type: Boolean,
      default: false
    },
    score: {
      type: Number,
      default: 70
    }
  },
  {
    timestamps: true
  }
);

const NGO = mongoose.model("NGO", ngoSchema);
module.exports = NGO;
