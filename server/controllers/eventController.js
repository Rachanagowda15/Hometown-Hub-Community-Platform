const Event = require("../models/Event");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const {
  createNotificationsForUsers,
} = require("../utils/notificationUtils");

const canAccessCommunity = async (communityId, user) => {
  const community = await Community.findById(communityId);

  if (!community) {
    return { community: null, allowed: false };
  }

  if (user.role === "admin") {
    return { community, allowed: true };
  }

  const membership = await Membership.findOne({
    community: communityId,
    user: user._id,
    status: "approved",
  });

  const isModerator = community.moderators.some(
    (moderatorId) =>
      moderatorId.toString() === user._id.toString()
  );

  return {
    community,
    allowed: Boolean(membership) || isModerator,
  };
};

// Create an event
const createEvent = async (req, res) => {
  try {
    const { communityId } = req.params;
    const {
      title,
      description,
      location,
      startDateTime,
      endDateTime,
      capacity,
    } = req.body;

    if (
      !title ||
      !description ||
      !location ||
      !startDateTime ||
      !endDateTime ||
      !capacity
    ) {
      return res.status(400).json({
        success: false,
        message: "All event fields are required",
      });
    }

    const access = await canAccessCommunity(
      communityId,
      req.user
    );

    if (!access.community) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message:
          "You must be an approved member to create an event",
      });
    }

    const start = new Date(startDateTime);
    const end = new Date(endDateTime);
    const eventCapacity = Number(capacity);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid event date or time",
      });
    }

    if (end <= start) {
      return res.status(400).json({
        success: false,
        message:
          "Event end date and time must be after the start date and time",
      });
    }

    if (
      !Number.isInteger(eventCapacity) ||
      eventCapacity < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Event capacity must be at least 1",
      });
    }

    const event = await Event.create({
      community: communityId,
      createdBy: req.user._id,
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      startDateTime: start,
      endDateTime: end,
      capacity: eventCapacity,
    });
    // Notify approved community members about the new event
const approvedMemberships = await Membership.find({
  community: communityId,
  status: "approved",
}).select("user");

const recipientIds = approvedMemberships
  .map((membership) => membership.user)
  .filter(
    (userId) =>
      userId.toString() !== req.user._id.toString()
  );

await createNotificationsForUsers({
  recipients: recipientIds,
  type: "event_created",
  title: "New community event",
  message: `${event.title} has been created in your community.`,
  community: communityId,
  event: event._id,
});

    const populatedEvent = await Event.findById(event._id)
      .populate(
        "createdBy",
        "name profileImage hometown hometownType"
      )
      .populate(
        "community",
        "name location locationType"
      );

    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      event: populatedEvent,
    });
  } catch (error) {
    console.error("Create event error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating event",
    });
  }
};

// Get events for a community
const getCommunityEvents = async (req, res) => {
  try {
    const { communityId } = req.params;

    const access = await canAccessCommunity(
      communityId,
      req.user
    );

    if (!access.community) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message:
          "You must be an approved member to view community events",
      });
    }

    const events = await Event.find({
      community: communityId,
      isActive: true,
    })
      .populate(
        "createdBy",
        "name profileImage hometown hometownType"
      )
      .sort({ startDateTime: 1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("Get community events error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching events",
    });
  }
};

// Edit an event
const updateEvent = async (req, res) => {
  try {
    const { eventId } = req.params;

    const {
      title,
      description,
      location,
      startDateTime,
      endDateTime,
      capacity,
    } = req.body;

    const event = await Event.findById(eventId);

    if (!event || !event.isActive) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    const access = await canAccessCommunity(
      event.community,
      req.user
    );

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message:
          "Only community moderators or admins can edit this event",
      });
    }

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Event title cannot be empty",
        });
      }

      event.title = title.trim();
    }

    if (description !== undefined) {
      if (!description.trim()) {
        return res.status(400).json({
          success: false,
          message: "Event description cannot be empty",
        });
      }

      event.description = description.trim();
    }

    if (location !== undefined) {
      if (!location.trim()) {
        return res.status(400).json({
          success: false,
          message: "Event location cannot be empty",
        });
      }

      event.location = location.trim();
    }

    if (startDateTime !== undefined) {
      const start = new Date(startDateTime);

      if (Number.isNaN(start.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid event start date or time",
        });
      }

      event.startDateTime = start;
    }

    if (endDateTime !== undefined) {
      const end = new Date(endDateTime);

      if (Number.isNaN(end.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid event end date or time",
        });
      }

      event.endDateTime = end;
    }

    if (event.endDateTime <= event.startDateTime) {
      return res.status(400).json({
        success: false,
        message:
          "Event end date and time must be after the start date and time",
      });
    }

    if (capacity !== undefined) {
      const newCapacity = Number(capacity);

      if (
        !Number.isInteger(newCapacity) ||
        newCapacity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Event capacity must be at least 1",
        });
      }

      if (newCapacity < event.participantCount) {
        return res.status(400).json({
          success: false,
          message:
            "Event capacity cannot be lower than the current participant count",
        });
      }

      event.capacity = newCapacity;
    }
    // Notify approved community members about the event update
const approvedMemberships = await Membership.find({
  community: event.community,
  status: "approved",
}).select("user");

const recipientIds = approvedMemberships
  .map((membership) => membership.user)
  .filter(
    (userId) =>
      userId.toString() !== req.user._id.toString()
  );

await createNotificationsForUsers({
  recipients: recipientIds,
  type: "event_updated",
  title: "Community event updated",
  message: `${event.title} has been updated.`,
  community: event.community,
  event: event._id,
});

    await event.save();

    const updatedEvent = await Event.findById(event._id)
      .populate(
        "createdBy",
        "name profileImage hometown hometownType"
      )
      .populate(
        "community",
        "name location locationType"
      );

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      event: updatedEvent,
    });
  } catch (error) {
    console.error("Update event error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating event",
    });
  }
};

// Join an event
const joinEvent = async (req, res) => {
  try {
    const { eventId } = req.params;

    const event = await Event.findById(eventId);

    if (!event || !event.isActive) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    if (event.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "This event has been cancelled",
      });
    }

    if (new Date() >= event.endDateTime) {
      return res.status(400).json({
        success: false,
        message: "This event has already ended",
      });
    }

    const access = await canAccessCommunity(
      event.community,
      req.user
    );

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message:
          "You must be an approved community member to join this event",
      });
    }

    const alreadyJoined = event.participants.some(
      (participantId) =>
        participantId.toString() === req.user._id.toString()
    );

    if (alreadyJoined) {
      return res.status(400).json({
        success: false,
        message: "You have already joined this event",
      });
    }

    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        isActive: true,
        status: { $ne: "cancelled" },
        $expr: {
          $lt: ["$participantCount", "$capacity"],
        },
        participants: {
          $ne: req.user._id,
        },
      },
      {
        $addToSet: {
          participants: req.user._id,
        },
        $inc: {
          participantCount: 1,
        },
      },
      {
        new: true,
      }
    );

    if (!updatedEvent) {
      const latestEvent = await Event.findById(eventId);

      if (
        latestEvent &&
        latestEvent.participants.some(
          (participantId) =>
            participantId.toString() ===
            req.user._id.toString()
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "You have already joined this event",
        });
      }

      if (
        latestEvent &&
        latestEvent.participantCount >= latestEvent.capacity
      ) {
        return res.status(400).json({
          success: false,
          message: "This event is full",
        });
      }

      return res.status(400).json({
        success: false,
        message: "Unable to join this event",
      });
    }
        // Notify the event creator when a member joins
    if (
      updatedEvent.createdBy.toString() !==
      req.user._id.toString()
    ) {
      await createNotificationsForUsers({
        recipients: [updatedEvent.createdBy],
        type: "event_joined",
        title: "New event participant",
        message: `${req.user.name} joined your event: ${updatedEvent.title}.`,
        community: updatedEvent.community,
        event: updatedEvent._id,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Successfully joined the event",
      participantCount: updatedEvent.participantCount,
      capacity: updatedEvent.capacity,
    });
  } catch (error) {
    console.error("Join event error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while joining event",
    });
  }
};

// Leave an event
const leaveEvent = async (req, res) => {
  try {
    const { eventId } = req.params;

    const event = await Event.findById(eventId);

    if (!event || !event.isActive) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    const participantIndex = event.participants.findIndex(
      (participantId) =>
        participantId.toString() === req.user._id.toString()
    );

    if (participantIndex === -1) {
      return res.status(400).json({
        success: false,
        message: "You have not joined this event",
      });
    }

    event.participants.splice(participantIndex, 1);
    event.participantCount = Math.max(
      0,
      event.participantCount - 1
    );

    await event.save();
    // Notify the event creator when a member leaves
if (
  event.createdBy.toString() !==
  req.user._id.toString()
) {
  await createNotificationsForUsers({
    recipients: [event.createdBy],
    type: "event_left",
    title: "Event participant left",
    message: `${req.user.name} left your event: ${event.title}.`,
    community: event.community,
    event: event._id,
  });
}

    return res.status(200).json({
      success: true,
      message: "Successfully left the event",
      participantCount: event.participantCount,
      capacity: event.capacity,
    });
  } catch (error) {
    console.error("Leave event error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while leaving event",
    });
  }
};
// Cancel an event
const cancelEvent = async (req, res) => {
  try {
    const { eventId } = req.params;

    const event = await Event.findById(eventId);

    if (!event || !event.isActive) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    const access = await canAccessCommunity(
      event.community,
      req.user
    );

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message:
          "Only community moderators or admins can cancel this event",
      });
    }

    if (event.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "This event is already cancelled",
      });
    }

    event.status = "cancelled";

    await event.save();
    // Notify approved community members about the event cancellation
const approvedMemberships = await Membership.find({
  community: event.community,
  status: "approved",
}).select("user");

const recipientIds = approvedMemberships
  .map((membership) => membership.user)
  .filter(
    (userId) =>
      userId.toString() !== req.user._id.toString()
  );

await createNotificationsForUsers({
  recipients: recipientIds,
  type: "event_cancelled",
  title: "Community event cancelled",
  message: `${event.title} has been cancelled.`,
  community: event.community,
  event: event._id,
});

    return res.status(200).json({
      success: true,
      message: "Event cancelled successfully",
      event: {
        id: event._id,
        title: event.title,
        status: event.status,
      },
    });
  } catch (error) {
    console.error("Cancel event error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while cancelling event",
    });
  }
};
module.exports = {
  createEvent,
  getCommunityEvents,
  updateEvent,
  cancelEvent,
  joinEvent,
  leaveEvent,
};