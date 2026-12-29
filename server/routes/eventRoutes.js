const express = require("express");

const {
  createEvent,
  getCommunityEvents,
  updateEvent,
  cancelEvent,
  joinEvent,
  leaveEvent,
} = require("../controllers/eventController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Get all events for a community
router.get(
  "/community/:communityId",
  protect,
  getCommunityEvents
);

// Create an event in a community
router.post(
  "/community/:communityId",
  protect,
  createEvent
);

// Edit an event
router.patch(
  "/:eventId",
  protect,
  updateEvent
);

// Cancel an event
router.patch(
  "/:eventId/cancel",
  protect,
  cancelEvent
);

// Join an event
router.post(
  "/:eventId/join",
  protect,
  joinEvent
);

// Leave an event
router.delete(
  "/:eventId/join",
  protect,
  leaveEvent
);

module.exports = router;