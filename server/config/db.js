/**
 * MongoDB connection configuration using Mongoose
 */
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    // Attempt connecting to MongoDB URI
    const conn = await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/helpunity");
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[Database Warning] Primary connection failed: ${error.message}`);
    
    // Attempt fallback to local mongodb if primary connection fails
    if (process.env.MONGO_URI && process.env.MONGO_URI !== "mongodb://127.0.0.1:27017/helpunity") {
      try {
        console.log("[Database] Attempting fallback connection to local MongoDB (mongodb://127.0.0.1:27017/helpunity)...");
        const connFallback = await mongoose.connect("mongodb://127.0.0.1:27017/helpunity");
        console.log(`[Database] MongoDB Connected to Local Fallback: ${connFallback.connection.host}`);
        return;
      } catch (fallbackError) {
        console.error(`[Database Warning] Fallback connection also failed: ${fallbackError.message}`);
      }
    }

    if (process.env.NODE_ENV === "production") {
      process.exit(1); // Crash hard only in production
    } else {
      console.warn("\n[Database Offline] Backend is running in offline mode. Client requests will use LocalStorage caching and sync when connected.\n");
    }
  }
};

module.exports = connectDB;
