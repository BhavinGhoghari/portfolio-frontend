import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { messages } = body;

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    // Check if API key is provided
    if (!apiKey) {
      return NextResponse.json({
        reply:
          "Sorry, the Gemini API key is missing. Please add GEMINI_API_KEY to your .env.local file in the frontend folder.",
      });
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    // Get the last user message
    const lastUserMessage =
      messages.filter((m: any) => m.role === "user").pop()?.content || "";

    // Initialize the model with a supported version
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    // System instruction equivalent by prepending context
    const contextPrompt = `You are a helpful AI assistant for Bhavin Ghoghari's portfolio website. 
    Bhavin is a MERN Stack Developer proficient in React, Node.js, Express, MongoDB, and Next.js.
    Always be extremely polite and concise. Here is the user's latest message: "${lastUserMessage}"`;

    const result = await model.generateContent(contextPrompt);
    const reply = result.response.text();

    return NextResponse.json({ reply });
  } catch (error: any) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Failed to process chat request.", details: error.message },
      { status: 500 },
    );
  }
}
