const ENDPOINT = "https://agent-prod.studio.lyzr.ai/v3/inference/chat/";
const AGENT_ID = "6a7a091f9551b4349b615e17";

function extractAnswer(payload: unknown): string | null {
  if (typeof payload === "string") return payload;
  if (!payload || typeof payload !== "object") return null;
  const data = payload as Record<string, unknown>;
  for (const key of ["response", "answer", "message", "content", "output", "result"]) {
    const value = data[key];
    if (typeof value === "string") return value;
    if (value && typeof value === "object") {
      const nested = extractAnswer(value);
      if (nested) return nested;
    }
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.LYZR_API_KEY;
    if (!apiKey) return Response.json({ error: "The mentor is not connected yet. Add the server API key to continue." }, { status: 503 });

    const body = await request.json() as { message?: string; sessionId?: string };
    const message = body.message?.trim();
    if (!message) return Response.json({ error: "Please enter a question." }, { status: 400 });

    const upstream = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({
        user_id: "sasikala.mettela@gmail.com",
        agent_id: AGENT_ID,
        session_id: body.sessionId || `${AGENT_ID}-web`,
        message,
      }),
    });

    const raw = await upstream.text();
    let payload: unknown = raw;
    try { payload = JSON.parse(raw); } catch { /* plain-text response */ }
    if (!upstream.ok) return Response.json({ error: "The mentor service is temporarily unavailable. Please try again." }, { status: upstream.status });

    const answer = extractAnswer(payload);
    if (!answer) return Response.json({ error: "The mentor returned an empty response. Please rephrase your question." }, { status: 502 });
    return Response.json({ answer });
  } catch {
    return Response.json({ error: "I couldn't reach your mentor. Please try again in a moment." }, { status: 500 });
  }
}
