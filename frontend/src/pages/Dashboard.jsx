import { useState, useEffect, useCallback } from "react";

import {
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
  BookOpen,
  ChartNoAxesColumn,
  User,
  LogOut,
  Plus,
  CheckCircle,
  Bot,
  Target,
  FileText,
  Brain,
  Clock,
  RefreshCw
} from "lucide-react";

import Tasks from "./Tasks";
import StudyPlanner from "./StudyPlanner";
import Subjects from "./Subjects";
import Progress from "./Progress";
import AIChat from "./AIChat";
import StudyMaterials from "./studyMaterials";
import QuizGenerator from "./QuizGenerator";
import Profile from "./Profile";
import DailyGoals from "../components/DailyGoals";

import API from "../services/api";
import "./Dashboard.css";

function Dashboard({ user, onLogout, onUserUpdate }) {
  const [activePage, setActivePage] = useState("Overview");

  const [tasks, setTasks] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");

  const menuItems = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "My Tasks", icon: ClipboardList },
    { name: "Study Planner", icon: CalendarDays },
    { name: "Daily Goals", icon: Target },
    { name: "Subjects", icon: BookOpen },
    { name: "Study Materials", icon: FileText },
    { name: "Quiz Generator", icon: Brain },
    { name: "AI Assistant", icon: Bot },
    { name: "Progress", icon: ChartNoAxesColumn },
    { name: "Profile", icon: User }
  ];

  // Get today's date in local timezone
  const getTodayDate = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Convert database date into YYYY-MM-DD
  const getDateKey = (dateValue) => {
    if (!dateValue) return "";

    if (dateValue instanceof Date) {
      const year = dateValue.getFullYear();
      const month = String(dateValue.getMonth() + 1).padStart(2, "0");
      const day = String(dateValue.getDate()).padStart(2, "0");

      return `${year}-${month}-${day}`;
    }

    return String(dateValue).slice(0, 10);
  };

  // Check whether a task or session is completed
  const isCompleted = (value) => {
    return value === true || value === 1 || value === "1";
  };

  // Calculate study duration in hours
  const calculateStudyHours = () => {
    let totalMinutes = 0;

    sessions.forEach((session) => {
      if (!session.start_time || !session.end_time) return;

      const startParts = String(session.start_time)
        .split(":")
        .map(Number);

      const endParts = String(session.end_time)
        .split(":")
        .map(Number);

      if (startParts.length < 2 || endParts.length < 2) return;

      const startMinutes = startParts[0] * 60 + startParts[1];
      const endMinutes = endParts[0] * 60 + endParts[1];

      const duration = endMinutes - startMinutes;

      if (duration > 0) {
        totalMinutes += duration;
      }
    });

    return (totalMinutes / 60).toFixed(1);
  };

  // Fetch dashboard data
  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setDashboardError("");

    try {
      const [taskResponse, sessionResponse, subjectResponse] =
        await Promise.all([
          API.get("/api/tasks"),
          API.get("/api/study-sessions"),
          API.get("/api/subjects")
        ]);

      setTasks(taskResponse.data.tasks || []);
      setSessions(sessionResponse.data.sessions || []);
      setSubjects(subjectResponse.data.subjects || []);

    } catch (error) {
      console.error("Dashboard fetch error:", error);

      setDashboardError(
        error.response?.data?.message ||
        "Unable to load dashboard information."
      );

    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Task statistics
  const totalTasks = tasks.length;

  const completedTasks = tasks.filter((task) =>
    isCompleted(task.completed)
  ).length;

  const pendingTasks = totalTasks - completedTasks;

  const taskProgress =
    totalTasks > 0
      ? Math.round((completedTasks / totalTasks) * 100)
      : 0;

  // Study statistics
  const totalSessions = sessions.length;

  const completedSessions = sessions.filter((session) =>
    isCompleted(session.completed)
  ).length;

  const studyHours = calculateStudyHours();

  // Today's tasks
  const today = getTodayDate();

  const todaysTasks = tasks.filter((task) => {
    return getDateKey(task.due_date) === today;
  });

  return (
    <div className="dashboard-container">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <h2 className="dashboard-logo">THE PLANNER</h2>

        <p className="sidebar-label">MENU</p>

        <nav>
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={
                  activePage === item.name
                    ? "nav-item active"
                    : "nav-item"
                }
                onClick={() => setActivePage(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <button className="logout-button" onClick={onLogout}>
          <LogOut size={19} />
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}
      <main className="dashboard-main">

        {/* HEADER */}
        <header className="dashboard-header">

          <div>
            <h1>{activePage}</h1>
            <p>Manage your learning journey with ThePlanner.</p>
          </div>

          <div className="dashboard-header-actions">

            {activePage === "Overview" && (
              <button
                className="dashboard-refresh"
                onClick={fetchDashboardData}
                disabled={loading}
                title="Refresh dashboard"
              >
                <RefreshCw size={17} />
              </button>
            )}

            <div className="profile-badge">
              {user?.fullName?.charAt(0).toUpperCase() || "S"}
            </div>

          </div>

        </header>

        {/* OVERVIEW PAGE */}
        {activePage === "Overview" && (
          <>

            <section className="welcome-section">

              <div>
                <h2>
                  Welcome back, {user?.fullName || "Student"}!
                </h2>

                <p>
                  Stay organized, stay focused and achieve your goals.
                </p>
              </div>

              <BookOpen size={55} />

            </section>

            {/* ERROR MESSAGE */}
            {dashboardError && (
              <div className="dashboard-error">
                {dashboardError}

                <button onClick={fetchDashboardData}>
                  Try Again
                </button>
              </div>
            )}

            {/* STATISTICS */}
            <section className="stats-grid">

              <div className="stat-card">
                <ClipboardList />

                <h3>My Tasks</h3>

                <h2>
                  {loading ? "..." : totalTasks}
                </h2>

                <p>Total tasks</p>
              </div>

              <div className="stat-card">
                <CheckCircle />

                <h3>Completed</h3>

                <h2>
                  {loading ? "..." : completedTasks}
                </h2>

                <p>
                  {loading ? "Loading..." : `${pendingTasks} pending tasks`}
                </p>
              </div>

              <div className="stat-card">
                <CalendarDays />

                <h3>Study Plans</h3>

                <h2>
                  {loading ? "..." : totalSessions}
                </h2>

                <p>
                  {loading
                    ? "Loading..."
                    : `${completedSessions} completed sessions`}
                </p>
              </div>

              <div className="stat-card">
                <ChartNoAxesColumn />

                <h3>Progress</h3>

                <h2>
                  {loading ? "..." : `${taskProgress}%`}
                </h2>

                <p>Task completion</p>
              </div>

            </section>

            {/* BOTTOM SECTION */}
            <section className="dashboard-bottom">

              {/* TODAY'S TASKS */}
              <div className="dashboard-card">

                <h3>Today's Tasks</h3>

                {loading ? (
                  <div className="empty-state">
                    Loading your tasks...
                  </div>
                ) : todaysTasks.length > 0 ? (

                  <div className="today-task-list">

                    {todaysTasks.map((task) => (
                      <div
                        className="today-task-item"
                        key={task.id}
                      >

                        <div className="today-task-info">

                          <h4>{task.title}</h4>

                          <span>
                            {task.priority || "Medium"} Priority
                          </span>

                        </div>

                        <div
                          className={
                            isCompleted(task.completed)
                              ? "task-status completed-status"
                              : "task-status pending-status"
                          }
                        >
                          {isCompleted(task.completed)
                            ? "Completed"
                            : "Pending"}
                        </div>

                      </div>
                    ))}

                  </div>

                ) : (

                  <div className="empty-state">

                    <ClipboardList size={35} />

                    <p>No tasks scheduled for today.</p>

                    <span>Start organizing your day!</span>

                  </div>

                )}

              </div>

              {/* QUICK ACTIONS */}
              <div className="dashboard-card">

                <h3>Quick Actions</h3>

                <button
                  className="quick-action"
                  onClick={() => setActivePage("My Tasks")}
                >
                  <Plus size={18} />
                  Create a Task
                </button>

                <button
                  className="quick-action"
                  onClick={() => setActivePage("Study Planner")}
                >
                  <CalendarDays size={18} />
                  Create Study Plan
                </button>

                <button
                  className="quick-action"
                  onClick={() => setActivePage("Daily Goals")}
                >
                  <Target size={18} />
                  Set Daily Goal
                </button>

                <button
                  className="quick-action"
                  onClick={() => setActivePage("Subjects")}
                >
                  <BookOpen size={18} />
                  Add Subject
                </button>

                <button
                  className="quick-action"
                  onClick={() => setActivePage("Study Materials")}
                >
                  <FileText size={18} />
                  Upload Study Material
                </button>

                <button
                  className="quick-action"
                  onClick={() => setActivePage("Quiz Generator")}
                >
                  <Brain size={18} />
                  Generate Quiz
                </button>

              </div>

            </section>

            {/* STUDY SUMMARY */}
            <section className="dashboard-summary">

              <div className="summary-card">
                <BookOpen size={22} />

                <div>
                  <h3>{loading ? "..." : subjects.length}</h3>
                  <p>Total Subjects</p>
                </div>
              </div>

              <div className="summary-card">
                <Clock size={22} />

                <div>
                  <h3>{loading ? "..." : `${studyHours} hrs`}</h3>
                  <p>Scheduled Study Hours</p>
                </div>
              </div>

            </section>

          </>
        )}

        {/* MY TASKS */}
        {activePage === "My Tasks" && (
          <Tasks user={user} />
        )}

        {/* STUDY PLANNER */}
        {activePage === "Study Planner" && (
          <StudyPlanner />
        )}

        {/* DAILY GOALS */}
        {activePage === "Daily Goals" && (
          <DailyGoals />
        )}

        {/* SUBJECTS */}
        {activePage === "Subjects" && (
          <Subjects />
        )}

        {/* STUDY MATERIALS */}
        {activePage === "Study Materials" && (
          <StudyMaterials />
        )}

        {/* QUIZ GENERATOR */}
        {activePage === "Quiz Generator" && (
          <QuizGenerator />
        )}

        {/* AI ASSISTANT */}
        {activePage === "AI Assistant" && (
          <AIChat />
        )}

        {/* PROGRESS */}
        {activePage === "Progress" && (
          <Progress />
        )}

        {/* PROFILE */}
        {activePage === "Profile" && (
          <Profile
            user={user}
            onUserUpdate={onUserUpdate}
          />
        )}

      </main>

    </div>
  );
}

export default Dashboard;