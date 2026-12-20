"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { ISSUE_CATEGORIES, ISSUE_PRIORITIES } from "@/lib/constants";
import ProtectedRoute from "@/components/ProtectedRoute";
import OrbitalLogoLoader from "@/components/OrbitalLogoLoader";
import { ErrorBanner } from "@/components/States";

function ReportIssueContent() {
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    title: "",
    category: "Roads",
    priority: "Medium",
    departmentId: "",
    location: "",
    ward: user?.ward || "",
    description: "",
    imageUrl: ""
  });
  const [imageFile, setImageFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisSummary, setAnalysisSummary] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submissionKey] = useState(
    () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );

  useEffect(() => {
    api
      .get("/departments", { auth: false, params: { activeOnly: "true" } })
      .then((res) => setDepartments(res.data || []))
      .catch(() => {});
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleAnalyzePhoto = async () => {
    if (!imageFile || analyzing) return;
    if (imageFile.size > 5 * 1024 * 1024) {
      toast.error("Image exceeds the 5 MB size limit.");
      return;
    }
    setAnalyzing(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("image", imageFile);
      if (form.description.trim()) fd.append("hint", form.description.trim());
      const res = await api.post("/ai/analyze-image", fd, { isFormData: true });
      const data = res?.data;
      if (data) {
        setAnalysisSummary(data);
        setForm((prev) => ({
          ...prev,
          title: data.title || prev.title,
          category: ISSUE_CATEGORIES.includes(data.category) ? data.category : prev.category,
          priority: ISSUE_PRIORITIES.includes(data.priority) ? data.priority : prev.priority,
          description: data.description || prev.description,
          departmentId: data.suggestedDepartment?.id || prev.departmentId
        }));
        toast.success("Sarthi pre-filled issue details from your photo. Please review before submitting.");
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.title.trim().length < 3) {
      setError("Title must be at least 3 characters.");
      return;
    }
    if (form.description.trim().length < 10) {
      setError("Description must be at least 10 characters.");
      return;
    }

    setSubmitting(true);
    try {
      let res;
      if (imageFile) {
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => {
          if (v) fd.append(k, v);
        });
        fd.append("submissionKey", submissionKey);
        fd.append("image", imageFile);
        res = await api.post("/issues", fd, { isFormData: true });
      } else {
        res = await api.post("/issues", { ...form, submissionKey });
      }
      toast.success(`Report submitted! Tracking ID: ${res.data.trackingId}`);
      router.push(`/issues/${res.data.trackingId}`);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-stack" style={{ maxWidth: 760, margin: "0 auto" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Report a civic issue</h1>
          <p className="page-subtitle">
            File a complaint with location details and an optional photo. You will
            receive a tracking ID to monitor resolution.
          </p>
        </div>
      </div>

      <form className="card form-stack" onSubmit={handleSubmit}>
        <ErrorBanner message={error} />

        <div className="field">
          <label htmlFor="title">Issue title</label>
          <input
            id="title"
            name="title"
            type="text"
            placeholder="e.g. Broken streetlight near central bus stop"
            value={form.title}
            onChange={handleChange}
            minLength={3}
            required
          />
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="category">Category</label>
            <select
              id="category"
              name="category"
              value={form.category}
              onChange={handleChange}
            >
              {ISSUE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="priority">Priority</label>
            <select
              id="priority"
              name="priority"
              value={form.priority}
              onChange={handleChange}
            >
              {ISSUE_PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="departmentId">Department (optional — auto-matched by category)</label>
          <select
            id="departmentId"
            name="departmentId"
            value={form.departmentId}
            onChange={handleChange}
          >
            <option value="">Auto-assign based on category</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name} ({d.code})
              </option>
            ))}
          </select>
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="location">Location / landmark</label>
            <input
              id="location"
              name="location"
              type="text"
              placeholder="e.g. College Road, opposite library"
              value={form.location}
              onChange={handleChange}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="ward">Ward</label>
            <input
              id="ward"
              name="ward"
              type="text"
              placeholder="e.g. Ward 12"
              value={form.ward}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            placeholder="Describe the problem and its impact on residents..."
            value={form.description}
            onChange={handleChange}
            minLength={10}
            required
          />
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="image">Upload photo (optional)</label>
            <input
              id="image"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => {
                setImageFile(e.target.files?.[0] || null);
                setAnalysisSummary(null);
              }}
            />
            <span className="field-hint">JPEG, PNG, WebP, or GIF up to 5 MB.</span>
            {imageFile && (
              <button
                type="button"
                className="btn-outline btn-sm"
                style={{ width: "fit-content", marginTop: 6 }}
                onClick={handleAnalyzePhoto}
                disabled={analyzing || submitting}
              >
                <Sparkles size={14} />
                <span>{analyzing ? "Analyzing photo..." : "Analyze photo with Sarthi"}</span>
              </button>
            )}
          </div>

          <div className="field">
            <label htmlFor="imageUrl">Or image URL (optional)</label>
            <input
              id="imageUrl"
              name="imageUrl"
              type="url"
              placeholder="https://..."
              value={form.imageUrl}
              onChange={handleChange}
              disabled={Boolean(imageFile)}
            />
          </div>
        </div>

        {analysisSummary && (
          <div className="alert alert-success" role="status">
            <Sparkles size={15} />
            <span>
              <strong>Sarthi Photo Suggestion ({analysisSummary.confidence} confidence):</strong>{" "}
              {analysisSummary.issueType} — fields pre-filled below. You can edit any detail before submitting.
            </span>
          </div>
        )}

        <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", flexWrap: "wrap" }}>
          <button type="button" className="btn-outline" onClick={() => router.back()}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting && <OrbitalLogoLoader size="xs" speed={1.2} active />}
            <span>{submitting ? "Submitting report..." : "Submit Report"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default function ReportIssuePage() {
  return (
    <ProtectedRoute allowedRoles={["citizen", "admin"]}>
      <ReportIssueContent />
    </ProtectedRoute>
  );
}
