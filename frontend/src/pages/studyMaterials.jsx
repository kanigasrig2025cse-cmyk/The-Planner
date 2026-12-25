import { useEffect, useRef, useState } from "react";

import {
  UploadCloud,
  FileText,
  Trash2,
  Eye,
  X,
  Loader2,
  BookOpen
} from "lucide-react";

import API from "../services/api";
import "./StudyMaterials.css";

function StudyMaterials() {
  const [materials, setMaterials] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const fileInputRef = useRef(null);

  // =====================================
  // FETCH STUDY MATERIALS
  // =====================================

  const fetchMaterials = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/api/study-materials");

      setMaterials(
        Array.isArray(response.data?.materials)
          ? response.data.materials
          : []
      );

    } catch (err) {
      console.error("Study Materials Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load study materials. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, []);

  // =====================================
  // SELECT PDF
  // =====================================

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    setError("");
    setSuccess("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    setSelectedFile(null);

    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Please select a valid PDF file.");
      event.target.value = "";
      return;
    }

    if (file.size === 0) {
      setError("The selected PDF file is empty.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("PDF size must be less than 10 MB.");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
  };

  // =====================================
  // UPLOAD PDF
  // =====================================

  const handleUpload = async () => {
    if (!selectedFile || uploading) {
      return;
    }

    try {
      setUploading(true);
      setError("");
      setSuccess("");

      const formData = new FormData();

      formData.append("pdf", selectedFile);

      const response = await API.post(
        "/api/study-materials/upload",
        formData
      );

      setSuccess(
        response.data?.message ||
        "PDF uploaded and processed successfully!"
      );

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await fetchMaterials();

    } catch (err) {
      console.error("PDF Upload Error:", err);

      setError(
        err.response?.data?.message ||
        "PDF upload failed. Please try again."
      );

    } finally {
      setUploading(false);
    }
  };

  // =====================================
  // VIEW EXTRACTED TEXT
  // =====================================

  const handleView = async (id) => {
    if (previewLoading) {
      return;
    }

    try {
      setPreviewLoading(true);
      setError("");
      setSelectedMaterial(null);

      const response = await API.get(
        `/api/study-materials/${id}`
      );

      if (!response.data?.material) {
        throw new Error("Material data was not returned.");
      }

      setSelectedMaterial(response.data.material);

    } catch (err) {
      console.error("Preview Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load extracted text."
      );

    } finally {
      setPreviewLoading(false);
    }
  };

  // =====================================
  // DELETE MATERIAL
  // =====================================

  const handleDelete = async (id) => {
    if (deletingId !== null || uploading) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this study material?"
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(id);
      setError("");
      setSuccess("");

      await API.delete(`/api/study-materials/${id}`);

      setSuccess("Study material deleted successfully!");

      if (
        String(selectedMaterial?.id) === String(id)
      ) {
        setSelectedMaterial(null);
      }

      await fetchMaterials();

    } catch (err) {
      console.error("Delete Material Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to delete study material."
      );

    } finally {
      setDeletingId(null);
    }
  };

  // =====================================
  // FORMAT CHARACTER COUNT
  // =====================================

  const formatCharacters = (count) => {
    return Number(count || 0).toLocaleString("en-IN");
  };

  // =====================================
  // FORMAT UPLOAD DATE
  // =====================================

  const formatDate = (date) => {
    if (!date) {
      return "Date unavailable";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleDateString("en-IN");
  };

  // =====================================
  // RENDER
  // =====================================

  return (
    <div className="materials-page">

      {/* HEADER */}

      <div className="materials-header">

        <div>
          <h1>Study Materials</h1>
          <p>Upload and manage your PDF study notes.</p>
        </div>

        <div className="materials-total">
          <BookOpen size={20} />
          <span>{materials.length} Materials</span>
        </div>

      </div>

      {/* UPLOAD SECTION */}

      <div className="materials-upload-card">

        <div className="upload-icon">
          <UploadCloud size={32} />
        </div>

        <h2>Upload Study Notes</h2>

        <p>
          Select a PDF document to extract and save its text.
        </p>

        <input
          type="file"
          accept=".pdf,application/pdf"
          ref={fileInputRef}
          onChange={handleFileChange}
          hidden
          aria-label="Select a PDF study material"
        />

        <button
          className="choose-pdf-btn"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
        >
          <FileText size={18} />
          Choose PDF
        </button>

        {selectedFile && (

          <div className="selected-file">

            <FileText size={18} />

            <span title={selectedFile.name}>
              {selectedFile.name}
            </span>

            <button
              onClick={() => {
                setSelectedFile(null);

                if (fileInputRef.current) {
                  fileInputRef.current.value = "";
                }
              }}
              disabled={uploading}
              aria-label="Remove selected file"
            >
              <X size={18} />
            </button>

          </div>

        )}

        <button
          className="upload-pdf-btn"
          onClick={handleUpload}
          disabled={!selectedFile || uploading}
        >

          {uploading ? (
            <>
              <Loader2
                className="loading-spinner"
                size={18}
              />
              Processing PDF...
            </>
          ) : (
            <>
              <UploadCloud size={18} />
              Upload and Extract Text
            </>
          )}

        </button>

        <small>
          PDF files only · Maximum size: 10 MB
        </small>

      </div>

      {/* MESSAGES */}

      {error && (
        <div
          className="materials-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          className="materials-success"
          role="status"
        >
          {success}
        </div>
      )}

      {/* MATERIALS LIST */}

      <div className="materials-list-section">

        <div className="materials-list-header">
          <h2>Your Study Materials</h2>
          <span>{materials.length} uploaded</span>
        </div>

        {loading ? (

          <div className="materials-loading">
            <Loader2 className="loading-spinner" />
            <p>Loading study materials...</p>
          </div>

        ) : materials.length === 0 ? (

          <div className="materials-empty">
            <FileText size={45} />
            <h3>No study materials yet</h3>
            <p>Upload your first PDF to get started.</p>
          </div>

        ) : (

          <div className="materials-grid">

            {materials.map((material) => (

              <div
                className="material-card"
                key={material.id}
              >

                <div className="material-file-icon">
                  <FileText size={28} />
                </div>

                <div className="material-details">

                  <h3 title={material.file_name}>
                    {material.file_name}
                  </h3>

                  <p>
                    {formatCharacters(
                      material.extracted_characters ??
                      material.extracted_text?.length
                    )} extracted characters
                  </p>

                  <small>
                    Uploaded: {formatDate(material.created_at)}
                  </small>

                </div>

                <div className="material-actions">

                  <button
                    className="material-view-btn"
                    onClick={() => handleView(material.id)}
                    title="View extracted text"
                    disabled={previewLoading}
                  >
                    <Eye size={17} />
                    View
                  </button>

                  <button
                    className="material-delete-btn"
                    onClick={() => handleDelete(material.id)}
                    title="Delete material"
                    aria-label={`Delete ${material.file_name}`}
                    disabled={
                      deletingId !== null ||
                      uploading
                    }
                  >
                    {deletingId === material.id ? (
                      <Loader2
                        size={17}
                        className="loading-spinner"
                      />
                    ) : (
                      <Trash2 size={17} />
                    )}
                  </button>

                </div>

              </div>

            ))}

          </div>

        )}

      </div>

      {/* EXTRACTED TEXT MODAL */}

      {(selectedMaterial || previewLoading) && (

        <div
          className="material-modal-overlay"
          onClick={() => {
            if (!previewLoading) {
              setSelectedMaterial(null);
            }
          }}
        >

          <div
            className="material-preview-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="material-preview-header">

              <div>
                <FileText size={22} />

                <h2>
                  {selectedMaterial?.file_name || "Loading..."}
                </h2>
              </div>

              <button
                onClick={() => setSelectedMaterial(null)}
                disabled={previewLoading}
                aria-label="Close preview"
              >
                <X size={22} />
              </button>

            </div>

            <div className="material-preview-content">

              {previewLoading ? (

                <div className="materials-loading">
                  <Loader2 className="loading-spinner" />
                  <p>Loading extracted text...</p>
                </div>

              ) : (

                <pre>
                  {selectedMaterial?.extracted_text ||
                    "No extracted text is available for this document."}
                </pre>

              )}

            </div>

          </div>

        </div>

      )}

    </div>
  );
}

export default StudyMaterials;