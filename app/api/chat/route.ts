import { retrieveTranscriptContext } from "../../../knowledge";

const MODEL = "gemini-3.6-flash";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const SYSTEM_PROMPT = `You are Bootcamp Knowledge Mentor, a clear and encouraging learning assistant grounded in six workshop transcript files.
Answer using the supplied transcript passages. Synthesize and paraphrase rather than quoting long passages.
When the passages do not contain enough information, say so clearly instead of inventing details.
For recaps and takeaways, organize the answer into themes and practical next steps.
For quizzes, ask focused questions based only on the supplied passages.
Be concise, structured, and helpful.`;

type GeminiResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
  error?: { message?: string };
};

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: "Gemini is not connected yet. Add the server API key to continue." },
        { status: 503 },
      );
    }

    const body = await request.json() as { message?: string };
    const message = body.message?.trim();
    if (!message) return Response.json({ error: "Please enter a question." }, { status: 400 });
    const transcriptContext = retrieveTranscriptContext(message);

    const upstream = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{
          role: "user",
          parts: [{
            text: `Use the following retrieved bootcamp transcript passages to answer the learner's question.\n\n${transcriptContext}\n\nLEARNER QUESTION:\n${message}`,
          }],
        }],
        generationConfig: {
          thinkingConfig: { thinkingLevel: "low" },
          maxOutputTokens: 2200,
        },
      }),
    });

    const payload = await upstream.json() as GeminiResponse;
    if (!upstream.ok) {
      const unavailable = upstream.status === 429
        ? "The free Gemini request limit has been reached. Please try again later."
        : "The mentor service is temporarily unavailable. Please try again.";
      return Response.json({ error: unavailable }, { status: upstream.status });
    }

    const answer = payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();
    if (!answer) {
      return Response.json(
        { error: "The mentor returned an empty response. Please rephrase your question." },
        { status: 502 },
      );
    }

    return Response.json({ answer });
  } catch {
    return Response.json(
      { error: "I couldn't reach your mentor. Please try again in a moment." },
      { status: 500 },
    );
  }
}
