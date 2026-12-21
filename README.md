# DeployLog

**DeployLog** is a full-stack MERN application built for tracking software service deployments, release environments, and linked production incidents. It gives engineering teams a single place to log deployments, trace incidents back to the exact release that caused them, and monitor per-service deployment failure rates on a live dashboard.

---

## Features & Functionality

- **JWT Authentication:** User registration, login, password hashing (`bcryptjs`), and automatic session restoration (`GET /api/auth/me`).
- **User-Scoped Data Isolation:** Every service, deployment, incident, and dashboard query is strictly scoped to the authenticated user.
- **Services Management:** Create, edit, search, and delete services with unique `{ owner, name }` constraints and delete protection (`409 Conflict` if deployments or incidents still exist).
- **Deployments Tracking:** Log deployments with version, environment (`prod`, `staging`, `dev`), status (`success`, `failed`, `rolled_back`, `in_progress`), and release notes; filter by service, environment, and status.
- **Linked Incident Management:** Report incidents linked to a service and optionally to a specific deployment (verified to belong to the same service); track severity (`low`, `medium`, `high`, `critical`) and status (`open`, `investigating`, `resolved`), with `resolvedAt` managed automatically.
- **Health & Failure-Rate Dashboard:** MongoDB `$lookup` aggregation computing total services, total deployments, open incidents, and per-service failure rate (`failed / (deployments excluding in_progress) * 100`) with an environment filter and color-coded risk badges.
- **Validation & Error Handling:** Request-body validation via Zod returning field-level errors under form inputs, ObjectId validation, and centralized Express error handling.

---

## Technologies Used

- **Frontend:** React 19, Vite, React Router (`react-router-dom`), Axios, plain responsive CSS
- **Backend:** Node.js, Express.js (ES Modules), Mongoose, Zod, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `morgan`
- **Database:** MongoDB Atlas
- **Testing:** Jest, Supertest, `mongodb-memory-server`

---

## Application Architecture

### Folder Structure

```text
deploylog/
├── server/
│   ├── config/db.js                # MongoDB Atlas connection
│   ├── controllers/                # Route handlers (auth, service, deployment, incident, dashboard)
│   ├── middleware/                 # JWT auth, Zod validation, centralized error handler
│   ├── models/                     # Mongoose schemas (User, Service, Deployment, Incident)
│   ├── routes/                     # Express routers
│   ├── tests/                      # Jest + Supertest API tests
│   ├── validators/                 # Zod request schemas
│   ├── app.js                      # Express app setup
│   └── server.js                   # Entry point
└── client/
    └── src/
        ├── api/axios.js            # Axios instance with JWT & 401 interceptors
        ├── components/             # Navbar, ProtectedRoute, StatusBadge, Modal, ConfirmDialog, etc.
        ├── context/AuthContext.jsx # Auth state & session restore
        ├── pages/                  # Login, Register, Dashboard, Services, Deployments, Incidents
        ├── styles/global.css       # Responsive plain CSS
        └── utils/errorUtils.js     # API error parser & date formatter
```

### Data Model Relations

- **User** → owns **Services**, logs **Deployments**, and reports **Incidents**.
- **Service** → central entity referenced by **Deployments** and **Incidents** (unique `{ owner, name }` index).
- **Deployment** → belongs to a **Service**.
- **Incident** → belongs to a **Service** and optionally references a **Deployment** from that same service.

### API Endpoints

| Resource | Endpoints | Auth |
| :--- | :--- | :--- |
| Health | `GET /api/health` | Public |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Public / JWT |
| Services | `GET /api/services`, `POST /api/services`, `GET /api/services/:id`, `PATCH /api/services/:id`, `DELETE /api/services/:id` | JWT |
| Deployments | `GET /api/deployments` (`?service=&environment=&status=`), `POST /api/deployments`, `PATCH /api/deployments/:id`, `DELETE /api/deployments/:id` | JWT |
| Incidents | `GET /api/incidents` (`?service=&deployment=&severity=&status=`), `POST /api/incidents`, `PATCH /api/incidents/:id`, `DELETE /api/incidents/:id` | JWT |
| Dashboard | `GET /api/dashboard/summary` (`?environment=prod\|staging\|dev`) | JWT |

---

## Setup & Installation

### Prerequisites

- Node.js (v18+ recommended)
- A MongoDB Atlas cluster (or local MongoDB URI)

### 1. Clone & Install Dependencies

```bash
git clone <your-public-repo-url>
cd deploylog

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Configure Environment Variables

**Backend (`server/.env`):** Copy `server/.env.example` to `server/.env` and fill in your values:

```env
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/deploylog?retryWrites=true&w=majority
JWT_SECRET=your_random_64_byte_hex_secret
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

**Frontend (`client/.env`):** Copy `client/.env.example` to `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

---

## Running & Testing the Application

### Start Backend (`server/`)

```bash
cd server
npm run dev
```

The API runs at `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

### Start Frontend (`client/`)

```bash
cd client
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`) in your browser.

### Run Backend Tests (`server/`)

```bash
cd server
npm test
```

---

## Screenshots / Demonstration

> Add screenshots of your running application in `docs/screenshots/` and link them below before pushing to GitHub:
> - Dashboard (per-service failure rates & environment filter)
> - Services list & modal
> - Deployments list & filters
> - Incidents list with linked deployment selector

---

## AI Development Experience (Code0 VS Code Extension)

I used the **Code0 VS Code Extension** (`frigga.code0`) during development to accelerate scaffolding, validation, and debugging while independently reviewing and testing every change:

1. **Mongoose Schema Design & Ownership Rules**
   - **How Code0 helped:** Assisted in structuring the `User`, `Service`, `Deployment`, and `Incident` schemas, including the compound unique index `{ owner, name }` on `Service` and the `pre("save")` hook on `Incident` to manage `resolvedAt`.
   - **Independently verified:** Tested duplicate service names per user (`409`), verified `resolvedAt` is populated when marking an incident `resolved` and cleared when reopened, and confirmed `password` is excluded from all API responses.
   - **Outcome:** Clean, relational Mongoose models with automatic timestamp and resolution tracking.

2. **Zod Validation & Centralized Error Middleware**
   - **How Code0 helped:** Generated the Zod request-body schemas in `server/validators/` and normalized Mongoose `CastError`, duplicate key (`11000`), and Zod errors in `errorMiddleware.js`.
   - **Independently verified:** Sent malformed ObjectIds, empty required fields, and invalid enum values via API requests to confirm `400` responses include field-level `errors` arrays and stack traces are hidden outside `development`.
   - **Outcome:** Consistent, predictable API error responses consumed directly by the React forms.

3. **Dashboard MongoDB Aggregation Pipeline**
   - **How Code0 helped:** Helped draft the `Service.aggregate()` pipeline using `$lookup` stages for `deployments` and `incidents` plus `$cond`/`$round` for `failureRate`.
   - **Independently verified:** Checked edge cases including services with `0` deployments (`failureRate: 0`), `in_progress` deployments excluded from the denominator, and `?environment=` filtering.
   - **Outcome:** Accurate per-service failure rates computed in a single database query.

4. **React CRUD Pages & Dependent Deployment Dropdown**
   - **How Code0 helped:** Helped structure the reusable modal, confirmation dialog, Axios JWT/401 interceptors, and the Incident form where the Deployment dropdown dynamically filters by the selected Service.
   - **Independently verified:** Ran `vite build`, tested login/register/session restore, verified `409` delete errors display clearly when deleting a service with deployments, and confirmed changing the service in the Incident modal resets the deployment selection.
   - **Outcome:** Responsive, beginner-friendly React UI with zero external UI library overhead.

---

## Known Limitations

- **No Pagination:** List endpoints return all matching records for the logged-in user; pagination should be added for large datasets.
- **Single-Owner Workspace:** All resources are scoped to `req.user`, so team sharing / multi-user organization roles are not implemented yet.
- **No Automated Frontend Tests:** Backend API routes have Jest/Supertest coverage, while the React UI was verified via `vite build` and manual browser testing.
