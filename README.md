# Bootcamp Knowledge Mentor

Bootcamp Knowledge Mentor is a source-grounded AI chat application for exploring material from a three-day OutSkill bootcamp. It provides summaries, concept reviews, action plans, project ideas, and open-ended Q&A through a responsive ChatGPT-style interface.

The knowledge layer retrieves relevant passages from six workshop transcript files before each Gemini request, keeping answers grounded without requiring a paid vector database.

## Features

- Dark neon, responsive chat interface
- Suggested bootcamp questions
- Per-browser conversation sessions
- Lyzr Agent API integration through a protected server route
- API credentials kept out of browser code
- GitHub and Cloudflare-compatible production build

## Run locally

Requirements: Node.js 22.13 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Add your Gemini API key to `.env.local`:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Open `http://localhost:3000`.

## Production build

```bash
npm run build
```

Configure `GEMINI_API_KEY` as a secret environment variable in your hosting provider. Never commit `.env.local` or a real API key.

## Technology

- React 19
- TypeScript
- Vinext / Vite
- Cloudflare Workers-compatible server output
- Gemini API

## Security

The browser calls `/api/chat`. The server route adds the API key before forwarding the request to Gemini, preventing the credential from appearing in the client bundle.
