const Post = require("../models/Post");
const Comment = require("../models/Comment");
const Community = require("../models/Community");
const Membership = require("../models/Membership");

// Check whether a user can interact with a community post.
const canInteractWithPost = async (postId, user) => {
  const post = await Post.findOne({
    _id: postId,
    isRemoved: false,
    isApproved: true,
  });

  if (!post) {
    return { allowed: false, post: null };
  }

  const community = await Community.findOne({
    _id: post.community,
    isActive: true,
    approvalStatus: "approved",
  });

  if (!community) {
    return { allowed: false, post: null };
  }

  if (user.role === "admin") {
    return { allowed: true, post };
  }

  const isModerator = community.moderators.some(
    (moderatorId) =>
      moderatorId.toString() === user._id.toString()
  );

  if (isModerator) {
    return { allowed: true, post };
  }

  const membership = await Membership.findOne({
    community: community._id,
    user: user._id,
    status: "approved",
  });

  return {
    allowed: Boolean(membership),
    post,
  };
};

// Check whether a user can manage/moderate a community.
const canManageCommunity = async (communityId, user) => {
  const community = await Community.findOne({
    _id: communityId,
    isActive: true,
    approvalStatus: "approved",
  });

  if (!community) {
    return {
      allowed: false,
      community: null,
    };
  }

  if (user.role === "admin") {
    return {
      allowed: true,
      community,
    };
  }

  const isModerator = community.moderators.some(
    (moderatorId) =>
      moderatorId.toString() === user._id.toString()
  );

  return {
    allowed: isModerator,
    community,
  };
};

// Like a post
const likePost = async (req, res) => {
  try {
    const { postId } = req.params;

    const access = await canInteractWithPost(postId, req.user);

    if (!access.post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message:
          "You must be an approved community member to like this post",
      });
    }

    const userId = req.user._id;

    const alreadyLiked = access.post.likes.some(
      (id) => id.toString() === userId.toString()
    );

    if (alreadyLiked) {
      return res.status(409).json({
        success: false,
        message: "You have already liked this post",
      });
    }

    access.post.likes.push(userId);

    await access.post.save();

    return res.status(200).json({
      success: true,
      message: "Post liked successfully",
      likesCount: access.post.likes.length,
      liked: true,
    });
  } catch (error) {
    console.error("Like post error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while liking post",
    });
  }
};

// Unlike a post
const unlikePost = async (req, res) => {
  try {
    const { postId } = req.params;

    const access = await canInteractWithPost(postId, req.user);

    if (!access.post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message:
          "You must be an approved community member to unlike this post",
      });
    }

    const userId = req.user._id;

    const originalLength = access.post.likes.length;

    access.post.likes = access.post.likes.filter(
      (id) => id.toString() !== userId.toString()
    );

    if (access.post.likes.length === originalLength) {
      return res.status(409).json({
        success: false,
        message: "You have not liked this post",
      });
    }

    await access.post.save();

    return res.status(200).json({
      success: true,
      message: "Post unliked successfully",
      likesCount: access.post.likes.length,
      liked: false,
    });
  } catch (error) {
    console.error("Unlike post error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while unliking post",
    });
  }
};

// Add a comment
const addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Comment content is required",
      });
    }

    const access = await canInteractWithPost(postId, req.user);

    if (!access.post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message:
          "You must be an approved community member to comment",
      });
    }

    const comment = await Comment.create({
      post: postId,
      author: req.user._id,
      content: content.trim(),
    });

    await Post.findByIdAndUpdate(postId, {
      $inc: { commentsCount: 1 },
    });

    const populatedComment = await Comment.findById(
      comment._id
    ).populate(
      "author",
      "name profileImage hometown hometownType"
    );

    return res.status(201).json({
      success: true,
      message: "Comment added successfully",
      comment: populatedComment,
    });
  } catch (error) {
    console.error("Add comment error:", error.message);
    console.error("Add comment error details:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while adding comment",
    });
  }
};

// Get comments for a post
const getPostComments = async (req, res) => {
  try {
    const { postId } = req.params;

    const access = await canInteractWithPost(postId, req.user);

    if (!access.post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message:
          "You must be an approved community member to view comments",
      });
    }

    const comments = await Comment.find({
      post: postId,
      isRemoved: false,
    })
      .populate(
        "author",
        "name profileImage hometown hometownType"
      )
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: comments.length,
      comments,
    });
  } catch (error) {
    console.error("Get comments error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching comments",
    });
  }
};

// Remove a comment
// Only community moderators and platform admins can remove comments.
const removeComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { reason } = req.body;

    const comment = await Comment.findOne({
      _id: commentId,
      isRemoved: false,
    });

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    const post = await Post.findOne({
      _id: comment.post,
      isRemoved: false,
      isApproved: true,
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    const access = await canManageCommunity(
      post.community,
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
          "Only community moderators or admins can remove comments",
      });
    }

    comment.isRemoved = true;
    comment.removedBy = req.user._id;
    comment.removedAt = new Date();
    comment.reason =
      reason && reason.trim()
        ? reason.trim()
        : "Removed by community moderator";

    await comment.save();

    // Keep the post's visible comment count accurate.
    await Post.findByIdAndUpdate(post._id, {
      $inc: {
        commentsCount: -1,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Comment removed successfully",
      comment: {
        _id: comment._id,
        isRemoved: comment.isRemoved,
        removedBy: comment.removedBy,
        removedAt: comment.removedAt,
        reason: comment.reason,
      },
    });
  } catch (error) {
    console.error("Remove comment error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while removing comment",
    });
  }
};

// Share a post
const sharePost = async (req, res) => {
  try {
    const { postId } = req.params;

    const access = await canInteractWithPost(postId, req.user);

    if (!access.post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message:
          "You must be an approved community member to share this post",
      });
    }

    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      {
        $inc: {
          sharesCount: 1,
        },
      },
      {
        new: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Post shared successfully",
      sharesCount: updatedPost.sharesCount,
    });
  } catch (error) {
    console.error("Share post error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while sharing post",
    });
  }
};

module.exports = {
  likePost,
  unlikePost,
  addComment,
  getPostComments,
  removeComment,
  sharePost,
};