import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "/api";

const INTEREST_OPTIONS = [
  "Local News",
  "Community Events",
  "Culture & Traditions",
  "Sports",
  "Education",
  "Jobs & Careers",
  "Business",
  "Volunteering",
  "Social Causes",
  "Local Food",
  "Travel",
  "Neighborhood Updates",
];

function Onboarding() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [communities, setCommunities] = useState([]);

  const [formData, setFormData] = useState({
    name: "",
    hometown: "",
    hometownType: "city",
    bio: "",
    interests: [],
  });

  const [step, setStep] = useState(1);

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [loadingCommunities, setLoadingCommunities] =
    useState(false);

  const [joiningCommunityId, setJoiningCommunityId] =
    useState(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    fetchUser();
  }, [token, navigate]);

  const fetchUser = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/auth/me`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load your profile"
        );
      }

      setUser(data.user);

      setFormData({
        name: data.user.name || "",
        hometown: data.user.hometown || "",
        hometownType:
          data.user.hometownType || "city",
        bio: data.user.bio || "",
        interests: data.user.interests || [],
      });
    } catch (err) {
      setError(err.message);

      if (
        err.message.toLowerCase().includes("authentication") ||
        err.message.toLowerCase().includes("token")
      ) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  };

  const toggleInterest = (interest) => {
    setFormData((previousData) => {
      const alreadySelected =
        previousData.interests.includes(interest);

      return {
        ...previousData,
        interests: alreadySelected
          ? previousData.interests.filter(
              (item) => item !== interest
            )
          : [...previousData.interests, interest],
      };
    });
  };

  const saveProfile = async () => {
    try {
      setSavingProfile(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/auth/profile`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: formData.name.trim(),
            hometown: formData.hometown.trim(),
            hometownType: formData.hometownType,
            bio: formData.bio.trim(),
            interests: formData.interests,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to save your profile"
        );
      }

      setUser(data.user);

      localStorage.setItem(
        "user",
        JSON.stringify(data.user)
      );

      setMessage("Profile details saved successfully.");

      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setSavingProfile(false);
    }
  };

  const fetchCommunities = async () => {
    try {
      setLoadingCommunities(true);
      setError("");

      const response = await fetch(
        `${API_URL}/communities`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load communities"
        );
      }

      setCommunities(data.communities || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingCommunities(false);
    }
  };

  const matchingCommunities = useMemo(() => {
    const hometown = formData.hometown
      .trim()
      .toLowerCase();

    const hometownType = formData.hometownType;

    if (!hometown) {
      return communities;
    }

    return [...communities].sort((a, b) => {
      const aLocation =
        (a.location || "").toLowerCase();

      const bLocation =
        (b.location || "").toLowerCase();

      const aType =
        a.locationType || a.hometownType;

      const bType =
        b.locationType || b.hometownType;

      const aMatches =
        aLocation === hometown &&
        aType === hometownType;

      const bMatches =
        bLocation === hometown &&
        bType === hometownType;

      if (aMatches && !bMatches) {
        return -1;
      }

      if (!aMatches && bMatches) {
        return 1;
      }

      return (
        (b.memberCount || 0) -
        (a.memberCount || 0)
      );
    });
  }, [
    communities,
    formData.hometown,
    formData.hometownType,
  ]);

  const getMembershipStatus = (community) => {
    if (!user?._id || !community) {
      return null;
    }

    if (
      community.members?.some(
        (member) =>
          member.toString() === user._id.toString()
      )
    ) {
      return "approved";
    }

    if (
      community.pendingMembers?.some(
        (member) =>
          member.toString() === user._id.toString()
      )
    ) {
      return "pending";
    }

    return community.membershipStatus || null;
  };

  const joinCommunity = async (communityId) => {
    try {
      setJoiningCommunityId(communityId);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/communities/${communityId}/join`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to join community"
        );
      }

      setMessage(
        data.message ||
          "Community join request submitted successfully."
      );

      await fetchCommunities();
    } catch (err) {
      setError(err.message);
    } finally {
      setJoiningCommunityId(null);
    }
  };

  const handleProfileContinue = async () => {
    if (!formData.name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!formData.hometown.trim()) {
      setError("Please enter your hometown.");
      return;
    }

    const saved = await saveProfile();

    if (saved) {
      setStep(2);
      await fetchCommunities();
    }
  };

  const finishOnboarding = () => {
    navigate("/dashboard");
  };

  const skipToCommunities = async () => {
    setError("");
    setMessage("");
    setStep(2);
    await fetchCommunities();
  };

  if (loading) {
    return (
      <div className="container py-5">
        <div className="text-center py-5">
          <div
            className="spinner-border text-primary"
            role="status"
          >
            <span className="visually-hidden">
              Loading...
            </span>
          </div>

          <p className="text-secondary mt-3">
            Preparing your Hometown Hub profile...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4 py-md-5">
      <div className="row justify-content-center">
        <div className="col-lg-9">
          <div className="text-center mb-4">
            <span className="badge bg-primary-subtle text-primary mb-2">
              Welcome to Hometown Hub
            </span>

            <h1 className="fw-bold">
              Let&apos;s set up your community profile
            </h1>

            <p className="text-secondary mb-0">
              Tell us a little about yourself and discover
              people and communities connected to your hometown.
            </p>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-body p-4 p-md-5">

              <div className="d-flex align-items-center mb-4">
                <div
                  className={`rounded-circle d-flex align-items-center justify-content-center ${
                    step >= 1
                      ? "bg-primary text-white"
                      : "bg-light"
                  }`}
                  style={{
                    width: "40px",
                    height: "40px",
                  }}
                >
                  1
                </div>

                <div className="flex-grow-1 mx-2">
                  <div
                    className="progress"
                    style={{ height: "5px" }}
                  >
                    <div
                      className="progress-bar"
                      style={{
                        width:
                          step === 1
                            ? "0%"
                            : "100%",
                      }}
                    />
                  </div>
                </div>

                <div
                  className={`rounded-circle d-flex align-items-center justify-content-center ${
                    step >= 2
                      ? "bg-primary text-white"
                      : "bg-light text-secondary"
                  }`}
                  style={{
                    width: "40px",
                    height: "40px",
                  }}
                >
                  2
                </div>
              </div>

              {message && (
                <div className="alert alert-success">
                  {message}
                </div>
              )}

              {error && (
                <div className="alert alert-danger">
                  {error}
                </div>
              )}

              {step === 1 && (
                <>
                  <div className="mb-4">
                    <h3 className="fw-bold mb-1">
                      Your hometown profile
                    </h3>

                    <p className="text-secondary">
                      These details help Hometown Hub find
                      relevant local communities for you.
                    </p>
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">
                        Full Name
                      </label>

                      <input
                        type="text"
                        name="name"
                        className="form-control"
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="Enter your full name"
                        required
                      />
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">
                        Hometown
                      </label>

                      <input
                        type="text"
                        name="hometown"
                        className="form-control"
                        value={formData.hometown}
                        onChange={handleChange}
                        placeholder="e.g. Bengaluru"
                        required
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">
                      Hometown Type
                    </label>

                    <select
                      name="hometownType"
                      className="form-select"
                      value={formData.hometownType}
                      onChange={handleChange}
                    >
                      <option value="city">
                        City
                      </option>

                      <option value="village">
                        Village
                      </option>
                    </select>
                  </div>

                  <div className="mb-4">
                    <label className="form-label">
                      Short Bio
                      <span className="text-secondary">
                        {" "}
                        (optional)
                      </span>
                    </label>

                    <textarea
                      name="bio"
                      className="form-control"
                      rows="3"
                      value={formData.bio}
                      onChange={handleChange}
                      placeholder="Tell your hometown community a little about yourself..."
                    />
                  </div>

                  <div className="mb-4">
                    <label className="form-label fw-semibold">
                      What are you interested in?
                    </label>

                    <p className="small text-secondary">
                      Choose one or more interests to help
                      personalize your community experience.
                    </p>

                    <div className="d-flex flex-wrap gap-2">
                      {INTEREST_OPTIONS.map(
                        (interest) => {
                          const selected =
                            formData.interests.includes(
                              interest
                            );

                          return (
                            <button
                              type="button"
                              key={interest}
                              className={`btn ${
                                selected
                                  ? "btn-primary"
                                  : "btn-outline-secondary"
                              }`}
                              onClick={() =>
                                toggleInterest(interest)
                              }
                            >
                              {selected ? "✓ " : ""}
                              {interest}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <div className="d-flex justify-content-between gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={skipToCommunities}
                    >
                      Skip for Now
                    </button>

                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleProfileContinue}
                      disabled={savingProfile}
                    >
                      {savingProfile
                        ? "Saving..."
                        : "Save & Find Communities"}
                    </button>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <div className="mb-4">
                    <h3 className="fw-bold mb-1">
                      Find your hometown community
                    </h3>

                    <p className="text-secondary mb-0">
                      Communities matching{" "}
                      <strong>
                        {formData.hometown}
                      </strong>{" "}
                      are shown first.
                    </p>
                  </div>

                  {loadingCommunities ? (
                    <div className="text-center py-5">
                      <div
                        className="spinner-border text-primary"
                        role="status"
                      >
                        <span className="visually-hidden">
                          Loading communities...
                        </span>
                      </div>

                      <p className="text-secondary mt-3">
                        Finding communities...
                      </p>
                    </div>
                  ) : matchingCommunities.length === 0 ? (
                    <div className="text-center py-5">
                      <div className="display-5 mb-3">
                        🏘️
                      </div>

                      <h5 className="fw-bold">
                        No communities found yet
                      </h5>

                      <p className="text-secondary">
                        There is no matching community
                        available yet. You can continue to
                        the community area and create one.
                      </p>

                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() =>
                          navigate("/communities")
                        }
                      >
                        Go to Communities
                      </button>
                    </div>
                  ) : (
                    <div className="row g-3">
                      {matchingCommunities.map(
                        (community) => {
                          const membershipStatus =
                            getMembershipStatus(
                              community
                            );

                          const isMatching =
                            community.location
                              ?.trim()
                              .toLowerCase() ===
                              formData.hometown
                                .trim()
                                .toLowerCase() &&
                            community.locationType ===
                              formData.hometownType;

                          return (
                            <div
                              className="col-md-6"
                              key={community._id}
                            >
                              <div
                                className={`card h-100 ${
                                  isMatching
                                    ? "border-primary"
                                    : ""
                                }`}
                              >
                                <div className="card-body">
                                  {isMatching && (
                                    <span className="badge bg-primary mb-2">
                                      ⭐ Your Hometown
                                    </span>
                                  )}

                                  <h5 className="fw-bold">
                                    {community.name}
                                  </h5>

                                  <p className="small text-secondary mb-2">
                                    📍{" "}
                                    {community.location}{" "}
                                    ·{" "}
                                    {community.locationType}
                                  </p>

                                  <p className="text-secondary">
                                    {community.description ||
                                      "A local Hometown Hub community."}
                                  </p>

                                  <div className="small text-secondary mb-3">
                                    👥{" "}
                                    {community.memberCount ||
                                      0}{" "}
                                    members
                                  </div>

                                  {membershipStatus ===
                                    "approved" ? (
                                    <button
                                      type="button"
                                      className="btn btn-success w-100"
                                      onClick={() =>
                                        navigate(
                                          `/communities/${community._id}`
                                        )
                                      }
                                    >
                                      ✓ Open Community
                                    </button>
                                  ) : membershipStatus ===
                                    "pending" ? (
                                    <button
                                      type="button"
                                      className="btn btn-outline-warning w-100"
                                      disabled
                                    >
                                      Request Pending
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      className="btn btn-primary w-100"
                                      disabled={
                                        joiningCommunityId ===
                                        community._id
                                      }
                                      onClick={() =>
                                        joinCommunity(
                                          community._id
                                        )
                                      }
                                    >
                                      {joiningCommunityId ===
                                      community._id
                                        ? "Joining..."
                                        : "Join Community"}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        }
                      )}
                    </div>
                  )}

                  <div className="border-top mt-4 pt-4">
                    <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                      <div>
                        <h6 className="fw-bold mb-1">
                          Can&apos;t find your community?
                        </h6>

                        <p className="small text-secondary mb-0">
                          You can explore all communities or
                          create a new hometown community.
                        </p>
                      </div>

                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-outline-primary"
                          onClick={() =>
                            navigate("/communities")
                          }
                        >
                          Explore Communities
                        </button>

                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={finishOnboarding}
                        >
                          Finish
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}

            </div>
          </div>

          <div className="text-center mt-4">
            <small className="text-secondary">
              You can update your profile and interests later
              from your Profile page.
            </small>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Onboarding;