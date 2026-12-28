import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import timers from "node:timers/promises";

import { countdown } from "./index.ts";

const reply = (ok: boolean) => Response.json(ok ? { response: 1 } : { error: { error_code: 6 } });

function mockOutput(t: TestContext) {
  return {
    log: t.mock.method(console, "log", () => {}),
    delay: t.mock.method(timers, "setTimeout", async () => {}),
  };
}

test("invalid settings stop before any request", async (t) => {
  const request = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected request"); });
  await assert.rejects(countdown(" "), /VK_TOKEN/);
  for (const ms of [0, -1, 0.5, NaN, Infinity, 2 ** 31])
    await assert.rejects(countdown("test", ms), RangeError);
  assert.equal(request.mock.callCount(), 0);
});

test("only confirmed updates advance the countdown", async (t) => {
  const { log, delay } = mockOutput(t);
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
  await assert.rejects(countdown(" test&token\n", 750), /code 6/);
  assert.deepEqual(delay.mock.calls.map((call) => call.arguments), [[750]]);
  assert.deepEqual(statuses, ["1000 - 7 = 993", "993 - 7 = 986"]);
  assert.equal(log.mock.callCount(), 1);
});

test("invalid replies stop immediately without exposing private text", async (t) => {
  const { log, delay } = mockOutput(t);
  const request = t.mock.method(globalThis, "fetch", async () => reply(false));
  request.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }));
  await assert.rejects(countdown("test"), /HTTP 503/);
  request.mock.mockImplementationOnce(async () => new Response("private text"));
  await assert.rejects(countdown("test"), { message: "Invalid response from VK." });
  for (const error of [{ error_code: "private text" }, false, null, 0, ""]) {
    request.mock.mockImplementationOnce(async () => Response.json({ response: 1, error }));
    await assert.rejects(countdown("test"), { message: "VK rejected the status (code unknown)" });
  }
  assert.equal(delay.mock.callCount(), 0);
  assert.equal(log.mock.callCount(), 0);
});

test("post one negative result before restarting", async (t) => {
  const { log, delay } = mockOutput(t);
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => reply(++calls <= 144));
  await assert.rejects(countdown("test"), /code 6/);
  assert.equal(delay.mock.callCount(), 144);
  assert.equal(delay.mock.calls[0].arguments[0], 2000);
  const last = log.mock.calls.slice(-2).map((call) => call.arguments[0]);
  assert.deepEqual(last, ["6 - 7 = -1", "1000 - 7 = 993"]);
});
