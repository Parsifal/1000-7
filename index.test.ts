import assert from "node:assert/strict";
import { test } from "node:test";

import { countdown } from "./index.ts";

const reply = (ok: boolean) => Response.json(ok ? { response: 1 } : { error: { error_code: 6 } });

test("invalid settings stop before any request", async (t) => {
  const request = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected request"); });
  await assert.rejects(countdown(" "), /VK_TOKEN/);
  for (const ms of [0, -1, 0.5, NaN, Infinity, 2 ** 31])
    await assert.rejects(countdown("test", ms), RangeError);
  assert.equal(request.mock.callCount(), 0);
});

test("only confirmed updates advance the countdown", async (t) => {
  const log = t.mock.method(console, "log", () => {});
  const statuses: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    assert.equal(url, "https://api.vk.com/method/status.set");
    assert.equal(options.method, "POST");
    assert.equal(options.redirect, "error");
    const body = new URLSearchParams(String(options.body));
    assert.equal(body.get("access_token"), "test&token");
    statuses.push(body.get("text")!);
    return reply(statuses.length === 1);
  });
  await assert.rejects(countdown(" test&token\n", 1), /code 6/);
  assert.deepEqual(statuses, ["1000 - 7 = 993", "993 - 7 = 986"]);
  assert.equal(log.mock.callCount(), 1);
});

test("HTTP failures stop the loop", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
  await assert.rejects(countdown("test"), /HTTP 503/);
});

test("any error field stops the countdown without exposing reply text", async (t) => {
  const log = t.mock.method(console, "log", () => {});
  const request = t.mock.method(globalThis, "fetch", async () => reply(false));
  for (const error of [{ error_code: "private text" }, false, null, 0, ""]) {
    request.mock.mockImplementationOnce(async () => Response.json({ response: 1, error }));
    await assert.rejects(countdown("test", 1), { message: "VK rejected the status (code unknown)" });
  }
  assert.equal(log.mock.callCount(), 0);
});

test("invalid JSON cannot echo the response body to library callers", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("private text"));
  await assert.rejects(countdown("test"), { message: "Invalid response from VK." });
});

test("post one negative result before restarting", async (t) => {
  const log = t.mock.method(console, "log", () => {});
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => reply(++calls <= 144));
  await assert.rejects(countdown("test", 1), /code 6/);
  const last = log.mock.calls.slice(-2).map((call) => call.arguments[0]);
  assert.deepEqual(last, ["6 - 7 = -1", "1000 - 7 = 993"]);
});
