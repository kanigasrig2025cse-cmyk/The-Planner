import { useEffect, useState } from "react";
import {
  User,
  Mail,
  CalendarDays,
  Edit,
  Save,
  X,
  Hash
} from "lucide-react";

import API from "../services/api";
import "./Profile.css";

function Profile({ user, onUserUpdate }) {
  const [profile, setProfile] = useState(user || {});
  const [fullName, setFullName] = useState(user?.fullName || "");

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Fetch profile from backend
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await API.get("/api/auth/profile");

        if (response.data.success) {
          setProfile(response.data.user);
          setFullName(response.data.user.fullName);
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load profile."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // Save profile changes
  const handleSave = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (fullName.trim().length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    try {
      setSaving(true);

      const response = await API.put("/api/auth/profile", {
        fullName: fullName.trim()
      });

      if (response.data.success) {
        const updatedUser = {
          ...user,
          ...profile,
          fullName: response.data.fullName
        };

        setProfile(updatedUser);
        setFullName(response.data.fullName);

        onUserUpdate(updatedUser);

        setEditing(false);
        setMessage("Profile updated successfully!");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  // Cancel editing
  const handleCancel = () => {
    setFullName(profile.fullName || "");
    setEditing(false);
    setError("");
    setMessage("");
  };

  if (loading) {
    return (
      <div className="profile-loading">
        Loading your profile...
      </div>
    );
  }

  return (
    <div className="profile-page">

      {/* PROFILE INTRODUCTION */}
      <section className="profile-welcome">

        <div className="profile-avatar">
          {profile.fullName?.charAt(0).toUpperCase() || "S"}
        </div>

        <div>
          <h2>{profile.fullName}</h2>
          <p>Manage your personal account information.</p>
        </div>

      </section>

      {/* SUCCESS MESSAGE */}
      {message && (
        <div className="profile-success">
          {message}
        </div>
      )}

      {/* ERROR MESSAGE */}
      {error && (
        <div className="profile-error">
          {error}
        </div>
      )}

      {/* PERSONAL INFORMATION */}
      <section className="profile-card">

        <div className="profile-card-header">

          <div>
            <h3>Personal Information</h3>
            <p>Your account details</p>
          </div>

          {!editing && (
            <button
              className="profile-edit-btn"
              onClick={() => {
                setMessage("");
                setError("");
                setEditing(true);
              }}
            >
              <Edit size={17} />
              Edit Profile
            </button>
          )}

        </div>

        <form onSubmit={handleSave}>

          <div className="profile-fields">

            {/* FULL NAME */}
            <div className="profile-field">

              <label>
                <User size={17} />
                Full Name
              </label>

              {editing ? (
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  minLength={2}
                  required
                />
              ) : (
                <p>{profile.fullName || "Not available"}</p>
              )}

            </div>

            {/* EMAIL */}
            <div className="profile-field">

              <label>
                <Mail size={17} />
                Email Address
              </label>

              <p>{profile.email || "Not available"}</p>

            </div>

            {/* ACCOUNT ID */}
            <div className="profile-field">

              <label>
                <Hash size={17} />
                Account ID
              </label>

              <p>#{profile.id || "N/A"}</p>

            </div>

            {/* ACCOUNT CREATED */}
            <div className="profile-field">

              <label>
                <CalendarDays size={17} />
                Account Created
              </label>

              <p>
                {profile.createdAt
                  ? new Date(profile.createdAt).toLocaleDateString()
                  : "Not available"}
              </p>

            </div>

          </div>

          {/* EDIT ACTIONS */}
          {editing && (
            <div className="profile-actions">

              <button
                type="submit"
                className="profile-save-btn"
                disabled={saving}
              >
                <Save size={17} />
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                className="profile-cancel-btn"
                onClick={handleCancel}
                disabled={saving}
              >
                <X size={17} />
                Cancel
              </button>

            </div>
          )}

        </form>

      </section>

    </div>
  );
}

export default Profile;