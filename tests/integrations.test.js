// Optional integrations (SMTP + Gemini) verified WITHOUT real credentials:
// a local fake SMTP server receives the real nodemailer mail; Gemini HTTP calls are intercepted.
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import mongoose from "mongoose";

Object.assign(process.env, { ACCESS_TOKEN_SECRET: "t1", REFRESH_TOKEN_SECRET: "t2", ACCESS_TOKEN_EXPIRY: "1d", REFRESH_TOKEN_EXPIRY: "1d" });
delete process.env.GEMINI_API_KEY;
const { default: app } = await import("../src/app.js");
const { User } = await import("../src/models/users.models.js");
const { Subtask } = await import("../src/models/subtask.models.js");

let server, base, smtp, token, pid, tid;
const mails = [];

function startFakeSmtp() {
  return new Promise((resolve) => {
    const s = net.createServer((sock) => {
      let data = "", buf = "";
      sock.write("220 fake ESMTP\r\n");
      sock.on("data", (chunk) => {
        buf += chunk;
        for (;;) {
          if (data !== null && buf.includes("\r\n.\r\n") && sock.inData) {
            const end = buf.indexOf("\r\n.\r\n");
            mails.push(buf.slice(0, end)); buf = buf.slice(end + 5); sock.inData = false;
            sock.write("250 queued\r\n"); continue;
          }
          if (sock.inData) return;
          const i = buf.indexOf("\r\n"); if (i < 0) return;
          const line = buf.slice(0, i); buf = buf.slice(i + 2);
          const cmd = line.toUpperCase();
          if (cmd.startsWith("EHLO")) sock.write("250-fake\r\n250 AUTH PLAIN LOGIN\r\n");
          else if (cmd.startsWith("AUTH")) sock.write("235 ok\r\n");
          else if (cmd === "DATA") { sock.inData = true; sock.write("354 go\r\n"); }
          else if (cmd === "QUIT") { sock.write("221 bye\r\n"); sock.end(); }
          else sock.write("250 ok\r\n");
        }
      });
    });
    s.listen(0, "127.0.0.1", () => resolve(s));
  });
}

async function call(method, path, { token: t, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...(t ? { authorization: `Bearer ${t}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = null; try { json = await res.json(); } catch { /* none */ }
  return { status: res.status, json };
}

const realFetch = globalThis.fetch;
let geminiReply = null;
function mockGemini() {
  globalThis.fetch = async (url, opts) => {
    if (String(url).includes("generativelanguage.googleapis.com")) return geminiReply();
    return realFetch(url, opts);
  };
}
const geminiOk = (text) => () => new Response(JSON.stringify({ candidates: [{ content: { role: "model", parts: [{ text }] }, finishReason: "STOP" }] }), { status: 200, headers: { "content-type": "application/json" } });

before(async () => {
  await mongoose.connect(process.env.MONGO_URL_TEST || "mongodb://127.0.0.1:27017/pm_automated_test");
  await mongoose.connection.dropDatabase();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  smtp = await startFakeSmtp();
  process.env.MAILTRAP_SMTP_HOST = "127.0.0.1";
  process.env.MAILTRAP_SMTP_PORT = String(smtp.address().port);
  process.env.MAILTRAP_SMTP_USER = "u";
  process.env.MAILTRAP_SMTP_PASS = "p";
});
after(async () => {
  globalThis.fetch = realFetch;
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close(); smtp.close();
});

describe("SMTP (fake local server)", () => {
  it("sends a verification email whose link really verifies the account", async () => {
    const r = await call("POST", "/api/v1/auth/register", { body: { email: "mail@test.com", username: "mailer", password: "password123", fullname: "Mail Er" } });
    assert.equal(r.status, 201);
    assert.equal(mails.length, 1, "one email delivered to the SMTP server");
    const raw = mails[0].replace(/=\r?\n/g, "").replace(/=3D/g, "=");
    assert.match(raw, /To:.*mail@test\.com/i);
    assert.match(raw, /Subject: Please verify your email/i);
    const m = raw.match(/\/api\/v1\/auth\/verify-email\/([a-f0-9]{40})/);
    assert.ok(m, "verification link with token present in the email");
    assert.equal((await User.findOne({ username: "mailer" })).isEmailVerified, false);
    const v = await call("GET", `/api/v1/auth/verify-email/${m[1]}`);
    assert.equal(v.status, 200, JSON.stringify(v.json));
    assert.equal((await User.findOne({ username: "mailer" })).isEmailVerified, true);
  });
  it("still registers when the SMTP server is unreachable", async () => {
    process.env.MAILTRAP_SMTP_PORT = "1";
    const r = await call("POST", "/api/v1/auth/register", { body: { email: "down@test.com", username: "smtpdown", password: "password123" } });
    process.env.MAILTRAP_SMTP_PORT = String(smtp.address().port);
    assert.equal(r.status, 201);
  });
});

describe("Gemini AI subtasks (no real key)", () => {
  before(async () => {
    const login = await call("POST", "/api/v1/auth/login", { body: { email: "mail@test.com", password: "password123" } });
    token = login.json.data.accessToken;
    pid = (await call("POST", "/api/v1/projects", { token, body: { name: "AI proj" } })).json.data._id;
    tid = (await call("POST", `/api/v1/tasks/${pid}`, { token, body: { title: "Plan launch", description: "d" } })).json.data._id;
  });
  const gen = () => call("POST", `/api/v1/tasks/${pid}/${tid}/ai-subtasks`, { token });

  it("reports 503 'not configured' when GEMINI_API_KEY is missing (app keeps working)", async () => {
    const r = await gen();
    assert.equal(r.status, 503);
    assert.match(r.json.message, /not configured/i);
    assert.equal((await call("GET", `/api/v1/tasks/${pid}`, { token })).status, 200);
  });
  it("creates subtasks from a (mocked) Gemini JSON response, incl. fenced JSON", async () => {
    process.env.GEMINI_API_KEY = "fake-test-key"; mockGemini();
    geminiReply = geminiOk('```json\n{"subtasks":[{"title":"Write plan"},{"title":"Review"},{"title":""}]}\n```');
    const r = await gen();
    assert.ok(r.status === 200 || r.status === 201, JSON.stringify(r.json));
    const titles = (await Subtask.find({ task: tid })).map((s) => s.title).sort();
    assert.deepEqual(titles, ["Review", "Write plan"]);
  });
  it("returns 502 when Gemini returns unusable text", async () => {
    geminiReply = geminiOk("sorry, no json here");
    assert.equal((await gen()).status, 502);
  });
  it("returns 502 when the Gemini request fails", async () => {
    geminiReply = () => new Response(JSON.stringify({ error: { code: 400, message: "bad", status: "INVALID_ARGUMENT" } }), { status: 400, headers: { "content-type": "application/json" } });
    assert.equal((await gen()).status, 502);
  });
});
