const User = require("../models/User");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const Post = require("../models/Post");
const Event = require("../models/Event");
const Report = require("../models/Report");

// Get all platform users
const getUsers = async (req, res) => {
  try {
    const users = await User.find({})
      .select(
        "-password"
      )
      .sort({
        createdAt: -1,
      });

    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error("Get users error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching users",
    });
  }
};

// Get a single platform user
const getUserById = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId).select(
      "-password"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Get user error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching user",
    });
  }
};

// Activate or deactivate a user
const updateUserStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be a boolean",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Prevent an administrator from accidentally
    // deactivating their own account.
    if (
      user._id.toString() === req.user._id.toString() &&
      !isActive
    ) {
      return res.status(400).json({
        success: false,
        message: "You cannot deactivate your own admin account",
      });
    }

    user.isActive = isActive;

    await user.save();

    return res.status(200).json({
      success: true,
      message: isActive
        ? "User activated successfully"
        : "User deactivated successfully",
      user: await User.findById(user._id).select("-password"),
    });
  } catch (error) {
    console.error("Update user status error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating user status",
    });
  }
};

// Change a user's platform role
const updateUserRole = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    const allowedRoles = [
      "user",
      "moderator",
      "admin",
    ];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid role. Allowed roles: user, moderator, admin",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Prevent an administrator from removing
    // their own admin role.
    if (
      user._id.toString() === req.user._id.toString() &&
      role !== "admin"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "You cannot remove your own admin role",
      });
    }

    user.role = role;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "User role updated successfully",
      user: await User.findById(user._id).select("-password"),
    });
  } catch (error) {
    console.error("Update user role error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating user role",
    });
  }
};

// Promote a user to platform moderator
const promoteToModerator = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.role === "admin") {
      return res.status(400).json({
        success: false,
        message:
          "Administrators already have platform-level privileges",
      });
    }

    user.role = "moderator";

    await user.save();

    return res.status(200).json({
      success: true,
      message: "User promoted to moderator successfully",
      user: await User.findById(user._id).select("-password"),
    });
  } catch (error) {
    console.error("Promote moderator error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while promoting user to moderator",
    });
  }
};

// Demote a platform moderator to regular user
const demoteModerator = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.role !== "moderator") {
      return res.status(400).json({
        success: false,
        message: "User is not a platform moderator",
      });
    }

    user.role = "user";

    await user.save();

    // Remove the user from community moderator lists
    // so demotion also takes effect at community level.
    await Community.updateMany(
      {
        moderators: user._id,
      },
      {
        $pull: {
          moderators: user._id,
        },
      }
    );

    return res.status(200).json({
      success: true,
      message:
        "Moderator demoted to regular user successfully",
      user: await User.findById(user._id).select("-password"),
    });
  } catch (error) {
    console.error("Demote moderator error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while demoting moderator",
    });
  }
};


// Platform overview KPIs for the administrator dashboard.
const getOverview = async (req, res) => {
  try {
    const now = new Date();
    const dayStart = new Date(now);
    dayStart.setHours(0, 0, 0, 0);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
    const [totalUsers, activeUsers, dailyActiveUsers, totalCommunities,
      approvedCommunities, pendingCommunities, pendingMemberships,
      totalPosts, totalEvents, pendingReports, eventStats, engagementStats,
      communitiesLast30Days, communitiesPrevious30Days] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ lastActiveAt: { $gte: dayStart }, isActive: true }),
      Community.countDocuments(),
      Community.countDocuments({ approvalStatus: "approved", isActive: true }),
      Community.countDocuments({ approvalStatus: "pending" }),
      Membership.countDocuments({ status: "pending" }),
      Post.countDocuments({ isRemoved: false }),
      Event.countDocuments({ isActive: true }),
      Report.countDocuments({ status: { $in: ["pending", "under_review"] } }),
      Event.aggregate([{ $match: { isActive: true, status: { $ne: "cancelled" } } }, { $group: { _id: null, participants: { $sum: "$participantCount" }, capacity: { $sum: "$capacity" } } }]),
      Post.aggregate([{ $match: { isRemoved: false } }, { $group: { _id: null, interactions: { $sum: { $add: [{ $size: "$likes" }, "$commentsCount", "$sharesCount"] } }, posts: { $sum: 1 } } }]),
      Community.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Community.countDocuments({ createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } }),
    ]);
    const eventParticipationRate = eventStats[0]?.capacity
      ? Math.round((eventStats[0].participants / eventStats[0].capacity) * 100)
      : 0;
    const postEngagementRate = engagementStats[0]?.posts
      ? Math.round((engagementStats[0].interactions / engagementStats[0].posts) * 100) / 100
      : 0;
    const communityGrowthRate = communitiesPrevious30Days
      ? Math.round(((communitiesLast30Days - communitiesPrevious30Days) / communitiesPrevious30Days) * 100)
      : (communitiesLast30Days ? 100 : 0);
    return res.json({ success: true, overview: {
      totalUsers, activeUsers, dailyActiveUsers, totalCommunities,
      approvedCommunities, pendingCommunities, pendingMemberships,
      totalPosts, totalEvents, pendingReports, eventParticipationRate,
      postEngagementRate, communitiesLast30Days, communityGrowthRate,
    }});
  } catch (error) {
    console.error("Get platform overview error:", error);
    return res.status(500).json({ success: false, message: "Unable to load platform overview." });
  }
};

// List all pending member requests across communities for platform admins.
const getAllPendingMemberships = async (req, res) => {
  try {
    const memberships = await Membership.find({ status: "pending" })
      .populate("user", "name email hometown hometownType")
      .populate("community", "name location locationType")
      .sort({ requestedAt: 1 });
    return res.json({ success: true, count: memberships.length, memberships });
  } catch (error) {
    console.error("Get all pending memberships error:", error);
    return res.status(500).json({ success: false, message: "Unable to load pending memberships." });
  }
};

const reviewMembership = async (req, res) => {
  try {
    const { action } = req.params;
    if (!["approve", "reject"].includes(action)) {
      return res.status(400).json({ success: false, message: "Invalid membership action." });
    }
    const membership = await Membership.findOne({ _id: req.params.membershipId, status: "pending" });
    if (!membership) return res.status(404).json({ success: false, message: "Pending membership request not found." });
    const community = await Community.findById(membership.community);
    if (!community) return res.status(404).json({ success: false, message: "Community not found." });
    membership.status = action === "approve" ? "approved" : "rejected";
    if (action === "approve") {
      membership.approvedAt = new Date();
      membership.approvedBy = req.user._id;
      membership.rejectedAt = null;
      membership.rejectedBy = null;
      await Community.updateOne({ _id: community._id }, { $inc: { memberCount: 1 } });
    } else {
      membership.rejectedAt = new Date();
      membership.rejectedBy = req.user._id;
    }
    await membership.save();
    const { createNotification } = require("../utils/notificationUtils");
    await createNotification({
      recipient: membership.user,
      type: action === "approve" ? "membership_approved" : "membership_rejected",
      title: action === "approve" ? "Community membership approved" : "Community membership declined",
      message: action === "approve" ? `Your request to join ${community.name} has been approved.` : `Your request to join ${community.name} was declined.`,
      community: community._id,
    });
    return res.json({ success: true, message: action === "approve" ? "Membership approved successfully." : "Membership rejected successfully.", membership });
  } catch (error) {
    console.error("Review membership error:", error);
    return res.status(500).json({ success: false, message: "Unable to review membership request." });
  }
};

const getAllCommunities = async (req, res) => {
  try {
    const communities = await Community.find({})
      .populate("createdBy", "name email")
      .populate("moderators", "name email")
      .sort({ createdAt: -1 });
    return res.json({ success: true, count: communities.length, communities });
  } catch (error) {
    console.error("Get all communities error:", error);
    return res.status(500).json({ success: false, message: "Unable to load communities." });
  }
};

const updateCommunityTaxonomy = async (req, res) => {
  try {
    const { category, tags, rules } = req.body;
    if (typeof category !== "string" || !category.trim()) {
      return res.status(400).json({ success: false, message: "A community category is required." });
    }
    if (tags !== undefined && (!Array.isArray(tags) || tags.some(tag => typeof tag !== "string"))) {
      return res.status(400).json({ success: false, message: "Tags must be an array of text values." });
    }
    const community = await Community.findByIdAndUpdate(req.params.communityId, {
      category: category.trim(),
      tags: [...new Set((tags || []).map(tag => tag.trim()).filter(Boolean))],
      ...(typeof rules === "string" ? { rules: rules.trim() } : {}),
    }, { new: true, runValidators: true });
    if (!community) return res.status(404).json({ success: false, message: "Community not found." });
    return res.json({ success: true, message: "Community category and tags updated.", community });
  } catch (error) {
    console.error("Update community taxonomy error:", error);
    return res.status(500).json({ success: false, message: "Unable to update community category and tags." });
  }
};

module.exports = {
  getUsers,
  getUserById,
  updateUserStatus,
  updateUserRole,
  promoteToModerator,
  demoteModerator,
  getOverview,
  getAllPendingMemberships,
  reviewMembership,
  getAllCommunities,
  updateCommunityTaxonomy,
};