const express = require("express");

const {
  createPost,
  getCommunityPosts,
  pinPost,
  unpinPost,
  removePost,
} = require("../controllers/postController");

const { protect } = require("../middleware/authMiddleware");

const {
  uploadPostImages,
} = require("../middleware/uploadMiddleware");

const router = express.Router();

// Get community feed
router.get(
  "/community/:communityId",
  protect,
  getCommunityPosts
);

// Create post with optional images
router.post(
  "/community/:communityId",
  protect,
  uploadPostImages.array("images", 5),
  createPost
);

// Pin post
router.patch(
  "/:postId/pin",
  protect,
  pinPost
);

// Unpin post
router.patch(
  "/:postId/unpin",
  protect,
  unpinPost
);

// Remove post by moderator/admin
router.patch(
  "/:postId/remove",
  protect,
  removePost
);

module.exports = router;