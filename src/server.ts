import { createApp } from "./app.js";

const port = Number.parseInt(process.env.PORT ?? "4600", 10);
const host = process.env.HOST ?? "0.0.0.0";
const app = createApp();

app.listen(port, host, () => {
  console.info(JSON.stringify({
    timestamp: new Date().toISOString(),
    event: "server.started",
    host,
    port,
    mode: "local-simulation",
    executionEnabled: false
  }));
});
