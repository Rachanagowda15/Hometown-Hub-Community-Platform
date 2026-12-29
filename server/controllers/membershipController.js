const Membership = require("../models/Membership");
const Community = require("../models/Community");
const {
  createNotificationsForUsers,
} = require("../utils/notificationUtils");

// =====================================================
// HELPER - CHECK COMMUNITY MANAGEMENT PERMISSION
// =====================================================

const canManageCommunity = (community, userId, userRole) => {
  if (userRole === "admin") {
    return true;
  }

  return community.moderators.some(
    (moderatorId) => moderatorId.toString() === userId.toString()
  );
};

// =====================================================
// GET PENDING MEMBER REQUESTS
// =====================================================

const getPendingMemberships = async (req, res) => {
  try {
    const community = await Community.findById(req.params.communityId);

    if (!community || !community.isActive) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    if (
      !canManageCommunity(
        community,
        req.user._id,
        req.user.role
      )
    ) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have permission to manage this community",
      });
    }

    const memberships = await Membership.find({
      community: community._id,
      status: "pending",
    })
      .populate(
        "user",
        "name email hometown hometownType bio profileImage role isActive"
      )
      .sort({ requestedAt: 1 });

    return res.status(200).json({
      success: true,
      count: memberships.length,
      memberships,
    });
  } catch (error) {
    console.error("Get pending memberships error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching membership requests",
    });
  }
};

// =====================================================
// GET APPROVED COMMUNITY MEMBERS
// Used for community moderator management
// =====================================================

const getApprovedMemberships = async (req, res) => {
  try {
    const community = await Community.findById(
      req.params.communityId
    );

    if (!community || !community.isActive) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    if (
      !canManageCommunity(
        community,
        req.user._id,
        req.user.role
      )
    ) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have permission to manage this community",
      });
    }

    const memberships = await Membership.find({
      community: community._id,
      status: "approved",
    })
      .populate(
        "user",
        "name email hometown hometownType bio profileImage role isActive"
      )
      .sort({
        approvedAt: 1,
        createdAt: 1,
      });

    return res.status(200).json({
      success: true,
      count: memberships.length,
      memberships,
    });
  } catch (error) {
    console.error(
      "Get approved memberships error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching approved community members",
    });
  }
};

// =====================================================
// APPROVE MEMBER REQUEST
// =====================================================

const approveMembership = async (req, res) => {
  try {
    const community = await Community.findById(req.params.communityId);

    if (!community || !community.isActive) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    if (
      !canManageCommunity(
        community,
        req.user._id,
        req.user.role
      )
    ) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have permission to manage this community",
      });
    }

    const membership = await Membership.findOne({
      _id: req.params.membershipId,
      community: community._id,
      status: "pending",
    });

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: "Pending membership request not found",
      });
    }

    membership.status = "approved";
    membership.approvedAt = new Date();
    membership.approvedBy = req.user._id;
    membership.rejectedAt = null;
    membership.rejectedBy = null;

    await membership.save();

    await createNotificationsForUsers({
      recipients: [membership.user],
      type: "membership_approved",
      title: "Community membership approved",
      message: `Your request to join ${community.name} has been approved.`,
      community: community._id,
    });

    await Community.findByIdAndUpdate(community._id, {
      $inc: {
        memberCount: 1,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Membership request approved",
      membership,
    });
  } catch (error) {
    console.error("Approve membership error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while approving membership",
    });
  }
};

// =====================================================
// REJECT MEMBER REQUEST
// =====================================================

const rejectMembership = async (req, res) => {
  try {
    const community = await Community.findById(req.params.communityId);

    if (!community || !community.isActive) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    if (
      !canManageCommunity(
        community,
        req.user._id,
        req.user.role
      )
    ) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have permission to manage this community",
      });
    }

    const membership = await Membership.findOne({
      _id: req.params.membershipId,
      community: community._id,
      status: "pending",
    });

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: "Pending membership request not found",
      });
    }

    membership.status = "rejected";
    membership.rejectedAt = new Date();
    membership.rejectedBy = req.user._id;
    membership.approvedAt = null;
    membership.approvedBy = null;

    await membership.save();

    await createNotificationsForUsers({
      recipients: [membership.user],
      type: "membership_rejected",
      title: "Community membership rejected",
      message: `Your request to join ${community.name} has been rejected.`,
      community: community._id,
    });

    return res.status(200).json({
      success: true,
      message: "Membership request rejected",
      membership,
    });
  } catch (error) {
    console.error("Reject membership error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while rejecting membership",
    });
  }
};

// =====================================================
// GET CURRENT USER'S MEMBERSHIPS
// =====================================================

const getMyMemberships = async (req, res) => {
  try {
    const memberships = await Membership.find({
      user: req.user._id,
    })
      .populate(
        "community",
        "name location locationType description category memberCount approvalStatus"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: memberships.length,
      memberships,
    });
  } catch (error) {
    console.error("Get my memberships error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching your memberships",
    });
  }
};

module.exports = {
  getPendingMemberships,
  getApprovedMemberships,
  approveMembership,
  rejectMembership,
  getMyMemberships,
};