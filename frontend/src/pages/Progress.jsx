import { useEffect, useState } from "react";

import {
  ClipboardList,
  CheckCircle,
  Clock,
  BookOpen,
  TrendingUp
} from "lucide-react";

import API from "../services/api";

import "./Progress.css";

// Safely identify completed tasks and sessions.
const isCompleted = (value) =>
  value === true ||
  value === 1 ||
  value === "1" ||
  value === "true";

// Handle different API response formats.
const getArrayData = (data, key) => {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.[key])) {
    return data[key];
  }

  return [];
};

// Compare subject names without case or spacing differences.
const normalizeSubject = (value) =>
  String(value || "").trim().toLowerCase();

function Progress() {
  const [tasks, setTasks] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const [taskResponse, sessionResponse, subjectResponse] =
          await Promise.all([
            API.get("/api/tasks"),
            API.get("/api/study-sessions"),
            API.get("/api/subjects")
          ]);

        setTasks(
          getArrayData(taskResponse.data, "tasks")
        );

        setSessions(
          getArrayData(sessionResponse.data, "sessions")
        );

        setSubjects(
          getArrayData(subjectResponse.data, "subjects")
        );

      } catch (err) {
        console.error("Progress API Error:", err);

        setError(
          err.response?.data?.message ||
          "Unable to load progress data. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProgress();
  }, []);

  if (loading) {
    return (
      <div className="progress-page">
        <p>Loading your progress...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="progress-page">
        <p className="progress-error" role="alert">
          {error}
        </p>
      </div>
    );
  }

  // TASK STATISTICS

  const completedTasks = tasks.filter(
    (task) => isCompleted(task.completed)
  ).length;

  const pendingTasks = tasks.length - completedTasks;

  // STUDY SESSION STATISTICS

  const completedSessions = sessions.filter(
    (session) => isCompleted(session.completed)
  ).length;

  const pendingSessions = sessions.length - completedSessions;

  // OVERALL PROGRESS

  const totalActivities = tasks.length + sessions.length;

  const completedActivities =
    completedTasks + completedSessions;

  const overallProgress = totalActivities === 0
    ? 0
    : Math.round(
        (completedActivities / totalActivities) * 100
      );

  // STUDY SESSION COMPLETION PERCENTAGE

  const sessionProgress = sessions.length === 0
    ? 0
    : Math.round(
        (completedSessions / sessions.length) * 100
      );

  return (
    <div className="progress-page">

      {/* WELCOME SECTION */}

      <div className="progress-welcome">
        <h2>Your Learning Progress</h2>
        <p>Track your tasks and study activities.</p>
      </div>

      {/* OVERALL PROGRESS */}

      <div className="progress-overview">

        <div className="progress-icon">
          <TrendingUp size={30} />
        </div>

        <div>
          <h3>Overall Progress</h3>
          <h1>{overallProgress}%</h1>
          <p>Activities completed</p>
        </div>

        <div
          className="progress-bar"
          role="progressbar"
          aria-label="Overall activity progress"
          aria-valuenow={overallProgress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="progress-fill"
            style={{ width: `${overallProgress}%` }}
          />
        </div>

      </div>

      {/* STATISTICS */}

      <div className="progress-stats">

        <div className="progress-card">
          <ClipboardList />
          <h3>Total Tasks</h3>
          <h2>{tasks.length}</h2>
          <p>Tasks created</p>
        </div>

        <div className="progress-card">
          <CheckCircle />
          <h3>Completed Tasks</h3>
          <h2>{completedTasks}</h2>
          <p>Tasks finished</p>
        </div>

        <div className="progress-card">
          <Clock />
          <h3>Pending Tasks</h3>
          <h2>{pendingTasks}</h2>
          <p>Tasks remaining</p>
        </div>

        <div className="progress-card">
          <BookOpen />
          <h3>Study Sessions</h3>
          <h2>{sessions.length}</h2>
          <p>{completedSessions} completed</p>
        </div>

      </div>

      {/* STUDY SESSION PROGRESS */}

      <div className="progress-section">

        <h3>Study Session Progress</h3>

        <div className="session-progress">
          <span>Completed Sessions</span>
          <strong>
            {completedSessions}/{sessions.length}
          </strong>
        </div>

        <div
          className="progress-bar"
          role="progressbar"
          aria-label="Study session completion"
          aria-valuenow={sessionProgress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="progress-fill"
            style={{ width: `${sessionProgress}%` }}
          />
        </div>

        <p>{pendingSessions} sessions remaining</p>

      </div>

      {/* SUBJECT-WISE PROGRESS */}

      <div className="progress-section">

        <h3>Subject-wise Progress</h3>

        {subjects.length === 0 ? (
          <p>No subjects added yet.</p>
        ) : (
          subjects.map((subject) => {

            const subjectSessions = sessions.filter(
              (session) =>
                normalizeSubject(session.subject) ===
                normalizeSubject(subject.subject_name)
            );

            const completed = subjectSessions.filter(
              (session) => isCompleted(session.completed)
            ).length;

            const percentage = subjectSessions.length === 0
              ? 0
              : Math.round(
                  (completed / subjectSessions.length) * 100
                );

            return (
              <div
                className="subject-progress"
                key={subject.id}
              >

                <div className="session-progress">
                  <span>{subject.subject_name}</span>
                  <strong>{percentage}%</strong>
                </div>

                <div
                  className="progress-bar"
                  role="progressbar"
                  aria-label={`${subject.subject_name} progress`}
                  aria-valuenow={percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="progress-fill"
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <small>
                  {completed} of {subjectSessions.length} sessions completed
                </small>

              </div>
            );
          })
        )}

      </div>

    </div>
  );
}

export default Progress;