/**
 * Authentication and Role Authorization Middlewares
 */
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Protect routes - requires valid JWT token
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    try {
      // Get token from header
      token = req.headers.authorization.split(" ")[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || "supersecret_helpunity_key_12345");

      // Get user from the token, excluding password
      req.user = await User.findById(decoded.id).select("-password");
      if (!req.user) {
        return res.status(401).json({ message: "Not authorized, user not found" });
      }

      if (req.user.status === "Banned") {
        return res.status(403).json({ message: "This account has been banned" });
      }

      return next();
    } catch (error) {
      console.error("[Auth Middleware Error]", error);
      return res.status(401).json({ message: "Not authorized, token failed" });
    }
  }

  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token provided" });
  }
};

// Authorize roles - restricts route to specific user roles (e.g., Admin, NGO)
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Not authorized, user profile missing" });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Role (${req.user.role}) is not authorized to access this resource`
      });
    }
    return next();
  };
};

module.exports = { protect, authorize };
