<div align="center">

# Project Management Platform

A full-stack project and task management platform built with React, Node.js, Express, MongoDB, JWT authentication, and role-based access control.

[![Node.js](https://img.shields.io/badge/Node.js-20.19%2B-43853D?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/)

</div>

## Overview

Project Management Platform is a full-stack MERN application for organising team work in project workspaces. Users register, create projects, invite teammates by email with a role, and track tasks (status + priority), subtasks and project notes.

> Built and maintained by **Vedika Dherange**. It was audited, debugged, tested and extended for the Frigga Cloud Labs Software Developer Intern assessment; see [What was fixed / improved](#what-was-fixed--improved).

## Problem being solved

Small teams often track work in chats and spreadsheets, so nobody knows who owns what or how far a project is. This app gives each project one place for **who is on the team, what needs doing, who is doing it, how urgent it is, and how far along it is**, with permissions so only the right people can change things.

## Features

- **Authentication:** register, login, logout, JWT access + refresh tokens, bcrypt password hashing, email verification and password reset (SMTP required), protected routes.
- **Projects:** create, view, edit, delete (deleting also removes its tasks, subtasks, notes and memberships). Project names must be unique *per owner*.
- **Team:** add members by account email, change roles, remove members. A project always keeps at least one admin.
- **Tasks:** create, edit, delete, assign to a member, **status** (`todo`, `in_progress`, `done`) and **priority** (`low`, `medium`, `high`).
- **Subtasks:** add, tick complete, delete; optional AI-generated subtasks (Google Gemini, needs an API key).
- **Notes:** add, edit, delete project notes.
- **Dashboard:** project cards with member count, task count and progress bar.
- **Validation + errors:** every input is validated server-side; every error is a JSON response with a correct HTTP status; the UI shows the message.
- **Responsive UI** (checked at 390 px wide).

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

## Technology

| Area | Technologies |
|---|---|
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Frontend | React 19, Vite 6, React Router, Axios, Tailwind CSS, Lucide icons |
| Auth | JWT, bcrypt, cookies / Bearer token |
| Validation and email | express-validator, Nodemailer, Mailgen |
| Testing | Node's built-in test runner (`node:test`) against a real MongoDB |
| Optional | Google Gemini API |

## Architecture

```text
React (Vite)  --axios /api/v1-->  Express app
                                    |-- routes        (URL + which middleware runs)
                                    |-- middleware    (verifyJWT, role check, validators, error handler)
                                    |-- controllers   (business logic)
                                    '-- models        (Mongoose schemas)  --> MongoDB
```

A request flows: **route -> verifyJWT -> validateProjectPermission(roles) -> validator -> controller -> MongoDB**. If anything throws, `error.middleware.js` turns it into one JSON shape: `{ statusCode, data, message, success, errors[] }`.

Collections: `users`, `projects`, `projectmembers` (links a user to a project with a role), `tasks`, `subtasks`, `projectnotes`.

```text
src/
  controllers/  auth, project, task, notes, healthcheck
  middleware/   auth (JWT + project role), validator, objectid, error, multer
  models/       users, project, projectmember, task, subtask, notes
  routes/       one router per resource
  validators/   express-validator rules
  services/     Gemini AI integration
  utils/        ApiError, ApiResponse, asyncHandler, mail, constants
tests/          API integration tests
frontend/src/   pages, components, context (auth), lib/api.js (axios + token refresh)
docs/screenshots/
```

## MongoDB integration

- **Connection:** `src/db/index.js` connects with Mongoose using `MONGO_URL`; the server only starts listening after the connection succeeds. On startup it also runs `Project.syncIndexes()` so indexes match the schemas.
- **Collections / models:** `User`, `Project`, `ProjectMember` (user + project + role: the link that powers permissions), `Task` (status, priority, assignee), `Subtask`, `ProjectNote`.
- **Relationships:** documents reference each other by `ObjectId` (e.g. `Task.project`, `Task.assignedTo`, `ProjectMember.user`); `populate()` returns names for assignees, authors and members.
- **Integrity:** unique indexes on user email/username and on `(createdBy, project name)`; deleting a project or task removes dependent subtasks, notes and memberships.
- **Aggregation:** the project list uses a `$lookup` pipeline to return each project with the caller's role and member count.
- **No seed or sample data** is shipped; the database starts empty and users create their own records.
- **Verification:** `npm test` runs against a real MongoDB and checks stored documents directly (see Testing).

## Getting started

### Requirements

| Needed | Version / notes |
|---|---|
| Node.js (includes npm) | **20.19 or newer (22 LTS recommended)**; developed and tested on Node 22 |
| MongoDB | Local **MongoDB Community Server 7 or 8** running on `127.0.0.1:27017`, or a free MongoDB Atlas cluster (tested only against local MongoDB 8.3) |
| Git | optional, only to clone |
| Browser | any current Chrome / Edge / Firefox |

Windows, macOS and Linux are supported. On Windows install Node.js from nodejs.org and MongoDB Community Server (choose "Run as a Service") from mongodb.com; no C++ build tools are needed (bcrypt ships prebuilt binaries for current Node LTS).

### Install

```bash
git clone https://github.com/VedikaDherange/Project-management-platform.git
cd Project-management-platform
npm run install:all      # installs backend + frontend dependencies
```

Create your env file: macOS/Linux `cp .env.example .env`, Windows (cmd) `copy .env.example .env`, PowerShell `Copy-Item .env.example .env`. Then open `.env` and set at least `MONGO_URL` (e.g. `mongodb://127.0.0.1:27017/project_management`) and **two different long random strings** for `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET`. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

### Environment variables (`.env` in the repository root)

| Variable | Required | Meaning |
|---|---|---|
| `MONGO_URL` | yes | MongoDB connection string |
| `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` | yes | Two different long random strings |
| `ACCESS_TOKEN_EXPIRY`, `REFRESH_TOKEN_EXPIRY` | yes | e.g. `1d`, `10d` |
| `PORT` | no | Default `5000` (the Vite proxy expects 5000) |
| `CORS_ORIGIN` | no | Comma-separated allowed frontend origins (`http://localhost:5173` is always allowed) |
| `MAILTRAP_SMTP_*`, `FORGOT_PASSWORD_REDIRECT_URL` | no | Needed only to really send verification / reset emails |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | no | Needed only for AI subtasks |
| `NODE_ENV=production` | deploy | Enables `Secure; SameSite=None` cookies for cross-site HTTPS |

Frontend (optional): `VITE_API_URL` (full API base URL when the API is hosted elsewhere) and `VITE_BACKEND_URL` (Vite dev-proxy target).

### Features that need optional external credentials

The core app (register, login, projects, team, tasks, subtasks, notes) needs **only MongoDB and the two JWT secrets**.

| Feature | Needs | Without it |
|---|---|---|
| Verification and password-reset emails | SMTP account (e.g. a free Mailtrap inbox): `MAILTRAP_SMTP_*` | Registration/login still work; the email step logs an error and no email is sent, so password reset is unavailable |
| "Generate with AI" subtasks | `GEMINI_API_KEY` (Google AI Studio) | Button returns a clear "not configured" message |
| Hosted deployment | Vercel / Render accounts | Run locally |

### Run

```bash
npm run dev                 # backend  -> http://localhost:5000
cd frontend && npm run dev  # frontend -> http://localhost:5173
```

Open http://localhost:5173, register, log in, create a project.

## Testing

```bash
# needs MongoDB running on 127.0.0.1:27017; the test database `pm_automated_test` is DROPPED
npm test
# different MongoDB? set MONGO_URL_TEST first (PowerShell: $env:MONGO_URL_TEST="mongodb://..."; cmd: set MONGO_URL_TEST=mongodb://...)
cd frontend && npm run lint && npm run build
```

Results from the final verification run (MongoDB 8.3, Node 22):

| Check | Result |
|---|---|
| API integration tests (`npm test`, 51 tests) | **51 passed, 0 failed** |
| Frontend ESLint / production build | passed / passed |
| Browser end-to-end run (Playwright, headless Chromium, 23 checks) | **23 passed, 0 failed** |

The API tests cover registration, duplicate and invalid input, login errors, protected routes, refresh/logout, password-reset token reuse, project CRUD, per-owner name uniqueness, members and roles, the last-admin rule, task CRUD with status and priority, member permissions, subtasks, notes, cascade deletion, malformed ids/JSON, and JSON 404s; many tests also read MongoDB directly to confirm the data was really stored or removed. The browser run exercised the real React UI against the real API: register, login, create/duplicate project, add member, add/edit task with priority and assignee, status change, subtasks, notes, reload persistence, mobile width, member permissions, logout, delete project.

**Not covered by automated tests:** real email delivery (needs SMTP), real Gemini responses (needs an API key), any hosted deployment. The browser script is a one-off verification and is not committed.

## API

Base path `/api/v1`. All errors: `{ "statusCode": 422, "data": null, "message": "Received data is not valid", "success": false, "errors": [{ "field": "title", "message": "Title is required" }] }`.

| Resource | Endpoints |
|---|---|
| Health | `GET /healthcheck` |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/logout`, `/auth/current-user`, `/auth/refresh-token`, `/auth/forgot-password`, `/auth/reset-password/:token`, `/auth/change-password`, `/auth/resend-email-verification`; `GET /auth/verify-email/:token` |
| Projects | `GET/POST /projects`; `GET/PUT/DELETE /projects/:projectId` |
| Members | `GET/POST /projects/:projectId/members`; `PUT/DELETE /projects/:projectId/members/:userId` |
| Tasks | `GET/POST /tasks/:projectId`; `GET/PUT/DELETE /tasks/:projectId/:taskId` |
| Subtasks | `GET/POST /tasks/:projectId/:taskId/subtasks`; `PUT/DELETE /tasks/:projectId/:taskId/:subTaskId`; `POST .../ai-subtasks` |
| Notes | `GET/POST /notes/:projectId`; `GET/PUT/DELETE /notes/:projectId/:noteId` |

### Who can do what (per project)

| Action | admin | project_admin | member |
|---|---|---|---|
| View project, tasks, notes, team | yes | yes | yes |
| Create / edit / delete tasks, subtasks, notes | yes | yes | no |
| Change status of a task assigned to them; tick subtasks | yes | yes | yes |
| Edit project, manage team | yes | no | no |
| Delete project | creator only | no | no |

## What was fixed / improved

Found by running the initial version and then fixed, each covered by a test:

- No error handler: errors were HTML pages with stack traces. Now one JSON error format with correct status codes and no stack leaks.
- Bad input caused HTTP 500 (malformed id, missing title, invalid status, duplicate name). Now 400 / 409 / 422 with field messages.
- Added **task priority**, task **edit** (API + UI), validators for tasks, subtasks, notes, roles and passwords.
- Project names were globally unique; now unique per owner.
- A project's last admin could demote/remove themselves; now blocked.
- Member list was readable by non-members and showed raw ids; now permission-checked and shows names.
- Deleting a project or task left orphaned tasks/subtasks/notes; now cascades.
- Password-reset token could be reused; login errors no longer reveal whether an email exists; correct 4xx codes; cookies only `Secure` in production; CORS no longer allows every `*.vercel.app` site.
- `project_admin` role now actually works; members can update the status of their own tasks.
- AI service no longer crashes without a key; demo routes removed; junk dependencies removed; default port aligned with the frontend proxy; `.env.example` added.

## Known limitations

- **Email** (verification / reset) works only with SMTP credentials; email failures are logged, not shown to the user. Login does not require a verified email.
- **AI subtasks** need `GEMINI_API_KEY`. The default model name was **not tested against the real Gemini API** (only the "not configured" path is tested); override with `GEMINI_MODEL`.
- Tokens are kept in `localStorage` (simple, but exposed to XSS); a production system would prefer HttpOnly cookies only.
- No rate limiting, pagination or file attachments (the attachment field and Multer config exist but are unused).
- The frontend has no unit tests; it was verified with a manual-style browser run (see Testing).
- **No live deployment is claimed.** The app has been run and tested locally only; deployment steps below are guidance and have not been executed for this repository.

**Optional integrations (SMTP, Gemini).** Both are optional: without credentials the app runs normally, registration still succeeds (the email error is only logged), and AI subtask generation answers with a clear 503 "not configured" message shown in the UI. `tests/integrations.test.js` verifies this with a local fake SMTP server (the verification email is delivered and its link really verifies the account) and a mocked Gemini API (success, fenced JSON, unusable reply, request failure). **Not tested with real credentials:** real SMTP delivery (e.g. Mailtrap) and real Gemini calls; default model `gemini-3.6-flash` is listed as a stable endpoint in Google's docs and can be changed with `GEMINI_MODEL`.

## AI development experience

**How AI was used in this repository (disclosed honestly)**

- **Claude (Anthropic)** assisted with auditing the code, fixing the defects listed under "What was fixed / improved", writing the automated tests, and drafting documentation. Each change was verified by running the test suite, ESLint, the production build and a browser run (see Testing).

**Code0 (Frigga's VS Code extension)**

> **Status: NOT YET DONE - to be completed by the repository owner.** The assignment requires 3-5 genuine Code0 activities. Code0 needs a signed-in Frigga account and a local agent CLI inside VS Code, so it could not be operated by the AI assistant that prepared this repository, and nothing has been invented here.
> The full plan, prerequisites and record template are in [`docs/CODE0_USAGE.md`](docs/CODE0_USAGE.md). When the activities are done, replace this notice with the table below.

| # | Activity | Code0 feature | Verified how | Outcome |
|---|---|---|---|---|
| 1 | _not done_ | | | |
| 2 | _not done_ | | | |
| 3 | _not done_ | | | |

## Deployment

Not deployed: no hosted demo exists, and these steps have not been executed for this repository. Guidance: frontend on Vercel (`frontend` as root, set `VITE_API_URL`); backend on Render (`npm ci` / `npm start`, set `NODE_ENV=production`, `CORS_ORIGIN` to the Vercel URL, plus the MongoDB/JWT variables). Never commit `.env`.

## Licence

Released under the [ISC Licence](LICENSE). Copyright (c) 2026 Vedika Dherange.

## Author

**Vedika Dherange** · [GitHub](https://github.com/VedikaDherange)
