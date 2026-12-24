import { Router } from "express";
import { z } from "zod";
import {
  ConversationUnavailable, generateMargaretReply, type ReplyGenerator,
} from "../services/conversation.js";
import { escalationMessage, explicitDistress } from "../services/wellbeing.js";
import { addExchange, getSession, updateStatus } from "../services/sessions.js";

const inputSchema = z.object({ text: z.string().trim().min(1).max(4000) });
const requestIdSchema = z.string().uuid();

export function createConversationRouter(generate: ReplyGenerator = generateMargaretReply) {
  const router = Router();
  const pending = new Set<string>();

  router.post("/:id/conversation", async (req, res) => {
    const input = inputSchema.safeParse(req.body);
    if (!input.success) {
      res.status(400).json({ error: "Text must contain 1 to 4000 characters" });
      return;
    }
    const id = req.params.id;
    const session = getSession(id);
    if (!session) {
      res.status(404).json({ error: "Session not found" });
      return;
    }
    const header = req.get("Idempotency-Key");
    const requestId = header ? requestIdSchema.safeParse(header) : null;
    if (requestId && !requestId.success) {
      res.status(400).json({ error: "Invalid request identifier" });
      return;
    }
    const key = requestId?.success ? requestId.data : undefined;
    if (key && session.escalationRequestId === key) {
      res.json({ escalation: { message: escalationMessage }, session });
      return;
    }
    if (key) {
      const index = session.messages.findIndex((message) => message.role === "student" && message.requestId === key);
      if (index !== -1) {
        const student = session.messages[index];
        const reply = session.messages[index + 1];
        if (student?.text !== input.data.text || reply?.role !== "margaret") {
          res.status(409).json({ error: "Request identifier was already used" });
          return;
        }
        res.json({ reply: reply.text, session });
        return;
      }
    }
    if (session.status !== "active") {
      res.status(409).json({ error: "Session is inactive or a reply is in progress" });
      return;
    }
    const escalate = () => {
      if (key) session.escalationRequestId = key;
      updateStatus(session, "escalated");
      res.json({ escalation: { message: escalationMessage }, session });
    };
    if (explicitDistress(input.data.text)) {
      escalate();
      return;
    }
    if (pending.has(id)) {
      res.status(409).json({ error: "A reply is already in progress" });
      return;
    }
    pending.add(id);
    try {
      const revision = session.revision;
      const previous = session.behaviourHistory.at(-1)?.assessment ?? null;
      const { reply, memory, behaviour, safety } = await generate(
        [...session.messages], input.data.text, [...session.memory], previous,
      );
      if (getSession(id) !== session || session.status !== "active" || session.revision !== revision) {
        res.status(409).json({ error: "Session changed while generating the reply" });
        return;
      }
      if (safety === "pause") {
        escalate();
        return;
      }
      addExchange(session, input.data.text, reply, memory, behaviour, key);
      res.status(201).json({ reply, session });
    } catch (error) {
      if (error instanceof ConversationUnavailable) {
        res.status(503).json({ error: "AI provider is not configured" });
      } else {
        res.status(502).json({ error: "Unable to generate a reply. Please try again." });
      }
    } finally {
      pending.delete(id);
    }
  });
  return router;
}
