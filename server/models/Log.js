/**
 * Log Mongoose Model Schema
 */
const mongoose = require("mongoose");

const logSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: true
    },
    targetId: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

const Log = mongoose.model("Log", logSchema);
module.exports = Log;
