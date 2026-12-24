import { Router } from "express";
import { z } from "zod";
import {
  addMessage, clearHistory, createSession, deleteSession, getSession, updateStatus,
} from "../services/sessions.js";
import { evaluateSession, generateEvaluation, type EvaluationGenerator } from "../services/evaluation.js";

export function createSessionRouter(generate: EvaluationGenerator = generateEvaluation) {
  const sessionRouter = Router();
  const messageInput = z.object({ text: z.string().trim().min(1).max(4000) });

  sessionRouter.post("/", (req, res) => {
    res.status(201).json(createSession(req.body?.scenarioOpening === true));
  });

  sessionRouter.get("/:id", (req, res) => {
    const session = getSession(req.params.id);
    if (!session) {
      res.status(404).json({ error: "Session not found" });
      return;
    }
    res.json(session);
  });

  sessionRouter.post("/:id/messages", (req, res) => {
    const input = messageInput.safeParse(req.body);
    if (!input.success) {
      res.status(400).json({ error: "Text must contain 1 to 4000 characters" });
      return;
    }
    const session = getSession(req.params.id);
    if (!session) {
      res.status(404).json({ error: "Session not found" });
      return;
    }
    if (session.status !== "active") {
      res.status(409).json({ error: "Session must be active" });
      return;
    }
    res.status(201).json(addMessage(session, input.data.text));
  });

  for (const action of ["pause", "resume", "end"] as const) {
    sessionRouter.post(`/:id/${action}`, async (req, res) => {
      const session = getSession(req.params.id);
      if (!session) {
        res.status(404).json({ error: "Session not found" });
        return;
      }
      if (action === "end" && session.status === "ended") {
        await evaluateSession(session, generate);
        res.json(session);
        return;
      }
      if ((action === "pause" && session.status === "paused") ||
          (action === "resume" && session.status === "active")) {
        res.json(session);
        return;
      }
      if (session.status === "ended" ||
          (action === "pause" && session.status !== "active") ||
          (action === "resume" && session.status !== "paused")) {
        res.status(409).json({ error: "Action is unavailable for this session status" });
        return;
      }
      updateStatus(session, action === "pause" ? "paused" : action === "resume" ? "active" : "ended");
      if (action === "end") await evaluateSession(session, generate);
      res.json(session);
    });
  }

  sessionRouter.delete("/:id", (req, res) => {
    if (!deleteSession(req.params.id)) {
      res.status(404).json({ error: "Session not found" });
      return;
    }
    res.status(204).end();
  });

  sessionRouter.delete("/:id/history", (req, res) => {
    const session = getSession(req.params.id);
    if (!session) {
      res.status(404).json({ error: "Session not found" });
      return;
    }
    res.json(clearHistory(session));
  });

  sessionRouter.post("/:id/feedback", async (req, res) => {
    const session = getSession(req.params.id);
    if (!session) {
      res.status(404).json({ error: "Session not found" });
      return;
    }
    if (session.status !== "ended" || session.wasEscalated ||
        !session.messages.some((message) => message.role === "student")) {
      res.status(409).json({ error: "Feedback is unavailable for this session" });
      return;
    }
    await evaluateSession(session, generate);
    res.json(session);
  });

  return sessionRouter;
}

export const sessionRouter = createSessionRouter();
