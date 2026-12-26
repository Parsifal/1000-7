import { setTimeout as delay } from "node:timers/promises";

export async function countdown(token: string, interval = 2000) {
  if (!token.trim()) throw new Error("Set VK_TOKEN before starting.");

  for (let n = 1000; ; n = n < 7 ? 1000 : n - 7) {
    const text = `${n} - 7 = ${n - 7}`;
    const response = await fetch("https://api.vk.com/method/status.set", {
      method: "POST",
      body: new URLSearchParams({ text, access_token: token, v: "5.199" }),
      signal: AbortSignal.timeout(10_000),
      redirect: "error",
    });
    if (!response.ok) throw new Error(`VK returned HTTP ${response.status}`);

    const result: { response?: number; error?: { error_code: number } } = await response.json();
    if (result?.response !== 1) {
      throw new Error(`VK rejected the status (code ${result?.error?.error_code ?? "unknown"})`);
    }
    console.log(text);
    await delay(interval);
  }
}

if (import.meta.main) {
  countdown(process.env.VK_TOKEN ?? "").catch(error => {
    console.error(error instanceof SyntaxError ? "Invalid response from VK." : error.message);
    process.exitCode = 1;
  });
}
