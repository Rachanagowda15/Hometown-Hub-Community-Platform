const express = require("express");

const {
  getPendingMemberships,
  getApprovedMemberships,
  approveMembership,
  rejectMembership,
  getMyMemberships,
} = require("../controllers/membershipController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.get(
  "/my",
  protect,
  getMyMemberships
);

router.get(
  "/community/:communityId/pending",
  protect,
  getPendingMemberships
);

router.get(
  "/community/:communityId/approved",
  protect,
  getApprovedMemberships
);

router.patch(
  "/community/:communityId/:membershipId/approve",
  protect,
  approveMembership
);

router.patch(
  "/community/:communityId/:membershipId/reject",
  protect,
  rejectMembership
);

module.exports = router;