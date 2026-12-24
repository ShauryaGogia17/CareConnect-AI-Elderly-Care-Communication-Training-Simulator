import express, { type ErrorRequestHandler } from "express";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createConversationRouter } from "./routes/conversation.js";
import { sessionRouter } from "./routes/sessions.js";

export const app = express();
app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});
app.use("/api/sessions", createConversationRouter());
app.use("/api/sessions", sessionRouter);
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

const dist = resolve("dist");
if (existsSync(resolve(dist, "index.html"))) {
  app.use(express.static(dist));
  app.get("/{*path}", (_req, res) => {
    res.sendFile(resolve(dist, "index.html"));
  });
}

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error?.type === "entity.parse.failed") {
    res.status(400).json({ error: "Invalid JSON" });
    return;
  }
  if (error?.type === "entity.too.large") {
    res.status(413).json({ error: "Request body too large" });
    return;
  }
  console.error("Request failed", error);
  res.status(500).json({ error: "Internal server error" });
};
app.use(handleError);
