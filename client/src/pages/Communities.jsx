
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Communities.css";

function Communities() {
  const [communities, setCommunities] = useState([]);
  const [myMemberships, setMyMemberships] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [joinMessage, setJoinMessage] = useState("");
  const [joiningId, setJoiningId] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Please login to view communities.");
        }

        // Fetch current user so communities can be matched to hometown
        const userResponse = await fetch("/api/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const userData = await userResponse.json();

        if (!userResponse.ok) {
          throw new Error(
            userData.message || "Failed to load your profile"
          );
        }

        setCurrentUser(userData.user);

        // Fetch communities
        const communityResponse = await fetch("/api/communities", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const communityData = await communityResponse.json();

        if (!communityResponse.ok) {
          throw new Error(
            communityData.message || "Failed to load communities"
          );
        }

        setCommunities(
          communityData.communities ||
            communityData.data ||
            []
        );

        // Fetch current user's memberships
        const membershipResponse = await fetch("/api/memberships/my", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const membershipData = await membershipResponse.json();

        if (membershipResponse.ok) {
          setMyMemberships(
            membershipData.memberships ||
              membershipData.data ||
              []
          );
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getMembershipStatus = (communityId) => {
    const membership = myMemberships.find(
      (item) =>
        item.community?._id === communityId ||
        item.community === communityId
    );

    return membership?.status || null;
  };

  const handleJoinCommunity = async (communityId) => {
    try {
      setJoiningId(communityId);
      setJoinMessage("");
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `/api/communities/${communityId}/join`,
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

      setJoinMessage(
        data.message ||
          "Community membership request submitted successfully."
      );

      const membershipResponse = await fetch("/api/memberships/my", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const membershipData = await membershipResponse.json();

      if (membershipResponse.ok) {
        setMyMemberships(
          membershipData.memberships ||
            membershipData.data ||
            []
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setJoiningId(null);
    }
  };

  // Put hometown-matching communities first.
  const sortedCommunities = [...communities].sort((a, b) => {
    if (!currentUser?.hometown) {
      return 0;
    }

    const userHometown =
      currentUser.hometown.trim().toLowerCase();

    const aMatches =
      a.location?.trim().toLowerCase() === userHometown;

    const bMatches =
      b.location?.trim().toLowerCase() === userHometown;

    if (aMatches && !bMatches) return -1;
    if (!aMatches && bMatches) return 1;

    return 0;
  });

  const hometownMatches = sortedCommunities.filter(
    (community) =>
      currentUser?.hometown &&
      community.location?.trim().toLowerCase() ===
        currentUser.hometown.trim().toLowerCase()
  );

  return (
    <div className="communities-page">
      {/* Header */}
      <header className="communities-header">
        <div>
          <Link to="/dashboard" className="back-link">
            ← Dashboard
          </Link>

          <h1>Find Your Community 🏡</h1>

          <p>
            Discover hometown communities and connect with
            people from the places that matter to you.
          </p>

          {currentUser?.hometown && (
            <div className="mt-3">
              <span className="badge bg-primary">
                📍 Your hometown: {currentUser.hometown}
              </span>
            </div>
          )}
        </div>

        <div className="community-header-icon">
          🤝
        </div>
      </header>

      {/* Main content */}
      <main className="communities-container">
        {joinMessage && (
          <div className="alert alert-success">
            {joinMessage}
          </div>
        )}

        {error && !loading && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        {/* Hometown recommendation */}
        {!loading &&
          !error &&
          currentUser?.hometown &&
          hometownMatches.length > 0 && (
            <div className="alert alert-info">
              <strong>
                🏡 Communities for your hometown
              </strong>
              <br />
              We found {hometownMatches.length}{" "}
              {hometownMatches.length === 1
                ? "community"
                : "communities"}{" "}
              matching <strong>{currentUser.hometown}</strong>.
            </div>
          )}

        <div className="community-section-title">
          <div>
            <span>HOMETOWN COMMUNITIES</span>

            <h2>Explore Communities</h2>
          </div>

          <div className="community-count">
            {communities.length}{" "}
            {communities.length === 1
              ? "community"
              : "communities"}
          </div>
        </div>

        {loading && (
          <div className="community-message">
            <div className="empty-icon">⏳</div>

            <h3>Loading communities...</h3>

            <p>
              Finding hometown communities for you.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          communities.length === 0 && (
            <div className="community-message">
              <div className="empty-icon">
                🏘️
              </div>

              <h3>
                No communities available yet
              </h3>

              <p>
                Be the first to create a hometown
                community.
              </p>
            </div>
          )}

        {!loading && communities.length > 0 && (
          <div className="communities-grid">
            {sortedCommunities.map((community) => {
              const status = getMembershipStatus(
                community._id
              );

              const isHometownMatch =
                currentUser?.hometown &&
                community.location?.trim().toLowerCase() ===
                  currentUser.hometown.trim().toLowerCase();

              return (
                <div
                  className="community-explore-card"
                  key={community._id}
                >
                  <div className="community-card-top">
                    <div className="community-icon">
                      🏡
                    </div>

                    <span className="community-status">
                      ● Active
                    </span>
                  </div>

                  {isHometownMatch && (
                    <div className="mb-2">
                      <span className="badge bg-success">
                        ⭐ Your Hometown
                      </span>
                    </div>
                  )}

                  <Link
                    to={`/communities/${community._id}`}
                    className="community-name-link"
                  >
                    <h3>{community.name}</h3>
                  </Link>

                  <div className="community-location">
                    📍 {community.location}
                  </div>

                  <p>
                    {community.description ||
                      "Connect with people from this hometown community."}
                  </p>

                  <div className="community-card-stats">
                    <div>
                      <strong>
                        {community.memberCount || 0}
                      </strong>

                      <span>Members</span>
                    </div>

                    <div>
                      <strong>
                        {community.locationType ||
                          "Community"}
                      </strong>

                      <span>Type</span>
                    </div>
                  </div>

                  <button
                    className="join-community-btn"
                    onClick={() =>
                      handleJoinCommunity(
                        community._id
                      )
                    }
                    disabled={
                      joiningId === community._id ||
                      status === "pending" ||
                      status === "approved"
                    }
                  >
                    {joiningId === community._id
                      ? "Joining..."
                      : status === "pending"
                      ? "🟡 Request Pending"
                      : status === "approved"
                      ? "🟢 Joined"
                      : "Join Community →"}
                  </button>

                  <Link
                    to={`/communities/${community._id}/events`}
                    className="community-events-link"
                  >
                    📅 View Events
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default Communities;
