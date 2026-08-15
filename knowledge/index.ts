import session1 from "./transcripts/session-1.txt?raw";
import session2 from "./transcripts/session-2.txt?raw";
import session3 from "./transcripts/session-3.txt?raw";
import session4 from "./transcripts/session-4.txt?raw";
import session5 from "./transcripts/session-5.txt?raw";
import session6 from "./transcripts/session-6.txt?raw";

type Chunk = {
  id: string;
  session: number;
  text: string;
  terms: Set<string>;
};

const SOURCE_TEXTS = [session1, session2, session3, session4, session5, session6];
const STOP_WORDS = new Set([
  "about", "after", "again", "also", "and", "are", "because", "been", "before",
  "being", "but", "can", "could", "did", "does", "doing", "for", "from", "had",
  "has", "have", "here", "how", "into", "its", "just", "like", "more", "most",
  "not", "now", "our", "out", "over", "really", "should", "some", "that", "the",
  "their", "them", "then", "there", "these", "they", "thing", "this", "those",
  "through", "very", "want", "was", "were", "what", "when", "where", "which",
  "who", "will", "with", "would", "you", "your",
]);

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((term) => term.length > 2 && !STOP_WORDS.has(term));
}

function chunkText(text: string, session: number): Chunk[] {
  const normalized = text.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
  const chunks: Chunk[] = [];
  const size = 1800;
  const overlap = 250;

  for (let start = 0, index = 0; start < normalized.length; start += size - overlap, index += 1) {
    let end = Math.min(start + size, normalized.length);
    if (end < normalized.length) {
      const boundary = normalized.lastIndexOf(" ", end);
      if (boundary > start + 1000) end = boundary;
    }
    const chunk = normalized.slice(start, end).trim();
    if (chunk) {
      chunks.push({
        id: `session-${session}-chunk-${index + 1}`,
        session,
        text: chunk,
        terms: new Set(tokenize(chunk)),
      });
    }
    if (end === normalized.length) break;
    start = end - (size - overlap);
  }

  return chunks;
}

const CHUNKS = SOURCE_TEXTS.flatMap((text, index) => chunkText(text, index + 1));
const DOCUMENT_FREQUENCY = new Map<string, number>();
for (const chunk of CHUNKS) {
  for (const term of chunk.terms) {
    DOCUMENT_FREQUENCY.set(term, (DOCUMENT_FREQUENCY.get(term) || 0) + 1);
  }
}

function scoreChunk(chunk: Chunk, queryTerms: string[]): number {
  let score = 0;
  for (const term of queryTerms) {
    if (!chunk.terms.has(term)) continue;
    const frequency = DOCUMENT_FREQUENCY.get(term) || 1;
    score += Math.log((CHUNKS.length + 1) / frequency) + 1;
  }
  return score;
}

function representativeChunks(): Chunk[] {
  return SOURCE_TEXTS.flatMap((_, index) => {
    const session = index + 1;
    const candidates = CHUNKS.filter((chunk) => chunk.session === session);
    const positions = [0.25, 0.58, 0.86];
    return positions.map((position) => candidates[Math.min(candidates.length - 1, Math.floor(candidates.length * position))]);
  });
}

export function retrieveTranscriptContext(question: string): string {
  const queryTerms = [...new Set(tokenize(question))];
  const broadRequest = /takeaway|recap|summar|overview|three.day|3.day|bootcamp.*learn|learn.*bootcamp/i.test(question);

  const selected = broadRequest
    ? representativeChunks()
    : CHUNKS
        .map((chunk) => ({ chunk, score: scoreChunk(chunk, queryTerms) }))
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8)
        .map((item) => item.chunk);

  const fallback = selected.length > 0 ? selected : representativeChunks().slice(0, 8);
  return fallback
    .map((chunk) => `[Transcript ${chunk.session}, passage ${chunk.id}]\n${chunk.text}`)
    .join("\n\n---\n\n");
}

export const transcriptStats = {
  files: SOURCE_TEXTS.length,
  characters: SOURCE_TEXTS.reduce((total, text) => total + text.length, 0),
  chunks: CHUNKS.length,
};
