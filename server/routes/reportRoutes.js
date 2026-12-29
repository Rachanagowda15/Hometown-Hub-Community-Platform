
const express = require("express");

const {
  createReport,
  getMyReports,
  getAllReports,
  updateReportStatus,
} = require("../controllers/reportController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

// Authenticated users can submit reports and view their own reports.
router.post("/", protect, createReport);
router.get("/my", protect, getMyReports);

// Only platform admins can view and manage all reports.
router.get(
  "/",
  protect,
  authorizeRoles("admin"),
  getAllReports
);

router.patch(
  "/:reportId/status",
  protect,
  authorizeRoles("admin"),
  updateReportStatus
);

module.exports = router;
