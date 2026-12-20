Here is a minimal, beginner-friendly blueprint for **DeployLog** tailored for a 48-hour assessment.

---

### 1. Folder Structure

Keep the backend (`server`) and frontend (`client`) cleanly separated in one root folder:

```text
deploylog/
├── server/
│   ├── config/
│   │   └── db.js               # MongoDB Atlas connection
│   ├── controllers/            # Request/response logic per resource
│   │   ├── authController.js
│   │   ├── serviceController.js
│   │   ├── deploymentController.js
│   │   ├── incidentController.js
│   │   └── dashboardController.js
│   ├── middleware/
│   │   ├── authMiddleware.js   # Verifies JWT & attaches req.user
│   │   └── errorMiddleware.js  # Centralized error handler
│   ├── models/                 # Mongoose schemas
│   │   ├── User.js
│   │   ├── Service.js
│   │   ├── Deployment.js
│   │   └── Incident.js
│   ├── routes/                 # Express route definitions
│   │   ├── authRoutes.js
│   │   ├── serviceRoutes.js
│   │   ├── deploymentRoutes.js
│   │   ├── incidentRoutes.js
│   │   └── dashboardRoutes.js
│   ├── .env                    # MONGO_URI, JWT_SECRET, PORT
│   └── server.js               # App entry point
│
└── client/
    ├── src/
    │   ├── api/
    │   │   └── axios.js        # Axios instance with JWT header interceptor
    │   ├── context/
    │   │   └── AuthContext.jsx # Stores user, token, login/logout helpers
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── ProtectedRoute.jsx
    │   │   └── StatusBadge.jsx # Reusable color pills for statuses/severities
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── Dashboard.jsx   # Failure rates & summary cards
    │   │   ├── Services.jsx
    │   │   ├── Deployments.jsx # Filterable list + log deployment form
    │   │   └── Incidents.jsx   # Filterable list + report/resolve form
    │   ├── App.jsx
    │   └── main.jsx
    └── .env                    # VITE_API_URL
```

---

### 2. Mongoose Schemas & Relations

All models use `timestamps: true` (automatically adds `createdAt` and `updatedAt`).

#### **User**
- `name`: String, required
- `email`: String, required, unique, lowercase
- `password`: String, required (hashed with `bcryptjs` before saving)

#### **Service**
- `name`: String, required, unique (e.g., `"auth-api"`, `"billing-worker"`)
- `description`: String
- `repoUrl`: String (optional)
- `owner`: ObjectId → **ref `User`**, required

#### **Deployment**
- `service`: ObjectId → **ref `Service`**, required
- `version`: String, required (e.g., `"v1.4.2"`)
- `environment`: String, enum `["prod", "staging", "dev"]`, default `"prod"`
- `status`: String, enum `["success", "failed", "in_progress"]`, required
- `deployedBy`: ObjectId → **ref `User`**, required
- `deployedAt`: Date, default `Date.now`
- `notes`: String (optional)

#### **Incident**
- `service`: ObjectId → **ref `Service`**, required
- `deployment`: ObjectId → **ref `Deployment`**, optional (links an incident to the specific deployment that caused it)
- `title`: String, required
- `description`: String
- `severity`: String, enum `["low", "medium", "high", "critical"]`, default `"medium"`
- `status`: String, enum `["open", "investigating", "resolved"]`, default `"open"`
- `reportedBy`: ObjectId → **ref `User`**, required
- `resolvedAt`: Date (set automatically when status changes to `"resolved"`)

**How the relations work (easy to explain in an interview):**
- A **User** creates **Services**, logs **Deployments**, and reports **Incidents**.
- A **Service** is the central entity—both **Deployments** and **Incidents** point to a `Service` via `ObjectId`.
- An **Incident** can optionally point to a specific **Deployment** so you can trace *"which release broke what."*

---

### 3. REST API Endpoint List

All endpoints except `/api/auth/register` and `/api/auth/login` require `Authorization: Bearer <token>`.

#### **Auth (`/api/auth`)**
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Create account, return JWT + user info |
| `POST` | `/api/auth/login` | Verify credentials, return JWT + user info |
| `GET` | `/api/auth/me` | Return currently logged-in user |

#### **Services (`/api/services`)**
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/services` | List all services (populated with `owner` name) |
| `POST` | `/api/services` | Create a new service |
| `GET` | `/api/services/:id` | Get single service details |
| `PATCH` | `/api/services/:id` | Update service name/description |
| `DELETE` | `/api/services/:id` | Delete a service |

#### **Deployments (`/api/deployments`)**
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/deployments` | List deployments; supports query filters: `?service=&environment=&status=&from=&to=` |
| `POST` | `/api/deployments` | Log a new deployment |
| `PATCH` | `/api/deployments/:id` | Update deployment status or notes |
| `DELETE` | `/api/deployments/:id` | Delete a deployment record |

#### **Incidents (`/api/incidents`)**
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/incidents` | List incidents; supports query filters: `?service=&deployment=&severity=&status=` |
| `POST` | `/api/incidents` | Report a new incident (optionally linked to a `deployment`) |
| `PATCH` | `/api/incidents/:id` | Update status/severity (sets `resolvedAt` when `"resolved"`) |
| `DELETE` | `/api/incidents/:id` | Delete an incident |

#### **Dashboard (`/api/dashboard`)**
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/dashboard/summary` | Returns global counts (total services, total deployments, open incidents) + **per-service stats** (`totalDeployments`, `failedDeployments`, `failureRate` %, `openIncidents`). Supports `?environment=` filter. |

> **Tip for explaining `failureRate`:** Use a MongoDB Aggregation pipeline (`$group` by `service`) to count total vs. failed deployments per service, then compute `(failed / total) * 100` (returning `0` if `total === 0`).

---

### 4. Phase-Wise Task Plan (48-Hour Window)

#### **Phase 1: Project Setup & Auth (Hours 0–6)**
- Initialize `server/` (Express, Mongoose, dotenv, cors, bcryptjs, jsonwebtoken) and `client/` (Vite + React + React Router + Axios).
- Connect MongoDB Atlas and verify connection on startup.
- Implement `User` model, `register`, `login`, `me`, and `authMiddleware`.
- Test auth routes with Postman/Thunder Client.

#### **Phase 2: Core Backend CRUD & Filtering (Hours 6–14)**
- Create `Service`, `Deployment`, and `Incident` models with `ObjectId` references.
- Build controllers & routes for all three resources, using `.populate()` so responses include readable names (e.g., service name, user name) instead of raw IDs.
- Add dynamic query-parameter filtering on `GET /api/deployments` and `GET /api/incidents`.

#### **Phase 3: Dashboard Aggregation Endpoint (Hours 14–18)**
- Build `GET /api/dashboard/summary` using MongoDB aggregation to calculate failure rate per service and open incident counts.
- Verify edge cases (e.g., services with 0 deployments should still appear with `0%` failure rate).

#### **Phase 4: Frontend UI & Integration (Hours 18–34)**
- Set up `AuthContext`, `ProtectedRoute`, `Navbar`, and Login/Register pages.
- Build **Dashboard** page: summary cards + a clean table (or simple bar chart) showing each service's deployments, failures, failure rate %, and open incidents.
- Build **Services**, **Deployments**, and **Incidents** pages with:
  - Create/update forms (e.g., linking an Incident to a Service and optionally a Deployment via dropdowns).
  - Filter bars synced to the backend query params.

#### **Phase 5: Polish, Seed Data & Submission (Hours 34–48)**
- Add loading states, empty states, and clean error alerts.
- Create a small seed script (or sample data) so the dashboard immediately looks realistic to reviewers.
- Write a clear `README.md` (setup steps, architecture overview, API table, and sample `.env.example`).
- Deploy backend (Render/Railway) + frontend (Vercel) or verify local run instructions end-to-end.