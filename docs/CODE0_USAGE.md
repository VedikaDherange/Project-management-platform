# Code0 usage log

> **STATUS: NOT STARTED. No Code0 activity has been performed or recorded yet.**
> This file is a prepared log. Nothing below the "Planned activities" heading has happened; those are suggestions only.
> The AI assistant that prepared this repository **cannot operate the Code0 VS Code extension** (it needs a signed-in Frigga account, an OTP email check and a local coding-agent CLI inside VS Code), so it did not use it and has written no usage on its behalf.
> Frigga's rule applies: only record what you really did. Delete any planned activity you do not perform.

## About the tool (from its Marketplace listing)

Extension **"CodeZero AI IDE"** (ID `frigga.code0`, publisher Frigga Labs, free). Listed features: *Code Graph*, *Feature Mapping*, *Git Workspace*, *Multi-Repo Context*, *Context-Aware Chat* (one conversation per repository), *Plans & Tasks*, *Auto Mode*, *Coffee Mode*. Workflow: Understand -> Plan -> Build. Chat lives in the CodeZero panel in the VS Code Activity Bar; logs are in View > Output > CodeZero.

## Prerequisites (do once)

1. VS Code > Extensions > search `frigga.code0` > Install.
2. A coding-agent CLI on your PATH, one of: `claude`, `codex`, `copilot`, `cursor-agent` (Code0 does not include an agent; each turn runs through your own CLI).
3. Open the CodeZero panel, sign in with a Frigga account (email OTP), pick an organisation and select/index this repository.
4. Open this project folder in VS Code and make sure `npm test` passes before starting (MongoDB running).

## How to record each activity

For every activity, take at least one real screenshot of the Code0 panel into `docs/code0/` (e.g. `activity-1-feature-map.png`), copy your **actual** prompt, and fill every field. Mark Status `DONE` only when the evidence exists.

## Planned activities (suggestions mapped to real files in this repo - NOT DONE)

| # | Category | Suggested task (use Code0 feature) | Files | How to verify independently |
|---|---|---|---|---|
| 1 | Application understanding | *Feature Mapping / Code Graph*: trace "create a task" from the React form to MongoDB | `frontend/src/pages/ProjectPage.jsx`, `frontend/src/lib/api.js`, `src/routes/task.routes.js`, `src/middleware/auth.middleware.js`, `src/validators/index.js`, `src/controllers/task.controller.js`, `src/models/task.models.js` | Read each file yourself; check the answer against the README architecture; run `npm test` and the task tests in `tests/api.test.js` |
| 2 | Backend API review | *Context-Aware Chat*: explain `validateProjectPermission` and compare the role rules with the README "Who can do what" table | `src/middleware/auth.middleware.js`, `src/routes/*.js`, `README.md` | Tests "plain member...", "project_admin can manage tasks but not members" in `tests/api.test.js`; try the endpoints with a member token |
| 3 | React improvement | *Plans & Tasks*: investigate the known quirk that the top-bar "New project" link only navigates to `/` (listed in the tracker); plan and make a small fix | `frontend/src/components/*`, `frontend/src/pages/DashboardPage.jsx` | `cd frontend && npx eslint . && npx vite build`; click through it in the browser |
| 4 | MongoDB validation review | *Context-Aware Chat*: review the schemas, indexes and the `$lookup` pipeline in `getProjects` | `src/models/*.js`, `src/controllers/project.controller.js`, `src/db/index.js` | Inspect real documents and indexes in MongoDB Compass/mongosh; run the project tests that read the database directly |
| 5 | Test generation / debugging | *Plans & Tasks*: add tests for an endpoint with no coverage (e.g. `POST /auth/change-password`) and debug anything they reveal | `src/controllers/auth.controller.js`, `tests/api.test.js` | New tests pass; temporarily break the logic and confirm the test fails; whole suite still green |

## Activity records (fill in; leave "NOT DONE" until real)

### Activity 1 - STATUS: NOT DONE
- **Date / Code0 feature used:**
- **Exact prompt I gave Code0:**
- **Files involved:**
- **What Code0 contributed:**
- **Changes I made (commit / diff):**
- **What I independently inspected and verified:**
- **Commands run and actual results:**
- **Screenshot(s):** `docs/code0/...` (none yet)
- **Final outcome / what I learned:**

### Activity 2 - STATUS: NOT DONE
(same fields as Activity 1)

### Activity 3 - STATUS: NOT DONE
(same fields as Activity 1)

### Activity 4 - STATUS: NOT DONE (optional)
(same fields as Activity 1)

### Activity 5 - STATUS: NOT DONE (optional)
(same fields as Activity 1)

## After you finish

1. Copy a 2-3 line summary of each completed activity into the README section "Code0 usage experience" (link to this file).
2. Update `PROJECT_HANDOFF_TRACKER.md` (requirements R12/R13 and README items 8-9) from BLOCKED to DONE, citing the screenshots.
3. Be ready to explain every activity in the interview: Frigga states that AI-generated code you cannot explain will not count.
