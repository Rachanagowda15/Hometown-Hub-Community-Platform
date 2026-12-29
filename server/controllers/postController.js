const Post = require("../models/Post");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const { storeImageBuffer } = require("../utils/gridfsStorage");
const { createNotificationsForUsers } = require("../utils/notificationUtils");

// Check whether the user is an approved member,
// community moderator, or platform admin.
const canAccessCommunity = async (communityId, user) => {
  const community = await Community.findOne({
    _id: communityId,
    isActive: true,
    approvalStatus: "approved",
  });

  if (!community) {
    return { allowed: false, community: null };
  }

  if (user.role === "admin") {
    return { allowed: true, community };
  }

  const isModerator = community.moderators.some(
    (moderatorId) =>
      moderatorId.toString() === user._id.toString()
  );

  if (isModerator) {
    return { allowed: true, community };
  }

  const membership = await Membership.findOne({
    community: communityId,
    user: user._id,
    status: "approved",
  });

  return {
    allowed: Boolean(membership),
    community,
  };
};

// Check whether the user can moderate content
const canModerateCommunity = (community, user) => {
  if (!community) {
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

// Create a post
const createPost = async (req, res) => {
  try {
    const { communityId } = req.params;
    const { content, postType } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Post content is required",
      });
    }

    const access = await canAccessCommunity(
      communityId,
      req.user
    );

    if (!access.community) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message:
          "You must be an approved member to post in this community",
      });
    }

    const allowedPostTypes = [
      "post",
      "announcement",
      "discussion",
    ];

    const selectedPostType = postType || "post";

    if (!allowedPostTypes.includes(selectedPostType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post type",
      });
    }

    // Check whether the user is a community moderator.
    const isModerator = access.community.moderators.some(
      (moderatorId) =>
        moderatorId.toString() === req.user._id.toString()
    );

    // Only moderators/admins can create announcements.
    if (
      selectedPostType === "announcement" &&
      req.user.role !== "admin" &&
      !isModerator
    ) {
      return res.status(403).json({
        success: false,
        message:
          "Only community moderators or admins can create announcements",
      });
    }

    // Uploaded images are available through req.files.
    const imagePaths = Array.isArray(req.files)
      ? await Promise.all(req.files.map((file) => storeImageBuffer(file)))
      : [];

    const post = await Post.create({
      community: communityId,
      author: req.user._id,
      content: content.trim(),
      images: imagePaths,
      postType: selectedPostType,
    });

    if (selectedPostType === "announcement") {
      const approvedMembers = await Membership.find({ community: communityId, status: "approved" }).select("user");
      const recipients = approvedMembers.map((membership) => membership.user).filter((id) => id.toString() !== req.user._id.toString());
      await createNotificationsForUsers({
        recipients,
        type: "announcement",
        title: "New community announcement",
        message: `${access.community.name}: ${content.trim().slice(0, 350)}`,
        community: communityId,
        post: post._id,
      });
    }

    const populatedPost = await Post.findById(post._id)
      .populate(
        "author",
        "name profileImage hometown hometownType"
      )
      .populate(
        "community",
        "name location locationType"
      );

    return res.status(201).json({
      success: true,
      message: "Post created successfully",
      post: populatedPost,
    });
  } catch (error) {
    console.error("Create post error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating post",
    });
  }
};

// Get community feed
const getCommunityPosts = async (req, res) => {
  try {
    const { communityId } = req.params;

    const access = await canAccessCommunity(
      communityId,
      req.user
    );

    if (!access.community) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message:
          "You must be an approved member to view this community feed",
      });
    }

    const posts = await Post.find({
      community: communityId,
      isRemoved: false,
      isApproved: true,
    })
      .populate(
        "author",
        "name profileImage hometown hometownType"
      )
      .populate(
        "community",
        "name location locationType"
      )
      .sort({
        isPinned: -1,
        createdAt: -1,
      });

    return res.status(200).json({
      success: true,
      count: posts.length,
      posts,
    });
  } catch (error) {
    console.error(
      "Get community posts error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching community posts",
    });
  }
};

// Pin a post or announcement
const pinPost = async (req, res) => {
  try {
    const { postId } = req.params;

    const post = await Post.findOne({
      _id: postId,
      isRemoved: false,
      isApproved: true,
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    const community = await Community.findById(
      post.community
    );

    if (
      !community ||
      !community.isActive ||
      community.approvalStatus !== "approved"
    ) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    const canModerate = canModerateCommunity(
      community,
      req.user
    );

    if (!canModerate) {
      return res.status(403).json({
        success: false,
        message:
          "Only community moderators or admins can pin posts",
      });
    }

    post.isPinned = true;

    await post.save();

    return res.status(200).json({
      success: true,
      message: "Post pinned successfully",
      post,
    });
  } catch (error) {
    console.error("Pin post error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while pinning post",
    });
  }
};

// Unpin a post or announcement
const unpinPost = async (req, res) => {
  try {
    const { postId } = req.params;

    const post = await Post.findOne({
      _id: postId,
      isRemoved: false,
      isApproved: true,
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    const community = await Community.findById(
      post.community
    );

    if (
      !community ||
      !community.isActive ||
      community.approvalStatus !== "approved"
    ) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    const canModerate = canModerateCommunity(
      community,
      req.user
    );

    if (!canModerate) {
      return res.status(403).json({
        success: false,
        message:
          "Only community moderators or admins can unpin posts",
      });
    }

    post.isPinned = false;

    await post.save();

    return res.status(200).json({
      success: true,
      message: "Post unpinned successfully",
      post,
    });
  } catch (error) {
    console.error("Unpin post error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while unpinning post",
    });
  }
};

// Remove a post by community moderator/admin
// Uses soft deletion so the moderation record is preserved.
const removePost = async (req, res) => {
  try {
    const { postId } = req.params;
    const { reason } = req.body;

    const post = await Post.findOne({
      _id: postId,
      isRemoved: false,
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found or already removed",
      });
    }

    const community = await Community.findOne({
      _id: post.community,
      isActive: true,
      approvalStatus: "approved",
    });

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Community not found",
      });
    }

    const canModerate = canModerateCommunity(
      community,
      req.user
    );

    if (!canModerate) {
      return res.status(403).json({
        success: false,
        message:
          "Only community moderators or admins can remove posts",
      });
    }

    post.isRemoved = true;
    post.removedBy = req.user._id;
    post.removedAt = new Date();
    post.reason =
      reason && reason.trim()
        ? reason.trim()
        : "Removed by community moderator";

    // A removed post should no longer remain pinned.
    post.isPinned = false;

    await post.save();

    return res.status(200).json({
      success: true,
      message: "Post removed successfully",
      post: {
        _id: post._id,
        isRemoved: post.isRemoved,
        removedBy: post.removedBy,
        removedAt: post.removedAt,
        reason: post.reason,
      },
    });
  } catch (error) {
    console.error("Remove post error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while removing post",
    });
  }
};

module.exports = {
  createPost,
  getCommunityPosts,
  pinPost,
  unpinPost,
  removePost,
};