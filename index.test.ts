import assert from "node:assert/strict";
import { test } from "node:test";

import { countdown } from "./index.ts";

test("invalid settings stop before any request", async (t) => {
  const request = t.mock.method(globalThis, "fetch", () => {
    throw new Error("unexpected request");
  });
  await assert.rejects(countdown(" "), /VK_TOKEN/);
  for (const ms of [0, -1, 0.5, NaN, Infinity, 2 ** 31]) {
    await assert.rejects(countdown("test", ms), RangeError);
  }
  assert.equal(request.mock.callCount(), 0);
});

test("only confirmed updates advance the countdown", async (t) => {
  const log = t.mock.method(console, "log", () => {});
  const statuses: string[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      assert.equal(url, "https://api.vk.com/method/status.set");
      assert.equal(options.method, "POST");
      assert.equal(options.redirect, "error");
      const body = new URLSearchParams(String(options.body));
      assert.equal(body.get("access_token"), "test&token");
      statuses.push(body.get("text")!);
      return Response.json(
        statuses.length === 1 ? { response: 1 } : { error: { error_code: 6 } },
      );
    },
  );
  await assert.rejects(countdown(" test&token\n", 1), /code 6/);
  assert.deepEqual(statuses, ["1000 - 7 = 993", "993 - 7 = 986"]);
  assert.equal(log.mock.callCount(), 1);
});

test("HTTP failures stop the loop", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 503 }),
  );
  await assert.rejects(countdown("test"), /HTTP 503/);
});

test(
  "malformed errors cannot echo arbitrary response text",
  { timeout: 1000 },
  async (t) => {
    t.mock.method(globalThis, "fetch", async () =>
      Response.json({ response: 1, error: { error_code: "private text" } }),
    );
    await assert.rejects(countdown("test"), {
      message: "VK rejected the status (code unknown)",
    });
  },
);

test("a negative result is posted once before the countdown restarts", async (t) => {
  const log = t.mock.method(console, "log", () => {});
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      ++calls <= 144 ? { response: 1 } : { error: { error_code: 6 } },
    ),
  );
  await assert.rejects(countdown("test", 1), /code 6/);
  assert.deepEqual(
    log.mock.calls.slice(-2).map((call) => call.arguments[0]),
    ["6 - 7 = -1", "1000 - 7 = 993"],
  );
});
