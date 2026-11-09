import { getEnv } from "./env.server";

export class UserFacingError extends Error {}

const PLACEHOLDER_KEYS = new Set(["", "your_deepseek_api_key_here", "sk-xxx"]);

export function getModel(): string {
  return getEnv("DEEPSEEK_MODEL") || "deepseek-chat";
}

/**
 * Calls the DeepSeek chat completions API (OpenAI-compatible) in JSON mode
 * and returns the parsed object.
 */
export async function chatJSON(opts: {
  system: string;
  user: string;
  maxTokens?: number;
}): Promise<unknown> {
  const apiKey = getEnv("DEEPSEEK_API_KEY");
  if (!apiKey || PLACEHOLDER_KEYS.has(apiKey)) {
    throw new UserFacingError(
      "DeepSeek API key is not configured. Add DEEPSEEK_API_KEY to the .env file in the project root, then try again.",
    );
  }

  const baseUrl = (getEnv("DEEPSEEK_BASE_URL") || "https://api.deepseek.com")
    .replace(/\/+$/, "");

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: getModel(),
        temperature: 0,
        max_tokens: opts.maxTokens ?? 8000,
        response_format: { type: "json_object" },
        stream: false,
        messages: [
          { role: "system", content: opts.system },
          { role: "user", content: opts.user },
        ],
      }),
      signal: AbortSignal.timeout(180_000),
    });
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new UserFacingError(
        "The model took too long to respond. Please try again.",
      );
    }
    throw new UserFacingError(
      "Could not reach the DeepSeek API. Check your internet connection and try again.",
    );
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error(`[deepseek] HTTP ${res.status}: ${body.slice(0, 500)}`);
    const messages: Record<number, string> = {
      401: "DeepSeek rejected the API key. Check DEEPSEEK_API_KEY in your .env file.",
      402: "Your DeepSeek account has insufficient balance. Top up at platform.deepseek.com and retry.",
      422: "DeepSeek rejected the request parameters. Check DEEPSEEK_MODEL in your .env file.",
      429: "DeepSeek rate limit reached. Wait a moment and try again.",
    };
    throw new UserFacingError(
      messages[res.status] ??
        `DeepSeek returned an error (HTTP ${res.status}). Please try again shortly.`,
    );
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string }; finish_reason?: string }[];
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new UserFacingError("The model returned an empty response. Please retry.");
  }

  try {
    return JSON.parse(stripFences(content));
  } catch {
    console.error("[deepseek] Unparseable JSON:", content.slice(0, 500));
    throw new UserFacingError(
      data.choices?.[0]?.finish_reason === "length"
        ? "The analysis was cut off because the documents are very long. Try shortening the job description."
        : "The model returned malformed output. Please retry.",
    );
  }
}

function stripFences(s: string): string {
  return s.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
}
