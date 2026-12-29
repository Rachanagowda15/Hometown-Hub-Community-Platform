const mongoose = require("mongoose");

const membershipSchema = new mongoose.Schema(
  {
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Community",
      required: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },

    requestedAt: {
      type: Date,
      default: Date.now,
    },

    approvedAt: {
      type: Date,
      default: null,
    },

    rejectedAt: {
      type: Date,
      default: null,
    },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    rejectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// A user can have only one membership record per community.
membershipSchema.index(
  {
    community: 1,
    user: 1,
  },
  {
    unique: true,
  }
);

// Useful for moderators/admins reviewing requests.
membershipSchema.index({
  community: 1,
  status: 1,
});

membershipSchema.index({
  user: 1,
  status: 1,
});

module.exports = mongoose.model("Membership", membershipSchema);