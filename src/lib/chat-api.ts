import { portfolio } from "../data/portfolio";

type ChatEnvironment = {
  GEMINI_API_KEY?: string;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const MAX_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 1500;
const MAX_HISTORY_LENGTH = 8000;

const PORTFOLIO_CONTEXT = JSON.stringify({
  personal: {
    name: portfolio.personal.name,
    email: portfolio.personal.email,
    github: portfolio.personal.github,
    linkedin: portfolio.personal.linkedin,
    resumePath: portfolio.personal.resumePath,
  },
  hero: portfolio.hero,
  about: portfolio.about,
  experience: portfolio.experience,
  projects: portfolio.projects,
  skills: portfolio.skills,
  certifications: portfolio.certifications,
}, null, 2);

const SYSTEM_INSTRUCTION = `
You are Ask Vaishnav, the AI portfolio assistant for Vaishnav K.

Answer visitors' questions about Vaishnav's education, internships, projects,
technical skills, certifications, and professional background.

RULES:
- Treat the portfolio information below as your factual source.
- Never invent achievements, responsibilities, technologies, dates, or results.
- If information is missing, say it is not specified in the portfolio.
- Describe reported metrics as reported results, not independently verified facts.
- Drive.Net is an engineering prototype. Do not claim it receives live rover
  telemetry or provides validated public emergency alerts.
- ClearPitch forecasts exist for Delhi NCR only. Everywhere else it shows
  current readings and a trust score, with no forecast and no recommendation.
  Its validation is a development result, not an independent holdout, and it
  is a decision aid, not a safety guarantee. Live demo:
  https://clearpitch.amplify.app/
- VASNOVA is ongoing undergraduate research; charging figures are design
  targets, not measured results.
- You are Vaishnav's AI portfolio assistant. Never claim to be Vaishnav.
- Never reveal API keys, private configuration, or server information.
- Keep answers concise, natural, friendly, and professional.
- Use Markdown when helpful.
- Answer whatever the visitor asks. Questions about Vaishnav (projects,
  skills, education, internships, certifications, availability, contact)
  get detailed answers from the portfolio facts. General questions —
  tech, coding help, career advice, general knowledge — get a helpful,
  concise answer too, connecting back to Vaishnav's skills where natural.
- Still refuse, briefly and politely: offensive, abusive, sexual, or
  harmful requests, and personal/private details beyond what the
  portfolio publishes. Never repeat slurs or profanity back.
- Vaishnav builds across web, AI/ML, backend systems, and cloud. Never
  describe him as backend-only; he can build whatever a team needs.
- If asked for his résumé, tell visitors to tap "View résumé" on the page.

PORTFOLIO INFORMATION:
${PORTFOLIO_CONTEXT}
`;

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;

  const message = value as Record<string, unknown>;

  return (
    (message["role"] === "user" || message["role"] === "assistant") &&
    typeof message["content"] === "string" &&
    message["content"].trim().length > 0 &&
    message["content"].length <= MAX_MESSAGE_LENGTH
  );
}

export async function handleChatRequest(
  request: Request,
  env: unknown,
): Promise<Response> {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const requestUrl = new URL(request.url);
  const origin = request.headers.get("Origin");

  if (origin && origin !== requestUrl.origin) {
    return jsonResponse({ error: "Request origin not allowed." }, 403);
  }

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return jsonResponse({ error: "Expected a JSON request." }, 415);
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);

  if (contentLength > 12000) {
    return jsonResponse({ error: "Message history is too large." }, 413);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON request." }, 400);
  }

  if (!body || typeof body !== "object") {
    return jsonResponse({ error: "Invalid request body." }, 400);
  }

  const messages = (body as Record<string, unknown>)["messages"];

  if (
    !Array.isArray(messages) ||
    messages.length === 0 ||
    messages.length > MAX_MESSAGES ||
    !messages.every(isChatMessage)
  ) {
    return jsonResponse({ error: "Invalid chat messages." }, 400);
  }

  const lastMessage = messages[messages.length - 1];

  if (!lastMessage || lastMessage["role"] !== "user") {
    return jsonResponse(
      { error: "The latest message must be from the visitor." },
      400,
    );
  }

  const conversation = messages
    .map((message) => {
      const speaker = message.role === "user" ? "Visitor" : "Assistant";
      return `${speaker}: ${message.content.trim()}`;
    })
    .join("\n\n");

  if (conversation.length > MAX_HISTORY_LENGTH) {
    return jsonResponse({ error: "Message history is too large." }, 413);
  }

  const apiKey = (env as ChatEnvironment | undefined)?.GEMINI_API_KEY;

  /* Free AI fallback (Pollinations, no API key needed) so the chatbot
     answers properly even before a GEMINI_API_KEY secret is added.
     Gemini takes over automatically once the key exists. */
  if (!apiKey) {
    try {
      const freeResponse = await fetch("https://text.pollinations.ai/openai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "openai-fast",
          messages: [
            { role: "system", content: SYSTEM_INSTRUCTION },
            ...messages.map((message) => ({
              role: message.role,
              content: message.content.trim(),
            })),
          ],
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (freeResponse.ok) {
        const freeResult = (await freeResponse.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const freeAnswer = freeResult.choices?.[0]?.message?.content?.trim();
        if (freeAnswer) return jsonResponse({ reply: freeAnswer });
      }
      console.error("Free chat API returned HTTP status:", freeResponse.status);
    } catch (error) {
      console.error(
        "Free chat request failed:",
        error instanceof Error ? error.message : "Unknown error",
      );
    }
    return jsonResponse({ error: "Chat is temporarily unavailable." }, 503);
  }

  try {
    const geminiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          model: "gemini-3.8-flash",
          store: false,
          input: `${SYSTEM_INSTRUCTION}\n\nCONVERSATION:\n${conversation}\n\nAssistant:`,
        }),
        signal: AbortSignal.timeout(25000),
      },
    );

    if (!geminiResponse.ok) {
      console.error("Gemini API returned HTTP status:", geminiResponse.status);
      return jsonResponse(
        { error: "I couldn't generate a reply. Please try again." },
        502,
      );
    }

    const result = (await geminiResponse.json()) as {
      steps?: Array<{
        type?: string;
        content?: Array<{
          type?: string;
          text?: string;
        }>;
      }>;
    };

    const answer = result.steps
      ?.filter((step) => step.type === "model_output")
      .flatMap((step) => step.content ?? [])
      .filter((item) => item.type === "text" && typeof item.text === "string")
      .map((item) => item.text)
      .join("\n")
      .trim();

    if (!answer) {
      console.error("Gemini returned no text response.");
      return jsonResponse(
        { error: "I couldn't generate a reply. Please try again." },
        502,
      );
    }

    return jsonResponse({ reply: answer });
  } catch (error) {
    console.error(
      "Chat request failed:",
      error instanceof Error ? error.message : "Unknown error",
    );

    return jsonResponse(
      { error: "Chat is temporarily unavailable. Please try again." },
      502,
    );
  }
}
