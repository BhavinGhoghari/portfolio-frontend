import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const FALLBACK_MODELS = [
  "gemini-flash-lite-latest",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
  "gemini-flash-latest",
];

const EXCLUDED_MODEL_PARTS = [
  "tts",
  "image",
  "nano-banana",
  "lyria",
  "transcribe",
  "robotics",
  "computer-use",
  "omni",
  "deep-research",
  "antigravity",
];

let cachedModels: { models: string[]; expiresAt: number } | null = null;
let cachedContext: { text: string; expiresAt: number } | null = null;

async function fetchJsonWithTimeout(url: string, timeoutMs = 3000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function getPortfolioContext(): Promise<string> {
  if (cachedContext && Date.now() < cachedContext.expiresAt) {
    return cachedContext.text;
  }

  const [profileRes, skillsRes, projectsRes, expRes] = await Promise.all([
    fetchJsonWithTimeout(`${API_URL}/profile`),
    fetchJsonWithTimeout(`${API_URL}/skills`),
    fetchJsonWithTimeout(`${API_URL}/projects`),
    fetchJsonWithTimeout(`${API_URL}/experience`),
  ]);

  const profile = profileRes?.profile;
  const skills: any[] = skillsRes?.skills || [];
  const projects: any[] = projectsRes?.projects || [];
  const experiences: any[] = expRes?.experiences || [];

  const lines: string[] = [];

  if (profile) {
    lines.push("Profile:");
    lines.push("- Name: Bhavin");
    if (profile.tagline) lines.push(`- Role/Tagline: ${profile.tagline}`);
    if (profile.bio) lines.push(`- Bio: ${profile.bio}`);
    if (profile.location) lines.push(`- Location: ${profile.location}`);
    lines.push(
      `- Availability: ${profile.available ? "Available for work/opportunities" : "Currently not available"}`,
    );
    if (profile.email) lines.push(`- Email: ${profile.email}`);
    if (profile.github) lines.push(`- GitHub: ${profile.github}`);
    if (profile.linkedin) lines.push(`- LinkedIn: ${profile.linkedin}`);
    if (profile.twitter) lines.push(`- Twitter: ${profile.twitter}`);
    if (profile.resume) lines.push(`- Resume: ${profile.resume}`);
  } else {
    lines.push(
      "Profile: Bhavin is a MERN Stack Developer from Surat, Gujarat, India proficient in React, Node.js, Express, MongoDB, and Next.js.",
    );
  }

  if (skills.length > 0) {
    const skillList = skills
      .map((s) => `${s.name}${s.category ? ` (${s.category})` : ""}`)
      .join(", ");
    lines.push(`Skills: ${skillList}`);
  }

  if (projects.length > 0) {
    lines.push("Projects:");
    for (const p of projects.slice(0, 10)) {
      const tags = Array.isArray(p.tags) && p.tags.length ? ` [${p.tags.join(", ")}]` : "";
      const links = [p.liveUrl && `Live: ${p.liveUrl}`, p.githubUrl && `GitHub: ${p.githubUrl}`]
        .filter(Boolean)
        .join(", ");
      lines.push(
        `- ${p.title} (${p.status || "live"})${tags}: ${p.description}${links ? ` (${links})` : ""}`,
      );
    }
  }

  if (experiences.length > 0) {
    lines.push("Experience:");
    for (const e of experiences.slice(0, 6)) {
      const period = e.current ? "Present" : e.endDate ? new Date(e.endDate).getFullYear() : "";
      const start = e.startDate ? new Date(e.startDate).getFullYear() : "";
      lines.push(
        `- ${e.role} at ${e.company} (${e.type || "role"}${e.location ? `, ${e.location}` : ""}${start ? `, ${start}-${period}` : ""}): ${e.description || ""}`,
      );
    }
  }

  const contextText = lines.join("\n");
  if (profile || skills.length > 0 || projects.length > 0 || experiences.length > 0) {
    cachedContext = { text: contextText, expiresAt: Date.now() + 5 * 60 * 1000 };
  }
  return contextText;
}

async function getAvailableModels(apiKey: string): Promise<string[]> {
  if (cachedModels && Date.now() < cachedModels.expiresAt) {
    return cachedModels.models;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      { signal: controller.signal, cache: "no-store" },
    );
    clearTimeout(timer);

    if (!res.ok) return FALLBACK_MODELS;

    const data = await res.json();
    const availableIds: string[] = (data.models || [])
      .filter((m: any) =>
        m.supportedGenerationMethods?.includes("generateContent"),
      )
      .map((m: any) => String(m.name || "").replace(/^models\//, ""))
      .filter(
        (id: string) =>
          id.startsWith("gemini-") &&
          !EXCLUDED_MODEL_PARTS.some((part) => id.includes(part)),
      );

    const availableSet = new Set(availableIds);
    const prioritized = FALLBACK_MODELS.filter((id) => availableSet.has(id));
    const extraFlash = availableIds.filter(
      (id) => id.includes("flash") && !prioritized.includes(id),
    );
    const models = [...prioritized, ...extraFlash];

    if (models.length > 0) {
      cachedModels = { models, expiresAt: Date.now() + 10 * 60 * 1000 };
      return models;
    }
  } catch {
    // Fall back to static list if listing models fails
  }

  return FALLBACK_MODELS;
}

const isTransientError = (err: any) => {
  const status = err?.status ?? err?.response?.status;
  const msg = String(err?.message || "").toLowerCase();
  return (
    status === 503 ||
    status === 429 ||
    msg.includes("503") ||
    msg.includes("429") ||
    msg.includes("high demand") ||
    msg.includes("service unavailable") ||
    msg.includes("overloaded")
  );
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { messages } = body;

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    // Check if API key is provided
    if (!apiKey) {
      return NextResponse.json({
        reply:
          "Sorry, the Gemini API key is missing. Please add GEMINI_API_KEY to your environment variables.",
      });
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    // Get the last user message
    const lastUserMessage = Array.isArray(messages)
      ? messages.filter((m: any) => m.role === "user").pop()?.content || ""
      : "";

    if (!lastUserMessage.trim()) {
      return NextResponse.json(
        { error: "Message is required." },
        { status: 400 },
      );
    }

    const portfolioContext = await getPortfolioContext();

    const conversationHistory = Array.isArray(messages)
      ? messages
        .slice(-6)
        .map(
          (m: any) =>
            `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`,
        )
        .join("\n")
      : `User: ${lastUserMessage}`;

    // System instruction equivalent by prepending context
    const contextPrompt = `You are a helpful AI assistant for Bhavin's portfolio website.
Use the portfolio details below to answer questions accurately, politely, and concisely in natural conversational sentences. If the user sends a greeting (like "hi" or "hello"), greet them warmly and briefly mention that you can help with Bhavin's skills, projects, experience, or contact details. If a question asks for something not listed below, say you don't have that detail and suggest reaching out to Bhavin via the Contact section.

${portfolioContext}

Conversation:
${conversationHistory}
User's latest message: "${lastUserMessage}"`;

    const modelCandidates = await getAvailableModels(apiKey);
    let lastError: any = null;
    let sawTransientError = false;

    for (const modelName of modelCandidates) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const model = genAI.getGenerativeModel({ model: modelName });
          const result = await model.generateContent(contextPrompt);
          const reply = result.response.text();
          return NextResponse.json({ reply });
        } catch (err: any) {
          lastError = err;
          if (isTransientError(err)) {
            sawTransientError = true;
            if (attempt === 0) await sleep(500);
            continue;
          }
          // Skip immediately to next candidate on 404/model errors; fail fast on auth errors
          const status = err?.status ?? err?.response?.status;
          if (status === 401 || status === 403) {
            return NextResponse.json(
              { error: "AI service authentication failed.", details: err.message },
              { status: 500 },
            );
          }
          break;
        }
      }
    }

    console.error("Chat API error after fallbacks:", lastError);

    if (sawTransientError) {
      return NextResponse.json({
        reply:
          "The AI assistant is currently experiencing high traffic. Please try again in a few seconds, or reach out to Bhavin directly via the Contact section!",
      });
    }

    return NextResponse.json(
      {
        error: "Failed to process chat request.",
        details: lastError?.message || "Unknown error",
      },
      { status: 500 },
    );
  } catch (error: any) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Failed to process chat request.", details: error.message },
      { status: 500 },
    );
  }
}
