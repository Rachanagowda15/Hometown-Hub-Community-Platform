const express = require("express");

const {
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
} = require("../controllers/adminController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// All admin-management routes require authentication
// and platform administrator privileges.
router.use(protect, authorizeRoles("admin"));

router.get("/overview", getOverview);
router.get("/memberships/pending", getAllPendingMemberships);
router.patch("/memberships/:membershipId/:action", reviewMembership);
router.get("/communities", getAllCommunities);
router.patch("/communities/:communityId/taxonomy", updateCommunityTaxonomy);

// Get all users
router.get(
  "/users",
  getUsers
);

// Get a single user
router.get(
  "/users/:userId",
  getUserById
);

// Activate/deactivate a user
router.patch(
  "/users/:userId/status",
  updateUserStatus
);

// Change platform role
router.patch(
  "/users/:userId/role",
  updateUserRole
);

// Promote user to platform moderator
router.patch(
  "/users/:userId/promote-moderator",
  promoteToModerator
);

// Demote platform moderator
router.patch(
  "/users/:userId/demote-moderator",
  demoteModerator
);

module.exports = router;