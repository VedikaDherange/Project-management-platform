# Code0 Usage Log

## Overview

As part of the Frigga Cloud Labs Software Developer Intern assessment, I used the Code0 VS Code extension to analyse and understand different parts of my Project Management Platform.

I completed four analysis activities covering task creation, authentication and authorization, MongoDB database design, and error handling.

**Important:** Code0 was used for code analysis and understanding. These activities did not modify existing source files or generate application code. I independently checked the relevant implementation files to verify the findings.

---

## Activity 1: Task Creation Workflow Analysis

### Objective

Understand the complete workflow of creating a task, from the React frontend to the MongoDB database.

### Prompt given to Code0

```text
Analyze the complete task creation workflow in this Project Management Platform.

Trace the process from the React frontend task creation form through the API request, Express route, authentication middleware, validation, controller, and MongoDB model.

Explain:
1. How the frontend submits a new task.
2. Which API endpoint receives the request.
3. How authentication and project permissions are checked.
4. How the task data is validated and saved in MongoDB.
5. What response the backend returns.

Mention the relevant file names and explain the flow in simple terms.

Do not modify any files. Only analyze the existing implementation.
```

### Code0 Analysis

Code0 traced the task creation process across the frontend and backend.

- The task creation form is handled in `frontend/src/pages/ProjectPage.jsx`.
- The frontend prepares the task details, including title, description, priority, and optional assignee.
- The Axios client in `frontend/src/lib/api.js` sends the request.
- The API endpoint is `POST /api/v1/tasks/:projectId`.
- The route is defined in `src/routes/task.routes.js`.
- `verifyJWT` checks the user's authentication.
- `validateProjectPermission(MANAGERS)` checks whether the user has the required project role.
- Task validators check the submitted fields.
- The controller in `src/controllers/task.controller.js` verifies the project and assignee before creating the task.
- The task is saved using the Mongoose model in `src/models/task.models.js`.

The backend returns HTTP 201 when the task is successfully created.

### Independent Verification

I checked the route registration in `src/app.js`, the middleware order, the task controller, validators, and the Mongoose model to confirm the workflow.

![Task Creation Analysis](code0/activity-1-task-creation.png)

![Task Creation Verification](code0/activity-verification.png)

### Changes Made

No code changes. This activity was focused on understanding the existing task creation implementation.

### Final Outcome / Learning

Understood how a frontend form communicates with a backend API, how authentication and project permissions are enforced, and how validated task data is stored in MongoDB.

---

## Activity 2: Authentication and Role-Based Authorization

### Objective

Understand how users authenticate and how access to project-related operations is controlled through JWT authentication and role-based permissions.

### Prompt given to Code0

```text
Analyze the authentication and role-based authorization system in this Project Management Platform.

Trace how a user is authenticated and how access to project-related operations is controlled.

Explain:
1. How user registration and login work.
2. How JWT access and refresh tokens are generated and handled.
3. How the verifyJWT middleware authenticates requests.
4. How validateProjectPermission checks project membership and user roles.
5. The difference between admin, project_admin, and member permissions.
6. What happens when an unauthenticated user or unauthorized project member tries to access a protected endpoint.

Identify the relevant frontend and backend files, functions, routes, and middleware.

Do not modify any files. Analyze only the existing implementation and explain in simple terms.
```

### Code0 Analysis

Code0 analysed the authentication flow and authorization logic.

- Registration and login are handled through `frontend/src/pages/AuthPage.jsx` and backend authentication routes and controllers.
- The authentication routes are defined in `src/routes/auth.routes.js`.
- Authentication logic is implemented in `src/controllers/auth.controller.js`.
- Passwords are hashed using bcrypt in `src/models/users.models.js`.
- Access and refresh JWTs are generated using the configured environment secrets and expiry values.
- The `verifyJWT` middleware in `src/middleware/auth.middleware.js` checks the token from the cookie or Authorization header.
- The middleware verifies the token and identifies the user.
- `validateProjectPermission` checks project membership and permitted roles.
- Role definitions are maintained in `src/utils/constants.js`.

The application uses three main project roles:

| Role | Permissions |
|---|---|
| Admin | Manage project settings and team; perform manager operations |
| Project Admin | Perform manager-level task operations |
| Member | View project information and update permitted assigned-task statuses |

Unauthenticated requests receive HTTP 401, while authenticated users without the required permissions receive HTTP 403.

### Independent Verification

I checked the authentication middleware, user model, authentication routes, project and task routes, role constants, and frontend Axios interceptors.

I also identified that tokens are handled through both localStorage and HTTP-only cookies. Storing tokens in localStorage is a potential XSS security consideration, not proof of an existing vulnerability.

![Authentication Analysis](code0/activity-2-authentication.png)

### Changes Made

No code changes. This activity focused on reviewing the existing authentication and authorization implementation.

### Final Outcome / Learning

Understood JWT authentication, access and refresh token handling, middleware-based authorization, and how role-based access control protects project operations.

---

## Activity 3: MongoDB Database Design and Data Access

### Objective

Understand the database structure, model relationships, ObjectId references, indexes, aggregation pipelines, and deletion of related records.

### Prompt given to Code0

```text
Analyze the MongoDB database design and data access patterns in this Project Management Platform.

Explain:
1. The main Mongoose models and their relationships.
2. How users, projects, project members, tasks, subtasks, and notes are connected.
3. How ObjectId references and populate() are used.
4. Any important indexes and uniqueness constraints.
5. How aggregation pipelines, especially $lookup, are used in project or dashboard queries.
6. How related records are handled when a project or user is deleted.

Identify the exact files and functions. Explain the database flow in simple terms.

Do not modify any files. Analyze only the existing implementation.
```

### Code0 Analysis

Code0 analysed the main Mongoose models under `src/models/`.

The application uses six main models:

| Model | Purpose |
|---|---|
| User | Stores user account information |
| Project | Stores project details and creator |
| ProjectMember | Connects users with projects and roles |
| Task | Stores project tasks and assignments |
| Subtask | Stores subtasks linked to tasks |
| ProjectNote | Stores notes linked to projects |

### Model Relationships

- A user can create multiple projects.
- A project can have multiple members.
- A project can contain multiple tasks and notes.
- A task can have multiple subtasks.
- Tasks can reference users through assignedTo and assignedBy.

MongoDB ObjectId references connect these collections.

### Important Database Concepts Identified

**1. ObjectId References**

Models use ObjectId fields to connect related documents.

**2. populate()**

The application uses `populate()` to retrieve related user information, such as task assignees and project members.

**3. Indexes and Constraints**

- User email and username have unique constraints.
- Project names have a compound unique index using `createdBy` and `name`, allowing different owners to use the same project name.
- `Project.syncIndexes()` is called after database connection.

**4. Aggregation and $lookup**

The project controller uses an aggregation pipeline in `getProjects`.

It uses `$lookup` to retrieve project information and related project-member data, followed by `$unwind` and `$project` to structure the result.

**5. Deletion of Related Records**

When a project is deleted, its related subtasks, tasks, notes, and memberships are removed through controller logic.

Deleting a task also removes its subtasks.

There is no user deletion endpoint or corresponding user-deletion cascade in the current implementation.

### Independent Verification

I checked the Mongoose schemas, project controller, task controller, and database connection code to verify the relationships, indexes, aggregation pipeline, and deletion logic.

I also identified possible improvements, such as adding indexes to frequently queried reference fields and using database transactions for multi-document deletion.

![MongoDB Analysis](code0/activity-3-mongodb.png)

### Changes Made

No code changes. This activity focused on analysing the existing MongoDB database design.

### Final Outcome / Learning

Understood how MongoDB collections are connected through ObjectId references, how `populate()` and aggregation pipelines retrieve related information, and how the application manages related records during deletion.

---

## Activity 4: Error Handling and Validation Review

### Objective

Understand how backend errors are generated, processed by Express middleware, returned through API responses, and displayed in the frontend.

### Prompt given to Code0

```text
Review the error-handling and validation implementation in this Project Management Platform.

Trace how errors move from Express routes and controllers to the global error handler and how the frontend displays them.

Explain:
1. How validation errors are generated and returned.
2. How ApiError and ApiResponse are used.
3. How asyncHandler forwards errors.
4. How the global error middleware formats responses.
5. How the frontend Axios client handles API errors and token-refresh failures.
6. Any actual weaknesses, missing handling, or bugs you can identify from the code.

Identify exact files and functions. Do not modify any files. Clearly separate confirmed issues from suggestions.
```

### Code0 Analysis

Code0 reviewed the validation and error-handling flow across the backend and frontend.

**1. Validation**

- Validation rules are defined in `src/validators/index.js`.
- The `validate` middleware in `src/middleware/validator.middleware.js` checks validation results.
- Invalid input is returned as a structured API error, generally with HTTP 422.

**2. Error and Response Utilities**

- `ApiError` is implemented in `src/utils/api-error.js`.
- `ApiResponse` is implemented in `src/utils/api-response.js`.
- These utilities help maintain consistent API response structures.

**3. Async Error Handling**

`asyncHandler` in `src/utils/async-handler.js` catches errors from asynchronous route handlers and forwards them to Express using `next(err)`.

**4. Global Error Middleware**

`src/middleware/error.middleware.js` handles errors and returns a consistent JSON response containing:

- statusCode
- data
- message
- success
- errors

It also prevents internal stack traces from being exposed in API responses.

**5. Frontend Error Handling**

The Axios client in `frontend/src/lib/api.js` handles API requests and errors.

It also attempts token refresh when an eligible request receives HTTP 401 and extracts useful error messages for display in the frontend.

### Issues and Improvement Opportunities Identified

| Finding | Observation |
|---|---|
| Token storage | Using localStorage alongside HTTP-only cookies creates a potential XSS exposure concern. |
| Email handling | Email delivery failures are logged but may not be communicated clearly to the user. |
| File upload errors | Multer file-size errors are not fully converted into the standard JSON error format. |
| JWT handling | Some specific JWT error handling branches are effectively bypassed by the authentication middleware's generic error handling. |
| User deletion | No user deletion endpoint or deletion cascade currently exists. |

These findings were distinguished from suggestions and were not treated as proof of active application failures.

### Positive Findings

- Consistent JSON error responses.
- Appropriate HTTP status codes for common errors.
- Validation errors include field-level messages.
- Internal stack traces are not returned to clients.
- Malformed JSON requests are handled with an appropriate error response.

### Independent Verification

I inspected the validation middleware, error utilities, global error middleware, mail utility, authentication middleware, and frontend Axios client to verify the findings.

![Error Handling Analysis](code0/activity-4-error-handling.png)

### Changes Made

No code changes. This activity was a review of the existing validation and error-handling implementation.

### Final Outcome / Learning

Understood how validation errors and asynchronous exceptions travel through Express middleware, how consistent API responses are generated, and how frontend API clients handle errors and authentication failures.

---

## Overall Code0 Experience

Through these four activities, I used Code0 to understand and review different parts of my Project Management Platform.

The activities covered:

1. End-to-end task creation and API workflow.
2. Authentication, JWT handling, and role-based authorization.
3. MongoDB models, relationships, indexes, and aggregation.
4. Backend validation, error handling, and frontend API error management.

Code0 helped me navigate the existing codebase, identify relevant files and functions, and understand how different components interact.

I independently inspected the source files to verify the analysis and understand the implementation.

**Overall, the experience improved my understanding of full-stack application architecture, backend workflows, database relationships, authentication, and error handling.**
