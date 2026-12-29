const express = require("express");

const {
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
} = require("../controllers/communityController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

// =====================================================
// COMMUNITY DISCOVERY
// =====================================================

// Get approved communities
router.get(
  "/",
  protect,
  getCommunities
);

// =====================================================
// PLATFORM ADMIN - COMMUNITY APPROVAL
// =====================================================

// Get communities waiting for admin approval
router.get(
  "/admin/pending",
  protect,
  authorizeRoles("admin"),
  getPendingCommunities
);

// Approve a pending community
router.patch(
  "/admin/:id/approve",
  protect,
  authorizeRoles("admin"),
  approveCommunity
);

// Reject a pending community
router.patch(
  "/admin/:id/reject",
  protect,
  authorizeRoles("admin"),
  rejectCommunity
);

// =====================================================
// COMMUNITY MODERATOR MANAGEMENT
// =====================================================

// Get moderators of an approved community
router.get(
  "/:id/moderators",
  protect,
  getCommunityModerators
);

// Add a moderator to an approved community
router.post(
  "/:id/moderators",
  protect,
  addCommunityModerator
);

// Remove a moderator from an approved community
router.delete(
  "/:id/moderators/:userId",
  protect,
  removeCommunityModerator
);

// Community moderator/admin can maintain community guidelines.
router.patch(
  "/:id/rules",
  protect,
  updateCommunityRules
);

// =====================================================
// COMMUNITY DETAILS
// =====================================================

// Get a single approved community
router.get(
  "/:id",
  protect,
  getCommunityById
);

// =====================================================
// COMMUNITY CREATION
// =====================================================

// Submit a new community for admin approval
router.post(
  "/",
  protect,
  createCommunity
);

// =====================================================
// COMMUNITY MEMBERSHIP
// =====================================================

// Request to join a community
router.post(
  "/:id/join",
  protect,
  requestToJoinCommunity
);

// Leave a community
router.delete(
  "/:id/leave",
  protect,
  leaveCommunity
);

module.exports = router;