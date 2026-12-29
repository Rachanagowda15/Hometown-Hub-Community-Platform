const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
  {
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Community",
      required: true,
    },

    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },

    images: {
      type: [String],
      default: [],
    },

    postType: {
      type: String,
      enum: ["post", "announcement", "discussion"],
      default: "post",
    },

    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    commentsCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    sharesCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    isPinned: {
      type: Boolean,
      default: false,
    },

    isApproved: {
      type: Boolean,
      default: true,
    },

    isRemoved: {
      type: Boolean,
      default: false,
    },

    removedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    removedAt: {
      type: Date,
      default: null,
    },

    removalReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Feed queries
postSchema.index({ community: 1, createdAt: -1 });

// Pinned posts
postSchema.index({ community: 1, isPinned: 1, createdAt: -1 });

// Moderation
postSchema.index({ community: 1, isRemoved: 1 });

module.exports = mongoose.model("Post", postSchema);