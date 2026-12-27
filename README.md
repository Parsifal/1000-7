# 1000 − 7

Set a VK status to `1000 - 7 = 993`, then `993 - 7 = 986` and so on. After the
first negative result, the countdown restarts at 1000.

**Running the script changes your public status immediately.** Set `VK_TOKEN` in
the environment to a user token with permission to call
[`status.set`](https://dev.vk.com/ru/method/status.set).

```sh
node index.ts
```

The next update waits two seconds after VK confirms the previous one. Ctrl+C or
a failed request stops the loop and leaves the last status in place.

Run `node --test` on Node.js 26. Tests run offline with mocked requests.
