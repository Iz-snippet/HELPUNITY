/**
 * Notification Controller
 * Manages notifications for users
 */
const Notification = require("../models/Notification");
const socketHandler = require("../sockets/socketHandler");

// @desc    Get all notifications for user
// @route   GET /api/notifications
// @access  Private
const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);

    // Count unread notifications
    const unreadCount = await Notification.countDocuments({
      userId: req.user.id,
      read: false
    });

    res.json({
      notifications,
      unreadCount
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get unread notifications count
// @route   GET /api/notifications/unread/count
// @access  Private
const getUnreadCount = async (req, res, next) => {
  try {
    const unreadCount = await Notification.countDocuments({
      userId: req.user.id,
      read: false
    });

    res.json({ unreadCount });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      res.status(404);
      throw new Error("Notification not found");
    }

    // Check authorization
    if (notification.userId.toString() !== req.user.id) {
      res.status(403);
      throw new Error("Not authorized to update this notification");
    }

    notification.read = true;
    notification.readAt = new Date();
    await notification.save();

    res.json({
      success: true,
      message: "Notification marked as read",
      notification
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read/all
// @access  Private
const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { userId: req.user.id, read: false },
      { read: true, readAt: new Date() }
    );

    res.json({
      success: true,
      message: "All notifications marked as read"
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a notification
// @route   DELETE /api/notifications/:id
// @access  Private
const deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      res.status(404);
      throw new Error("Notification not found");
    }

    // Check authorization
    if (notification.userId.toString() !== req.user.id) {
      res.status(403);
      throw new Error("Not authorized to delete this notification");
    }

    await Notification.deleteOne({ _id: req.params.id });

    res.json({
      success: true,
      message: "Notification deleted"
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create notification (internal use by system)
// @route   POST /api/notifications/create (admin only)
// @access  Private (Admin)
const createNotification = async (req, res, next) => {
  try {
    if (req.user.role !== "Admin") {
      res.status(403);
      throw new Error("Only admins can create notifications");
    }

    const { userId, type, title, message, relatedId, relatedModel, actionUrl, priority } = req.body;

    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      relatedId,
      relatedModel,
      actionUrl,
      priority: priority || "Medium"
    });

    // Emit real-time notification via Socket.IO
    socketHandler.io.to(userId).emit("notification:new", notification);

    res.status(201).json({
      success: true,
      message: "Notification created",
      notification
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Clear old notifications (admin scheduled task)
// @route   POST /api/notifications/cleanup
// @access  Private (Admin)
const cleanupOldNotifications = async (req, res, next) => {
  try {
    if (req.user.role !== "Admin") {
      res.status(403);
      throw new Error("Only admins can cleanup notifications");
    }

    // Delete read notifications older than 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const result = await Notification.deleteMany({
      read: true,
      createdAt: { $lt: thirtyDaysAgo }
    });

    res.json({
      success: true,
      message: "Old notifications cleaned up",
      deletedCount: result.deletedCount
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  createNotification,
  cleanupOldNotifications
};
