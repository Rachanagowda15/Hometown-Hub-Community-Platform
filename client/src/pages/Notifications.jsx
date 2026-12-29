
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Notifications.css";

const API_BASE_URL = "/api";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please login to view notifications.");
      }

      const response = await fetch(`${API_BASE_URL}/notifications`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load notifications");
      }

      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAsRead = async (notificationId) => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_BASE_URL}/notifications/${notificationId}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          data.message || "Unable to mark notification as read"
        );
      }

      setNotifications((current) =>
        current.map((notification) =>
          notification._id === notificationId
            ? { ...notification, isRead: true }
            : notification
        )
      );

      setUnreadCount((current) => Math.max(0, current - 1));
    } catch (err) {
      setError(err.message);
    }
  };

  const markAllAsRead = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_BASE_URL}/notifications/read-all`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          data.message || "Unable to mark notifications as read"
        );
      }

      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          isRead: true,
        }))
      );

      setUnreadCount(0);
    } catch (err) {
      setError(err.message);
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "membership_approved":
        return "🎉";
      case "membership_rejected":
        return "❌";
      case "event_created":
        return "📅";
      case "event_updated":
        return "✏️";
      case "event_cancelled":
        return "🚫";
      case "event_joined":
        return "👥";
      case "event_left":
        return "👋";
      case "announcement":
        return "📢";
      case "community_approved":
        return "🏡";
      default:
        return "🔔";
    }
  };

  const getNotificationClass = (type) => {
    if (type.includes("membership")) {
      return "notification-membership";
    }

    if (type.includes("event")) {
      return "notification-event";
    }

    if (type === "announcement") {
      return "notification-announcement";
    }

    return "notification-community";
  };

  return (
    <div className="notifications-page">
      <header className="notifications-header">
        <div>
          <Link to="/dashboard" className="notifications-back-link">
            ← Dashboard
          </Link>

          <h1>Notifications 🔔</h1>

          <p>
            Stay updated with everything happening in your hometown
            community.
          </p>
        </div>

        <div className="notification-header-icon">🔔</div>
      </header>

      <main className="notifications-container">
        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        <section className="notifications-panel">
          <div className="notifications-panel-heading">
            <div>
              <span>YOUR UPDATES</span>

              <h2>Recent Notifications</h2>

              <p>
                {unreadCount > 0
                  ? `${unreadCount} unread notification${
                      unreadCount === 1 ? "" : "s"
                    }`
                  : "You're all caught up!"}
              </p>
            </div>

            {unreadCount > 0 && (
              <button
                className="mark-all-btn"
                onClick={markAllAsRead}
              >
                ✓ Mark all as read
              </button>
            )}
          </div>

          {loading && (
            <div className="notification-empty">
              <div>⏳</div>
              <h3>Loading notifications...</h3>
            </div>
          )}

          {!loading && notifications.length === 0 && (
            <div className="notification-empty">
              <div>🎉</div>
              <h3>No notifications yet</h3>

              <p>
                We'll let you know when something important happens in
                your community.
              </p>
            </div>
          )}

          {!loading && notifications.length > 0 && (
            <div className="notification-list">
              {notifications.map((notification) => (
                <div
                  key={notification._id}
                  className={`notification-card ${
                    notification.isRead
                      ? "notification-read"
                      : "notification-unread"
                  }`}
                  onClick={() =>
                    !notification.isRead &&
                    markAsRead(notification._id)
                  }
                >
                  <div
                    className={`notification-icon ${getNotificationClass(
                      notification.type
                    )}`}
                  >
                    {getNotificationIcon(notification.type)}
                  </div>

                  <div className="notification-content">
                    <div className="notification-title-row">
                      <h3>{notification.title}</h3>

                      {!notification.isRead && (
                        <span className="unread-dot">New</span>
                      )}
                    </div>

                    <p>{notification.message}</p>

                    <small>
                      {new Date(
                        notification.createdAt
                      ).toLocaleString()}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Notifications;
