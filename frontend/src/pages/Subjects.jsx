import { useEffect, useState } from "react";

import {
  Plus,
  BookOpen,
  Pencil,
  Trash2,
  X,
  Search
} from "lucide-react";

import API from "../services/api";
import "./Subjects.css";

function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");

  const [form, setForm] = useState({
    subject_name: "",
    description: ""
  });

  // FETCH SUBJECTS
  const fetchSubjects = async () => {
    try {
      const response = await API.get("/api/subjects");

      const subjectData = Array.isArray(response.data.subjects)
        ? response.data.subjects
        : [];

      setSubjects(subjectData);
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
        "Unable to fetch subjects. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  // HANDLE INPUT
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // RESET FORM
  const resetForm = () => {
    setForm({
      subject_name: "",
      description: ""
    });

    setEditingId(null);
    setShowForm(false);
  };

  // CREATE / UPDATE SUBJECT
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return;

    try {
      setSaving(true);

      const subjectData = {
        subject_name: form.subject_name.trim(),
        description: form.description.trim()
      };

      if (editingId !== null) {
        await API.put(
          `/api/subjects/${editingId}`,
          subjectData
        );

        alert("Subject updated successfully!");
      } else {
        await API.post(
          "/api/subjects",
          subjectData
        );

        alert("Subject created successfully!");
      }

      resetForm();
      await fetchSubjects();

    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // EDIT SUBJECT
  const handleEdit = (subject) => {
    setForm({
      subject_name: subject.subject_name || "",
      description: subject.description || ""
    });

    setEditingId(subject.id);
    setShowForm(true);
  };

  // DELETE SUBJECT
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this subject?")) {
      return;
    }

    try {
      await API.delete(`/api/subjects/${id}`);

      alert("Subject deleted successfully!");

      await fetchSubjects();

    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Unable to delete subject."
      );
    }
  };

  // SEARCH SUBJECTS
  const filteredSubjects = subjects.filter((subject) =>
    (subject.subject_name || "")
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  return (
    <div className="subjects-page">

      {/* HEADER */}

      <div className="subjects-header">

        <div>
          <h1>My Subjects</h1>
          <p>Organize and manage your learning subjects.</p>
        </div>

        <button
          type="button"
          className="add-subject-btn"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          <Plus size={18} />
          Add Subject
        </button>

      </div>

      {/* STATISTICS */}

      <div className="subjects-stats">

        <div className="subject-stat-card">
          <BookOpen size={30} />

          <div>
            <h2>{subjects.length}</h2>
            <p>Total Subjects</p>
          </div>
        </div>

      </div>

      {/* ADD / EDIT FORM */}

      {showForm && (

        <div className="subject-form-card">

          <div className="subject-form-header">

            <h2>
              {editingId !== null ? "Edit Subject" : "Add New Subject"}
            </h2>

            <button
              type="button"
              onClick={resetForm}
              aria-label="Close subject form"
            >
              <X size={20} />
            </button>

          </div>

          <form onSubmit={handleSubmit}>

            <label htmlFor="subject-name">
              Subject Name
            </label>

            <input
              id="subject-name"
              type="text"
              name="subject_name"
              placeholder="Example: Database Management Systems"
              value={form.subject_name}
              onChange={handleChange}
              required
              maxLength={150}
            />

            <label htmlFor="subject-description">
              Description
            </label>

            <textarea
              id="subject-description"
              name="description"
              placeholder="Enter subject description..."
              value={form.description}
              onChange={handleChange}
              rows="4"
            />

            <div className="subject-form-actions">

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
                    ? "Update Subject"
                    : "Save Subject"}
              </button>

            </div>

          </form>

        </div>

      )}

      {/* SEARCH */}

      <div className="subjects-search">

        <Search size={19} />

        <input
          type="text"
          placeholder="Search subjects..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search subjects"
        />

      </div>

      {/* SUBJECT LIST */}

      <div className="subjects-section">

        <h2>Your Subjects</h2>

        {loading ? (

          <p>Loading subjects...</p>

        ) : errorMessage ? (

          <div className="empty-subjects" role="alert">
            <p>{errorMessage}</p>

            <button
              type="button"
              onClick={fetchSubjects}
            >
              Try Again
            </button>
          </div>

        ) : filteredSubjects.length === 0 ? (

          <div className="empty-subjects">

            <BookOpen size={42} />

            <h3>
              {search ? "No matching subjects" : "No subjects found"}
            </h3>

            <p>
              {search
                ? "Try searching with a different subject name."
                : "Add your first subject to get started!"}
            </p>

          </div>

        ) : (

          <div className="subjects-grid">

            {filteredSubjects.map((subject) => (

              <div
                className="subject-card"
                key={subject.id}
              >

                <div className="subject-card-icon">
                  <BookOpen size={25} />
                </div>

                <h3>{subject.subject_name}</h3>

                <p>
                  {subject.description || "No description added."}
                </p>

                <div className="subject-card-actions">

                  <button
                    type="button"
                    onClick={() => handleEdit(subject)}
                    title="Edit Subject"
                    aria-label={`Edit ${subject.subject_name}`}
                  >
                    <Pencil size={17} />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(subject.id)}
                    title="Delete Subject"
                    aria-label={`Delete ${subject.subject_name}`}
                  >
                    <Trash2 size={17} />
                    Delete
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

export default Subjects;