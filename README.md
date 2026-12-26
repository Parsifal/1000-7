# 1000 − 7

Cycle a VK account’s status through `1000 - 7 = 993`, `993 - 7 = 986`
and so on. The countdown restarts at 1000 after the first negative result.

Use Node.js 24.2+ and a VK user token with permission to call
[`status.set`](https://dev.vk.com/ru/method/status.set). Set `VK_TOKEN`
in the environment and run `node index.ts`.

The first update changes your public status immediately. Each successful
request is followed by a two-second pause. The first failed request stops
the program. Press Ctrl+C to stop manually. The last status stays in place.

Run `node --test` to test offline. All requests in the tests are mocked.
