import { Link } from "react-router-dom";

export default function Dashboard() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">
            Service health and deployment failure rates
          </p>
        </div>
      </div>

      <div className="card">
        <h2>Coming soon</h2>
        <p className="page-subtitle" style={{ marginTop: "0.5rem" }}>
          Deployment metrics and per-service failure rates will appear here. In
          the meantime, manage your{" "}
          <Link to="/services">Services</Link>,{" "}
          <Link to="/deployments">Deployments</Link>, and{" "}
          <Link to="/incidents">Incidents</Link>.
        </p>
      </div>
    </div>
  );
}
