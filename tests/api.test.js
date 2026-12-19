// Integration tests: real Express app + real MongoDB (no mocks).
// Run:  MONGO_URL_TEST=mongodb://127.0.0.1:27017/pm_automated_test npm test
// WARNING: the test database is DROPPED at the start and end of the run.
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

process.env.ACCESS_TOKEN_SECRET ??= "test-access-secret";
process.env.REFRESH_TOKEN_SECRET ??= "test-refresh-secret";
process.env.ACCESS_TOKEN_EXPIRY ??= "1d";
process.env.REFRESH_TOKEN_EXPIRY ??= "10d";
process.env.MAILTRAP_SMTP_HOST ??= "127.0.0.1"; // nothing listens -> email fails silently (by design)
process.env.MAILTRAP_SMTP_PORT ??= "1";
delete process.env.GEMINI_API_KEY; // AI must report "not configured", not crash

const { default: app } = await import("../src/app.js");
const { User } = await import("../src/models/users.models.js");
const { Project } = await import("../src/models/project.models.js");
const { Task } = await import("../src/models/task.models.js");
const { Subtask } = await import("../src/models/subtask.models.js");
const { ProjectNote } = await import("../src/models/notes.models.js");
const { ProjectMember } = await import("../src/models/projectmember.models.js");

let server, base;
const U = {}; // users: { token, id, refreshToken }

async function call(method, path, { token, body, raw } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(raw === undefined && body !== undefined ? { "content-type": "application/json" } : {}),
      ...(raw !== undefined ? { "content-type": "application/json" } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  let json = null;
  try { json = await res.json(); } catch { /* non-json */ }
  return { status: res.status, json, type: res.headers.get("content-type") };
}

async function registerAndLogin(name) {
  const email = `${name}@test.com`;
  const reg = await call("POST", "/api/v1/auth/register", {
    body: { email, username: name, password: "password123", fullname: `${name} Tester` },
  });
  assert.equal(reg.status, 201, JSON.stringify(reg.json));
  const login = await call("POST", "/api/v1/auth/login", { body: { email, password: "password123" } });
  assert.equal(login.status, 200);
  U[name] = {
    token: login.json.data.accessToken,
    refreshToken: login.json.data.refreshToken,
    id: login.json.data.user._id,
    email,
  };
}

before(async () => {
  await mongoose.connect(process.env.MONGO_URL_TEST || "mongodb://127.0.0.1:27017/pm_automated_test");
  await mongoose.connection.dropDatabase();
  await Project.syncIndexes();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
});

describe("auth", () => {
  it("registers, stores a hashed password in MongoDB", async () => {
    await registerAndLogin("alice");
    const doc = await User.findById(U.alice.id);
    assert.ok(doc, "user persisted");
    assert.notEqual(doc.password, "password123");
    assert.ok(doc.password.startsWith("$2"));
  });

  it("rejects duplicate registration with JSON 409", async () => {
    const r = await call("POST", "/api/v1/auth/register", {
      body: { email: "alice@test.com", username: "alice", password: "password123" },
    });
    assert.equal(r.status, 409);
    assert.match(r.type, /json/);
    assert.equal(r.json.success, false);
  });

  it("registers with blank/missing SMTP settings (as copied from .env.example) and stores a verification token", async () => {
    const keys = ["MAILTRAP_SMTP_HOST", "MAILTRAP_SMTP_PORT", "MAILTRAP_SMTP_USER", "MAILTRAP_SMTP_PASS"];
    const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
    keys.forEach((k) => (process.env[k] = ""));
    try {
      const r = await call("POST", "/api/v1/auth/register", {
        body: { email: "Blank.Smtp@Test.com", username: "blanksmtp", password: "password123", fullname: "" },
      });
      assert.equal(r.status, 201);
      assert.equal(r.json.data.user.email, "blank.smtp@test.com");
      const doc = await User.findOne({ username: "blanksmtp" });
      assert.ok(doc.emailVerificationToken && doc.emailVerificationExpiry > Date.now());
      assert.equal(r.json.data.user.password, undefined);
    } finally {
      keys.forEach((k) => (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k])));
    }
  });

  it("rejects invalid registration input with 422 and field errors", async () => {
    const r = await call("POST", "/api/v1/auth/register", { body: { email: "bad", username: "A", password: "x" } });
    assert.equal(r.status, 422);
    const fields = r.json.errors.map((e) => e.field);
    assert.ok(fields.includes("email") && fields.includes("username") && fields.includes("password"));
  });

  it("rejects wrong password and unknown email with the same 401", async () => {
    const a = await call("POST", "/api/v1/auth/login", { body: { email: "alice@test.com", password: "wrongpass1" } });
    const b = await call("POST", "/api/v1/auth/login", { body: { email: "nobody@test.com", password: "wrongpass1" } });
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.equal(a.json.message, b.json.message);
  });

  it("login with an empty body gives 422 (not a crash)", async () => {
    const r = await call("POST", "/api/v1/auth/login");
    assert.equal(r.status, 422);
  });

  it("protects routes: no token / garbage token -> 401 JSON", async () => {
    const a = await call("GET", "/api/v1/projects");
    const b = await call("GET", "/api/v1/projects", { token: "garbage" });
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.match(b.type, /json/);
  });

  it("current-user returns the logged-in user without secrets", async () => {
    const r = await call("POST", "/api/v1/auth/current-user", { token: U.alice.token });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.email, "alice@test.com");
    assert.equal(r.json.data.password, undefined);
  });

  it("refresh token works once; logout invalidates it", async () => {
    const ok = await call("POST", "/api/v1/auth/refresh-token", { body: { refreshToken: U.alice.refreshToken } });
    assert.equal(ok.status, 200);
    U.alice.token = ok.json.data.accessToken;
    const newRefresh = ok.json.data.refreshToken;
    const out = await call("POST", "/api/v1/auth/logout", { token: U.alice.token });
    assert.equal(out.status, 200);
    const after = await call("POST", "/api/v1/auth/refresh-token", { body: { refreshToken: newRefresh } });
    assert.equal(after.status, 401);
    const fresh = await call("POST", "/api/v1/auth/login", { body: { email: "alice@test.com", password: "password123" } });
    U.alice.token = fresh.json.data.accessToken;
  });

  it("password reset token works once, enforces length, and cannot be reused", async () => {
    const user = await User.findById(U.alice.id);
    const { unHashedToken, hashedToken, tokenExpiry } = user.generateTemporaryToken();
    user.forgotPasswordToken = hashedToken;
    user.forgotPasswordExpiry = tokenExpiry;
    await user.save({ validateBeforeSave: false });

    const short = await call("POST", `/api/v1/auth/reset-password/${unHashedToken}`, { body: { newPassword: "short" } });
    assert.equal(short.status, 422);
    const ok = await call("POST", `/api/v1/auth/reset-password/${unHashedToken}`, { body: { newPassword: "newpassword1" } });
    assert.equal(ok.status, 200);
    const reuse = await call("POST", `/api/v1/auth/reset-password/${unHashedToken}`, { body: { newPassword: "another-pass1" } });
    assert.equal(reuse.status, 400);
    const login = await call("POST", "/api/v1/auth/login", { body: { email: "alice@test.com", password: "newpassword1" } });
    assert.equal(login.status, 200);
    U.alice.token = login.json.data.accessToken;
  });

  it("forgot-password does not reveal whether an email exists", async () => {
    const r = await call("POST", "/api/v1/auth/forgot-password", { body: { email: "ghost@test.com" } });
    assert.equal(r.status, 200);
  });
});

describe("projects and members", () => {
  let pid;

  it("creates a project and makes the creator admin (persisted)", async () => {
    await registerAndLogin("bob");
    await registerAndLogin("carol");
    const r = await call("POST", "/api/v1/projects", { token: U.alice.token, body: { name: "Alpha", description: "first" } });
    assert.equal(r.status, 201);
    pid = r.json.data._id;
    const m = await ProjectMember.findOne({ project: pid, user: U.alice.id });
    assert.equal(m.role, "admin");
  });

  it("rejects an empty project name (422) and a duplicate name for the same owner (409)", async () => {
    const empty = await call("POST", "/api/v1/projects", { token: U.alice.token, body: { name: "  " } });
    assert.equal(empty.status, 422);
    const dup = await call("POST", "/api/v1/projects", { token: U.alice.token, body: { name: "Alpha" } });
    assert.equal(dup.status, 409);
  });

  it("allows a different user to use the same project name", async () => {
    const r = await call("POST", "/api/v1/projects", { token: U.bob.token, body: { name: "Alpha" } });
    assert.equal(r.status, 201);
  });

  it("lists only my projects with role and member count", async () => {
    const r = await call("GET", "/api/v1/projects", { token: U.alice.token });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.length, 1);
    assert.equal(r.json.data[0].role, "admin");
    assert.equal(r.json.data[0].project.members, 1);
  });

  it("non-members get 403 for the project and its member list", async () => {
    const a = await call("GET", `/api/v1/projects/${pid}`, { token: U.carol.token });
    const b = await call("GET", `/api/v1/projects/${pid}/members`, { token: U.carol.token });
    assert.equal(a.status, 403);
    assert.equal(b.status, 403);
  });

  it("malformed ids give 400, unknown valid ids give 403/404 - never 500", async () => {
    const a = await call("GET", "/api/v1/projects/123", { token: U.alice.token });
    assert.equal(a.status, 400);
    const b = await call("GET", `/api/v1/tasks/${pid}/not-an-id`, { token: U.alice.token });
    assert.equal(b.status, 400);
    const c = await call("GET", `/api/v1/tasks/${pid}/${new mongoose.Types.ObjectId()}`, { token: U.alice.token });
    assert.equal(c.status, 404);
  });

  it("adds a member by email; duplicate -> 409; unknown email -> 404; bad role -> 422", async () => {
    const ok = await call("POST", `/api/v1/projects/${pid}/members`, { token: U.alice.token, body: { email: "bob@test.com", role: "member" } });
    assert.equal(ok.status, 201);
    const dup = await call("POST", `/api/v1/projects/${pid}/members`, { token: U.alice.token, body: { email: "bob@test.com", role: "member" } });
    assert.equal(dup.status, 409);
    const none = await call("POST", `/api/v1/projects/${pid}/members`, { token: U.alice.token, body: { email: "zzz@test.com", role: "member" } });
    assert.equal(none.status, 404);
    const bad = await call("POST", `/api/v1/projects/${pid}/members`, { token: U.alice.token, body: { email: "carol@test.com", role: "boss" } });
    assert.equal(bad.status, 422);
  });

  it("member list contains user names (populated)", async () => {
    const r = await call("GET", `/api/v1/projects/${pid}/members`, { token: U.bob.token });
    assert.equal(r.status, 200);
    const bob = r.json.data.find((m) => m.user.username === "bob");
    assert.ok(bob);
    assert.equal(bob.user.email, "bob@test.com");
    assert.equal(bob.user.password, undefined);
  });

  it("a plain member cannot edit the project or add members (403)", async () => {
    const a = await call("PUT", `/api/v1/projects/${pid}`, { token: U.bob.token, body: { name: "Hacked" } });
    const b = await call("POST", `/api/v1/projects/${pid}/members`, { token: U.bob.token, body: { email: "carol@test.com", role: "member" } });
    assert.equal(a.status, 403);
    assert.equal(b.status, 403);
  });

  it("admin edits the project (persisted); duplicate name on edit -> 409", async () => {
    await call("POST", "/api/v1/projects", { token: U.alice.token, body: { name: "Beta" } });
    const dup = await call("PUT", `/api/v1/projects/${pid}`, { token: U.alice.token, body: { name: "Beta" } });
    assert.equal(dup.status, 409);
    const ok = await call("PUT", `/api/v1/projects/${pid}`, { token: U.alice.token, body: { name: "Alpha 2", description: "updated" } });
    assert.equal(ok.status, 200);
    assert.equal((await Project.findById(pid)).name, "Alpha 2");
  });

  it("changes a member role; invalid role -> 422", async () => {
    const bad = await call("PUT", `/api/v1/projects/${pid}/members/${U.bob.id}`, { token: U.alice.token, body: { newrole: "king" } });
    assert.equal(bad.status, 422);
    const ok = await call("PUT", `/api/v1/projects/${pid}/members/${U.bob.id}`, { token: U.alice.token, body: { newrole: "project_admin" } });
    assert.equal(ok.status, 200);
    await call("PUT", `/api/v1/projects/${pid}/members/${U.bob.id}`, { token: U.alice.token, body: { newrole: "member" } });
  });

  it("the last admin cannot be demoted or removed (400)", async () => {
    const a = await call("PUT", `/api/v1/projects/${pid}/members/${U.alice.id}`, { token: U.alice.token, body: { newrole: "member" } });
    const b = await call("DELETE", `/api/v1/projects/${pid}/members/${U.alice.id}`, { token: U.alice.token });
    assert.equal(a.status, 400);
    assert.equal(b.status, 400);
  });

  it("removes a member (persisted) and returns 404 if removed again", async () => {
    await call("POST", `/api/v1/projects/${pid}/members`, { token: U.alice.token, body: { email: "carol@test.com", role: "member" } });
    const r = await call("DELETE", `/api/v1/projects/${pid}/members/${U.carol.id}`, { token: U.alice.token });
    assert.equal(r.status, 200);
    assert.equal(await ProjectMember.countDocuments({ project: pid, user: U.carol.id }), 0);
    const again = await call("DELETE", `/api/v1/projects/${pid}/members/${U.carol.id}`, { token: U.alice.token });
    assert.equal(again.status, 404);
  });

  it("only the creator can delete the project", async () => {
    await call("PUT", `/api/v1/projects/${pid}/members/${U.bob.id}`, { token: U.alice.token, body: { newrole: "admin" } });
    const r = await call("DELETE", `/api/v1/projects/${pid}`, { token: U.bob.token });
    assert.equal(r.status, 404);
    await call("PUT", `/api/v1/projects/${pid}/members/${U.bob.id}`, { token: U.alice.token, body: { newrole: "member" } });
  });

  it("stores project id for later suites", () => { U.pid = pid; });
});

describe("tasks, subtasks, notes", () => {
  let pid, taskId, subId, noteId;
  before(() => { pid = U.pid; });
  const T = (p = "") => `/api/v1/tasks/${pid}${p}`;

  it("creates a task with defaults (status todo, priority medium), persisted", async () => {
    const r = await call("POST", T(), { token: U.alice.token, body: { title: "Write docs" } });
    assert.equal(r.status, 201);
    taskId = r.json.data._id;
    const doc = await Task.findById(taskId);
    assert.equal(doc.status, "todo");
    assert.equal(doc.priority, "medium");
  });

  it("creates a task with priority and an assignee (populated username)", async () => {
    const r = await call("POST", T(), { token: U.alice.token, body: { title: "Fix bug", priority: "high", assignedTo: U.bob.id } });
    assert.equal(r.status, 201);
    assert.equal(r.json.data.priority, "high");
    assert.equal(r.json.data.assignedTo.username, "bob");
    U.bobTask = r.json.data._id;
  });

  it("validation: missing title, bad status, bad priority, bad assignee id -> 422", async () => {
    for (const body of [{ description: "x" }, { title: "a", status: "bogus" }, { title: "a", priority: "urgent" }, { title: "a", assignedTo: "xyz" }]) {
      const r = await call("POST", T(), { token: U.alice.token, body });
      assert.equal(r.status, 422, JSON.stringify(body));
    }
  });

  it("cannot assign a task to a non-member (400)", async () => {
    const r = await call("POST", T(), { token: U.alice.token, body: { title: "x", assignedTo: U.carol.id } });
    assert.equal(r.status, 400);
  });

  it("edits status / priority / title (persisted); bad status -> 422", async () => {
    const bad = await call("PUT", T(`/${taskId}`), { token: U.alice.token, body: { status: "bogus" } });
    assert.equal(bad.status, 422);
    const ok = await call("PUT", T(`/${taskId}`), { token: U.alice.token, body: { status: "in_progress", priority: "low", title: "Write README" } });
    assert.equal(ok.status, 200);
    const doc = await Task.findById(taskId);
    assert.deepEqual([doc.status, doc.priority, doc.title], ["in_progress", "low", "Write README"]);
  });

  it("unassigns a task with assignedTo: ''", async () => {
    const r = await call("PUT", T(`/${U.bobTask}`), { token: U.alice.token, body: { assignedTo: "" } });
    assert.equal(r.status, 200);
    assert.equal((await Task.findById(U.bobTask)).assignedTo, undefined);
    await call("PUT", T(`/${U.bobTask}`), { token: U.alice.token, body: { assignedTo: U.bob.id } });
  });

  it("plain member: cannot create/delete tasks, can only change status of own task", async () => {
    const create = await call("POST", T(), { token: U.bob.token, body: { title: "nope" } });
    assert.equal(create.status, 403);
    const del = await call("DELETE", T(`/${U.bobTask}`), { token: U.bob.token });
    assert.equal(del.status, 403);
    const otherTask = await call("PUT", T(`/${taskId}`), { token: U.bob.token, body: { status: "done" } });
    assert.equal(otherTask.status, 403);
    const editTitle = await call("PUT", T(`/${U.bobTask}`), { token: U.bob.token, body: { title: "renamed" } });
    assert.equal(editTitle.status, 403);
    const ok = await call("PUT", T(`/${U.bobTask}`), { token: U.bob.token, body: { status: "done" } });
    assert.equal(ok.status, 200);
    assert.equal((await Task.findById(U.bobTask)).status, "done");
  });

  it("non-member cannot read tasks (403)", async () => {
    const r = await call("GET", T(), { token: U.carol.token });
    assert.equal(r.status, 403);
  });

  it("lists tasks with populated assignee", async () => {
    const r = await call("GET", T(), { token: U.bob.token });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.length, 2);
  });

  it("subtasks: create, validate, toggle complete, list, delete", async () => {
    const bad = await call("POST", T(`/${taskId}/subtasks`), { token: U.alice.token, body: { title: " " } });
    assert.equal(bad.status, 422);
    const c = await call("POST", T(`/${taskId}/subtasks`), { token: U.alice.token, body: { title: "Step 1" } });
    assert.equal(c.status, 201);
    subId = c.json.data._id;
    const badFlag = await call("PUT", T(`/${taskId}/${subId}`), { token: U.alice.token, body: { isCompleted: "yes" } });
    assert.equal(badFlag.status, 422);
    const memberToggle = await call("PUT", T(`/${taskId}/${subId}`), { token: U.bob.token, body: { isCompleted: true } });
    assert.equal(memberToggle.status, 200);
    assert.equal((await Subtask.findById(subId)).isCompleted, true);
    const list = await call("GET", T(`/${taskId}/subtasks`), { token: U.bob.token });
    assert.equal(list.json.data.length, 1);
    const memberDelete = await call("DELETE", T(`/${taskId}/${subId}`), { token: U.bob.token });
    assert.equal(memberDelete.status, 403);
  });

  it("AI subtasks without GEMINI_API_KEY -> clean 503 JSON", async () => {
    const r = await call("POST", T(`/${taskId}/ai-subtasks`), { token: U.alice.token });
    assert.equal(r.status, 503);
    assert.match(r.type, /json/);
  });

  it("notes: create, validate, read, edit, member cannot write, delete", async () => {
    const bad = await call("POST", `/api/v1/notes/${pid}`, { token: U.alice.token, body: { content: "" } });
    assert.equal(bad.status, 422);
    const c = await call("POST", `/api/v1/notes/${pid}`, { token: U.alice.token, body: { content: "Decision: use MongoDB" } });
    assert.equal(c.status, 201);
    noteId = c.json.data._id;
    const memberWrite = await call("POST", `/api/v1/notes/${pid}`, { token: U.bob.token, body: { content: "x" } });
    assert.equal(memberWrite.status, 403);
    const read = await call("GET", `/api/v1/notes/${pid}`, { token: U.bob.token });
    assert.equal(read.json.data[0].createdBy.username, "alice");
    const edit = await call("PUT", `/api/v1/notes/${pid}/${noteId}`, { token: U.alice.token, body: { content: "Edited" } });
    assert.equal(edit.status, 200);
    assert.equal((await ProjectNote.findById(noteId)).content, "Edited");
    const del = await call("DELETE", `/api/v1/notes/${pid}/${noteId}`, { token: U.alice.token });
    assert.equal(del.status, 200);
    assert.equal(await ProjectNote.countDocuments({ _id: noteId }), 0);
  });

  it("project_admin can manage tasks but not members", async () => {
    await call("PUT", `/api/v1/projects/${pid}/members/${U.bob.id}`, { token: U.alice.token, body: { newrole: "project_admin" } });
    const t = await call("POST", T(), { token: U.bob.token, body: { title: "By project admin" } });
    assert.equal(t.status, 201);
    const m = await call("POST", `/api/v1/projects/${pid}/members`, { token: U.bob.token, body: { email: "carol@test.com", role: "member" } });
    assert.equal(m.status, 403);
    await call("PUT", `/api/v1/projects/${pid}/members/${U.bob.id}`, { token: U.alice.token, body: { newrole: "member" } });
  });

  it("deletes a task (persisted)", async () => {
    const r = await call("DELETE", T(`/${taskId}`), { token: U.alice.token });
    assert.equal(r.status, 200);
    assert.equal(await Task.countDocuments({ _id: taskId }), 0);
  });

  it("deleting a project cascades to tasks, subtasks, notes and members", async () => {
    const t = await call("POST", T(), { token: U.alice.token, body: { title: "Cascade" } });
    await call("POST", T(`/${t.json.data._id}/subtasks`), { token: U.alice.token, body: { title: "s" } });
    await call("POST", `/api/v1/notes/${pid}`, { token: U.alice.token, body: { content: "n" } });
    const r = await call("DELETE", `/api/v1/projects/${pid}`, { token: U.alice.token });
    assert.equal(r.status, 200);
    assert.equal(await Project.countDocuments({ _id: pid }), 0);
    assert.equal(await Task.countDocuments({ project: pid }), 0);
    assert.equal(await Subtask.countDocuments({}), 0);
    assert.equal(await ProjectNote.countDocuments({ project: pid }), 0);
    assert.equal(await ProjectMember.countDocuments({ project: pid }), 0);
  });
});

describe("generic API behaviour", () => {
  it("malformed JSON body -> 400 JSON", async () => {
    const r = await call("POST", "/api/v1/projects", { token: U.alice.token, raw: "{bad" });
    assert.equal(r.status, 400);
    assert.match(r.type, /json/);
  });

  it("unknown route -> JSON 404; errors never leak stack traces", async () => {
    const r = await call("GET", "/api/v1/does-not-exist");
    assert.equal(r.status, 404);
    assert.equal(r.json.success, false);
    assert.ok(!JSON.stringify(r.json).includes("node_modules"));
  });

  it("healthcheck is public", async () => {
    const r = await call("GET", "/api/v1/healthcheck");
    assert.equal(r.status, 200);
  });
});
