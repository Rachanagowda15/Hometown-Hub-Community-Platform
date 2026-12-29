
const mongoose = require("mongoose");
const Report = require("../models/Report");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const User = require("../models/User");

const TARGET_MODELS = {
  post: Post,
  comment: Comment,
  user: User,
};

const VALID_REASONS = [
  "spam",
  "harassment",
  "hate_speech",
  "inappropriate_content",
  "misinformation",
  "impersonation",
  "other",
];

const VALID_STATUSES = [
  "pending",
  "under_review",
  "resolved",
  "dismissed",
];

// Submit a report
const createReport = async (req, res) => {
  try {
    const { targetType, targetId, reason, description } = req.body;

    if (
      !TARGET_MODELS[targetType] ||
      !mongoose.isValidObjectId(targetId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid report target.",
      });
    }

    if (!VALID_REASONS.includes(reason)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid report reason.",
      });
    }

    const cleanDescription =
      typeof description === "string" ? description.trim() : "";

    if (cleanDescription.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Description cannot exceed 2000 characters.",
      });
    }

    const TargetModel = TARGET_MODELS[targetType];
    const target = await TargetModel.findById(targetId);

    if (!target) {
      return res.status(404).json({
        success: false,
        message: "Reported content or user was not found.",
      });
    }

    if (
      targetType === "user" &&
      String(target._id) === String(req.user._id)
    ) {
      return res.status(400).json({
        success: false,
        message: "You cannot report your own account.",
      });
    }

    const existingReport = await Report.findOne({
      reportedBy: req.user._id,
      targetType,
      targetId,
      status: { $in: ["pending", "under_review"] },
    });

    if (existingReport) {
      return res.status(409).json({
        success: false,
        message: "You already have an open report for this target.",
      });
    }

    const report = await Report.create({
      reportedBy: req.user._id,
      targetType,
      targetId,
      reason,
      description: cleanDescription,
    });

    return res.status(201).json({
      success: true,
      message: "Report submitted successfully.",
      report,
    });
  } catch (error) {
    console.error("Create report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit report.",
    });
  }
};

// View reports submitted by the logged-in user
const getMyReports = async (req, res) => {
  try {
    const reports = await Report.find({
      reportedBy: req.user._id,
    })
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: reports.length,
      reports,
    });
  } catch (error) {
    console.error("Get my reports error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve your reports.",
    });
  }
};

// Admin: view all reports, optionally filtered by status
const getAllReports = async (req, res) => {
  try {
    const status =
      typeof req.query.status === "string"
        ? req.query.status
        : "";

    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report status filter.",
      });
    }

    const filter = status ? { status } : {};

    const reports = await Report.find(filter)
      .populate("reportedBy", "name email")
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: reports.length,
      reports,
    });
  } catch (error) {
    console.error("Get all reports error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve reports.",
    });
  }
};

// Admin: review, resolve, or dismiss a report
const updateReportStatus = async (req, res) => {
  try {
    const { status, resolutionNote } = req.body;

    if (
      !["under_review", "resolved", "dismissed"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid report status.",
      });
    }

    const cleanNote =
      typeof resolutionNote === "string"
        ? resolutionNote.trim()
        : "";

    if (cleanNote.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Resolution note cannot exceed 2000 characters.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.reportId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID.",
      });
    }

    const report = await Report.findById(req.params.reportId);

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found.",
      });
    }

    report.status = status;
    report.reviewedBy = req.user._id;
    report.reviewedAt = new Date();
    report.resolutionNote = cleanNote;

    await report.save();

    return res.status(200).json({
      success: true,
      message: "Report status updated successfully.",
      report,
    });
  } catch (error) {
    console.error("Update report status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update report status.",
    });
  }
};

module.exports = {
  createReport,
  getMyReports,
  getAllReports,
  updateReportStatus,
};
