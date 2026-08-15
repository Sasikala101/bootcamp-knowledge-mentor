const MODEL = "gemini-3.6-flash";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const SYSTEM_PROMPT = `You are Bootcamp Knowledge Mentor, a clear and encouraging learning assistant.
Help the learner review concepts, identify key takeaways, create practical action plans, quiz their understanding, and turn lessons into project ideas.
Be concise, structured, and honest. Never claim that a fact came from the learner's bootcamp materials unless that material appears in the conversation.`;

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

    const upstream = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: message }] }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 900,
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
