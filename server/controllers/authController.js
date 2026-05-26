/**
 * Authentication Controller
 */
const User = require("../models/User");
const Volunteer = require("../models/Volunteer");
const NGO = require("../models/NGO");
const generateToken = require("../utils/generateToken");
const socketHandler = require("../sockets/socketHandler");

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, phone, role, region } = req.body;

    if (!name || !email || !password || !role || !phone) {
      res.status(400);
      throw new Error("Please complete all required fields");
    }

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      res.status(400);
      throw new Error("User already exists with this email");
    }

    // Create new user (password is automatically encrypted pre-save)
    const user = await User.create({
      name,
      email,
      password,
      phone,
      role,
      region: region || "Central Colony",
      status: "Active"
    });

    if (user) {
      let extraData = {};

      // Automatically provision Volunteer or NGO profiles
      if (role === "Volunteer") {
        const volunteer = await Volunteer.create({
          userId: user._id,
          name: user.name,
          region: user.region,
          available: true,
          points: 0,
          badges: [],
          tasksCompleted: 0
        });
        extraData.volunteerId = volunteer._id;
        
        socketHandler.broadcastNotification({
          title: "New Volunteer Registered",
          message: `${user.name} joined as a volunteer in ${user.region}.`
        });
      } else if (role === "NGO") {
        const ngo = await NGO.create({
          ownerUserId: user._id,
          name: `${user.name} Aid Group`,
          region: user.region,
          specialization: "Food",
          verified: false,
          score: 70
        });
        extraData.ngoId = ngo._id;
        
        socketHandler.broadcastNotification({
          title: "New NGO Registered",
          message: `${user.name} registered a new NGO: ${ngo.name}.`
        });
      }

      res.status(201).json({
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        region: user.region,
        status: user.status,
        token: generateToken(user._id),
        ...extraData
      });
    } else {
      res.status(400);
      throw new Error("Invalid user data provided");
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      throw new Error("Please enter both email and password");
    }

    // Find user by email
    const user = await User.findOne({ email });

    if (!user) {
      res.status(401);
      throw new Error("Invalid email or password");
    }

    if (user.status === "Banned") {
      res.status(403);
      throw new Error("This account is banned. Access denied.");
    }

    // Match password
    const isMatch = await user.matchPassword(password);
    if (isMatch) {
      // Find sub-profiles
      let extraData = {};
      if (user.role === "Volunteer") {
        const volunteer = await Volunteer.findOne({ userId: user._id });
        if (volunteer) extraData.volunteerId = volunteer._id;
      } else if (user.role === "NGO") {
        const ngo = await NGO.findOne({ ownerUserId: user._id });
        if (ngo) extraData.ngoId = ngo._id;
      }

      res.json({
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        region: user.region,
        status: user.status,
        token: generateToken(user._id),
        ...extraData
      });
    } else {
      res.status(401);
      throw new Error("Invalid email or password");
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      let extraData = {};
      if (user.role === "Volunteer") {
        const volunteer = await Volunteer.findOne({ userId: user._id });
        if (volunteer) extraData.volunteerId = volunteer._id;
      } else if (user.role === "NGO") {
        const ngo = await NGO.findOne({ ownerUserId: user._id });
        if (ngo) extraData.ngoId = ngo._id;
      }

      res.json({
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        region: user.region,
        status: user.status,
        ...extraData
      });
    } else {
      res.status(404);
      throw new Error("User not found");
    }
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser
};
