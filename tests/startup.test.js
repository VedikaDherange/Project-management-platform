// Regression: when the API port cannot be bound (e.g. already in use / reserved on Windows) the server
// must exit with an error instead of logging "Server listening" and leaving the Vite proxy to hit another program.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const entry = fileURLToPath(new URL("../src/index.js", import.meta.url));

function runServer(port) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [entry], {
      env: {
        ...process.env,
        PORT: String(port),
        MONGO_URL: process.env.MONGO_URL_TEST || "mongodb://127.0.0.1:27017/pm_automated_test_startup",
        ACCESS_TOKEN_SECRET: "t", REFRESH_TOKEN_SECRET: "t", ACCESS_TOKEN_EXPIRY: "1d", REFRESH_TOKEN_EXPIRY: "1d",
      },
    });
    let out = "", err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    const timer = setTimeout(() => child.kill(), 15000);
    child.on("exit", (code) => { clearTimeout(timer); resolve({ code, out, err }); });
  });
}

describe("server startup", () => {
  it("exits non-zero with a clear message when the port is already in use", async () => {
    const blocker = net.createServer();
    await new Promise((r) => blocker.listen(0, r));
    const { port } = blocker.address();
    try {
      const { code, out, err } = await runServer(port);
      assert.equal(code, 1);
      assert.doesNotMatch(out, /Server listening/);
      assert.match(err, /already in use/);
    } finally {
      blocker.close();
    }
  });
});
