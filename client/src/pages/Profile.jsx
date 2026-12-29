
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Profile.css";

const API_BASE_URL = "/api";

function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    hometown: "",
    hometownType: "city",
    bio: "",
    interests: "",
  });

  const getToken = () => localStorage.getItem("token");

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${getToken()}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load profile");
      }

      const currentUser = data.user;

      setUser(currentUser);

      setFormData({
        name: currentUser.name || "",
        hometown: currentUser.hometown || "",
        hometownType: currentUser.hometownType || "city",
        bio: currentUser.bio || "",
        interests: Array.isArray(currentUser.interests)
          ? currentUser.interests.join(", ")
          : "",
      });

      localStorage.setItem("user", JSON.stringify(currentUser));
    } catch (err) {
      setError(err.message);

      if (
        err.message.toLowerCase().includes("token") ||
        err.message.toLowerCase().includes("unauthorized")
      ) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSuccess("");
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.name.trim()) {
      setError("Name is required.");
      return;
    }

    if (!formData.hometown.trim()) {
      setError("Hometown is required.");
      return;
    }

    const interests = formData.interests
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    try {
      setSaving(true);

      const response = await fetch(`${API_BASE_URL}/auth/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          hometown: formData.hometown.trim(),
          hometownType: formData.hometownType,
          bio: formData.bio.trim(),
          interests,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update profile");
      }

      setUser(data.user);
      localStorage.setItem("user", JSON.stringify(data.user));

      setFormData({
        name: data.user.name || "",
        hometown: data.user.hometown || "",
        hometownType: data.user.hometownType || "city",
        bio: data.user.bio || "",
        interests: Array.isArray(data.user.interests)
          ? data.user.interests.join(", ")
          : "",
      });

      setSuccess(data.message || "Profile updated successfully!");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-page">
        <div className="profile-loading">
          <div className="profile-spinner"></div>
          <p>Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-container">
        <div className="profile-header">
          <div>
            <Link to="/dashboard" className="profile-back-link">
              ← Back to Dashboard
            </Link>

            <p className="section-label">YOUR PROFILE</p>
            <h1>My Profile 👤</h1>

            <p className="profile-subtitle">
              Tell your hometown community a little about yourself.
            </p>
          </div>

          <div className="profile-header-icon">👤</div>
        </div>

        {error && (
          <div className="profile-alert error">
            <span>⚠️ {error}</span>
            <button type="button" onClick={() => setError("")}>
              Dismiss
            </button>
          </div>
        )}

        {success && (
          <div className="profile-alert success">
            ✅ {success}
          </div>
        )}

        <div className="profile-grid">
          <aside className="profile-summary-card">
            <div className="profile-avatar-large">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <h2>{user?.name || "Community User"}</h2>
            <p className="profile-email">{user?.email || ""}</p>

            <div className="profile-hometown-badge">
              🏡 {user?.hometown || "Hometown not added"}
            </div>

            {user?.hometownType && (
              <span className="profile-type">
                {user.hometownType === "village" ? "Village" : "City"}
              </span>
            )}

            {user?.role && (
              <div className="profile-role">
                {user.role === "admin"
                  ? "🛡️ Platform Admin"
                  : user.role === "moderator"
                    ? "🛡️ Moderator"
                    : "👤 Community Member"}
              </div>
            )}
          </aside>

          <section className="profile-form-card">
            <div className="profile-form-heading">
              <div>
                <p className="section-label">PROFILE INFORMATION</p>
                <h2>About You</h2>
                <p>
                  Keep your hometown information and interests up to date.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="profile-form-group">
                <label htmlFor="profile-name">Full Name *</label>
                <input
                  id="profile-name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Your full name"
                  maxLength="100"
                  disabled={saving}
                />
              </div>

              <div className="profile-form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  value={user?.email || ""}
                  disabled
                />
                <small>Email is managed through your account.</small>
              </div>

              <div className="profile-form-row">
                <div className="profile-form-group">
                  <label htmlFor="profile-hometown">Hometown *</label>
                  <input
                    id="profile-hometown"
                    name="hometown"
                    type="text"
                    value={formData.hometown}
                    onChange={handleChange}
                    placeholder="e.g. Bengaluru"
                    maxLength="150"
                    disabled={saving}
                  />
                </div>

                <div className="profile-form-group">
                  <label htmlFor="profile-hometown-type">
                    Hometown Type *
                  </label>
                  <select
                    id="profile-hometown-type"
                    name="hometownType"
                    value={formData.hometownType}
                    onChange={handleChange}
                    disabled={saving}
                  >
                    <option value="city">City</option>
                    <option value="village">Village</option>
                  </select>
                </div>
              </div>

              <div className="profile-form-group">
                <label htmlFor="profile-bio">Bio</label>
                <textarea
                  id="profile-bio"
                  name="bio"
                  value={formData.bio}
                  onChange={handleChange}
                  placeholder="Tell your community about yourself..."
                  maxLength="500"
                  rows="5"
                  disabled={saving}
                />
                <small>{formData.bio.length}/500</small>
              </div>

              <div className="profile-form-group">
                <label htmlFor="profile-interests">Interests</label>
                <input
                  id="profile-interests"
                  name="interests"
                  type="text"
                  value={formData.interests}
                  onChange={handleChange}
                  placeholder="Culture, sports, volunteering, food"
                  maxLength="500"
                  disabled={saving}
                />
                <small>Separate interests with commas.</small>
              </div>

              <div className="profile-form-footer">
                <p>
                  Your profile helps you connect with people from your
                  hometown.
                </p>

                <button
                  type="submit"
                  className="save-profile-button"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "💾 Save Profile"}
                </button>
              </div>
            </form>
          </section>
        </div>

        <section className="onboarding-card">
          <div className="onboarding-icon">🏡</div>

          <div>
            <p className="section-label">NEXT STEP</p>
            <h2>Find Your Hometown Community</h2>

            <p>
              Once your hometown is updated, explore communities, join
              discussions, and discover local events.
            </p>

            <Link to="/communities" className="onboarding-button">
              Explore Communities →
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Profile;
