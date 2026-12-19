<div align="center">

# Project Management Platform

A full-stack project and task management platform built with React, Node.js, Express, MongoDB, JWT authentication, and role-based access control.

[![Node.js](https://img.shields.io/badge/Node.js-20.19%2B-43853D?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/)

</div>

**Contents:** [Problem](#-problem-statement) · [Features](#-features) · [Screenshots](#-screenshots) · [Technology](#-technology) · [Architecture](#-application-architecture) · [Database](#-mongodb-database-design) · [Setup](#-installation-and-setup) · [API](#-api-overview) · [Roles](#-project-role-permissions) · [Testing](#-testing-and-verification) · [Fixes](#-what-was-fixed-and-improved) · [Code0](#-ai-development-experience--code0) · [Limitations](#-known-limitations-and-future-improvements)

A full-stack MERN application for organising team work in project workspaces. Users can register, create projects, invite teammates by email, assign roles, manage tasks, track progress, create subtasks, and collaborate through project notes.

Built using React, Node.js, Express.js, and MongoDB, with JWT authentication and role-based access control.

Built and maintained by **Vedika Dherange**.

## 🎯 Problem Statement

Small teams often manage their work through chats and spreadsheets, making it difficult to track responsibilities, task progress, and project updates.

This application provides a central workspace where teams can manage projects, assign tasks, set priorities, monitor progress, and control access through user roles.

## ✨ Features

### 🔐 Authentication

- User registration, login, and logout.
- JWT access and refresh tokens.
- Password hashing using bcrypt.
- Email verification and password reset.
- Protected routes and session management.

### 📁 Project Management

- Create, view, edit, and delete projects.
- Dashboard with project cards, member counts, task counts, and progress.
- Project names are unique per owner.
- Deleting a project also removes its related records.

### 👥 Team Management

- Add members using their account email.
- Assign and update project roles.
- Admin, Project Admin, and Member permissions.
- Prevent removal or demotion of the last project admin.

### ✅ Task Management

- Create, edit, assign, and delete tasks.
- Set task priorities: `low`, `medium`, and `high`.
- Track task statuses: `todo`, `in_progress`, and `done`.
- Members can update the status of tasks assigned to them.

### 📝 Subtasks and Notes

- Create, complete, and delete subtasks.
- Optional AI-generated subtasks using Google Gemini.
- Create, edit, and delete project notes.

### ➕ Additional Features

- Server-side input validation.
- Centralized JSON error handling.
- API integration between frontend and backend.
- Responsive interface, including mobile layouts.
  
## Screenshots

Captured from the running application (real data, not mock-ups).

| Register | Dashboard |
|---|---|
| ![Register](docs/screenshots/01-register.png) | ![Dashboard](docs/screenshots/03-dashboard.png) |

| Tasks, priority and subtasks | Team |
|---|---|
| ![Tasks](docs/screenshots/04-project-tasks.png) | ![Team](docs/screenshots/05-team.png) |

| Mobile |
|---|
| <img src="docs/screenshots/06-mobile-project.png" width="260" alt="Mobile project page"> |

## 🔨 Technology

| Area | Technologies |
|---|---|
| Frontend | React 19, Vite 6, React Router |
| Styling | Tailwind CSS, Lucide icons |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt, cookies and Bearer tokens |
| API Communication | Axios |
| Validation | express-validator |
| Email | Nodemailer, Mailgen |
| AI Integration | Google Gemini API |
| Testing | Node.js test runner, API integration tests, Playwright |
| Development Tools | VS Code, Code0, Git, GitHub |

## 🧱 Application Architecture

The application uses a frontend-backend architecture.

- **Frontend:** React handles the user interface, authentication state, project management, task operations, and API communication through Axios.
- **Backend:** Express handles REST API requests, authentication, role-based authorization, validation, business logic, and error handling.
- **Database:** MongoDB stores application data using Mongoose models and ObjectId references.

### 🔄 Request Flow

```text
React Frontend
      |
      |  Axios API Request
      |
Express Server
      |
Authentication Middleware
      |
Project Permission Check
      |
Request Validation
      |
Controllers
      |
Mongoose Models
      |
MongoDB
      |
JSON API Response
```

## 📂 Project Structure

```text
Project-management-platform/
│
├── frontend/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── lib/
│
├── src/
│   ├── controllers/
│   ├── db/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── validators/
│
├── tests/
├── docs/
│   └── screenshots/
├── .env.example
├── package.json
└── README.md
```

## 🍃 MongoDB Database Design

The application uses six main Mongoose models:

| Model | Purpose |
|---|---|
| `User` | Stores account and authentication information |
| `Project` | Stores project details and creator reference |
| `ProjectMember` | Connects users to projects and stores their roles |
| `Task` | Stores task details, status, priority, and assignments |
| `Subtask` | Stores subtasks and completion status |
| `ProjectNote` | Stores notes associated with projects |

- **Relationships:** Documents are connected using MongoDB `ObjectId` references. For example, tasks reference their project, assignee, and creator. Project members reference both users and projects.
- **Data retrieval:** Mongoose `populate()` retrieves related user information, such as member names and task assignees.
- **Indexes:** Unique indexes protect user email and username values and prevent duplicate project names for the same owner.
- **Aggregation:** The project listing uses a MongoDB aggregation pipeline with `$lookup` to retrieve project details, the current user's role, and member counts.
- **Data cleanup:** Deleting a project removes its associated tasks, subtasks, notes, and memberships. Deleting a task also removes its subtasks.

## 🧰 Installation and Setup

### 📋 Requirements

- Node.js 20.19 or newer (Node.js 22 recommended).
- npm.
- MongoDB Community Server or MongoDB Atlas.
- Git.

### 📥 Clone the Repository

```bash
git clone https://github.com/VedikaDherange/Project-management-platform.git
cd Project-management-platform
```

### 📦 Install Dependencies

```bash
npm run install:all
```

### 🔧 Configure Environment Variables

Create a `.env` file in the root directory.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

Configure the required values:

```env
MONGO_URL=mongodb://127.0.0.1:27017/project_management

ACCESS_TOKEN_SECRET=your_access_token_secret
REFRESH_TOKEN_SECRET=your_refresh_token_secret

ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_EXPIRY=10d
```

Additional variables can be configured in `.env.example`.

Optional integrations:

- SMTP credentials are needed for actual email verification and password-reset delivery.
- `GEMINI_API_KEY` is needed for AI-generated subtasks.
- `GEMINI_MODEL` can be used to configure the Gemini model.

> Never commit actual environment secrets to GitHub.

### ▶️ Run the Application

Start the backend from the project root:

```bash
npm run dev
```

Backend: `http://localhost:5000`

Open another terminal and start the frontend:

```bash
cd frontend
npm run dev
```

Frontend: `http://localhost:5173`

Open the frontend URL in your browser, register an account, and create a project.

## 🔌 API Overview

Base path: `/api/v1`

| Module | Main Operations |
|---|---|
| Health | Health check |
| Authentication | Register, login, logout, refresh token, verify email, password reset |
| Projects | Create, retrieve, update, delete |
| Members | Add, retrieve, update roles, remove |
| Tasks | Create, retrieve, update, delete |
| Subtasks | Create, retrieve, update, delete, AI generation |
| Notes | Create, retrieve, update, delete |

Example task creation endpoint:

```http
POST /api/v1/tasks/:projectId
```

Protected routes use JWT authentication and project-level permission checks.

## 🔑 Project Role Permissions

| Action | Admin | Project Admin | Member |
|---|---|---|---|
| View project and tasks | Yes | Yes | Yes |
| Create and manage tasks | Yes | Yes | No |
| Update own assigned task status | Yes | Yes | Yes |
| Manage project and team | Yes | No | No |
| Delete project | Creator only | No | No |

## 🧪 Testing and Verification

The application was tested using backend API integration tests, frontend checks, and browser-based workflows.

### 🖥️ Backend Testing

Run the backend test suite:

```bash
npm test
```

The integration tests run against a real MongoDB test database.

Recorded test results: **51 passed, 0 failed**.

The tests cover:

- Registration, login, and authentication errors.
- Protected routes, token refresh, and logout.
- Password-reset token handling.
- Project creation, updates, deletion, and duplicate names.
- Team membership and role permissions.
- Task creation, assignment, status, and priority.
- Subtasks and project notes.
- Related-record deletion.
- Invalid IDs, malformed JSON, and API error responses.

### 🎨 Frontend Testing

Run linting and the production build:

```bash
cd frontend
npm run lint
npm run build
```

Recorded results: ESLint passed and the production build completed successfully.

### 🌐 Browser Testing

A Playwright browser verification run completed with **23 checks passed and 0 failed**.

The browser workflow covered registration, login, project creation, team management, task operations, subtasks, notes, page reload persistence, mobile layout, permissions, logout, and project deletion.

### ⚠️ Testing Limitations

Real SMTP delivery and live Gemini API responses were not verified using external credentials. The integration tests use a local fake SMTP server and a mocked Gemini API for those workflows.

## 🐛 What Was Fixed and Improved

During debugging, testing, and review of the application, the following issues were addressed:

- Replaced inconsistent error responses and exposed stack traces with centralized JSON error handling.
- Corrected invalid input and malformed ID handling to return appropriate HTTP status codes.
- Added task priority and task editing functionality.
- Added validation for tasks, subtasks, notes, roles, and passwords.
- Changed project name uniqueness from global to per-owner.
- Added protection against removing or demoting the last project admin.
- Restricted project member information to authorized users.
- Added related-record cleanup when projects and tasks are deleted.
- Improved password-reset token handling and login error responses.
- Improved role-based permissions, including Project Admin access and member task-status updates.
- Improved CORS configuration and production cookie settings.
- Added handling for missing Gemini API configuration.
- Removed unused dependencies and demo routes.
- Added an environment variable example file and aligned the default backend port with the frontend proxy.

## 🤖 AI Development Experience – Code0

Code0, Frigga's VS Code extension, was used in four development activities to understand and review the existing application's implementation.

The activities focused on analysing application workflows, authentication, database design, and error handling. Code0 was used for code analysis and understanding; these four sessions did not involve asking it to modify project files.

### 🔹 Activity 1: Task Creation Workflow Analysis

**Objective:** Understand how a task is created, validated, and stored in MongoDB.

**How Code0 Helped:**

- Traced the React task creation form and Axios request.
- Identified the Express endpoint `POST /api/v1/tasks/:projectId`.
- Explained authentication and project permission middleware.
- Analysed request validation, controller logic, and task model.
- Explained the successful API response.

**Independent Verification:** Checked the frontend form, API configuration, route registration, middleware order, validators, controller, and Mongoose model against the actual source code.

**Outcome:** Understood the complete task creation process, from frontend submission to database storage.

### 🔹 Activity 2: Authentication and Role-Based Authorization

**Objective:** Understand how user authentication and project permissions work.

**How Code0 Helped:**

- Traced user registration and login.
- Explained JWT access and refresh token generation.
- Analysed the `verifyJWT` middleware.
- Reviewed Admin, Project Admin, and Member permissions.
- Explained unauthorized request handling.

**Independent Verification:** Reviewed authentication controllers, user model, routes, middleware, frontend authentication context, and Axios token-refresh logic.

**Outcome:** Improved understanding of authentication, protected routes, role-based access control, and session management. Identified token storage as an area for future security improvement.

### 🔹 Activity 3: MongoDB Database Design and Access Patterns

**Objective:** Understand database relationships and how related records are retrieved and deleted.

**How Code0 Helped:**

- Analysed the six main Mongoose models.
- Explained `ObjectId` references and model relationships.
- Reviewed `populate()` operations.
- Identified unique indexes and constraints.
- Explained the project aggregation pipeline using `$lookup`.
- Traced project and task deletion logic.

**Independent Verification:** Checked the model files, database connection, project controller, aggregation pipeline, and deletion operations.

**Outcome:** Developed a clearer understanding of MongoDB relationships, indexing, aggregation, and data cleanup.

### 🔹 Activity 4: Error Handling, Validation, and Debugging Review

**Objective:** Understand how backend errors are generated, handled, and displayed in the frontend.

**How Code0 Helped:**

- Analysed `express-validator` rules and validation middleware.
- Explained `ApiError`, `ApiResponse`, and `asyncHandler`.
- Traced errors through the global Express error handler.
- Reviewed Axios error handling and token-refresh failures.
- Identified potential weaknesses in email delivery, file-upload error handling, token handling, and deletion logic.

**Independent Verification:** Reviewed the relevant middleware, utility files, Axios configuration, and controllers. Checked malformed JSON handling and confirmed that stack traces are not exposed in API error responses.

**Outcome:** Improved understanding of centralized error handling, validation, API responses, and debugging. Distinguished confirmed implementation limitations from possible future improvements.

### 🏁 Overall Outcome

These four Code0 activities helped build a better understanding of the application's existing architecture and implementation. Reviewing the explanations against the source code helped verify the findings and understand how the frontend, backend, authentication system, and database work together.

## 🚧 Known Limitations and Future Improvements

- Email verification and password-reset delivery require SMTP credentials. Email delivery failures are logged, and login does not currently require a verified email.
- AI-generated subtasks require a Gemini API key. Live Gemini responses were not verified with real credentials.
- Authentication tokens are stored in `localStorage` as well as handled through cookies. A consistent HttpOnly cookie-based approach would improve protection against token exposure through XSS.
- Rate limiting and pagination are not currently implemented.
- File attachments are not currently enabled.
- The frontend has no separate unit-test suite; browser workflows were checked through the recorded Playwright run.
- The application has been tested locally; no live deployment is claimed.

## 👩‍💻 Author

**Vedika Dherange**

GitHub: [VedikaDherange](https://github.com/VedikaDherange)

GitHub: VedikaDherange
