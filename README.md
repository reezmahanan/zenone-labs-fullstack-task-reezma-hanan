# TaskFlow — Full-Stack Task Management Application

TaskFlow is a secure, modern full-stack Task Management web application developed for the **ZenOne Labs Full-Stack Developer Internship Assessment**.

It pairs a layered **Spring Boot 4.2.1 / Spring Security 7 / PostgreSQL 17** REST API with a responsive **React 19 / Vite / Tailwind CSS v4** single-page application.

---

## Live Deployment & Demo Access

| Service | URL |
| --- | --- |
| **Frontend** | https://zenone-labs-fullstack-task-reezma-h.vercel.app |
| **Backend API** | https://taskflow-backend.orangedune-4255961d.centralindia.azurecontainerapps.io/api |

### Demo Credentials
- **Email:** `abi2002@gmail.com`
- **Password:** `abi@2002`

---

## Features

### Authentication & Security
- User registration with email normalization (trim + lowercase) and duplicate prevention (`409 Conflict`).
- BCrypt password hashing (`@Size(min = 8, max = 72)`) and timing-safe dummy hash check on unknown emails.
- Stateless JWT authentication (`JJWT 0.12.6`, HMAC-SHA with startup secret validation).
- Role-based authorization (`Role.USER`, `Role.ADMIN`) and `/api/admin/**` protection.
- Authenticated user profile endpoint (`GET /api/auth/me`) and stateless logout (`POST /api/auth/logout`).
- Structured JSON error responses for `400`, `401`, `403`, `404`, `409`, and `500` without leaking stack traces or credentials.
- Strict security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`) and environment-configured CORS.

### Task Management
- Full CRUD operations (`POST`, `GET`, `PUT`, `PATCH /status`, `DELETE`).
- Strict per-user ownership enforcement (user resolved from Spring Security principal; cross-user IDs return `404 Not Found` to prevent IDOR probing).
- Dynamic filtering by `status` (`TODO`, `IN_PROGRESS`, `COMPLETED`) and `priority` (`LOW`, `MEDIUM`, `HIGH`).
- Case-insensitive `title` search with SQL wildcard escaping (`%`, `_`, `\`).
- Allowlisted sorting (`createdAt`, `updatedAt`, `dueDate`, `title`, `priority`, `status`) and bounded pagination.
- Real-time dashboard summary endpoint (`GET /api/tasks/summary`) with metrics, overdue count, upcoming deadlines, and recent tasks.

### Frontend UX
- Clean SaaS workspace with desktop sidebar and responsive mobile drawer.
- 7 pages: **Login**, **Register**, **Dashboard**, **All Tasks**, **Create Task**, **Edit Task**, **Profile / Account**.
- Debounced search, inline status updates, confirmation dialog for deletion, pagination, toast notifications, loading/empty/error states with retry, and accessible form controls.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Java 17, Spring Boot 4.2.1, Spring Security 7, Spring Data JPA (Hibernate 7), Bean Validation, JJWT 0.12.6, Maven |
| **Database** | PostgreSQL 17 (H2 in-memory for automated tests) |
| **Frontend** | React 19, JavaScript, Vite 7, React Router 7, Axios, Tailwind CSS v4, Lucide React |
| **Testing** | JUnit 5, Mockito, Spring MockMvc, Vitest, React Testing Library |
| **Deployment & DevOps** | Docker, Docker Compose, Azure Container Apps (Backend), Vercel (Frontend), Neon (PostgreSQL 17) |

---

## Architecture Overview

```text
zenone-labs-taskflow/
├── backend/
│   ├── Dockerfile          # Multi-stage Java 17 build + non-root runtime
│   └── src/main/java/com/zenone/taskflow/
│       ├── config/         # SecurityConfig (CORS, headers, stateless chain)
│       ├── controller/     # AuthController, TaskController
│       ├── dto/            # Java records for requests/responses/pagination
│       ├── entity/         # User, Role, Task, TaskStatus, TaskPriority
│       ├── exception/      # GlobalExceptionHandler & custom exceptions
│       ├── repository/     # UserRepository, TaskRepository
│       ├── security/       # JwtService, JwtAuthenticationFilter, UserDetailsService
│       └── service/        # AuthService, TaskService
├── frontend/
│   ├── Dockerfile          # Multi-stage Node 20 build + Nginx runtime
│   ├── nginx.conf          # SPA fallback, gzip & security headers
│   ├── vercel.json         # Vercel SPA route rewrites
│   ├── public/_redirects   # Netlify SPA route rewrites
│   └── src/
│       ├── components/     # Reusable UI components & ProtectedRoute
│       ├── context/        # AuthContext, ToastContext
│       ├── hooks/          # useAuth, useToast, useDebounce
│       ├── layouts/        # AppLayout (sidebar/mobile nav), AuthLayout
│       ├── pages/          # Login, Register, Dashboard, Tasks, Create, Edit, Profile
│       ├── services/       # Axios client, authService, taskService
│       ├── test/           # Vitest + RTL test suites
│       └── utils/          # Constants, formatters, tokenStorage
├── docs/
│   └── api-requests.http   # Ready-to-use HTTP API collection
├── screenshots/            # Application screenshots used in this README
├── docker-compose.yml      # Local PostgreSQL 17 + Backend + Frontend stack
├── .env.example
├── .gitignore
└── README.md
```

---

## Database Design

### `users`
| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `BIGSERIAL` | PK |
| `name` | `VARCHAR(100)` | `NOT NULL` |
| `email` | `VARCHAR(255)` | `NOT NULL`, `UNIQUE (uk_users_email)` |
| `password` | `VARCHAR(100)` | `NOT NULL` (BCrypt hash) |
| `role` | `VARCHAR(30)` | `NOT NULL` (`USER` / `ADMIN`) |
| `created_at` | `TIMESTAMP` | `NOT NULL`, non-updatable |

### `tasks`
| Column | Type | Constraints / Indexes |
| --- | --- | --- |
| `id` | `BIGSERIAL` | PK |
| `title` | `VARCHAR(150)` | `NOT NULL` |
| `description` | `VARCHAR(2000)` | nullable |
| `status` | `VARCHAR(20)` | `NOT NULL` (`TODO`, `IN_PROGRESS`, `COMPLETED`) |
| `priority` | `VARCHAR(20)` | `NOT NULL` (`LOW`, `MEDIUM`, `HIGH`) |
| `due_date` | `DATE` | nullable |
| `created_at` | `TIMESTAMP` | `NOT NULL`, non-updatable |
| `updated_at` | `TIMESTAMP` | `NOT NULL` |
| `user_id` | `BIGINT` | `NOT NULL`, FK → `users(id)` (`fk_tasks_user`) |

Indexes: `idx_tasks_user_id`, `idx_tasks_user_status`, `idx_tasks_user_priority`, `idx_tasks_user_due_date`.

---

## API Documentation

**Base URLs:**
- **Local:** `http://localhost:8080/api`
- **Production:** `https://taskflow-backend.orangedune-4255961d.centralindia.azurecontainerapps.io/api`

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Register user (`201 Created`) |
| `POST` | `/auth/login` | Public | Authenticate & issue JWT (`200 OK`) |
| `GET` | `/auth/me` | Bearer JWT | Get current authenticated user (`200 OK`) |
| `POST` | `/auth/logout` | Bearer JWT | Stateless logout acknowledgement (`200 OK`) |
| `POST` | `/tasks` | Bearer JWT | Create task (`201 Created`) |
| `GET` | `/tasks` | Bearer JWT | List tasks (`status`, `priority`, `search`, `page`, `size`, `sortBy`, `sortDir`) |
| `GET` | `/tasks/summary` | Bearer JWT | Dashboard counts, upcoming deadlines & recent tasks |
| `GET` | `/tasks/{id}` | Bearer JWT | Get owned task by ID (`200` / `404`) |
| `PUT` | `/tasks/{id}` | Bearer JWT | Update owned task (`200` / `404`) |
| `PATCH` | `/tasks/{id}/status` | Bearer JWT | Update task status only (`200` / `404`) |
| `DELETE` | `/tasks/{id}` | Bearer JWT | Delete owned task (`204` / `404`) |

See [docs/api-requests.http](docs/api-requests.http) for sample payloads and queries.

---

## Local Setup

### Prerequisites
- Java 17+
- PostgreSQL 17 (with database `taskflow_db`)
- Node.js 20+ & npm

### 1. Environment Variables
Copy `.env.example` to `.env` (never commit `.env`) and configure:

```env
DB_URL=jdbc:postgresql://localhost:5432/taskflow_db
DB_USERNAME=postgres
DB_PASSWORD=your-local-password
JWT_SECRET=<base64-encoded-32-byte-secret>
JWT_EXPIRATION_MS=86400000
CORS_ALLOWED_ORIGINS=http://localhost:5173
TASKS_MAX_PAGE_SIZE=100
TASKS_SUMMARY_LIMIT=5
```

Generate a strong Base64 JWT secret:
```bash
cd backend
./mvnw compile
java -cp target/classes com.zenone.taskflow.JwtKeyGenerator
```

Copy `frontend/.env.example` to `frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:8080/api
```

### 2. Run Backend
```bash
cd backend
# Export DB_URL, DB_USERNAME, DB_PASSWORD, JWT_SECRET in your shell first
./mvnw spring-boot:run
```
Backend runs at `http://localhost:8080`.

### 3. Run Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

### 4. Run Full Stack with Docker Compose
Make sure `.env` is configured at the project root (copied from `.env.example`), then run:

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8080/api`
- PostgreSQL 17: `localhost:5432`

To stop containers:
```bash
docker compose down
```

---

## Testing & Builds

### Backend (33 tests)
```bash
cd backend
./mvnw test
./mvnw package -DskipTests
```

### Frontend (12 tests)
```bash
cd frontend
npm test
npm run build
```

---

## Security Trade-Offs & Notes
- **Stateless JWT Logout:** `POST /api/auth/logout` clears the request security context; clients immediately discard the stored Bearer token. For server-side revocation before token expiration, pair short-lived access tokens with a Redis token blocklist or rotating refresh tokens.
- **Browser Token Storage:** The SPA stores JWTs in `localStorage` via `src/utils/tokenStorage.js`. In high-security production deployments, prefer `HttpOnly; Secure; SameSite=Lax/Strict` cookies with CSRF protection.
- **No Secrets in Git:** All database credentials, JWT secrets, and environment-specific origins are supplied via environment variables and excluded from version control via `.gitignore`.

---

## Screenshots

### Login Page
![Login Page](screenshots/login.png)

### Registration Page
![Registration Page](screenshots/registeration.png)

### Dashboard
![Dashboard](screenshots/dashboard.png)

### All Tasks
![All Tasks](screenshots/all%20task.png)

### Create Task
![Create Task](screenshots/new%20task.png)

---

## Future Improvements
- Refresh tokens & server-side JWT revocation list.
- Task categories/tags, subtasks, and collaborative sharing.
- Profile editing and password change workflow.
- Database migrations with Flyway (replacing `ddl-auto=update` in production).
- CI/CD workflow (GitHub Actions) running Maven tests, Vitest, Docker builds, and automated deployments.
