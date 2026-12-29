const express = require("express");

const {
  likePost,
  unlikePost,
  addComment,
  getPostComments,
  removeComment,
  sharePost,
} = require("../controllers/interactionController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Like a post
router.post(
  "/posts/:postId/like",
  protect,
  likePost
);

// Unlike a post
router.delete(
  "/posts/:postId/like",
  protect,
  unlikePost
);

// Add a comment
router.post(
  "/posts/:postId/comments",
  protect,
  addComment
);

// Get comments
router.get(
  "/posts/:postId/comments",
  protect,
  getPostComments
);

// Remove a comment
// Only community moderators and platform admins
// are authorized by the controller.
router.patch(
  "/comments/:commentId/remove",
  protect,
  removeComment
);

// Share a post
router.post(
  "/posts/:postId/share",
  protect,
  sharePost
);

module.exports = router;