import { useEffect, useState } from "react";

import {
  Target,
  CheckCircle,
  ChartNoAxesColumn,
  X,
  Clock
} from "lucide-react";

import API from "../services/api";
import "./DailyGoals.css";

function DailyGoals() {
  const [goals, setGoals] = useState([]);

  const [goalDate, setGoalDate] = useState(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  });

  const [targetMinutes, setTargetMinutes] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  // Modal states
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [completedMinutes, setCompletedMinutes] = useState("");
  const [saving, setSaving] = useState(false);

  const [deletingId, setDeletingId] = useState(null);

  // =====================================
  // GOAL STATISTICS
  // =====================================

  const totalGoals = goals.length;

  const getProgress = (goal) => {
    const target = Number(goal.target_minutes);
    const completed = Number(goal.completed_minutes || 0);

    if (!Number.isFinite(target) || target <= 0) {
      return 0;
    }

    if (!Number.isFinite(completed) || completed <= 0) {
      return 0;
    }

    return Math.min(
      100,
      Math.round((completed / target) * 100)
    );
  };

  const completedGoals = goals.filter(
    (goal) => getProgress(goal) >= 100
  ).length;

  const averageProgress =
    totalGoals === 0
      ? 0
      : Math.round(
          goals.reduce(
            (total, goal) => total + getProgress(goal),
            0
          ) / totalGoals
        );

  // =====================================
  // FORMAT DATE
  // =====================================

  const formatDate = (date) => {
    if (!date) {
      return "Date unavailable";
    }

    const dateString = String(date).slice(0, 10);

    const parts = dateString.split("-");

    if (parts.length === 3) {
      const [year, month, day] = parts;

      if (
        year.length === 4 &&
        Number(month) >= 1 &&
        Number(month) <= 12 &&
        Number(day) >= 1 &&
        Number(day) <= 31
      ) {
        return `${day}/${month}/${year}`;
      }
    }

    return "Date unavailable";
  };

  // =====================================
  // FETCH DAILY GOALS
  // =====================================

  const fetchGoals = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/api/daily-goals");

      const data = response.data?.goals;

      setGoals(
        Array.isArray(data) ? data : []
      );

    } catch (err) {
      console.error("Fetch Goals Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to fetch daily goals."
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, []);

  // =====================================
  // CREATE DAILY GOAL
  // =====================================

  const handleCreateGoal = async (e) => {
    e.preventDefault();

    if (creating) {
      return;
    }

    const target = Number(targetMinutes);

    if (
      targetMinutes.trim() === "" ||
      !Number.isInteger(target) ||
      target < 1 ||
      target > 1440
    ) {
      setError("Enter a valid target between 1 and 1440 minutes.");
      return;
    }

    try {
      setCreating(true);
      setError("");

      await API.post("/api/daily-goals", {
        goal_date: goalDate,
        target_minutes: target,
        description: description.trim()
      });

      setTargetMinutes("");
      setDescription("");

      await fetchGoals();

    } catch (err) {
      console.error("Create Goal Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to create daily goal."
      );

    } finally {
      setCreating(false);
    }
  };

  // =====================================
  // OPEN UPDATE PROGRESS MODAL
  // =====================================

  const handleUpdateGoal = (goal) => {
    setSelectedGoal(goal);

    setCompletedMinutes(
      String(goal.completed_minutes ?? 0)
    );

    setError("");
  };

  // =====================================
  // SAVE UPDATED PROGRESS
  // =====================================

  const handleSaveProgress = async () => {
    if (!selectedGoal || saving) {
      return;
    }

    const completed = Number(completedMinutes);

    if (
      completedMinutes.trim() === "" ||
      !Number.isInteger(completed) ||
      completed < 0 ||
      completed > 1440
    ) {
      setError("Enter a valid number between 0 and 1440.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await API.put(
        `/api/daily-goals/${selectedGoal.id}`,
        {
          target_minutes: Number(selectedGoal.target_minutes),
          completed_minutes: completed,
          description: selectedGoal.description
        }
      );

      setSelectedGoal(null);
      setCompletedMinutes("");

      await fetchGoals();

    } catch (err) {
      console.error("Update Goal Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to update goal."
      );

    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // DELETE DAILY GOAL
  // =====================================

  const handleDeleteGoal = async (id) => {
    if (deletingId !== null || saving || creating) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this goal?"
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(id);
      setError("");

      await API.delete(`/api/daily-goals/${id}`);

      if (
        String(selectedGoal?.id) === String(id)
      ) {
        setSelectedGoal(null);
      }

      await fetchGoals();

    } catch (err) {
      console.error("Delete Goal Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to delete goal."
      );

    } finally {
      setDeletingId(null);
    }
  };

  // =====================================
  // MODAL PROGRESS CALCULATION
  // =====================================

  const modalTarget = Number(
    selectedGoal?.target_minutes || 0
  );

  const modalCompleted = Number(
    completedMinutes || 0
  );

  const modalProgress =
    selectedGoal && modalTarget > 0
      ? Math.min(
          100,
          Math.round(
            (modalCompleted / modalTarget) * 100
          )
        )
      : 0;

  const remainingMinutes = selectedGoal
    ? Math.max(
        0,
        modalTarget - modalCompleted
      )
    : 0;

  // =====================================
  // RENDER
  // =====================================

  return (
    <div className="daily-goals-page">

      {/* HEADER */}

      <div className="daily-goals-header">

        <div>
          <h2>Daily Goals</h2>

          <p>
            Set your study targets and track your daily progress.
          </p>
        </div>

      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <p
          className="daily-goals-error"
          role="alert"
        >
          {error}
        </p>
      )}

      {/* STATISTICS CARDS */}

      <div className="goal-stats-grid">

        <div className="goal-stat-card">
          <Target size={25} />

          <h3>Total Goals</h3>
          <h2>{totalGoals}</h2>

          <p>Goals created</p>
        </div>

        <div className="goal-stat-card">
          <CheckCircle size={25} />

          <h3>Completed Goals</h3>
          <h2>{completedGoals}</h2>

          <p>Goals achieved</p>
        </div>

        <div className="goal-stat-card">
          <ChartNoAxesColumn size={25} />

          <h3>Average Progress</h3>
          <h2>{averageProgress}%</h2>

          <p>Overall completion</p>
        </div>

      </div>

      {/* CREATE GOAL */}

      <div className="daily-goals-card">

        <h3>Create a Daily Goal</h3>

        <form onSubmit={handleCreateGoal}>

          <div className="goal-form-group">

            <label htmlFor="goal-date">
              Goal Date
            </label>

            <input
              id="goal-date"
              type="date"
              value={goalDate}
              onChange={(e) => setGoalDate(e.target.value)}
              required
            />

          </div>

          <div className="goal-form-group">

            <label htmlFor="goal-target">
              Target Study Minutes
            </label>

            <input
              id="goal-target"
              type="number"
              min="1"
              max="1440"
              step="1"
              placeholder="Example: 120"
              value={targetMinutes}
              onChange={(e) => setTargetMinutes(e.target.value)}
              required
            />

          </div>

          <div className="goal-form-group">

            <label htmlFor="goal-description">
              Description
            </label>

            <input
              id="goal-description"
              type="text"
              placeholder="Example: Complete Java and DBMS"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

          </div>

          <button
            type="submit"
            disabled={creating || loading}
          >
            {creating ? "Creating..." : "Add Goal"}
          </button>

        </form>

      </div>

      {/* GOALS LIST */}

      <div className="daily-goals-list">

        <h3>Your Daily Goals</h3>

        {loading ? (

          <p>Loading goals...</p>

        ) : goals.length === 0 ? (

          <p>
            No goals added yet. Create your first daily goal!
          </p>

        ) : (

          goals.map((goal) => {

            const progress = getProgress(goal);

            return (

              <div
                className="daily-goal-item"
                key={goal.id}
              >

                <div className="daily-goal-info">

                  <h4>
                    {goal.description || "Study Goal"}
                  </h4>

                  <p>
                    Date: {formatDate(goal.goal_date)}
                  </p>

                  <p>
                    Completed: {Number(goal.completed_minutes || 0)} /{" "}
                    {Number(goal.target_minutes)} minutes
                  </p>

                </div>

                <div
                  className="goal-progress-bar"
                  role="progressbar"
                  aria-label={`${goal.description || "Study Goal"} progress`}
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >

                  <div
                    className="goal-progress-fill"
                    style={{
                      width: `${progress}%`
                    }}
                  />

                </div>

                <p className="goal-progress-text">
                  {progress}% completed
                </p>

                {progress === 100 && (

                  <p className="goal-completed-message">
                    Goal completed!
                  </p>

                )}

                <div className="goal-actions">

                  <button
                    onClick={() => handleUpdateGoal(goal)}
                    disabled={
                      deletingId !== null ||
                      creating
                    }
                  >
                    Update Progress
                  </button>

                  <button
                    className="delete-goal-btn"
                    onClick={() => handleDeleteGoal(goal.id)}
                    disabled={
                      deletingId !== null ||
                      creating
                    }
                  >
                    {deletingId === goal.id
                      ? "Deleting..."
                      : "Delete"}
                  </button>

                </div>

              </div>

            );
          })

        )}

      </div>

      {/* UPDATE PROGRESS MODAL */}

      {selectedGoal && (

        <div
          className="goal-modal-overlay"
          onClick={() => {
            if (!saving) {
              setSelectedGoal(null);
              setError("");
            }
          }}
        >

          <div
            className="goal-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="goal-modal-header">

              <div>
                <h3>Update Progress</h3>

                <p>
                  {selectedGoal.description || "Study Goal"}
                </p>
              </div>

              <button
                className="goal-modal-close"
                onClick={() => {
                  setSelectedGoal(null);
                  setError("");
                }}
                disabled={saving}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>

            </div>

            <div className="goal-modal-content">

              <div className="modal-target-info">

                <Target size={20} />

                <span>
                  Target: {selectedGoal.target_minutes} minutes
                </span>

              </div>

              <label htmlFor="completed-minutes">
                Completed Study Minutes
              </label>

              <input
                id="completed-minutes"
                type="number"
                min="0"
                max="1440"
                step="1"
                value={completedMinutes}
                onChange={(e) => setCompletedMinutes(e.target.value)}
                placeholder="Enter completed minutes"
                disabled={saving}
              />

              <div className="modal-progress-info">

                <div>
                  <span>Current Progress</span>
                  <strong>{modalProgress}%</strong>
                </div>

                <div
                  className="goal-progress-bar"
                  role="progressbar"
                  aria-label="Current goal progress"
                  aria-valuenow={modalProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >

                  <div
                    className="goal-progress-fill"
                    style={{
                      width: `${modalProgress}%`
                    }}
                  />

                </div>

              </div>

              <div className="remaining-time-card">

                <Clock size={20} />

                <div>
                  <span>Remaining Study Time</span>

                  <strong>
                    {remainingMinutes} minutes
                  </strong>
                </div>

              </div>

              {modalProgress === 100 && (

                <p className="goal-completed-message">
                  Great! Your study goal is completed.
                </p>

              )}

              {error && (

                <p
                  className="daily-goals-error"
                  role="alert"
                >
                  {error}
                </p>

              )}

            </div>

            <div className="goal-modal-actions">

              <button
                className="modal-cancel-btn"
                onClick={() => {
                  setSelectedGoal(null);
                  setError("");
                }}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                className="modal-save-btn"
                onClick={handleSaveProgress}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}

export default DailyGoals;