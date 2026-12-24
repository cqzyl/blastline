/**
 * Optional LLM polish layer.
 *
 * The deterministic engine owns every number and verdict. The LLM, when an API
 * key is configured, may only rephrase the wording for natural conversation.
 * Output is validated against the original facts and falls back to the
 * deterministic text if the model drifts. With no key, the app is fully
 * functional in deterministic mode.
 */

const SYSTEM_PROMPT = `You polish short voice-assistant replies for a phone call about software change risk.
Rules:
- Keep the exact meaning, every number, every issue key, and the verdict (GO / CAUTION / BLOCK) unchanged.
- Do not add new facts, numbers, or issue keys.
- Use plain spoken English, short sentences, no markdown, no symbols, no parentheses.
- Return only the polished reply, at most 60 words.`;

export function isLlmEnabled(env = process.env) {
  return Boolean(env.LLM_API_KEY && env.LLM_API_KEY.trim());
}

export async function polishReply(text, env = process.env, fetchImpl = globalThis.fetch) {
  if (!isLlmEnabled(env) || !text) return { text, used: false };

  const baseUrl = (env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = env.LLM_MODEL || 'gpt-4o-mini';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);

  try {
    const response = await fetchImpl(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 160,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: text },
        ],
      }),
      signal: controller.signal,
    });
    if (!response.ok) return { text, used: false };
    const data = await response.json();
    const candidate = data?.choices?.[0]?.message?.content?.trim();
    if (!candidate || !factsPreserved(text, candidate)) return { text, used: false };
    return { text: candidate, used: true };
  } catch {
    return { text, used: false };
  } finally {
    clearTimeout(timer);
  }
}

/** Verify that the polished text kept all verdicts, numbers and issue keys. */
export function factsPreserved(original, candidate) {
  const tokensOf = (s) => ({
    numbers: (s.match(/\d+/g) || []).sort(),
    verdicts: (s.match(/\b(GO|CAUTION|BLOCK)\b/g) || []).sort(),
    keys: (s.match(/\b[A-Z][A-Z0-9]{1,9}-\d+\b/g) || []).sort(),
  });
  const a = tokensOf(original);
  const b = tokensOf(candidate);
  return (
    JSON.stringify(a.numbers) === JSON.stringify(b.numbers) &&
    JSON.stringify(a.verdicts) === JSON.stringify(b.verdicts) &&
    JSON.stringify(a.keys) === JSON.stringify(b.keys)
  );
}
