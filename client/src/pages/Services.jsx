import { useEffect, useState } from "react";
import api from "../api/axios";
import { extractApiErrors, formatDate } from "../utils/errorUtils";
import Loader from "../components/Loader";
import ErrorAlert from "../components/ErrorAlert";
import EmptyState from "../components/EmptyState";
import Modal from "../components/Modal";
import ConfirmDialog from "../components/ConfirmDialog";

const INITIAL_FORM = { name: "", description: "", repoUrl: "" };

export default function Services() {
  const [services, setServices] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchServices = async () => {
    setLoading(true);
    setPageError("");
    try {
      const { data } = await api.get("/services");
      setServices(data);
    } catch (err) {
      setPageError(extractApiErrors(err, "Failed to load services").message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const openCreate = () => {
    setEditingService(null);
    setForm(INITIAL_FORM);
    setFormError("");
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEdit = (service) => {
    setEditingService(service);
    setForm({
      name: service.name || "",
      description: service.description || "",
      repoUrl: service.repoUrl || "",
    });
    setFormError("");
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [e.target.name]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFieldErrors({});
    setSaving(true);

    try {
      if (editingService) {
        const { data } = await api.patch(`/services/${editingService._id}`, form);
        setServices((prev) =>
          prev.map((s) => (s._id === data._id ? data : s))
        );
      } else {
        const { data } = await api.post("/services", form);
        setServices((prev) => [data, ...prev]);
      }
      setModalOpen(false);
    } catch (err) {
      const parsed = extractApiErrors(err, "Failed to save service");
      setFormError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setPageError("");

    try {
      await api.delete(`/services/${deleteTarget._id}`);
      setServices((prev) => prev.filter((s) => s._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      setPageError(extractApiErrors(err, "Failed to delete service").message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filteredServices = services.filter((s) =>
    s.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Services</h1>
          <p className="page-subtitle">Manage the services you deploy and monitor</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          + New Service
        </button>
      </div>

      <ErrorAlert message={pageError} onDismiss={() => setPageError("")} />

      <div className="filter-bar">
        <div className="filter-group">
          <label htmlFor="service-search">Search by Name</label>
          <input
            id="service-search"
            type="text"
            className="form-control"
            placeholder="Filter services..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {search && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setSearch("")}
          >
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <Loader text="Loading services..." />
      ) : filteredServices.length === 0 ? (
        <EmptyState
          title="No services found"
          description={
            search
              ? "No services match your search."
              : "Create your first service to start logging deployments."
          }
          action={
            !search && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={openCreate}
              >
                + New Service
              </button>
            )
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Repository</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredServices.map((service) => (
                <tr key={service._id}>
                  <td>
                    <strong>{service.name}</strong>
                  </td>
                  <td className="cell-muted">{service.description || "—"}</td>
                  <td>
                    {service.repoUrl ? (
                      <a
                        href={service.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {service.repoUrl}
                      </a>
                    ) : (
                      <span className="cell-muted">—</span>
                    )}
                  </td>
                  <td className="cell-muted">{formatDate(service.createdAt)}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEdit(service)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setDeleteTarget(service)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingService ? "Edit Service" : "New Service"}
        onClose={() => setModalOpen(false)}
      >
        <ErrorAlert message={formError} onDismiss={() => setFormError("")} />
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Name</label>
            <input
              id="name"
              name="name"
              type="text"
              className={`form-control ${fieldErrors.name ? "is-invalid" : ""}`}
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. auth-api"
              required
            />
            {fieldErrors.name && (
              <span className="field-error">{fieldErrors.name}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              className={`form-control ${fieldErrors.description ? "is-invalid" : ""}`}
              value={form.description}
              onChange={handleChange}
              placeholder="What does this service do?"
            />
            {fieldErrors.description && (
              <span className="field-error">{fieldErrors.description}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="repoUrl">Repository URL</label>
            <input
              id="repoUrl"
              name="repoUrl"
              type="url"
              className={`form-control ${fieldErrors.repoUrl ? "is-invalid" : ""}`}
              value={form.repoUrl}
              onChange={handleChange}
              placeholder="https://github.com/org/repo"
            />
            {fieldErrors.repoUrl && (
              <span className="field-error">{fieldErrors.repoUrl}</span>
            )}
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : editingService ? "Save Changes" : "Create"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Service"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
