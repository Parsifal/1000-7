import { setTimeout as delay } from "node:timers/promises";

type StatusReply = { response?: number; error?: { error_code?: unknown } };

export async function countdown(token: string, interval = 2000) {
  token = token.trim();
  if (!token) throw new Error("Set VK_TOKEN before starting.");
  if (!Number.isInteger(interval) || interval < 1 || interval > 2_147_483_647)
    throw new RangeError("Expected an interval of 1 to 2147483647 milliseconds.");

  let n = 1000;
  while (true) {
    const next = n - 7;
    const text = `${n} - 7 = ${next}`;
    const response = await fetch("https://api.vk.com/method/status.set", {
      method: "POST",
      body: new URLSearchParams({ text, access_token: token, v: "5.199" }),
      signal: AbortSignal.timeout(10_000),
      redirect: "error",
    });
    if (!response.ok) throw new Error(`VK returned HTTP ${response.status}`);

    const result: StatusReply | null = await response.json().catch((error) => {
      // JSON parse errors may include a fragment of the response.
      if (error instanceof SyntaxError) throw new Error("Invalid response from VK.");
      throw error;
    });
    if (result?.response !== 1 || Object.hasOwn(result, "error")) {
      const code = result?.error?.error_code;
      throw new Error(`VK rejected the status (code ${Number.isInteger(code) ? code : "unknown"})`);
    }
    console.log(text);
    n = next < 0 ? 1000 : next;
    await delay(interval);
  }
}

if (import.meta.main) {
  countdown(process.env.VK_TOKEN ?? "").catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
