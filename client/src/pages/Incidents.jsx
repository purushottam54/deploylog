import { useEffect, useState } from "react";
import api from "../api/axios";
import { extractApiErrors, formatDate } from "../utils/errorUtils";
import Loader from "../components/Loader";
import ErrorAlert from "../components/ErrorAlert";
import EmptyState from "../components/EmptyState";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import ConfirmDialog from "../components/ConfirmDialog";

const SEVERITIES = ["low", "medium", "high", "critical"];
const STATUSES = ["open", "investigating", "resolved"];

const INITIAL_FORM = {
  service: "",
  deployment: "",
  title: "",
  description: "",
  severity: "medium",
  status: "open",
};

export default function Incidents() {
  const [incidents, setIncidents] = useState([]);
  const [services, setServices] = useState([]);
  const [deployments, setDeployments] = useState([]);
  const [filters, setFilters] = useState({
    service: "",
    deployment: "",
    severity: "",
    status: "",
  });

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    Promise.all([api.get("/services"), api.get("/deployments")])
      .then(([servicesRes, deploymentsRes]) => {
        setServices(servicesRes.data);
        setDeployments(deploymentsRes.data);
      })
      .catch(() => {});
  }, []);

  const fetchIncidents = async () => {
    setLoading(true);
    setPageError("");
    try {
      const params = {};
      if (filters.service) params.service = filters.service;
      if (filters.deployment) params.deployment = filters.deployment;
      if (filters.severity) params.severity = filters.severity;
      if (filters.status) params.status = filters.status;

      const { data } = await api.get("/incidents", { params });
      setIncidents(data);
    } catch (err) {
      setPageError(extractApiErrors(err, "Failed to load incidents").message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, [filters.service, filters.deployment, filters.severity, filters.status]);

  const openCreate = () => {
    setEditingIncident(null);
    setForm({
      ...INITIAL_FORM,
      service: services[0]?._id || "",
    });
    setFormError("");
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEdit = (incident) => {
    setEditingIncident(incident);
    setForm({
      service: incident.service?._id || "",
      deployment: incident.deployment?._id || "",
      title: incident.title || "",
      description: incident.description || "",
      severity: incident.severity || "medium",
      status: incident.status || "open",
    });
    setFormError("");
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      // Reset deployment selection when service changes
      if (name === "service") {
        next.deployment = "";
      }
      return next;
    });
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFieldErrors({});
    setSaving(true);

    try {
      if (editingIncident) {
        const payload = {
          deployment: form.deployment || null,
          title: form.title,
          description: form.description,
          severity: form.severity,
          status: form.status,
        };
        const { data } = await api.patch(
          `/incidents/${editingIncident._id}`,
          payload
        );
        setIncidents((prev) =>
          prev.map((inc) => (inc._id === data._id ? data : inc))
        );
      } else {
        const payload = {
          service: form.service,
          deployment: form.deployment || null,
          title: form.title,
          description: form.description,
          severity: form.severity,
          status: form.status,
        };
        const { data } = await api.post("/incidents", payload);
        setIncidents((prev) => [data, ...prev]);
      }
      setModalOpen(false);
    } catch (err) {
      const parsed = extractApiErrors(err, "Failed to save incident");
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
      await api.delete(`/incidents/${deleteTarget._id}`);
      setIncidents((prev) => prev.filter((i) => i._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      setPageError(extractApiErrors(err, "Failed to delete incident").message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  // Only show deployments belonging to the currently selected service in the form
  const formDeployments = deployments.filter(
    (d) => d.service?._id === form.service
  );

  // Filter bar deployment options (narrowed by selected service filter if any)
  const filterDeployments = filters.service
    ? deployments.filter((d) => d.service?._id === filters.service)
    : deployments;

  const hasActiveFilters =
    filters.service || filters.deployment || filters.severity || filters.status;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Incidents</h1>
          <p className="page-subtitle">
            Track and resolve issues linked to services and deployments
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          + Report Incident
        </button>
      </div>

      <ErrorAlert message={pageError} onDismiss={() => setPageError("")} />

      <div className="filter-bar">
        <div className="filter-group">
          <label htmlFor="filter-service">Service</label>
          <select
            id="filter-service"
            className="form-control"
            value={filters.service}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                service: e.target.value,
                deployment: "",
              }))
            }
          >
            <option value="">All services</option>
            {services.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-deployment">Deployment</label>
          <select
            id="filter-deployment"
            className="form-control"
            value={filters.deployment}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, deployment: e.target.value }))
            }
          >
            <option value="">All deployments</option>
            {filterDeployments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.service?.name} — {d.version} ({d.environment})
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-severity">Severity</label>
          <select
            id="filter-severity"
            className="form-control"
            value={filters.severity}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, severity: e.target.value }))
            }
          >
            <option value="">All severities</option>
            {SEVERITIES.map((sev) => (
              <option key={sev} value={sev}>
                {sev}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-status">Status</label>
          <select
            id="filter-status"
            className="form-control"
            value={filters.status}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, status: e.target.value }))
            }
          >
            <option value="">All statuses</option>
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              setFilters({
                service: "",
                deployment: "",
                severity: "",
                status: "",
              })
            }
          >
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <Loader text="Loading incidents..." />
      ) : incidents.length === 0 ? (
        <EmptyState
          title="No incidents found"
          description={
            hasActiveFilters
              ? "Try adjusting your filters."
              : "No incidents have been reported yet."
          }
          action={
            !hasActiveFilters && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={openCreate}
              >
                + Report Incident
              </button>
            )
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Service</th>
                <th>Deployment</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Resolved At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((inc) => (
                <tr key={inc._id}>
                  <td>
                    <strong>{inc.title}</strong>
                    {inc.description && (
                      <div className="cell-muted">{inc.description}</div>
                    )}
                  </td>
                  <td>{inc.service?.name || "—"}</td>
                  <td className="cell-muted">
                    {inc.deployment
                      ? `${inc.deployment.version} (${inc.deployment.environment})`
                      : "—"}
                  </td>
                  <td>
                    <StatusBadge value={inc.severity} />
                  </td>
                  <td>
                    <StatusBadge value={inc.status} />
                  </td>
                  <td className="cell-muted">{formatDate(inc.resolvedAt)}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEdit(inc)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setDeleteTarget(inc)}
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
        title={editingIncident ? "Edit Incident" : "Report Incident"}
        onClose={() => setModalOpen(false)}
      >
        <ErrorAlert message={formError} onDismiss={() => setFormError("")} />
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="service">Service</label>
            <select
              id="service"
              name="service"
              className={`form-control ${fieldErrors.service ? "is-invalid" : ""}`}
              value={form.service}
              onChange={handleChange}
              disabled={Boolean(editingIncident)}
              required
            >
              <option value="">Select a service</option>
              {services.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
            {fieldErrors.service && (
              <span className="field-error">{fieldErrors.service}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="deployment">Deployment (optional)</label>
            <select
              id="deployment"
              name="deployment"
              className={`form-control ${fieldErrors.deployment ? "is-invalid" : ""}`}
              value={form.deployment}
              onChange={handleChange}
              disabled={!form.service}
            >
              <option value="">None</option>
              {formDeployments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.version} ({d.environment} — {d.status.replaceAll("_", " ")})
                </option>
              ))}
            </select>
            {fieldErrors.deployment && (
              <span className="field-error">{fieldErrors.deployment}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="title">Title</label>
            <input
              id="title"
              name="title"
              type="text"
              className={`form-control ${fieldErrors.title ? "is-invalid" : ""}`}
              value={form.title}
              onChange={handleChange}
              placeholder="Short summary of the incident"
              required
            />
            {fieldErrors.title && (
              <span className="field-error">{fieldErrors.title}</span>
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
              placeholder="Details, impact, or root cause"
            />
            {fieldErrors.description && (
              <span className="field-error">{fieldErrors.description}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="severity">Severity</label>
            <select
              id="severity"
              name="severity"
              className={`form-control ${fieldErrors.severity ? "is-invalid" : ""}`}
              value={form.severity}
              onChange={handleChange}
            >
              {SEVERITIES.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>
            {fieldErrors.severity && (
              <span className="field-error">{fieldErrors.severity}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="status">Status</label>
            <select
              id="status"
              name="status"
              className={`form-control ${fieldErrors.status ? "is-invalid" : ""}`}
              value={form.status}
              onChange={handleChange}
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            {fieldErrors.status && (
              <span className="field-error">{fieldErrors.status}</span>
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
              {saving
                ? "Saving..."
                : editingIncident
                  ? "Save Changes"
                  : "Report Incident"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Incident"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
