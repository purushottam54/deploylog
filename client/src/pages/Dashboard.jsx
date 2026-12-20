import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { extractApiErrors } from "../utils/errorUtils";
import Loader from "../components/Loader";
import ErrorAlert from "../components/ErrorAlert";
import EmptyState from "../components/EmptyState";

const ENVIRONMENTS = ["prod", "staging", "dev"];

/**
 * Returns the badge color class based on failure rate percentage:
 * green under 10%, amber under 30%, red at 30% and above.
 */
function getFailureBadgeClass(rate) {
  if (rate < 10) return "badge-success";
  if (rate < 30) return "badge-warning";
  return "badge-danger";
}

export default function Dashboard() {
  const [summary, setSummary] = useState({
    totals: { services: 0, deployments: 0, openIncidents: 0 },
    perService: [],
  });
  const [environment, setEnvironment] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchSummary = async () => {
      setLoading(true);
      setError("");
      try {
        const params = environment ? { environment } : {};
        const { data } = await api.get("/dashboard/summary", { params });
        setSummary(data);
      } catch (err) {
        setError(extractApiErrors(err, "Failed to load dashboard summary").message);
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, [environment]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">
            Deployment failure rates and open incidents per service
          </p>
        </div>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError("")} />

      <div className="filter-bar">
        <div className="filter-group" style={{ maxWidth: "240px" }}>
          <label htmlFor="dashboard-environment">Environment</label>
          <select
            id="dashboard-environment"
            className="form-control"
            value={environment}
            onChange={(e) => setEnvironment(e.target.value)}
          >
            <option value="">All environments</option>
            {ENVIRONMENTS.map((env) => (
              <option key={env} value={env}>
                {env}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <Loader text="Loading dashboard..." />
      ) : (
        <>
          <div className="summary-grid">
            <div className="summary-card">
              <div className="summary-label">Services</div>
              <div className="summary-value">{summary.totals.services}</div>
            </div>
            <div className="summary-card">
              <div className="summary-label">Deployments</div>
              <div className="summary-value">{summary.totals.deployments}</div>
            </div>
            <div className="summary-card">
              <div className="summary-label">Open Incidents</div>
              <div className="summary-value">
                {summary.totals.openIncidents}
              </div>
            </div>
          </div>

          {summary.perService.length === 0 ? (
            <EmptyState
              title="No services yet"
              description="Create a service to start tracking deployment failure rates."
              action={
                <Link to="/services" className="btn btn-primary">
                  Go to Services
                </Link>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Deployments</th>
                    <th>Failed</th>
                    <th>Failure Rate</th>
                    <th>Open Incidents</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.perService.map((row) => (
                    <tr key={row.serviceId}>
                      <td>
                        <strong>{row.name}</strong>
                      </td>
                      <td>{row.totalDeployments}</td>
                      <td>{row.failedDeployments}</td>
                      <td>
                        <span
                          className={`badge ${getFailureBadgeClass(row.failureRate)}`}
                        >
                          {row.failureRate}%
                        </span>
                      </td>
                      <td>{row.openIncidents}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
