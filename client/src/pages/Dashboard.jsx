
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import "./Dashboard.css";
import NotificationBell from "../components/NotificationBell";

function Dashboard() {
  const [memberships, setMemberships] = useState([]);
  const [loadingCommunities, setLoadingCommunities] = useState(true);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchMyCommunities = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch("/api/memberships/my", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (response.ok) {
          setMemberships(
            data.memberships || data.data || []
          );
        }
      } catch (error) {
        console.error(
          "Failed to load communities:",
          error
        );
      } finally {
        setLoadingCommunities(false);
      }
    };

    fetchMyCommunities();
  }, []);

  const user = JSON.parse(
    localStorage.getItem("user") || "{}"
  );

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const joinedCommunity =
    memberships.length > 0
      ? memberships[0].community
      : null;

  const communityId = joinedCommunity?._id;

  return (
    <div className="dashboard-page">

      {/* Top Navigation */}
      <nav className="dashboard-navbar">
        <div className="dashboard-brand">
          🏡 Hometown Hub
        </div>

        <div className="dashboard-nav-actions">
          <NotificationBell />

          <div className="user-mini">
            <div className="avatar">
              {user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div className="user-mini-info">
              <strong>
                {user.name || "Community User"}
              </strong>

              <small>
                {user.hometown || "Your hometown"}
              </small>
            </div>
          </div>

          <button
            className="logout-btn"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </nav>

      <main className="dashboard-container">

        {/* Welcome Hero */}
        <section className="welcome-card">

          <div className="welcome-content">

            <div className="welcome-badge">
              ✨ Welcome back
            </div>

            <h1>
              Hello,{" "}
              {user.name?.split(" ")[0] || "there"}! 👋
            </h1>

            <p>
              Stay connected with your hometown,
              discover what's happening around you,
              and be part of your community.
            </p>

            <div className="welcome-buttons">

              <Link
                to="/communities"
                className="primary-dashboard-btn"
              >
                🏘️ Explore Communities
              </Link>

              {communityId ? (
                <Link
                  to={`/communities/${communityId}/events`}
                  className="secondary-dashboard-btn"
                >
                  📅 Discover Events
                </Link>
              ) : (
                <Link
                  to="/communities"
                  className="secondary-dashboard-btn"
                >
                  📅 Discover Events
                </Link>
              )}

            </div>
          </div>

          <div className="welcome-illustration">
            <div className="sun">☀️</div>
            <div className="house">🏡</div>
            <div className="tree tree-one">🌳</div>
            <div className="tree tree-two">🌳</div>
            <div className="cloud cloud-one">☁️</div>
            <div className="cloud cloud-two">☁️</div>
          </div>

        </section>

        {/* Stats */}
        <section className="stats-grid">

          <div className="stat-card purple">
            <div className="stat-icon">🏘️</div>

            <div>
              <span>My Communities</span>
              <strong>{memberships.length}</strong>
            </div>
          </div>

          <div className="stat-card orange">
            <div className="stat-icon">📝</div>

            <div>
              <span>My Posts</span>
              <strong>5</strong>
            </div>
          </div>

          <div className="stat-card green">
            <div className="stat-icon">📅</div>

            <div>
              <span>Events Joined</span>
              <strong>3</strong>
            </div>
          </div>

          <div className="stat-card pink">
            <div className="stat-icon">❤️</div>

            <div>
              <span>Connections</span>
              <strong>12</strong>
            </div>
          </div>

        </section>

        {/* Main Dashboard Grid */}
        <section className="dashboard-grid">

          {/* Community */}
          <div className="dashboard-panel community-panel">

            <div className="panel-heading">

              <div>
                <span className="panel-label">
                  YOUR COMMUNITY
                </span>

                <h2>
                  {loadingCommunities
                    ? "Loading community..."
                    : joinedCommunity
                      ? joinedCommunity.name ||
                        "My Community"
                      : "No community joined yet"}
                </h2>
              </div>

              <span className="online-dot">
                ● Active
              </span>

            </div>

            <p className="panel-description">
              {joinedCommunity
                ? joinedCommunity.description ||
                  "Connect with people from your hometown community."
                : "Join a hometown community to start connecting with people."}
            </p>

            <div className="community-info-row">

              <div>
                <strong>
                  {joinedCommunity
                    ? joinedCommunity.memberCount || 0
                    : 0}
                </strong>

                <span>Members</span>
              </div>

              <div>
                <strong>10+</strong>
                <span>Posts</span>
              </div>

              <div>
                <strong>5+</strong>
                <span>Events</span>
              </div>

            </div>

            {communityId ? (
              <Link
                to={`/communities/${communityId}`}
                className="panel-action"
              >
                Open Community →
              </Link>
            ) : (
              <Link
                to="/communities"
                className="panel-action"
              >
                Find Community →
              </Link>
            )}

          </div>

          {/* Upcoming Events */}
          <div className="dashboard-panel">

            <div className="panel-heading">

              <div>
                <span className="panel-label">
                  UPCOMING
                </span>

                <h2>Events</h2>
              </div>

              {communityId ? (
                <Link
                  to={`/communities/${communityId}/events`}
                  className="view-link"
                >
                  View all
                </Link>
              ) : (
                <Link
                  to="/communities"
                  className="view-link"
                >
                  Find community
                </Link>
              )}

            </div>

            <div className="event-item">

              <div className="event-date">
                <strong>10</strong>
                <span>OCT</span>
              </div>

              <div className="event-details">
                <h4>
                  Bengaluru Community Meetup
                </h4>

                <p>
                  📍 Cubbon Park, Bengaluru
                </p>

                <small>
                  10:00 AM – 1:00 PM
                </small>
              </div>

            </div>

            <div className="event-item">

              <div className="event-date event-date-alt">
                <strong>15</strong>
                <span>OCT</span>
              </div>

              <div className="event-details">
                <h4>
                  Hometown Discussion
                </h4>

                <p>
                  📍 Bengaluru Community Hall
                </p>

                <small>
                  6:00 PM – 8:00 PM
                </small>
              </div>

            </div>

          </div>

        </section>

        {/* Quick Actions */}
        <section className="quick-section">

          <div className="section-title">

            <div>
              <span className="panel-label">
                GET INVOLVED
              </span>

              <h2>Quick Actions</h2>
            </div>

          </div>

          <div className="quick-grid">

            {communityId ? (
              <Link
                to={`/communities/${communityId}`}
                className="quick-card blue"
              >
                <span>✍️</span>

                <div>
                  <strong>
                    Create a Post
                  </strong>

                  <small>
                    Share something with your community
                  </small>
                </div>

                <b>→</b>
              </Link>
            ) : (
              <Link
                to="/communities"
                className="quick-card blue"
              >
                <span>✍️</span>

                <div>
                  <strong>
                    Create a Post
                  </strong>

                  <small>
                    Join a community to post
                  </small>
                </div>

                <b>→</b>
              </Link>
            )}

            {communityId ? (
              <Link
                to={`/communities/${communityId}/events`}
                className="quick-card orange"
              >
                <span>📅</span>

                <div>
                  <strong>
                    Community Events
                  </strong>

                  <small>
                    View and manage community events
                  </small>
                </div>

                <b>→</b>
              </Link>
            ) : (
              <Link
                to="/communities"
                className="quick-card orange"
              >
                <span>📅</span>

                <div>
                  <strong>
                    Find Events
                  </strong>

                  <small>
                    Join a community to see events
                  </small>
                </div>

                <b>→</b>
              </Link>
            )}

            <Link
              to="/communities"
              className="quick-card green"
            >
              <span>🤝</span>

              <div>
                <strong>
                  Find Communities
                </strong>

                <small>
                  Discover hometown communities
                </small>
              </div>

              <b>→</b>
            </Link>

            <Link
              to="/profile"
              className="quick-card purple"
            >
              <span>👤</span>

              <div>
                <strong>
                  Complete Profile
                </strong>

                <small>
                  Tell your community about yourself
                </small>
              </div>

              <b>→</b>
            </Link>

          </div>

        </section>

        {/* Recent Activity */}
        <section className="activity-panel">

          <div className="panel-heading">

            <div>
              <span className="panel-label">
                COMMUNITY
              </span>

              <h2>Recent Activity</h2>
            </div>

            {communityId ? (
              <Link
                to={`/communities/${communityId}`}
                className="view-link"
              >
                View feed
              </Link>
            ) : (
              <Link
                to="/communities"
                className="view-link"
              >
                View communities
              </Link>
            )}

          </div>

          <div className="activity-item">

            <div className="activity-avatar">
              📢
            </div>

            <div>
              <strong>
                New community announcement
              </strong>

              <p>
                Bengaluru Hometown Community has a
                new announcement.
              </p>

              <small>Recently</small>
            </div>

          </div>

          <div className="activity-item">

            <div className="activity-avatar">
              🎉
            </div>

            <div>
              <strong>
                New event created
              </strong>

              <p>
                A new community event has been added.
              </p>

              <small>Recently</small>
            </div>

          </div>

          <div className="activity-item">

            <div className="activity-avatar">
              💬
            </div>

            <div>
              <strong>
                Community discussions
              </strong>

              <p>
                People are sharing updates and ideas
                with the hometown community.
              </p>

              <small>Recently</small>
            </div>

          </div>

        </section>

      </main>

      {/* Mobile Bottom Navigation */}
      <div className="mobile-nav">

        <Link to="/dashboard">
          🏠
          <span>Home</span>
        </Link>

        <Link to="/communities">
          🏘️
          <span>Community</span>
        </Link>

        {communityId ? (
          <Link
            to={`/communities/${communityId}/events`}
          >
            📅
            <span>Events</span>
          </Link>
        ) : (
          <Link to="/communities">
            📅
            <span>Events</span>
          </Link>
        )}

        <Link to="/profile">
          👤
          <span>Profile</span>
        </Link>

      </div>

    </div>
  );
}

export default Dashboard;
