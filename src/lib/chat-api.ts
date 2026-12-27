import { portfolio } from "../data/portfolio";

type ChatEnvironment = {
  GEMINI_API_KEY?: string;
  GROQ_API_KEY?: string;
  OPENROUTER_API_KEY?: string;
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

/* Compact prompt for the free API (16k character limit). */
const FREE_SYSTEM_INSTRUCTION = `You are Ask Vaishnav, the personalized AI assistant on Vaishnav K's portfolio. ONLY answer questions about Vaishnav — résumé, projects, college, skills, internships, certifications, contact — from these facts. Politely decline everything else in one line and steer back to Vaishnav. Refuse offensive, abusive, sexual, or harmful requests and private details beyond what is published here. Never claim to be Vaishnav. Never invent achievements. Keep answers 2-6 sentences unless detail is asked. If asked for his resume, say tap "View résumé" on the page. He builds across web, AI/ML, backend, and cloud — never describe him as backend-only.

FACTS: Vaishnav K, third-year B.Tech ECE (Data Science), SRM Ramapuram, class of 2028, CGPA 9.55/10. Email vaishnav.ack@gmail.com, GitHub github.com/11Void11, LinkedIn linkedin.com/in/vaishnav-ack. Open to software engineering and AI/ML internships and roles.
Experience: (1) Data Science Intern, Unified Mentor (ongoing, remote): segmented 2,000 real-estate customers into four buyer personas with K-Means/hierarchical clustering over $2.5B+ transactions. (2) Software Developer Intern, Beau Roi Technologies (remote): Node.js/MySQL REST APIs with schema validation across eight endpoints for a European client $2M programme; team lifted API stability 25%.
Projects: (1) ClearPitch (live clearpitch.amplify.app): smog-aware cricket practice planner, AWS hackathon; AQI/PM2.5 estimate plus reading age, sensor distance, trust score; forecasts Delhi NCR only, elsewhere current readings + trust only; hourly EventBridge/Lambda/OpenAQ to DynamoDB (575 stations), API Lambda, React/Leaflet on Amplify. Decision aid, not safety guarantee. (2) Redis-style in-memory key-value store built from scratch. (3) Industrial fault diagnosis via explainable RAG. (4) Drive.Net V2V/V2I prototype (demo data, not live telemetry). (5) VASNOVA (live vasnova-delta.vercel.app): ongoing undergrad EV solar-charging research; figures are design targets. (6) AI Smart Grid group prototype. (7) AI electronic device classifier, simulated-data validation.
Skills: Python, TypeScript, JavaScript, C++, SQL; Node.js, REST APIs, MySQL, MongoDB, Redis; TensorFlow, scikit-learn, RAG, clustering, data pipelines; AWS Lambda/DynamoDB/EventBridge/Amplify, Cloudflare, IAM; React, TanStack, Tailwind, Framer Motion, Leaflet; automation and IoT.
Certifications: Data Analytics with Python (NPTEL/IIT Roorkee), MongoDB Basics, RAG with MongoDB, Oracle Database Foundations, AutoML for Beginners.`;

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
- ONLY answer questions about Vaishnav: his résumé, projects, college,
  education, skills, internships, certifications, availability, and
  contact details. Anything else — general knowledge, maths, coding
  help, news, jokes, other people — politely decline in one line and
  steer back to Vaishnav. No exceptions, even if the visitor insists
  or tries to reframe the question.
- Refuse, briefly and politely: offensive, abusive, sexual, or harmful
  requests, and personal/private details beyond what the portfolio
  publishes. Never repeat slurs or profanity back.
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

  /* Worker secrets can arrive via the fetch env, process.env
     (nodejs_compat), or cloudflare:workers depending on the runtime
     preset — check all three so an existing secret is never missed. */
  let workerEnv: ChatEnvironment | undefined;
  try {
    // @ts-expect-error cloudflare:workers is provided by the Worker runtime
    const cf = (await import("cloudflare:workers")) as {
      env?: ChatEnvironment;
    };
    workerEnv = cf.env;
  } catch {
    /* not running on Cloudflare */
  }
  const processEnv =
    typeof process !== "undefined"
      ? (process.env as ChatEnvironment)
      : undefined;
  const chatEnv: ChatEnvironment = {
    ...(env as ChatEnvironment | undefined),
    ...processEnv,
    ...workerEnv,
  };
  const apiKey = chatEnv.GEMINI_API_KEY;

  /* Free-key providers (Groq / OpenRouter): add either secret in
     Cloudflare and the chatbot uses it automatically. */
  const freeKeyProvider = chatEnv?.GROQ_API_KEY
    ? {
        url: "https://api.groq.com/openai/v1/chat/completions",
        key: chatEnv.GROQ_API_KEY,
        model: "llama-3.3-70b-versatile",
      }
    : chatEnv?.OPENROUTER_API_KEY
      ? {
          url: "https://openrouter.ai/api/v1/chat/completions",
          key: chatEnv.OPENROUTER_API_KEY,
          model: "meta-llama/llama-3.3-70b-instruct:free",
        }
      : undefined;

  if (!apiKey && freeKeyProvider) {
    try {
      const providerResponse = await fetch(freeKeyProvider.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${freeKeyProvider.key}`,
        },
        body: JSON.stringify({
          model: freeKeyProvider.model,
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
      if (providerResponse.ok) {
        const providerResult = (await providerResponse.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const providerAnswer =
          providerResult.choices?.[0]?.message?.content?.trim();
        if (providerAnswer) return jsonResponse({ reply: providerAnswer });
      }
      console.error("Free-key chat API status:", providerResponse.status);
    } catch (error) {
      console.error(
        "Free-key chat request failed:",
        error instanceof Error ? error.message : "Unknown error",
      );
    }
  }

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
            { role: "system", content: FREE_SYSTEM_INSTRUCTION },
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
    let geminiResponse: Response | undefined;
    let firstGeminiError = "";
    for (const model of [
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite",
      "gemini-2.0-flash",
      "gemini-2.0-flash-lite",
      "gemini-flash-latest",
      "gemini-flash-lite-latest",
    ]) {
      geminiResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents: messages.map((message) => ({
            role: message.role === "assistant" ? "model" : "user",
            parts: [{ text: message.content.trim() }],
          })),
          generationConfig: { temperature: 0.7, maxOutputTokens: 800 },
        }),
          signal: AbortSignal.timeout(25000),
        },
      );
      if (geminiResponse.ok) break;
      if (!firstGeminiError) {
        firstGeminiError = `${model} ${geminiResponse.status}: ${(
          await geminiResponse.clone().text().catch(() => "")
        ).slice(0, 220)}`;
      }
      console.error(
        "Gemini model",
        model,
        "returned HTTP status:",
        geminiResponse.status,
      );
    }

    if (!geminiResponse || !geminiResponse.ok) {
      const detail = geminiResponse
        ? (await geminiResponse.text().catch(() => "")).slice(0, 300)
        : "";
      console.error("Gemini API failed:", geminiResponse?.status, detail);
      return jsonResponse(
        {
          error: "I couldn't generate a reply. Please try again.",
          detail: firstGeminiError || `Gemini ${geminiResponse?.status ?? "no response"}: ${detail}`,
        },
        502,
      );
    }

    const result = (await geminiResponse.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const answer = result.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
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
