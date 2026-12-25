import { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  CheckCircle,
  Clock,
  CalendarDays,
  X,
  Sparkles,
  BookOpen
} from "lucide-react";

import API from "../services/api";
import "./StudyPlanner.css";

// Check completed values safely because MySQL may return 0, 1, "0", or "1".
const isCompleted = (value) =>
  value === true ||
  value === 1 ||
  value === "1" ||
  value === "true";

// Format dates without accidentally changing the local calendar date.
const formatDate = (value) => {
  if (!value) return "";

  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  return String(value).slice(0, 10);
};

const formatSession = (session) => ({
  ...session,
  completed: isCompleted(session.completed),
  study_date: formatDate(session.study_date)
});

const getToday = () => {
  const today = new Date();

  return `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
};

const getNextWeek = () => {
  const date = new Date();
  date.setDate(date.getDate() + 7);

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

function StudyPlanner() {
  const [sessions, setSessions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [generating, setGenerating] = useState(false);

  const [planForm, setPlanForm] = useState({
    subjectIds: [],
    startDate: getToday(),
    examDate: getNextWeek(),
    dailyHours: 2,
    startTime: "16:00"
  });

  const [form, setForm] = useState({
    subject: "",
    topic: "",
    study_date: "",
    start_time: "",
    end_time: ""
  });

  // Fetch existing sessions.
  const fetchSessions = async () => {
    try {
      const response = await API.get("/api/study-sessions");

      const sessionData = Array.isArray(response.data.sessions)
        ? response.data.sessions
        : [];

      setSessions(sessionData.map(formatSession));
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
        "Unable to fetch study sessions. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch subjects for the study plan generator.
  const fetchSubjects = async () => {
    try {
      const response = await API.get("/api/subjects");

      const subjectData = Array.isArray(response.data.subjects)
        ? response.data.subjects
        : [];

      setSubjects(subjectData);
    } catch (error) {
      console.error("Unable to fetch subjects:", error);
    }
  };

  useEffect(() => {
    fetchSessions();
    fetchSubjects();
  }, []);

  // Handle manual session form changes.
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const resetForm = () => {
    setForm({
      subject: "",
      topic: "",
      study_date: "",
      start_time: "",
      end_time: ""
    });

    setEditingId(null);
    setShowForm(false);
  };

  // Create or update a study session.
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return;

    try {
      setSaving(true);

      if (editingId !== null) {
        await API.put(
          `/api/study-sessions/${editingId}`,
          form
        );

        alert("Study session updated successfully!");
      } else {
        await API.post("/api/study-sessions", form);

        alert("Study session created successfully!");
      }

      resetForm();
      await fetchSessions();
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Load selected session into the edit form.
  const handleEdit = (session) => {
    setForm({
      subject: session.subject || "",
      topic: session.topic || "",
      study_date: formatDate(session.study_date),
      start_time: session.start_time || "",
      end_time: session.end_time || ""
    });

    setEditingId(session.id);
    setShowForm(true);
  };

  // Mark a session as completed or pending.
  const handleComplete = async (session) => {
    try {
      await API.put(
        `/api/study-sessions/${session.id}`,
        {
          subject: session.subject,
          topic: session.topic,
          study_date: formatDate(session.study_date),
          start_time: session.start_time || "",
          end_time: session.end_time || "",
          completed: !session.completed
        }
      );

      await fetchSessions();
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Unable to update session."
      );
    }
  };

  // Delete a study session.
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this study session?")) return;

    try {
      await API.delete(`/api/study-sessions/${id}`);
      await fetchSessions();
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Unable to delete session."
      );
    }
  };

  // Handle study plan generator form changes.
  const handlePlanChange = (e) => {
    const { name, value } = e.target;

    setPlanForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Select or deselect subjects.
  const handleSubjectSelection = (e) => {
    const selectedId = Number(e.target.value);

    setPlanForm((previous) => {
      const alreadySelected = previous.subjectIds.includes(selectedId);

      return {
        ...previous,
        subjectIds: alreadySelected
          ? previous.subjectIds.filter((id) => id !== selectedId)
          : [...previous.subjectIds, selectedId]
      };
    });
  };

  // Generate a study plan.
  const handleGeneratePlan = async (e) => {
    e.preventDefault();

    if (generating) return;

    if (planForm.subjectIds.length === 0) {
      alert("Please select at least one subject.");
      return;
    }

    if (planForm.examDate < planForm.startDate) {
      alert("Exam date must be after the start date.");
      return;
    }

    if (Number(planForm.dailyHours) < 1) {
      alert("Please select valid daily study hours.");
      return;
    }

    try {
      setGenerating(true);

      const response = await API.post(
        "/api/study-plans/generate",
        {
          subjectIds: planForm.subjectIds,
          startDate: planForm.startDate,
          examDate: planForm.examDate,
          dailyHours: Number(planForm.dailyHours),
          sessionMinutes: 45,
          breakMinutes: 10,
          startTime: planForm.startTime
        }
      );

      alert(
        response.data.message ||
        "Your study plan was generated successfully!"
      );

      await fetchSessions();
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Unable to generate study plan. Please try again."
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="study-planner">

      <div className="study-header">
        <div>
          <h1>Study Planner</h1>
          <p>
            Organize your study sessions and achieve your learning goals.
          </p>
        </div>

        <button
          type="button"
          className="add-study-btn"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          <Plus size={18} />
          Add Session
        </button>
      </div>

      {/* AUTOMATIC STUDY PLAN GENERATOR */}

      <div className="plan-generator-card">

        <div className="plan-generator-heading">
          <div className="plan-generator-icon">
            <Sparkles size={22} />
          </div>

          <div>
            <h2>Study Plan Generator</h2>
            <p>
              Create a study schedule automatically based on your subjects
              and exam date.
            </p>
          </div>
        </div>

        <form onSubmit={handleGeneratePlan}>

          <div className="plan-form-grid">

            <div className="plan-form-group plan-subject-group">
              <label>Select Subjects</label>

              {subjects.length === 0 ? (
                <p className="plan-help-text">
                  No subjects found. Please add subjects first.
                </p>
              ) : (
                <div className="plan-subject-options">
                  {subjects.map((subject) => (
                    <label
                      className="plan-subject-option"
                      key={subject.id}
                    >
                      <input
                        type="checkbox"
                        value={subject.id}
                        checked={planForm.subjectIds.includes(
                          Number(subject.id)
                        )}
                        onChange={handleSubjectSelection}
                      />

                      <BookOpen size={16} />

                      <span>{subject.subject_name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="plan-form-group">
              <label>Study Start Date</label>

              <input
                type="date"
                name="startDate"
                value={planForm.startDate}
                min={getToday()}
                onChange={handlePlanChange}
                required
              />
            </div>

            <div className="plan-form-group">
              <label>Exam Date</label>

              <input
                type="date"
                name="examDate"
                value={planForm.examDate}
                min={planForm.startDate}
                onChange={handlePlanChange}
                required
              />
            </div>

            <div className="plan-form-group">
              <label>Daily Study Hours</label>

              <select
                name="dailyHours"
                value={planForm.dailyHours}
                onChange={handlePlanChange}
              >
                {Array.from({ length: 12 }, (_, index) => index + 1).map(
                  (hour) => (
                    <option value={hour} key={hour}>
                      {hour} {hour === 1 ? "Hour" : "Hours"}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="plan-form-group">
              <label>Daily Start Time</label>

              <input
                type="time"
                name="startTime"
                value={planForm.startTime}
                onChange={handlePlanChange}
                required
              />
            </div>

          </div>

          <button
            type="submit"
            className="generate-plan-btn"
            disabled={generating || subjects.length === 0}
          >
            <Sparkles size={18} />

            {generating
              ? "Generating Plan..."
              : "Generate Study Plan"}
          </button>

        </form>

        <p className="plan-generator-note">
          Each generated session is scheduled for 45 minutes with a
          10-minute break.
        </p>

      </div>

      {/* STUDY STATISTICS */}

      <div className="study-stats">

        <div className="study-stat-card">
          <CalendarDays />

          <div>
            <h3>{sessions.length}</h3>
            <p>Total Sessions</p>
          </div>
        </div>

        <div className="study-stat-card">
          <CheckCircle />

          <div>
            <h3>
              {sessions.filter((session) => session.completed).length}
            </h3>
            <p>Completed</p>
          </div>
        </div>

        <div className="study-stat-card">
          <Clock />

          <div>
            <h3>
              {sessions.filter((session) => !session.completed).length}
            </h3>
            <p>Pending</p>
          </div>
        </div>

      </div>

      {/* MANUAL SESSION FORM */}

      {showForm && (
        <div className="study-form-card">

          <div className="study-form-header">
            <h2>
              {editingId !== null ? "Edit Session" : "Create Study Session"}
            </h2>

            <button
              type="button"
              onClick={resetForm}
              aria-label="Close study session form"
            >
              <X />
            </button>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="study-form-grid">

              <input
                name="subject"
                placeholder="Subject (e.g. DBMS)"
                value={form.subject}
                onChange={handleChange}
                required
              />

              <input
                name="topic"
                placeholder="Topic (e.g. SQL Joins)"
                value={form.topic}
                onChange={handleChange}
                required
              />

              <input
                type="date"
                name="study_date"
                value={form.study_date}
                onChange={handleChange}
                required
              />

              <input
                type="time"
                name="start_time"
                value={form.start_time}
                onChange={handleChange}
              />

              <input
                type="time"
                name="end_time"
                value={form.end_time}
                onChange={handleChange}
              />

            </div>

            <div className="study-form-actions">

              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Session"
                    : "Save Session"}
              </button>

            </div>

          </form>
        </div>
      )}

      {/* STUDY SESSION LIST */}

      <div className="study-session-section">

        <h2>Your Study Sessions</h2>

        {loading ? (
          <p>Loading sessions...</p>
        ) : errorMessage ? (
          <div className="empty-study" role="alert">
            <p>{errorMessage}</p>
            <button type="button" onClick={fetchSessions}>
              Try Again
            </button>
          </div>
        ) : sessions.length === 0 ? (
          <div className="empty-study">
            <CalendarDays size={40} />
            <h3>No study sessions yet</h3>
            <p>Create your first study session to get started.</p>
          </div>
        ) : (
          <div className="study-session-list">

            {sessions.map((session) => (
              <div
                className={`study-session-card ${
                  session.completed ? "completed-session" : ""
                }`}
                key={session.id}
              >

                <div className="session-details">

                  <span className="session-subject">
                    {session.subject}
                  </span>

                  <h3>{session.topic}</h3>

                  <p>
                    <CalendarDays size={15} />
                    {session.study_date}
                  </p>

                  <p>
                    <Clock size={15} />
                    {session.start_time || "Not set"}
                    {" - "}
                    {session.end_time || "Not set"}
                  </p>

                </div>

                <div className="session-actions">

                  <button
                    type="button"
                    onClick={() => handleComplete(session)}
                    title={
                      session.completed
                        ? "Mark as pending"
                        : "Mark as complete"
                    }
                    aria-label={
                      session.completed
                        ? "Mark session as pending"
                        : "Mark session as complete"
                    }
                  >
                    <CheckCircle />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEdit(session)}
                    title="Edit"
                    aria-label="Edit study session"
                  >
                    <Pencil />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(session.id)}
                    title="Delete"
                    aria-label="Delete study session"
                  >
                    <Trash2 />
                  </button>

                </div>

              </div>
            ))}

          </div>
        )}

      </div>

    </div>
  );
}

export default StudyPlanner;