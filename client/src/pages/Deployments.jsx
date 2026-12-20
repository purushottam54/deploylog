import { useEffect, useState } from "react";
import api from "../api/axios";
import { extractApiErrors, formatDate } from "../utils/errorUtils";
import Loader from "../components/Loader";
import ErrorAlert from "../components/ErrorAlert";
import EmptyState from "../components/EmptyState";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import ConfirmDialog from "../components/ConfirmDialog";

const ENVIRONMENTS = ["prod", "staging", "dev"];
const STATUSES = ["success", "failed", "rolled_back", "in_progress"];

const INITIAL_FORM = {
  service: "",
  version: "",
  environment: "prod",
  status: "success",
  notes: "",
};

export default function Deployments() {
  const [deployments, setDeployments] = useState([]);
  const [services, setServices] = useState([]);
  const [filters, setFilters] = useState({
    service: "",
    environment: "",
    status: "",
  });

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDeployment, setEditingDeployment] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api
      .get("/services")
      .then(({ data }) => setServices(data))
      .catch(() => {});
  }, []);

  const fetchDeployments = async () => {
    setLoading(true);
    setPageError("");
    try {
      const params = {};
      if (filters.service) params.service = filters.service;
      if (filters.environment) params.environment = filters.environment;
      if (filters.status) params.status = filters.status;

      const { data } = await api.get("/deployments", { params });
      setDeployments(data);
    } catch (err) {
      setPageError(extractApiErrors(err, "Failed to load deployments").message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeployments();
  }, [filters.service, filters.environment, filters.status]);

  const openCreate = () => {
    setEditingDeployment(null);
    setForm({
      ...INITIAL_FORM,
      service: services[0]?._id || "",
    });
    setFormError("");
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEdit = (deployment) => {
    setEditingDeployment(deployment);
    setForm({
      service: deployment.service?._id || "",
      version: deployment.version || "",
      environment: deployment.environment || "prod",
      status: deployment.status || "success",
      notes: deployment.notes || "",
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
      if (editingDeployment) {
        const payload = {
          version: form.version,
          environment: form.environment,
          status: form.status,
          notes: form.notes,
        };
        const { data } = await api.patch(
          `/deployments/${editingDeployment._id}`,
          payload
        );
        setDeployments((prev) =>
          prev.map((d) => (d._id === data._id ? data : d))
        );
      } else {
        const { data } = await api.post("/deployments", form);
        setDeployments((prev) => [data, ...prev]);
      }
      setModalOpen(false);
    } catch (err) {
      const parsed = extractApiErrors(err, "Failed to save deployment");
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
      await api.delete(`/deployments/${deleteTarget._id}`);
      setDeployments((prev) => prev.filter((d) => d._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      setPageError(extractApiErrors(err, "Failed to delete deployment").message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters =
    filters.service || filters.environment || filters.status;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Deployments</h1>
          <p className="page-subtitle">Track releases across environments</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          + Log Deployment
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
              setFilters((prev) => ({ ...prev, service: e.target.value }))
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
          <label htmlFor="filter-environment">Environment</label>
          <select
            id="filter-environment"
            className="form-control"
            value={filters.environment}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, environment: e.target.value }))
            }
          >
            <option value="">All environments</option>
            {ENVIRONMENTS.map((env) => (
              <option key={env} value={env}>
                {env}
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
                {st.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              setFilters({ service: "", environment: "", status: "" })
            }
          >
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <Loader text="Loading deployments..." />
      ) : deployments.length === 0 ? (
        <EmptyState
          title="No deployments found"
          description={
            hasActiveFilters
              ? "Try clearing your filters."
              : "Log your first deployment to start tracking."
          }
          action={
            !hasActiveFilters && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={openCreate}
              >
                + Log Deployment
              </button>
            )
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Version</th>
                <th>Environment</th>
                <th>Status</th>
                <th>Deployed At</th>
                <th>Notes</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {deployments.map((dep) => (
                <tr key={dep._id}>
                  <td>
                    <strong>{dep.service?.name || "—"}</strong>
                  </td>
                  <td>{dep.version}</td>
                  <td>
                    <StatusBadge value={dep.environment} />
                  </td>
                  <td>
                    <StatusBadge value={dep.status} />
                  </td>
                  <td className="cell-muted">{formatDate(dep.deployedAt)}</td>
                  <td className="cell-muted">{dep.notes || "—"}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEdit(dep)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setDeleteTarget(dep)}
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
        title={editingDeployment ? "Edit Deployment" : "Log Deployment"}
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
              disabled={Boolean(editingDeployment)}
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
            <label htmlFor="version">Version</label>
            <input
              id="version"
              name="version"
              type="text"
              className={`form-control ${fieldErrors.version ? "is-invalid" : ""}`}
              value={form.version}
              onChange={handleChange}
              placeholder="e.g. v1.2.0"
              required
            />
            {fieldErrors.version && (
              <span className="field-error">{fieldErrors.version}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="environment">Environment</label>
            <select
              id="environment"
              name="environment"
              className={`form-control ${fieldErrors.environment ? "is-invalid" : ""}`}
              value={form.environment}
              onChange={handleChange}
            >
              {ENVIRONMENTS.map((env) => (
                <option key={env} value={env}>
                  {env}
                </option>
              ))}
            </select>
            {fieldErrors.environment && (
              <span className="field-error">{fieldErrors.environment}</span>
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
                  {st.replaceAll("_", " ")}
                </option>
              ))}
            </select>
            {fieldErrors.status && (
              <span className="field-error">{fieldErrors.status}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="notes">Notes</label>
            <textarea
              id="notes"
              name="notes"
              className={`form-control ${fieldErrors.notes ? "is-invalid" : ""}`}
              value={form.notes}
              onChange={handleChange}
              placeholder="Optional release notes"
            />
            {fieldErrors.notes && (
              <span className="field-error">{fieldErrors.notes}</span>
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
                : editingDeployment
                  ? "Save Changes"
                  : "Log Deployment"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Deployment"
        message={`Delete deployment ${deleteTarget?.version} for "${deleteTarget?.service?.name}"?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
