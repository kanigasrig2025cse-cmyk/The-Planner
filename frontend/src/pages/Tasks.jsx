import { useEffect, useState } from "react";

import {
  Plus,
  ClipboardList,
  CheckCircle,
  Clock,
  Pencil,
  Trash2,
  CalendarDays,
  X
} from "lucide-react";

import API from "../services/api";

import "./Tasks.css";

// Convert MySQL task data into frontend format
const formatTask = (task) => ({
  id: task.id,
  title: task.title,
  description: task.description || "",
  priority: task.priority || "Medium",
  dueDate: task.due_date
    ? String(task.due_date).slice(0, 10)
    : "",
  completed:
    task.completed === true ||
    task.completed === 1 ||
    task.completed === "1" ||
    task.completed === "true"
});

function Tasks({ user }) {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    priority: "Medium",
    dueDate: ""
  });

  // =====================================
  // FETCH TASKS FROM MYSQL
  // =====================================

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError("");

      if (!sessionStorage.getItem("token")) {
        setError("Please login again. Authentication token not found.");
        return;
      }

      const response = await API.get("/api/tasks");

      const formattedTasks = (response.data.tasks || []).map(formatTask);

      setTasks(formattedTasks);
    } catch (error) {
      console.error("Fetch tasks error:", error);

      setError(
        error.response?.data?.message ||
        "Unable to load tasks. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  // =====================================
  // HANDLE FORM INPUT
  // =====================================

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // =====================================
  // RESET FORM
  // =====================================

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      priority: "Medium",
      dueDate: ""
    });

    setEditingId(null);
    setShowForm(false);
  };

  // =====================================
  // CREATE / UPDATE TASK
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving || !formData.title.trim()) {
      return;
    }

    try {
      setSaving(true);
      setError("");

      const taskData = {
        title: formData.title.trim(),
        description: formData.description,
        priority: formData.priority,
        dueDate: formData.dueDate || null,
        completed:
          editingId !== null
            ? tasks.find((task) => task.id === editingId)?.completed ?? false
            : false
      };

      if (editingId !== null) {
        await API.put(
          `/api/tasks/${editingId}`,
          taskData
        );
      } else {
        await API.post(
          "/api/tasks",
          taskData
        );
      }

      resetForm();
      await fetchTasks();
    } catch (error) {
      console.error("Save task error:", error);

      setError(
        error.response?.data?.message ||
        "Unable to save task."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // EDIT TASK
  // =====================================

  const editTask = (task) => {
    setFormData({
      title: task.title,
      description: task.description,
      priority: task.priority,
      dueDate: task.dueDate
    });

    setEditingId(task.id);
    setShowForm(true);
  };

  // =====================================
  // DELETE TASK
  // =====================================

  const deleteTask = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");

      await API.delete(`/api/tasks/${id}`);

      setTasks((previous) =>
        previous.filter((task) => task.id !== id)
      );
    } catch (error) {
      console.error("Delete task error:", error);

      setError(
        error.response?.data?.message ||
        "Unable to delete task."
      );
    }
  };

  // =====================================
  // MARK TASK COMPLETED / PENDING
  // =====================================

  const toggleComplete = async (task) => {
    try {
      setError("");

      const updatedTask = {
        title: task.title,
        description: task.description,
        priority: task.priority,
        dueDate: task.dueDate || null,
        completed: !task.completed
      };

      await API.put(
        `/api/tasks/${task.id}`,
        updatedTask
      );

      setTasks((previous) =>
        previous.map((item) =>
          item.id === task.id
            ? { ...item, completed: !item.completed }
            : item
        )
      );
    } catch (error) {
      console.error("Update task error:", error);

      setError(
        error.response?.data?.message ||
        "Unable to update task."
      );
    }
  };

  // =====================================
  // FILTER TASKS
  // =====================================

  const filteredTasks = tasks.filter((task) => {
    if (filter === "Pending") {
      return !task.completed;
    }

    if (filter === "Completed") {
      return task.completed;
    }

    return true;
  });

  // =====================================
  // TASK COUNTS
  // =====================================

  const completedCount = tasks.filter(
    (task) => task.completed
  ).length;

  const pendingCount = tasks.length - completedCount;

  // =====================================
  // UI
  // =====================================

  return (
    <div className="tasks-page">

      {/* SUMMARY CARDS */}

      <section className="task-summary">

        <div className="task-summary-card">
          <ClipboardList />

          <div>
            <h3>{tasks.length}</h3>
            <p>Total Tasks</p>
          </div>
        </div>

        <div className="task-summary-card">
          <Clock />

          <div>
            <h3>{pendingCount}</h3>
            <p>Pending</p>
          </div>
        </div>

        <div className="task-summary-card">
          <CheckCircle />

          <div>
            <h3>{completedCount}</h3>
            <p>Completed</p>
          </div>
        </div>

      </section>

      {/* TASK HEADER */}

      <section className="tasks-heading">

        <div>
          <h2>Your Tasks</h2>

          <p>
            Organize your work and stay productive.
          </p>
        </div>

        <button
          className="add-task-button"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          <Plus size={18} />
          Add New Task
        </button>

      </section>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="task-error" role="alert">
          {error}
        </div>
      )}

      {/* FILTERS */}

      <div className="task-filters">

        {["All", "Pending", "Completed"].map((item) => (
          <button
            key={item}
            className={
              filter === item
                ? "filter-button selected"
                : "filter-button"
            }
            onClick={() => setFilter(item)}
          >
            {item}
          </button>
        ))}

      </div>

      {/* ADD / EDIT FORM */}

      {showForm && (

        <div className="task-form-card">

          <div className="task-form-header">

            <h3>
              {editingId !== null
                ? "Edit Task"
                : "Create New Task"}
            </h3>

            <button
              onClick={resetForm}
              className="close-form"
              type="button"
              aria-label="Close task form"
            >
              <X size={20} />
            </button>

          </div>

          <form onSubmit={handleSubmit}>

            <label>Task Title</label>

            <input
              type="text"
              name="title"
              placeholder="Enter task title"
              value={formData.title}
              onChange={handleChange}
              required
            />

            <label>Description</label>

            <textarea
              name="description"
              placeholder="Enter task description"
              value={formData.description}
              onChange={handleChange}
              rows="3"
            />

            <div className="task-form-row">

              <div>
                <label>Priority</label>

                <select
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div>
                <label>Due Date</label>

                <input
                  type="date"
                  name="dueDate"
                  value={formData.dueDate}
                  onChange={handleChange}
                />
              </div>

            </div>

            <div className="task-form-actions">

              <button
                type="button"
                onClick={resetForm}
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
                    ? "Save Changes"
                    : "Create Task"}
              </button>

            </div>

          </form>

        </div>

      )}

      {/* TASK LIST */}

      <section className="task-list">

        {loading ? (

          <div className="tasks-empty-state">
            <p>Loading your tasks...</p>
          </div>

        ) : filteredTasks.length === 0 ? (

          <div className="tasks-empty-state">

            <ClipboardList size={45} />

            <h3>No tasks found</h3>

            <p>
              Add a task to start organizing your work.
            </p>

          </div>

        ) : (

          filteredTasks.map((task) => (

            <div
              className={`task-item ${
                task.completed ? "task-completed" : ""
              }`}
              key={task.id}
            >

              <button
                className="task-check"
                onClick={() => toggleComplete(task)}
                aria-label={
                  task.completed
                    ? "Mark as pending"
                    : "Mark as completed"
                }
              >
                <CheckCircle size={22} />
              </button>

              <div className="task-details">

                <h3>{task.title}</h3>

                {task.description && (
                  <p>{task.description}</p>
                )}

                <div className="task-meta">

                  <span
                    className={`priority-badge ${task.priority.toLowerCase()}`}
                  >
                    {task.priority} Priority
                  </span>

                  {task.dueDate && (
                    <span className="task-date">
                      <CalendarDays size={14} />
                      {task.dueDate}
                    </span>
                  )}

                  {task.completed && (
                    <span className="completed-label">
                      Completed
                    </span>
                  )}

                </div>

              </div>

              <div className="task-actions">

                <button
                  onClick={() => editTask(task)}
                  aria-label="Edit task"
                >
                  <Pencil size={17} />
                </button>

                <button
                  onClick={() => deleteTask(task.id)}
                  aria-label="Delete task"
                >
                  <Trash2 size={17} />
                </button>

              </div>

            </div>

          ))

        )}

      </section>

    </div>
  );
}

export default Tasks;