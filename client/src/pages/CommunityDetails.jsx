
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import "./CommunityDetails.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "";

function CommunityDetails() {
  const { communityId } = useParams();

  const [community, setCommunity] = useState(null);
  const [posts, setPosts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [postsLoading, setPostsLoading] = useState(true);
  const [error, setError] = useState("");

  // CREATE POST STATE
  const [postContent, setPostContent] = useState("");
  const [postType, setPostType] = useState("post");
  const [selectedImages, setSelectedImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [creatingPost, setCreatingPost] = useState(false);
  const [postCreateError, setPostCreateError] = useState("");
  const [postCreateSuccess, setPostCreateSuccess] = useState("");

  // LIKE STATE
  const [likingPostId, setLikingPostId] = useState(null);

  // SHARE STATE
  const [sharingPostId, setSharingPostId] = useState(null);

  // COMMENTS STATE
  const [comments, setComments] = useState({});
  const [commentsOpen, setCommentsOpen] = useState({});
  const [commentText, setCommentText] = useState({});
  const [commentsLoading, setCommentsLoading] = useState({});
  const [commentSubmitting, setCommentSubmitting] = useState({});

  // MODERATION STATE
  const [removingPostId, setRemovingPostId] = useState(null);
  const [removingCommentId, setRemovingCommentId] = useState(null);
  const [pinningPostId, setPinningPostId] = useState(null);

  // REPORT POST STATE
  const [reportingPostId, setReportingPostId] = useState(null);
  const [reportMessage, setReportMessage] = useState("");
  const [reportError, setReportError] = useState("");

  // COMMUNITY MODERATOR MANAGEMENT STATE
  const [communityModerators, setCommunityModerators] = useState([]);
  const [approvedMembers, setApprovedMembers] = useState([]);
  const [loadingModeratorData, setLoadingModeratorData] = useState(false);
  const [selectedModeratorUserId, setSelectedModeratorUserId] = useState("");
  const [moderatorActionUserId, setModeratorActionUserId] = useState(null);
  const [moderatorManagementError, setModeratorManagementError] = useState("");
  const [moderatorManagementSuccess, setModeratorManagementSuccess] = useState("");
  const [editingRules, setEditingRules] = useState(false);
  const [rulesDraft, setRulesDraft] = useState("");
  const [savingRules, setSavingRules] = useState(false);

  // CURRENT USER
  const getCurrentUser = () => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  };

  const currentUser = getCurrentUser();

  // MODERATOR / ADMIN CHECK
  const isCommunityModerator = () => {
    if (!community || !currentUser) return false;

    if (currentUser.role === "admin") return true;

    const currentUserId = currentUser._id || currentUser.id;
    if (!currentUserId) return false;

    return (community.moderators || []).some((moderator) => {
      const moderatorId =
        typeof moderator === "string" ? moderator : moderator?._id;

      return moderatorId &&
        moderatorId.toString() === currentUserId.toString();
    });
  };

  // CHECK IF USER IS COMMUNITY MODERATOR
  const isUserCommunityModerator = (userId) => {
    if (!userId) return false;

    return communityModerators.some((moderator) => {
      const moderatorId = moderator?._id || moderator?.id || moderator;

      return moderatorId &&
        moderatorId.toString() === userId.toString();
    });
  };

  const saveCommunityRules = async () => {
    try {
      setSavingRules(true);
      const response = await fetch(`${API_BASE_URL}/api/communities/${communityId}/rules`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ rules: rulesDraft }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to update community rules.");
      setCommunity(data.community);
      setEditingRules(false);
      setModeratorManagementSuccess("Community rules updated successfully.");
    } catch (err) {
      setModeratorManagementError(err.message);
    } finally {
      setSavingRules(false);
    }
  };

  // FETCH POSTS
  const fetchPosts = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error("Please login to view this community.");
    }

    const response = await fetch(
      `${API_BASE_URL}/api/posts/community/${communityId}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to load community posts.");
    }

    setPosts(data.posts || data.data || []);
  };

  // FETCH COMMUNITY MODERATORS
  const fetchCommunityModerators = async () => {
    const token = localStorage.getItem("token");
    if (!token) throw new Error("Please login.");

    const response = await fetch(
      `${API_BASE_URL}/api/communities/${communityId}/moderators`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load community moderators.");
    }

    setCommunityModerators(data.moderators || []);
  };

  // FETCH APPROVED COMMUNITY MEMBERS
  const fetchApprovedMembers = async () => {
    const token = localStorage.getItem("token");
    if (!token) throw new Error("Please login.");

    const response = await fetch(
      `${API_BASE_URL}/api/memberships/community/${communityId}/approved`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load approved community members.");
    }

    setApprovedMembers(data.memberships || []);
  };

  // REFRESH COMMUNITY MODERATOR DATA
  const refreshModeratorManagementData = async () => {
    if (!isCommunityModerator()) return;

    try {
      setLoadingModeratorData(true);
      setModeratorManagementError("");

      await Promise.all([
        fetchCommunityModerators(),
        fetchApprovedMembers(),
      ]);
    } catch (err) {
      setModeratorManagementError(
        err.message || "Unable to load moderator management data."
      );
    } finally {
      setLoadingModeratorData(false);
    }
  };

  // FETCH COMMUNITY + POSTS
  useEffect(() => {
    const fetchCommunityData = async () => {
      try {
        setLoading(true);
        setPostsLoading(true);
        setError("");

        const token = localStorage.getItem("token");
        if (!token) throw new Error("Please login to view this community.");

        const communityResponse = await fetch(
          `${API_BASE_URL}/api/communities/${communityId}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        const communityData = await communityResponse.json();

        if (!communityResponse.ok) {
          throw new Error(communityData.message || "Failed to load community.");
        }

        const loadedCommunity =
          communityData.community || communityData.data;

        setCommunity(loadedCommunity);
        await fetchPosts();
      } catch (err) {
        setError(err.message || "Unable to load community.");
      } finally {
        setLoading(false);
        setPostsLoading(false);
      }
    };

    fetchCommunityData();
  }, [communityId]);

  // LOAD MODERATOR DATA AFTER COMMUNITY LOAD
  useEffect(() => {
    if (!community) return;

    const currentUserData = getCurrentUser();

    const canManage =
      currentUserData?.role === "admin" ||
      (community.moderators || []).some((moderator) => {
        const moderatorId =
          typeof moderator === "string" ? moderator : moderator?._id;

        const currentUserId = currentUserData?._id || currentUserData?.id;

        return moderatorId &&
          currentUserId &&
          moderatorId.toString() === currentUserId.toString();
      });

    if (canManage) refreshModeratorManagementData();
  }, [community]);

  // ADD COMMUNITY MODERATOR
  const handleAddCommunityModerator = async () => {
    if (!selectedModeratorUserId) {
      setModeratorManagementError("Please select an approved member.");
      return;
    }

    try {
      setModeratorActionUserId(selectedModeratorUserId);
      setModeratorManagementError("");
      setModeratorManagementSuccess("");

      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login.");

      const response = await fetch(
        `${API_BASE_URL}/api/communities/${communityId}/moderators`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ userId: selectedModeratorUserId }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to add community moderator.");
      }

      if (data.community) setCommunity(data.community);

      setSelectedModeratorUserId("");
      setModeratorManagementSuccess("Community moderator added successfully.");
      await fetchCommunityModerators();

      setTimeout(() => setModeratorManagementSuccess(""), 3500);
    } catch (err) {
      setModeratorManagementError(
        err.message || "Unable to add community moderator."
      );
    } finally {
      setModeratorActionUserId(null);
    }
  };

  // REMOVE COMMUNITY MODERATOR
  const handleRemoveCommunityModerator = async (userId, userName) => {
    if (!userId) return;

    const confirmed = window.confirm(
      `Remove ${userName || "this user"} as a community moderator?`
    );
    if (!confirmed) return;

    try {
      setModeratorActionUserId(userId);
      setModeratorManagementError("");
      setModeratorManagementSuccess("");

      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login.");

      const response = await fetch(
        `${API_BASE_URL}/api/communities/${communityId}/moderators/${userId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to remove community moderator.");
      }

      if (data.community) setCommunity(data.community);

      setModeratorManagementSuccess("Community moderator removed successfully.");
      await fetchCommunityModerators();

      setTimeout(() => setModeratorManagementSuccess(""), 3500);
    } catch (err) {
      setModeratorManagementError(
        err.message || "Unable to remove community moderator."
      );
    } finally {
      setModeratorActionUserId(null);
    }
  };

  // IMAGE SELECTION
  const handleImageSelection = (event) => {
    const files = Array.from(event.target.files || []);

    setPostCreateError("");
    setPostCreateSuccess("");

    if (files.length === 0) return;

    if (files.length > 5) {
      setPostCreateError("You can upload a maximum of 5 images.");
      event.target.value = "";
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    const invalidFile = files.find((file) => !allowedTypes.includes(file.type));

    if (invalidFile) {
      setPostCreateError("Only JPG, PNG, WEBP, and GIF images are allowed.");
      event.target.value = "";
      return;
    }

    const oversizedFile = files.find((file) => file.size > 5 * 1024 * 1024);

    if (oversizedFile) {
      setPostCreateError("Each image must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    imagePreviews.forEach((preview) => URL.revokeObjectURL(preview));

    setSelectedImages(files);
    setImagePreviews(files.map((file) => URL.createObjectURL(file)));
    event.target.value = "";
  };

  // REMOVE SELECTED IMAGE
  const handleRemoveImage = (indexToRemove) => {
    const previewToRemove = imagePreviews[indexToRemove];
    if (previewToRemove) URL.revokeObjectURL(previewToRemove);

    setSelectedImages((previous) =>
      previous.filter((_, index) => index !== indexToRemove)
    );

    setImagePreviews((previous) =>
      previous.filter((_, index) => index !== indexToRemove)
    );
  };

  // CLEAR CREATE POST FORM
  const clearPostForm = () => {
    imagePreviews.forEach((preview) => URL.revokeObjectURL(preview));
    setPostContent("");
    setPostType("post");
    setSelectedImages([]);
    setImagePreviews([]);
  };

  // CREATE POST
  const handleCreatePost = async () => {
    const content = postContent.trim();

    setPostCreateError("");
    setPostCreateSuccess("");

    if (!content) {
      setPostCreateError("Please write something before publishing.");
      return;
    }

    if (content.length > 5000) {
      setPostCreateError("Post content cannot exceed 5000 characters.");
      return;
    }

    if (selectedImages.length > 5) {
      setPostCreateError("You can upload a maximum of 5 images.");
      return;
    }

    try {
      setCreatingPost(true);

      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login to create a post.");

      const formData = new FormData();
      formData.append("content", content);
      formData.append("postType", postType);
      selectedImages.forEach((image) => formData.append("images", image));

      const response = await fetch(
        `${API_BASE_URL}/api/posts/community/${communityId}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to create post.");
      }

      clearPostForm();
      setPostCreateSuccess("Your post was published successfully.");
      await fetchPosts();

      setTimeout(() => setPostCreateSuccess(""), 3500);
    } catch (err) {
      setPostCreateError(err.message || "Unable to create post.");
    } finally {
      setCreatingPost(false);
    }
  };

  // LIKE / UNLIKE
  const handleLike = async (postId, isLiked) => {
    try {
      setLikingPostId(postId);

      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login to like posts.");

      const response = await fetch(
        `${API_BASE_URL}/api/interactions/posts/${postId}/like`,
        {
          method: isLiked ? "DELETE" : "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to update like.");

      await fetchPosts();
    } catch (err) {
      setError(err.message);
    } finally {
      setLikingPostId(null);
    }
  };

  // CHECK CURRENT USER LIKE
  const isPostLikedByCurrentUser = (post) => {
    const user = getCurrentUser();
    const currentUserId = user?._id || user?.id;

    if (!currentUserId) return false;

    return (post.likes || []).some((likeUser) => {
      const userId = typeof likeUser === "string" ? likeUser : likeUser?._id;

      return userId &&
        userId.toString() === currentUserId.toString();
    });
  };

  // SHARE POST
  const handleShare = async (postId) => {
    try {
      setSharingPostId(postId);

      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login to share posts.");

      const response = await fetch(
        `${API_BASE_URL}/api/interactions/posts/${postId}/share`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to share post.");

      await fetchPosts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSharingPostId(null);
    }
  };

  // LOAD COMMENTS
  const loadComments = async (postId) => {
    try {
      setCommentsLoading((previous) => ({ ...previous, [postId]: true }));

      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login to view comments.");

      const response = await fetch(
        `${API_BASE_URL}/api/interactions/posts/${postId}/comments`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load comments.");

      setComments((previous) => ({
        ...previous,
        [postId]: data.comments || data.data || [],
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setCommentsLoading((previous) => ({ ...previous, [postId]: false }));
    }
  };

  // TOGGLE COMMENTS
  const toggleComments = async (postId) => {
    const isCurrentlyOpen = commentsOpen[postId];

    setCommentsOpen((previous) => ({
      ...previous,
      [postId]: !isCurrentlyOpen,
    }));

    if (!isCurrentlyOpen && !comments[postId]) {
      await loadComments(postId);
    }
  };

  // ADD COMMENT
  const handleAddComment = async (postId) => {
    const content = (commentText[postId] || "").trim();

    if (!content) return;

    if (content.length > 2000) {
      setError("Comment cannot exceed 2000 characters.");
      return;
    }

    try {
      setCommentSubmitting((previous) => ({ ...previous, [postId]: true }));

      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login to comment.");

      const response = await fetch(
        `${API_BASE_URL}/api/interactions/posts/${postId}/comments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ content }),
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to add comment.");

      setCommentText((previous) => ({ ...previous, [postId]: "" }));
      await loadComments(postId);
      await fetchPosts();
    } catch (err) {
      setError(err.message);
    } finally {
      setCommentSubmitting((previous) => ({ ...previous, [postId]: false }));
    }
  };

  // REPORT POST
  const handleReportPost = async (postId) => {
    const reason = window.prompt(
      "Why are you reporting this post?\n\nExamples: spam, harassment, or inappropriate content."
    );

    if (reason === null) return;

    const trimmedReason = reason.trim();

    if (!trimmedReason) {
      setReportError("Please enter a reason for reporting this post.");
      setReportMessage("");
      return;
    }

    const description = window.prompt(
      "Add any extra details (optional):"
    );

    if (description === null) return;

    try {
      setReportingPostId(postId);
      setReportError("");
      setReportMessage("");

      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please log in to report a post.");

      const response = await fetch(`${API_BASE_URL}/api/reports`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetType: "post",
          targetId: postId,
          reason: trimmedReason,
          description: description.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit your report.");
      }

      setReportMessage(
        "Your report has been submitted successfully. Thank you for helping keep the community safe."
      );
    } catch (err) {
      setReportError(err.message || "Unable to submit your report.");
    } finally {
      setReportingPostId(null);
    }
  };

  // PIN POST
  const handlePinPost = async (postId) => {
    try {
      setPinningPostId(postId);
      setError("");

      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login.");

      const response = await fetch(`${API_BASE_URL}/api/posts/${postId}/pin`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to pin post.");

      await fetchPosts();
    } catch (err) {
      setError(err.message);
    } finally {
      setPinningPostId(null);
    }
  };

  // UNPIN POST
  const handleUnpinPost = async (postId) => {
    try {
      setPinningPostId(postId);
      setError("");

      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login.");

      const response = await fetch(`${API_BASE_URL}/api/posts/${postId}/unpin`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to unpin post.");

      await fetchPosts();
    } catch (err) {
      setError(err.message);
    } finally {
      setPinningPostId(null);
    }
  };

  // REMOVE POST - MODERATION
  const handleRemovePost = async (postId) => {
    if (!isCommunityModerator()) return;

    const reason = window.prompt("Enter a reason for removing this post:");
    if (reason === null) return;

    const trimmedReason = reason.trim();

    if (!trimmedReason) {
      setError("A removal reason is required.");
      return;
    }

    try {
      setRemovingPostId(postId);
      setError("");

      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login.");

      const response = await fetch(`${API_BASE_URL}/api/posts/${postId}/remove`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: trimmedReason }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to remove post.");

      await fetchPosts();
    } catch (err) {
      setError(err.message);
    } finally {
      setRemovingPostId(null);
    }
  };

  // REMOVE COMMENT - MODERATION
  const handleRemoveComment = async (postId, commentId) => {
    if (!isCommunityModerator()) return;

    const reason = window.prompt("Enter a reason for removing this comment:");
    if (reason === null) return;

    const trimmedReason = reason.trim();

    if (!trimmedReason) {
      setError("A removal reason is required.");
      return;
    }

    try {
      setRemovingCommentId(commentId);
      setError("");

      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login.");

      const response = await fetch(
        `${API_BASE_URL}/api/interactions/comments/${commentId}/remove`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ reason: trimmedReason }),
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to remove comment.");

      await loadComments(postId);
      await fetchPosts();
    } catch (err) {
      setError(err.message);
    } finally {
      setRemovingCommentId(null);
    }
  };

  // LOADING STATE
  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border" role="status" aria-hidden="true" />
        <p className="mt-3">Loading community...</p>
      </div>
    );
  }

  // ERROR STATE
  if (error && !community) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">{error}</div>
        <Link to="/communities" className="btn btn-primary">
          Back to Communities
        </Link>
      </div>
    );
  }

  if (!community) {
    return (
      <div className="container py-5">
        <div className="alert alert-warning">Community not found.</div>
        <Link to="/communities" className="btn btn-primary">
          Back to Communities
        </Link>
      </div>
    );
  }

  const moderator = isCommunityModerator();

  // AVAILABLE MEMBERS FOR MODERATOR ASSIGNMENT
  const availableModeratorCandidates = approvedMembers.filter((membership) => {
    const user = membership.user;
    if (!user || user.isActive === false) return false;

    const userId = user._id || user.id;
    return userId && !isUserCommunityModerator(userId);
  });

  // MAIN UI
  return (
    <div className="community-details-page">
      <main className="container py-4">
        <div className="mb-4">
          <Link to="/communities" className="text-decoration-none">
            ← Back to Communities
          </Link>
        </div>

        {/* COMMUNITY HEADER */}
        <div className="card shadow-sm border-0 mb-4">
          <div className="card-body">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-start gap-3">
              <div>
                <div className="d-flex align-items-center flex-wrap gap-2 mb-2">
                  <h1 className="h2 mb-0">{community.name}</h1>

                  {community.location && (
                    <span className="badge bg-light text-dark">
                      📍 {community.location}
                    </span>
                  )}
                </div>

                {community.description && (
                  <p className="text-muted mb-2">{community.description}</p>
                )}

                <div className="d-flex flex-wrap gap-2">
                  {community.category && (
                    <span className="badge bg-primary">{community.category}</span>
                  )}

                  <span className="badge bg-secondary">
                    👥 {community.memberCount || 0} members
                  </span>

                  {community.locationType && (
                    <span className="badge bg-info text-dark">
                      {community.locationType}
                    </span>
                  )}
                </div>
              </div>

              <Link
                to={`/communities/${communityId}/events`}
                className="btn btn-primary"
              >
                📅 Events
              </Link>
            </div>

            {(community.rules || isCommunityModerator()) && (
              <div className="mt-4 p-3 bg-light rounded">
                <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                  <h6 className="fw-bold mb-0">Community Rules & Guidelines</h6>
                  {isCommunityModerator() && !editingRules && (
                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => { setRulesDraft(community.rules || ""); setEditingRules(true); }}>Edit rules</button>
                  )}
                </div>
                {editingRules ? (
                  <div>
                    <textarea className="form-control mb-2" rows="4" maxLength={2000} value={rulesDraft} onChange={(event) => setRulesDraft(event.target.value)} placeholder="Write community rules and guidelines (max 2000 characters)." />
                    <div className="d-flex gap-2">
                      <button type="button" className="btn btn-primary btn-sm" disabled={savingRules} onClick={saveCommunityRules}>{savingRules ? "Saving…" : "Save rules"}</button>
                      <button type="button" className="btn btn-outline-secondary btn-sm" disabled={savingRules} onClick={() => setEditingRules(false)}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <p className="mb-0 text-muted">{community.rules || "No community rules have been added yet."}</p>
                )}
              </div>
            )}

            {Array.isArray(community.tags) && community.tags.length > 0 && (
              <div className="mt-3 d-flex flex-wrap gap-2">
                {community.tags.map((tag) => (
                  <span
                    key={tag}
                    className="badge rounded-pill bg-light text-dark border"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* COMMUNITY MODERATOR MANAGEMENT */}
        {moderator && (
          <div className="card shadow-sm border-0 mb-4">
            <div className="card-body">
              <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-3">
                <div>
                  <h2 className="h5 mb-1">👥 Manage Community Moderators</h2>
                  <p className="text-muted small mb-0">
                    Assign approved community members as moderators and manage existing community moderators.
                  </p>
                </div>

                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary"
                  onClick={refreshModeratorManagementData}
                  disabled={loadingModeratorData}
                >
                  {loadingModeratorData ? "Refreshing..." : "↻ Refresh"}
                </button>
              </div>

              {moderatorManagementError && (
                <div className="alert alert-danger">{moderatorManagementError}</div>
              )}

              {moderatorManagementSuccess && (
                <div className="alert alert-success">{moderatorManagementSuccess}</div>
              )}

              <div className="mb-4">
                <h3 className="h6 fw-bold">Current Moderators</h3>

                {loadingModeratorData ? (
                  <div className="text-muted small">Loading moderators...</div>
                ) : communityModerators.length === 0 ? (
                  <div className="alert alert-warning mb-0">
                    No community moderators were found.
                  </div>
                ) : (
                  <div className="row g-3">
                    {communityModerators.map((moderatorUser) => {
                      const moderatorUserId = moderatorUser?._id || moderatorUser?.id;

                      const isCreator =
                        community.createdBy &&
                        moderatorUserId &&
                        (community.createdBy?._id || community.createdBy).toString() ===
                          moderatorUserId.toString();

                      const isOnlyModerator = communityModerators.length === 1;
                      const isRemoving = moderatorActionUserId === moderatorUserId;

                      return (
                        <div className="col-12 col-md-6" key={moderatorUserId}>
                          <div className="border rounded p-3 h-100">
                            <div className="d-flex justify-content-between align-items-start gap-3">
                              <div>
                                <div className="fw-semibold">
                                  {moderatorUser.name || "Community Moderator"}
                                </div>

                                <div className="small text-muted">{moderatorUser.email}</div>

                                {moderatorUser.hometown && (
                                  <div className="small text-muted mt-1">
                                    📍 {moderatorUser.hometown}
                                  </div>
                                )}

                                <div className="mt-2">
                                  <span className="badge bg-primary">Community Moderator</span>
                                  {isCreator && (
                                    <span className="badge bg-success ms-2">Creator</span>
                                  )}
                                </div>
                              </div>

                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                disabled={isRemoving || isCreator || isOnlyModerator}
                                onClick={() =>
                                  handleRemoveCommunityModerator(
                                    moderatorUserId,
                                    moderatorUser.name
                                  )
                                }
                                title={
                                  isCreator
                                    ? "The community creator cannot be removed."
                                    : isOnlyModerator
                                    ? "A community must have at least one moderator."
                                    : "Remove moderator"
                                }
                              >
                                {isRemoving ? "Removing..." : "Remove"}
                              </button>
                            </div>

                            {isCreator && (
                              <div className="small text-muted mt-2">
                                The community creator must remain a moderator.
                              </div>
                            )}

                            {!isCreator && isOnlyModerator && (
                              <div className="small text-muted mt-2">
                                The last moderator cannot be removed.
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border-top pt-4">
                <h3 className="h6 fw-bold mb-2">Add Community Moderator</h3>
                <p className="small text-muted">
                  Only approved and active members can be assigned as community moderators.
                </p>

                {loadingModeratorData ? (
                  <div className="text-muted small">Loading approved members...</div>
                ) : availableModeratorCandidates.length === 0 ? (
                  <div className="alert alert-light border mb-0">
                    There are currently no eligible approved members available to become moderators.
                  </div>
                ) : (
                  <div className="row g-2 align-items-end">
                    <div className="col-12 col-md-8">
                      <label htmlFor="moderator-member-select" className="form-label">
                        Approved Member
                      </label>

                      <select
                        id="moderator-member-select"
                        className="form-select"
                        value={selectedModeratorUserId}
                        onChange={(event) => setSelectedModeratorUserId(event.target.value)}
                      >
                        <option value="">Select a member...</option>

                        {availableModeratorCandidates.map((membership) => {
                          const user = membership.user;
                          const userId = user?._id || user?.id;

                          return (
                            <option key={userId} value={userId}>
                              {user?.name || "Community Member"} — {user?.email || ""}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="col-12 col-md-4">
                      <button
                        type="button"
                        className="btn btn-primary w-100"
                        disabled={!selectedModeratorUserId || moderatorActionUserId !== null}
                        onClick={handleAddCommunityModerator}
                      >
                        {moderatorActionUserId === selectedModeratorUserId
                          ? "Adding..."
                          : "Add Moderator"}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="alert alert-info mt-4 mb-0 small">
                <strong>Moderator rules:</strong> Community moderators can manage community content and member requests. The creator cannot be removed, and a community must always retain at least one moderator.
              </div>
            </div>
          </div>
        )}

        {/* GENERAL ERROR */}
        {error && (
          <div className="alert alert-danger alert-dismissible">
            {error}
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={() => setError("")}
            />
          </div>
        )}

        {/* REPORT FEEDBACK */}
        {reportMessage && (
          <div className="alert alert-success" role="status">
            {reportMessage}
            <button
              type="button"
              className="btn-close float-end"
              aria-label="Dismiss report message"
              onClick={() => setReportMessage("")}
            />
          </div>
        )}

        {reportError && (
          <div className="alert alert-danger" role="alert">
            {reportError}
            <button
              type="button"
              className="btn-close float-end"
              aria-label="Dismiss report error"
              onClick={() => setReportError("")}
            />
          </div>
        )}

        {/* CREATE POST */}
        <div className="card shadow-sm border-0 mb-4">
          <div className="card-body">
            <h2 className="h5 mb-3">Share with your community</h2>

            {postCreateError && (
              <div className="alert alert-danger">{postCreateError}</div>
            )}

            {postCreateSuccess && (
              <div className="alert alert-success">{postCreateSuccess}</div>
            )}

            <textarea
              className="form-control mb-3"
              rows="4"
              maxLength="5000"
              placeholder="Share an update, discussion, or local information..."
              value={postContent}
              onChange={(event) => setPostContent(event.target.value)}
            />

            <div className="d-flex flex-column flex-md-row gap-2 mb-3">
              <select
                className="form-select"
                value={postType}
                onChange={(event) => setPostType(event.target.value)}
              >
                <option value="post">Post</option>
                <option value="discussion">Discussion</option>
                {moderator && <option value="announcement">Announcement</option>}
              </select>

              <label className="btn btn-outline-secondary mb-0">
                📷 Add Images
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  hidden
                  onChange={handleImageSelection}
                />
              </label>

              <button
                type="button"
                className="btn btn-primary"
                onClick={handleCreatePost}
                disabled={creatingPost}
              >
                {creatingPost ? "Publishing..." : "Publish Post"}
              </button>
            </div>

            <div className="small text-muted mb-3">
              {postContent.length}/5000 characters • Maximum 5 images, 5 MB each
            </div>

            {imagePreviews.length > 0 && (
              <div className="row g-2">
                {imagePreviews.map((preview, index) => (
                  <div className="col-6 col-md-3" key={`${preview}-${index}`}>
                    <div className="position-relative">
                      <img
                        src={preview}
                        alt={`Selected ${index + 1}`}
                        className="img-fluid rounded border"
                        style={{
                          width: "100%",
                          height: "150px",
                          objectFit: "cover",
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-sm btn-danger position-absolute top-0 end-0 m-1"
                        onClick={() => handleRemoveImage(index)}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* FEED HEADER */}
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="h4 mb-0">Community Feed</h2>
          <span className="text-muted small">
            {posts.length} {posts.length === 1 ? "post" : "posts"}
          </span>
        </div>

        {/* FEED */}
        {postsLoading ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body text-center py-5">
              <div className="spinner-border" role="status" aria-hidden="true" />
              <p className="mt-3 mb-0">Loading posts...</p>
            </div>
          </div>
        ) : posts.length === 0 ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body text-center py-5">
              <div className="fs-1 mb-3">💬</div>
              <h3 className="h5">No posts yet</h3>
              <p className="text-muted mb-0">
                Be the first person to share something with this community.
              </p>
            </div>
          </div>
        ) : (
          <div className="d-flex flex-column gap-4">
            {posts.map((post) => {
              const isLiked = isPostLikedByCurrentUser(post);
              const postComments = comments[post._id] || [];
              const postAuthor = post.author?.name || "Community Member";
              const isPinning = pinningPostId === post._id;

              return (
                <article className="card shadow-sm border-0" key={post._id}>
                  <div className="card-body">
                    {/* POST HEADER */}
                    <div className="d-flex justify-content-between align-items-start gap-3">
                      <div className="d-flex align-items-center gap-2">
                        <div
                          className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center"
                          style={{
                            width: "42px",
                            height: "42px",
                            flexShrink: 0,
                          }}
                        >
                          {postAuthor.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <div className="fw-semibold">{postAuthor}</div>
                          <div className="small text-muted">
                            {post.createdAt
                              ? new Date(post.createdAt).toLocaleString()
                              : ""}
                          </div>
                        </div>
                      </div>

                      {/* MODERATOR CONTROLS */}
                      {moderator && (
                        <div className="d-flex flex-wrap gap-2 justify-content-end">
                          {post.isPinned ? (
                            <button
                              type="button"
                              className="btn btn-sm btn-warning"
                              disabled={isPinning}
                              onClick={() => handleUnpinPost(post._id)}
                            >
                              {isPinning ? "Updating..." : "📌 Unpin"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-warning"
                              disabled={isPinning}
                              onClick={() => handlePinPost(post._id)}
                            >
                              {isPinning ? "Updating..." : "📌 Pin"}
                            </button>
                          )}

                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            disabled={removingPostId === post._id}
                            onClick={() => handleRemovePost(post._id)}
                          >
                            {removingPostId === post._id ? "Removing..." : "🗑 Remove"}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* POST BADGES */}
                    <div className="d-flex flex-wrap gap-2 mt-3">
                      {post.isPinned && (
                        <span className="badge bg-warning text-dark">📌 Pinned</span>
                      )}

                      {post.postType === "announcement" && (
                        <span className="badge bg-danger">📢 Announcement</span>
                      )}

                      {post.postType === "discussion" && (
                        <span className="badge bg-info text-dark">💬 Discussion</span>
                      )}
                    </div>

                    {/* POST CONTENT */}
                    <div className="mt-3">
                      <p
                        className="mb-3"
                        style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
                      >
                        {post.content}
                      </p>

                      {/* POST IMAGES */}
                      {Array.isArray(post.images) && post.images.length > 0 && (
                        <div className="row g-2 mb-3">
                          {post.images.map((image, index) => (
                            <div
                              className={post.images.length === 1 ? "col-12" : "col-6"}
                              key={`${image}-${index}`}
                            >
                              <img
                                src={`${API_BASE_URL}${image}`}
                                alt={`Post image ${index + 1}`}
                                className="img-fluid rounded border"
                                style={{
                                  width: "100%",
                                  maxHeight: "500px",
                                  objectFit: "cover",
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* POST STATS */}
                    <div className="d-flex justify-content-between text-muted small mb-2">
                      <span>❤️ {(post.likes || []).length} likes</span>
                      <span>
                        💬 {post.commentsCount || 0} comments • 🔄 {post.sharesCount || 0} shares
                      </span>
                    </div>

                    <hr />

                    {/* POST ACTIONS */}
                    <div className="d-flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          isLiked ? "btn-primary" : "btn-outline-primary"
                        }`}
                        disabled={likingPostId === post._id}
                        onClick={() => handleLike(post._id, isLiked)}
                      >
                        {likingPostId === post._id
                          ? "..."
                          : isLiked
                          ? "❤️ Liked"
                          : "🤍 Like"}
                      </button>

                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => toggleComments(post._id)}
                      >
                        💬 {commentsOpen[post._id] ? "Hide Comments" : "Comments"}
                      </button>

                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        disabled={sharingPostId === post._id}
                        onClick={() => handleShare(post._id)}
                      >
                        {sharingPostId === post._id ? "Sharing..." : "🔄 Share"}
                      </button>

                      {/* REPORT POST BUTTON */}
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        disabled={reportingPostId === post._id}
                        onClick={() => handleReportPost(post._id)}
                      >
                        {reportingPostId === post._id
                          ? "Submitting..."
                          : "🚩 Report"}
                      </button>
                    </div>

                    {/* COMMENTS */}
                    {commentsOpen[post._id] && (
                      <div className="mt-4">
                        <h3 className="h6">Comments</h3>

                        {commentsLoading[post._id] ? (
                          <div className="text-muted small">Loading comments...</div>
                        ) : (
                          <>
                            {postComments.length === 0 ? (
                              <div className="text-muted small mb-3">
                                No comments yet.
                              </div>
                            ) : (
                              <div className="d-flex flex-column gap-3 mb-3">
                                {postComments.map((comment) => {
                                  const commentAuthor =
                                    comment.author?.name || "Community Member";

                                  return (
                                    <div className="border rounded p-3" key={comment._id}>
                                      <div className="d-flex justify-content-between align-items-start gap-2">
                                        <div>
                                          <div className="fw-semibold">{commentAuthor}</div>
                                          <div className="small text-muted">
                                            {comment.createdAt
                                              ? new Date(comment.createdAt).toLocaleString()
                                              : ""}
                                          </div>
                                        </div>

                                        {moderator && (
                                          <button
                                            type="button"
                                            className="btn btn-sm btn-outline-danger"
                                            disabled={removingCommentId === comment._id}
                                            onClick={() =>
                                              handleRemoveComment(post._id, comment._id)
                                            }
                                          >
                                            {removingCommentId === comment._id
                                              ? "Removing..."
                                              : "🗑 Remove"}
                                          </button>
                                        )}
                                      </div>

                                      <p
                                        className="mb-0 mt-2"
                                        style={{
                                          whiteSpace: "pre-wrap",
                                          wordBreak: "break-word",
                                        }}
                                      >
                                        {comment.content}
                                      </p>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* ADD COMMENT */}
                            <div className="d-flex flex-column gap-2">
                              <textarea
                                className="form-control"
                                rows="2"
                                maxLength="2000"
                                placeholder="Write a comment..."
                                value={commentText[post._id] || ""}
                                onChange={(event) =>
                                  setCommentText((previous) => ({
                                    ...previous,
                                    [post._id]: event.target.value,
                                  }))
                                }
                              />

                              <div className="d-flex justify-content-between align-items-center">
                                <span className="small text-muted">
                                  {(commentText[post._id] || "").length}/2000
                                </span>

                                <button
                                  type="button"
                                  className="btn btn-sm btn-primary"
                                  disabled={
                                    commentSubmitting[post._id] ||
                                    !(commentText[post._id] || "").trim()
                                  }
                                  onClick={() => handleAddComment(post._id)}
                                >
                                  {commentSubmitting[post._id]
                                    ? "Posting..."
                                    : "Add Comment"}
                                </button>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default CommunityDetails;
