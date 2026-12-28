# 1000 − 7

Count down by sevens in your VK status. Restart at 1000 after the first negative result.

**Running this script changes your public status immediately.** Set `VK_TOKEN` to a user token with permission to call [status.set](https://dev.vk.com/ru/method/status.set).

```sh
node index.ts
```

Use `node index.ts --help` or `-h` for offline help. Other arguments stop the script before it contacts VK.

Updates wait two seconds after confirmation. Ctrl+C or an error stops the loop and leaves the last status in place.

Run offline tests with `node --test` on Node.js 26, or `npm ci && npm test` to include strict type checks.
