
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import "./Events.css";

const API_BASE_URL = "/api";

function Events() {
  const { communityId } = useParams();

  const [community, setCommunity] = useState(null);
  const [events, setEvents] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingEventId, setEditingEventId] = useState(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    location: "",
    startDateTime: "",
    endDateTime: "",
    capacity: "",
  });

  const token = localStorage.getItem("token");

  const getHeaders = () => ({
    Authorization: "Bearer " + token,
    "Content-Type": "application/json",
  });

  const loadCommunity = async () => {
    try {
      const response = await fetch(
        API_BASE_URL + "/communities/" + communityId,
        {
          headers: {
            Authorization: "Bearer " + token,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load community"
        );
      }

      setCommunity(data.community || data);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadEvents = async () => {
    try {
      const response = await fetch(
        API_BASE_URL + "/events/community/" + communityId,
        {
          headers: {
            Authorization: "Bearer " + token,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load events"
        );
      }

      setEvents(data.events || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadCurrentUser = async () => {
    try {
      const response = await fetch(
        API_BASE_URL + "/auth/me",
        {
          headers: {
            Authorization: "Bearer " + token,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load user"
        );
      }

      setCurrentUser(data.user || data);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadPage = async () => {
    if (!token) {
      setError("Please login first.");
      setLoading(false);
      return;
    }

    if (!communityId) {
      setError("Community ID is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      await Promise.all([
        loadCommunity(),
        loadEvents(),
        loadCurrentUser(),
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPage();
  }, [communityId]);

  const resetForm = () => {
    setForm({
      title: "",
      description: "",
      location: "",
      startDateTime: "",
      endDateTime: "",
      capacity: "",
    });

    setEditingEventId(null);
    setShowForm(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleCreateEvent = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");
    setActionLoading(true);

    try {
      const response = await fetch(
        API_BASE_URL + "/events/community/" + communityId,
        {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify({
            title: form.title,
            description: form.description,
            location: form.location,
            startDateTime: form.startDateTime,
            endDateTime: form.endDateTime,
            capacity:
              form.capacity === ""
                ? null
                : Number(form.capacity),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to create event"
        );
      }

      setSuccess("Event created successfully.");
      resetForm();
      await loadEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditEvent = (eventItem) => {
    setEditingEventId(eventItem._id);

    setForm({
      title: eventItem.title || "",
      description: eventItem.description || "",
      location: eventItem.location || "",
      startDateTime: formatDateTimeForInput(
        eventItem.startDateTime
      ),
      endDateTime: formatDateTimeForInput(
        eventItem.endDateTime
      ),
      capacity:
        eventItem.capacity === null ||
        eventItem.capacity === undefined
          ? ""
          : String(eventItem.capacity),
    });

    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleUpdateEvent = async (event) => {
    event.preventDefault();

    if (!editingEventId) {
      return;
    }

    setError("");
    setSuccess("");
    setActionLoading(true);

    try {
      const response = await fetch(
        API_BASE_URL + "/events/" + editingEventId,
        {
          method: "PATCH",
          headers: getHeaders(),
          body: JSON.stringify({
            title: form.title,
            description: form.description,
            location: form.location,
            startDateTime: form.startDateTime,
            endDateTime: form.endDateTime,
            capacity:
              form.capacity === ""
                ? null
                : Number(form.capacity),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to update event"
        );
      }

      setSuccess("Event updated successfully.");
      resetForm();
      await loadEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelEvent = async (eventId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this event?"
    );

    if (!confirmed) {
      return;
    }

    setError("");
    setSuccess("");
    setActionLoading(true);

    try {
      const response = await fetch(
        API_BASE_URL + "/events/" + eventId + "/cancel",
        {
          method: "PATCH",
          headers: {
            Authorization: "Bearer " + token,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to cancel event"
        );
      }

      setSuccess("Event cancelled successfully.");
      await loadEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleJoinEvent = async (eventId) => {
    setError("");
    setSuccess("");
    setActionLoading(true);

    try {
      const response = await fetch(
        API_BASE_URL + "/events/" + eventId + "/join",
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to join event"
        );
      }

      setSuccess("You joined the event successfully.");
      await loadEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeaveEvent = async (eventId) => {
    const confirmed = window.confirm(
      "Are you sure you want to leave this event?"
    );

    if (!confirmed) {
      return;
    }

    setError("");
    setSuccess("");
    setActionLoading(true);

    try {
      const response = await fetch(
        API_BASE_URL + "/events/" + eventId + "/join",
        {
          method: "DELETE",
          headers: {
            Authorization: "Bearer " + token,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to leave event"
        );
      }

      setSuccess("You left the event successfully.");
      await loadEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const isParticipant = (eventItem) => {
    if (!currentUser || !eventItem?.participants) {
      return false;
    }

    const currentUserId = String(
      currentUser._id || currentUser.id || ""
    );

    if (!currentUserId) {
      return false;
    }

    return eventItem.participants.some((participant) => {
      const participantId =
        typeof participant === "object"
          ? participant._id || participant.id || ""
          : participant;

      return String(participantId || "") === currentUserId;
    });
  };

  const canManageEvent = (eventItem) => {
    if (!currentUser || !eventItem) {
      return false;
    }

    const userId = String(
      currentUser._id || currentUser.id || ""
    );

    const creatorId =
      typeof eventItem.createdBy === "object"
        ? eventItem.createdBy._id ||
          eventItem.createdBy.id ||
          ""
        : eventItem.createdBy;

    if (userId && String(creatorId || "") === userId) {
      return true;
    }

    if (
      currentUser.role === "admin" ||
      currentUser.role === "moderator"
    ) {
      return true;
    }

    if (community && Array.isArray(community.moderators)) {
      return community.moderators.some((moderator) => {
        const moderatorId =
          typeof moderator === "object"
            ? moderator._id || moderator.id || ""
            : moderator;

        return String(moderatorId || "") === userId;
      });
    }

    return false;
  };

  const getParticipantCount = (eventItem) => {
    if (typeof eventItem.participantCount === "number") {
      return eventItem.participantCount;
    }

    if (Array.isArray(eventItem.participants)) {
      return eventItem.participants.length;
    }

    return 0;
  };

  const isFull = (eventItem) => {
    if (
      eventItem.capacity === null ||
      eventItem.capacity === undefined
    ) {
      return false;
    }

    return (
      getParticipantCount(eventItem) >=
      Number(eventItem.capacity)
    );
  };

  const formatDateTime = (dateValue) => {
    if (!dateValue) {
      return "Date not available";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "Invalid date";
    }

    return date.toLocaleString();
  };

  const formatDateTimeForInput = (dateValue) => {
    if (!dateValue) {
      return "";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");

    return (
      year +
      "-" +
      month +
      "-" +
      day +
      "T" +
      hours +
      ":" +
      minutes
    );
  };

  const getEventStatus = (eventItem) => {
    if (eventItem.status === "cancelled") {
      return "Cancelled";
    }

    if (eventItem.status === "completed") {
      return "Completed";
    }

    if (eventItem.status === "ongoing") {
      return "Ongoing";
    }

    return "Upcoming";
  };

  if (loading) {
    return (
      <div className="container py-5">
        <div className="text-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">
              Loading...
            </span>
          </div>

          <p className="mt-3">Loading events...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <Link
            to={"/communities/" + communityId}
            className="btn btn-outline-secondary btn-sm mb-2"
          >
            ← Back to Community
          </Link>

          <h2 className="mb-1">Community Events</h2>

          {community && (
            <p className="text-muted mb-0">
              {community.name}
            </p>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setEditingEventId(null);
              setShowForm(true);
            }
          }}
        >
          {showForm ? "Close Form" : "+ Create Event"}
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success" role="alert">
          {success}
        </div>
      )}

      {showForm && (
        <div className="card shadow-sm mb-4">
          <div className="card-body">
            <h4 className="mb-3">
              {editingEventId ? "Edit Event" : "Create Event"}
            </h4>

            <form
              onSubmit={
                editingEventId
                  ? handleUpdateEvent
                  : handleCreateEvent
              }
            >
              <div className="mb-3">
                <label htmlFor="title" className="form-label">
                  Event Title
                </label>
                <input
                  id="title"
                  name="title"
                  type="text"
                  className="form-control"
                  value={form.title}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-3">
                <label
                  htmlFor="description"
                  className="form-label"
                >
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  className="form-control"
                  rows="4"
                  value={form.description}
                  onChange={handleChange}
                />
              </div>

              <div className="mb-3">
                <label htmlFor="location" className="form-label">
                  Location
                </label>
                <input
                  id="location"
                  name="location"
                  type="text"
                  className="form-control"
                  value={form.location}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="row">
                <div className="col-md-6 mb-3">
                  <label
                    htmlFor="startDateTime"
                    className="form-label"
                  >
                    Start Date & Time
                  </label>
                  <input
                    id="startDateTime"
                    name="startDateTime"
                    type="datetime-local"
                    className="form-control"
                    value={form.startDateTime}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="col-md-6 mb-3">
                  <label
                    htmlFor="endDateTime"
                    className="form-label"
                  >
                    End Date & Time
                  </label>
                  <input
                    id="endDateTime"
                    name="endDateTime"
                    type="datetime-local"
                    className="form-control"
                    value={form.endDateTime}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="capacity" className="form-label">
                  Capacity
                </label>
                <input
                  id="capacity"
                  name="capacity"
                  type="number"
                  min="1"
                  className="form-control"
                  value={form.capacity}
                  onChange={handleChange}
                  placeholder="Leave empty for unlimited"
                />
              </div>

              <div className="d-flex gap-2">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={actionLoading}
                >
                  {actionLoading
                    ? "Saving..."
                    : editingEventId
                    ? "Update Event"
                    : "Create Event"}
                </button>

                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={resetForm}
                  disabled={actionLoading}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {events.length === 0 ? (
        <div className="card shadow-sm">
          <div className="card-body text-center py-5">
            <h4>No events yet</h4>
            <p className="text-muted mb-0">
              Create the first event for this community.
            </p>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          {events.map((eventItem) => {
            const participant = isParticipant(eventItem);
            const full = isFull(eventItem);
            const cancelled = eventItem.status === "cancelled";
            const manageable = canManageEvent(eventItem);

            return (
              <div
                className="col-12 col-md-6"
                key={eventItem._id}
              >
                <div className="card h-100 shadow-sm">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <h4 className="card-title mb-0">
                        {eventItem.title}
                      </h4>
                      <span
                        className={
                          cancelled
                            ? "badge text-bg-danger"
                            : "badge text-bg-primary"
                        }
                      >
                        {getEventStatus(eventItem)}
                      </span>
                    </div>

                    <p className="text-muted mb-2">
                      📍 {eventItem.location || "Location not specified"}
                    </p>

                    <p className="mb-2">
                      🗓️ {formatDateTime(eventItem.startDateTime)}
                    </p>

                    <p className="mb-3">
                      🏁 {formatDateTime(eventItem.endDateTime)}
                    </p>

                    {eventItem.description && (
                      <p className="card-text">
                        {eventItem.description}
                      </p>
                    )}

                    <div className="border-top pt-3 mt-3">
                      <div className="d-flex justify-content-between mb-3">
                        <span>👥 Participants</span>
                        <strong>
                          {getParticipantCount(eventItem)}
                          {eventItem.capacity
                            ? " / " + eventItem.capacity
                            : ""}
                        </strong>
                      </div>

                      {!cancelled && !participant && !full && (
                        <button
                          type="button"
                          className="btn btn-success w-100 mb-2"
                          onClick={() => handleJoinEvent(eventItem._id)}
                          disabled={actionLoading}
                        >
                          {actionLoading ? "Processing..." : "Join Event"}
                        </button>
                      )}

                      {!cancelled && !participant && full && (
                        <button
                          type="button"
                          className="btn btn-secondary w-100 mb-2"
                          disabled
                        >
                          Event Full
                        </button>
                      )}

                      {!cancelled && participant && (
                        <button
                          type="button"
                          className="btn btn-outline-danger w-100 mb-2"
                          onClick={() => handleLeaveEvent(eventItem._id)}
                          disabled={actionLoading}
                        >
                          {actionLoading ? "Processing..." : "Leave Event"}
                        </button>
                      )}

                      {manageable && (
                        <div className="d-flex gap-2">
                          {!cancelled && (
                            <button
                              type="button"
                              className="btn btn-outline-primary flex-fill"
                              onClick={() => handleEditEvent(eventItem)}
                              disabled={actionLoading}
                            >
                              Edit
                            </button>
                          )}

                          {!cancelled && (
                            <button
                              type="button"
                              className="btn btn-outline-danger flex-fill"
                              onClick={() =>
                                handleCancelEvent(eventItem._id)
                              }
                              disabled={actionLoading}
                            >
                              Cancel Event
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Events;
