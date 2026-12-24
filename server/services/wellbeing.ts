export const escalationMessage =
  "Let's pause this activity. If you're feeling distressed, please speak with your trainer or supervisor. Your wellbeing matters. You can end or restart the session when you're ready.";

// Explicit statements can pause the activity even if the AI is unavailable.
// Ambiguous expressions are evaluated using conversation context.
export function explicitDistress(text: string): boolean {
  const normalized = text.trim().replace(/[’‘]/g, "'");
  if (/^(?:if i (?:say|said|were)|hypothetically\b)/i.test(normalized)) return false;
  return /\b(?:i(?:'m| am) (?:having (?:a |an )?(?:panic attack|panic episode)|panicking|in (?:a state of )?panic|(?:really )?overwhelmed)|i (?:feel|am feeling) (?:really )?overwhelmed|i (?:cannot|can't|am unable to) continue (?:this |the )?(?:simulation|activity|session|exercise)|i (?:cannot|can't) do this|i feel like crying|i(?:'m| am) crying)\b/i.test(normalized);
}
