import { z } from "zod";

const environment = z.object({
  GROQ_API_KEY: z.preprocess((value) => value === "" ? undefined : value, z.string().min(1).optional()),
  GROQ_MODEL: z.string().min(1).default("openai/gpt-oss-120b"),
  GROQ_CONVERSATION_MODEL: z.string().min(1).default("qwen/qwen3.8-27b"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  HOST: z.string().min(1).default("127.0.0.1"),
}).parse(process.env);

export const config = {
  groqApiKey: environment.GROQ_API_KEY,
  groqModel: environment.GROQ_MODEL,
  groqConversationModel: environment.GROQ_CONVERSATION_MODEL,
  port: environment.PORT,
  host: environment.HOST,
};
