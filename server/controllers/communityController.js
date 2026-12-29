const Community = require("../models/Community");
const Membership = require("../models/Membership");
const User = require("../models/User");

// =====================================================
// COMMUNITY MODERATION PERMISSION
// =====================================================

const canManageCommunity = (community, user) => {
  if (!community || !user) {
    return false;
  }

  if (user.role === "admin") {
    return true;
  }

  return community.moderators.some(
    (moderatorId) =>
      moderatorId.toString() === user._id.toString()
  );
};

// =====================================================
// CREATE COMMUNITY
// =====================================================

const createCommunity = async (req, res) => {
  try {
    const {
      name,
      location,
      locationType,
      description,
      category,
      tags,
      rules,
    } = req.body;

    if (
      !name ||
      !location ||
      !locationType ||
      !description ||
      !category
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name, location, location type, description, and category are required",
      });
    }

    if (!["city", "village"].includes(locationType)) {
      return res.status(400).json({
        success: false,
        message: "Location type must be either city or village",
      });
    }

    const existingCommunity = await Community.findOne({
      name: name.trim(),
      location: location.trim(),
    });

    if (existingCommunity) {
      return res.status(409).json({
        success: false,
        message:
          "A community with this name already exists at this location",
      });
    }

    const community = await Community.create({
      name: name.trim(),
      location: location.trim(),
      locationType,
      description: description.trim(),
      category: category.trim(),
      tags: Array.isArray(tags) ? tags : [],
      rules: rules ? rules.trim() : "",
      createdBy: req.user._id,
      moderators: [req.user._id],
      approvalStatus: "pending",
    });

    return res.status(201).json({
      success: true,
      message: "Community submitted for admin approval",
      community,
    });
  } catch (error) {
    console.error("Create community error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating community",
    });
  }
};

// =====================================================
// GET APPROVED COMMUNITIES
// =====================================================

const getCommunities = async (req, res) => {
  try {
    const {
      location,
      locationType,
      category,
      search,
    } = req.query;

    const filter = {
      approvalStatus: "approved",
      isActive: true,
    };

    if (location) {
      filter.location = {
        $regex: location,
        $options: "i",
      };
    }

    if (locationType) {
      filter.locationType = locationType;
    }

    if (category) {
      filter.category = {
        $regex: category,
        $options: "i",
      };
    }

    if (search) {
      filter.$or = [
        {
          name: {
            $regex: search,
            $options: "i",
          },
        },
        {
          description: {
            $regex: search,
            $options: "i",
          },
        },
        {
          tags: {
            $regex: search,
            $options: "i",
          },
        },
      ];
    }

    const communities = await Community.find(filter)
      .populate(
        "createdBy",
        "name email hometown hometownType"
      )
      .populate("moderators", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: communities.length,
      communities,
    });
  } catch (error) {
    console.error("Get communities error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching communities",
    });
  }
};

// =====================================================
// GET SINGLE COMMUNITY
// =====================================================

const getCommunityById = async (req, res) => {
  try {
    const community = await Community.findOne({
      _id: req.params.id,
      approvalStatus: "approved",
      isActive: true,
    })
      .populate(
        "createdBy",
        "name email hometown hometownType"
      )
      .populate("moderators", "name email");

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    return res.status(200).json({
      success: true,
      community,
    });
  } catch (error) {
    console.error("Get community error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching community",
    });
  }
};

// =====================================================
// REQUEST TO JOIN COMMUNITY
// =====================================================

const requestToJoinCommunity = async (req, res) => {
  try {
    const community = await Community.findOne({
      _id: req.params.id,
      approvalStatus: "approved",
      isActive: true,
    });

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    const existingMembership = await Membership.findOne({
      community: community._id,
      user: req.user._id,
    });

    if (existingMembership) {
      return res.status(409).json({
        success: false,
        message: `Membership request already exists with status: ${existingMembership.status}`,
      });
    }

    const membership = await Membership.create({
      community: community._id,
      user: req.user._id,
      status: "pending",
    });

    return res.status(201).json({
      success: true,
      message: "Join request submitted",
      membership,
    });
  } catch (error) {
    console.error("Join community error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while joining community",
    });
  }
};

// =====================================================
// LEAVE COMMUNITY
// =====================================================

const leaveCommunity = async (req, res) => {
  try {
    const membership = await Membership.findOne({
      community: req.params.id,
      user: req.user._id,
      status: "approved",
    });

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: "Approved membership not found",
      });
    }

    await Membership.deleteOne({
      _id: membership._id,
    });

    await Community.findByIdAndUpdate(req.params.id, {
      $inc: {
        memberCount: -1,
      },
    });

    return res.status(200).json({
      success: true,
      message: "You have left the community",
    });
  } catch (error) {
    console.error("Leave community error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while leaving community",
    });
  }
};

// =====================================================
// GET COMMUNITY MODERATORS
// =====================================================

const getCommunityModerators = async (req, res) => {
  try {
    const community = await Community.findOne({
      _id: req.params.id,
      approvalStatus: "approved",
      isActive: true,
    }).populate(
      "moderators",
      "name email hometown hometownType role isActive"
    );

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    return res.status(200).json({
      success: true,
      count: community.moderators.length,
      moderators: community.moderators,
    });
  } catch (error) {
    console.error(
      "Get community moderators error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching community moderators",
    });
  }
};

// =====================================================
// ADD COMMUNITY MODERATOR
// =====================================================

const addCommunityModerator = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required",
      });
    }

    const community = await Community.findOne({
      _id: id,
      approvalStatus: "approved",
      isActive: true,
    });

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    if (!canManageCommunity(community, req.user)) {
      return res.status(403).json({
        success: false,
        message:
          "Only community moderators or platform admins can manage moderators",
      });
    }

    const user = await User.findById(userId);

    if (!user || !user.isActive) {
      return res.status(404).json({
        success: false,
        message: "Active user not found",
      });
    }

    const approvedMembership =
      await Membership.findOne({
        community: id,
        user: userId,
        status: "approved",
      });

    if (!approvedMembership) {
      return res.status(400).json({
        success: false,
        message:
          "Only approved community members can become community moderators",
      });
    }

    const alreadyModerator =
      community.moderators.some(
        (moderatorId) =>
          moderatorId.toString() ===
          userId.toString()
      );

    if (alreadyModerator) {
      return res.status(409).json({
        success: false,
        message:
          "This user is already a community moderator",
      });
    }

    community.moderators.push(userId);

    await community.save();

    const updatedCommunity =
      await Community.findById(id).populate(
        "moderators",
        "name email hometown hometownType role isActive"
      );

    return res.status(200).json({
      success: true,
      message:
        "Community moderator added successfully",
      community: updatedCommunity,
    });
  } catch (error) {
    console.error(
      "Add community moderator error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while adding community moderator",
    });
  }
};

// =====================================================
// REMOVE COMMUNITY MODERATOR
// =====================================================

const removeCommunityModerator = async (
  req,
  res
) => {
  try {
    const { id, userId } = req.params;

    const community = await Community.findOne({
      _id: id,
      approvalStatus: "approved",
      isActive: true,
    });

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    if (!canManageCommunity(community, req.user)) {
      return res.status(403).json({
        success: false,
        message:
          "Only community moderators or platform admins can manage moderators",
      });
    }

    const isModerator =
      community.moderators.some(
        (moderatorId) =>
          moderatorId.toString() ===
          userId.toString()
      );

    if (!isModerator) {
      return res.status(404).json({
        success: false,
        message:
          "This user is not a moderator of the community",
      });
    }

    if (
      community.moderators.length <= 1
    ) {
      return res.status(400).json({
        success: false,
        message:
          "A community must have at least one moderator",
      });
    }

    if (
      userId.toString() ===
      community.createdBy.toString()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "The community creator cannot be removed as a moderator",
      });
    }

    community.moderators =
      community.moderators.filter(
        (moderatorId) =>
          moderatorId.toString() !==
          userId.toString()
      );

    await community.save();

    const updatedCommunity =
      await Community.findById(id).populate(
        "moderators",
        "name email hometown hometownType role isActive"
      );

    return res.status(200).json({
      success: true,
      message:
        "Community moderator removed successfully",
      community: updatedCommunity,
    });
  } catch (error) {
    console.error(
      "Remove community moderator error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while removing community moderator",
    });
  }
};

// =====================================================
// GET PENDING COMMUNITIES
// PLATFORM ADMIN ONLY
// =====================================================

const getPendingCommunities = async (req, res) => {
  try {
    const communities = await Community.find({
      approvalStatus: "pending",
      isActive: true,
    })
      .populate(
        "createdBy",
        "name email hometown hometownType"
      )
      .populate("moderators", "name email")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: communities.length,
      communities,
    });
  } catch (error) {
    console.error(
      "Get pending communities error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching pending communities",
    });
  }
};

// =====================================================
// APPROVE COMMUNITY
// PLATFORM ADMIN ONLY
// =====================================================

const approveCommunity = async (req, res) => {
  try {
    const community = await Community.findOne({
      _id: req.params.id,
      approvalStatus: "pending",
      isActive: true,
    });

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Pending community not found",
      });
    }

    community.approvalStatus = "approved";
    community.approvedBy = req.user._id;
    community.approvedAt = new Date();

    await community.save();

    const { createNotification } = require("../utils/notificationUtils");
    await createNotification({
      recipient: community.createdBy,
      type: "community_approved",
      title: "Your community is approved",
      message: `${community.name} has been approved and is now visible to members.`,
      community: community._id,
    });

    return res.status(200).json({
      success: true,
      message: "Community approved successfully",
      community,
    });
  } catch (error) {
    console.error(
      "Approve community error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while approving community",
    });
  }
};

// =====================================================
// REJECT COMMUNITY
// PLATFORM ADMIN ONLY
// =====================================================

const rejectCommunity = async (req, res) => {
  try {
    const community = await Community.findOne({
      _id: req.params.id,
      approvalStatus: "pending",
      isActive: true,
    });

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Pending community not found",
      });
    }

    community.approvalStatus = "rejected";
    community.approvedBy = null;
    community.approvedAt = null;

    await community.save();

    return res.status(200).json({
      success: true,
      message: "Community rejected",
      community,
    });
  } catch (error) {
    console.error(
      "Reject community error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Server error while rejecting community",
    });
  }
};


// Update community rules and guidelines by a community moderator or platform admin.
const updateCommunityRules = async (req, res) => {
  try {
    const { rules } = req.body;
    if (typeof rules !== "string" || rules.length > 2000) {
      return res.status(400).json({ success: false, message: "Rules must be text and cannot exceed 2000 characters." });
    }
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ success: false, message: "Community not found." });
    if (!canManageCommunity(community, req.user)) {
      return res.status(403).json({ success: false, message: "Only community moderators or platform admins can update community rules." });
    }
    community.rules = rules.trim();
    await community.save();
    return res.json({ success: true, message: "Community rules updated successfully.", community });
  } catch (error) {
    console.error("Update community rules error:", error);
    return res.status(500).json({ success: false, message: "Unable to update community rules." });
  }
};

// =====================================================
// EXPORT CONTROLLERS
// =====================================================

module.exports = {
  createCommunity,
  getCommunities,
  getCommunityById,
  requestToJoinCommunity,
  leaveCommunity,
  getCommunityModerators,
  addCommunityModerator,
  removeCommunityModerator,
  getPendingCommunities,
  approveCommunity,
  rejectCommunity,
  updateCommunityRules,
};