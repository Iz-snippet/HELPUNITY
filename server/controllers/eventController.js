/**
 * Event Controller
 * Manages event creation, updates, deletions, and registrations
 */
const Event = require("../models/Event");
const User = require("../models/User");
const Notification = require("../models/Notification");
const socketHandler = require("../sockets/socketHandler");

// @desc    Get all events with filters
// @route   GET /api/events
// @access  Public
const getEvents = async (req, res, next) => {
  try {
    const filters = {};

    if (req.query.status) filters.status = req.query.status;
    if (req.query.category) filters.category = req.query.category;
    if (req.query.region) filters.region = req.query.region;

    let events = await Event.find(filters)
      .populate("organizerId", "name email phone avatar")
      .populate("registeredUsers", "name email phone region")
      .sort({ eventDate: 1 });

    // Search functionality
    if (req.query.q) {
      const search = req.query.q.toLowerCase();
      events = events.filter(
        (event) =>
          event.title.toLowerCase().includes(search) ||
          event.description.toLowerCase().includes(search) ||
          event.location.toLowerCase().includes(search)
      );
    }

    res.json(events);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single event by ID
// @route   GET /api/events/:id
// @access  Public
const getEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("organizerId", "name email phone avatar bio")
      .populate("registeredUsers", "name email phone region avatar");

    if (!event) {
      res.status(404);
      throw new Error("Event not found");
    }

    res.json(event);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new event
// @route   POST /api/events
// @access  Private (Admin/NGO)
const createEvent = async (req, res, next) => {
  try {
    const {
      title,
      category,
      description,
      image,
      location,
      region,
      organizerName,
      contactInfo,
      eventDate,
      eventTime,
      volunteersNeeded,
      registrationDeadline
    } = req.body;

    // Validation
    if (!title || !category || !description || !location || !region) {
      res.status(400);
      throw new Error("Please provide all required fields");
    }

    const newEvent = await Event.create({
      title,
      category,
      description,
      image: image || "",
      location,
      region,
      organizerId: req.user.id,
      organizerName: organizerName || req.user.name,
      contactInfo: contactInfo || req.user.phone,
      eventDate,
      eventTime,
      volunteersNeeded: volunteersNeeded || 0,
      registrationDeadline,
      status: "Upcoming",
      createdBy: req.user.role
    });

    // Populate organizer info
    await newEvent.populate("organizerId", "name email phone avatar");

    // Broadcast to all connected clients
    socketHandler.io.emit("event:created", newEvent);

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      event: newEvent
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an event
// @route   PUT /api/events/:id
// @access  Private (Admin/Event Organizer)
const updateEvent = async (req, res, next) => {
  try {
    let event = await Event.findById(req.params.id);

    if (!event) {
      res.status(404);
      throw new Error("Event not found");
    }

    // Check authorization (admin or organizer)
    if (req.user.role !== "Admin" && event.organizerId.toString() !== req.user.id) {
      res.status(403);
      throw new Error("Not authorized to update this event");
    }

    // Update fields
    const updateFields = [
      "title",
      "category",
      "description",
      "image",
      "location",
      "region",
      "organizerName",
      "contactInfo",
      "eventDate",
      "eventTime",
      "volunteersNeeded",
      "registrationDeadline",
      "status"
    ];

    updateFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        event[field] = req.body[field];
      }
    });

    event = await event.save();
    await event.populate("organizerId", "name email phone avatar");

    socketHandler.io.emit("event:updated", event);

    res.json({
      success: true,
      message: "Event updated successfully",
      event
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an event
// @route   DELETE /api/events/:id
// @access  Private (Admin/Event Organizer)
const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      res.status(404);
      throw new Error("Event not found");
    }

    // Check authorization
    if (req.user.role !== "Admin" && event.organizerId.toString() !== req.user.id) {
      res.status(403);
      throw new Error("Not authorized to delete this event");
    }

    await Event.deleteOne({ _id: req.params.id });

    socketHandler.io.emit("event:deleted", { eventId: req.params.id });

    res.json({
      success: true,
      message: "Event deleted successfully"
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Register user for event
// @route   POST /api/events/:id/register
// @access  Private
const registerForEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      res.status(404);
      throw new Error("Event not found");
    }

    // Check if already registered
    if (event.registeredUsers.includes(req.user.id)) {
      res.status(400);
      throw new Error("You are already registered for this event");
    }

    // Check if registration deadline has passed
    if (new Date() > new Date(event.registrationDeadline)) {
      res.status(400);
      throw new Error("Registration deadline has passed");
    }

    // Check if volunteers spot is available
    if (event.registeredVolunteers >= event.volunteersNeeded && event.volunteersNeeded > 0) {
      res.status(400);
      throw new Error("Event has reached maximum volunteer capacity");
    }

    // Add user to registered users
    event.registeredUsers.push(req.user.id);
    event.registeredVolunteers += 1;

    await event.save();
    await event.populate("organizerId", "name email phone avatar");
    await event.populate("registeredUsers", "name email phone region avatar");

    // Create notification for organizer
    await Notification.create({
      userId: event.organizerId,
      type: "Event Registered",
      title: "New Registration",
      message: `${req.user.name} registered for your event "${event.title}"`,
      relatedId: event._id,
      relatedModel: "Event",
      actionUrl: `/event/${event._id}`
    });

    // Notify user
    await Notification.create({
      userId: req.user.id,
      type: "Event Registered",
      title: "Registration Successful",
      message: `You successfully registered for "${event.title}"`,
      relatedId: event._id,
      relatedModel: "Event",
      actionUrl: `/event/${event._id}`
    });

    socketHandler.io.emit("event:userRegistered", {
      eventId: event._id,
      userName: req.user.name
    });

    res.json({
      success: true,
      message: "Successfully registered for event",
      event
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Unregister user from event
// @route   POST /api/events/:id/unregister
// @access  Private
const unregisterFromEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      res.status(404);
      throw new Error("Event not found");
    }

    // Check if user is registered
    const userIndex = event.registeredUsers.indexOf(req.user.id);
    if (userIndex === -1) {
      res.status(400);
      throw new Error("You are not registered for this event");
    }

    // Remove user from registered users
    event.registeredUsers.splice(userIndex, 1);
    event.registeredVolunteers = Math.max(0, event.registeredVolunteers - 1);

    await event.save();

    socketHandler.io.emit("event:userUnregistered", {
      eventId: event._id,
      userId: req.user.id
    });

    res.json({
      success: true,
      message: "Successfully unregistered from event"
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Save/bookmark event
// @route   POST /api/events/:id/save
// @access  Private
const saveEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      res.status(404);
      throw new Error("Event not found");
    }

    if (event.savedByUsers.includes(req.user.id)) {
      res.status(400);
      throw new Error("Event already saved");
    }

    event.savedByUsers.push(req.user.id);
    await event.save();

    res.json({
      success: true,
      message: "Event saved successfully"
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Unsave event
// @route   POST /api/events/:id/unsave
// @access  Private
const unsaveEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      res.status(404);
      throw new Error("Event not found");
    }

    const index = event.savedByUsers.indexOf(req.user.id);
    if (index === -1) {
      res.status(400);
      throw new Error("Event not in saved list");
    }

    event.savedByUsers.splice(index, 1);
    await event.save();

    res.json({
      success: true,
      message: "Event removed from saved"
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get saved events for user
// @route   GET /api/events/saved/my-events
// @access  Private
const getSavedEvents = async (req, res, next) => {
  try {
    const events = await Event.find({ savedByUsers: req.user.id })
      .populate("organizerId", "name email phone avatar")
      .sort({ eventDate: 1 });

    res.json(events);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  registerForEvent,
  unregisterFromEvent,
  saveEvent,
  unsaveEvent,
  getSavedEvents
};
