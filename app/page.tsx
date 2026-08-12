"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

const prompts = [
  { eyebrow: "QUICK RECAP", title: "Summarize the key lessons", text: "Summarize the most important lessons from the three-day OutSkill bootcamp." },
  { eyebrow: "GO DEEPER", title: "Explain a concept simply", text: "What were the most important AI concepts covered? Explain them in simple language." },
  { eyebrow: "TAKE ACTION", title: "Build my 30-day plan", text: "Create a practical 30-day action plan based on the bootcamp lessons." },
  { eyebrow: "TEST MYSELF", title: "Quiz me on the material", text: "Quiz me on the bootcamp material with 5 questions, one at a time." },
];

function LogoMark({ small = false }: { small?: boolean }) {
  return <span className={small ? "logo-mark small" : "logo-mark"} aria-hidden="true"><i /><i /><i /></span>;
}

function ArrowIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m0 0L6.5 10.5M12 5l5.5 5.5" /></svg>;
}

function SparkIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l1.7 6.3L20 10l-6.3 1.7L12 18l-1.7-6.3L4 10l6.3-1.7L12 2Z" /><path d="M19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z" /></svg>;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem("outskill-session");
    const next = stored || `outskill-${crypto.randomUUID()}`;
    localStorage.setItem("outskill-session", next);
    setSessionId(next);
  }, []);

  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [messages, loading]);

  async function sendMessage(text = input) {
    const clean = text.trim();
    if (!clean || loading) return;
    const nextMessages: Message[] = [...messages, { role: "user", content: clean }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: clean, sessionId }),
      });
      const data = await response.json() as { answer?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "The mentor could not respond.");
      setMessages([...nextMessages, { role: "assistant", content: data.answer || "I couldn't find an answer in the bootcamp material." }]);
    } catch (error) {
      setMessages([...nextMessages, { role: "assistant", content: error instanceof Error ? error.message : "Something went wrong. Please try again." }]);
    } finally {
      setLoading(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void sendMessage();
  }

  function handleKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  function newChat() {
    const next = `outskill-${crypto.randomUUID()}`;
    localStorage.setItem("outskill-session", next);
    setSessionId(next);
    setMessages([]);
    setInput("");
    setSidebarOpen(false);
  }

  return (
    <main className="app-shell">
      <div className="noise" />
      {sidebarOpen && <button className="scrim" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}
      <aside className={sidebarOpen ? "sidebar open" : "sidebar"}>
        <div className="brand"><LogoMark /><div><strong>OUTSKILL</strong><span>A MENTOR</span></div></div>
        <button className="new-chat" onClick={newChat}><span>＋</span> New conversation</button>
        <div className="side-section"><p>YOUR MENTOR</p><div className="mentor-card"><div className="mentor-icon"><SparkIcon /></div><div><strong>Bootcamp Mentor</strong><span><i /> Knowledge ready</span></div></div></div>
        <div className="side-section recent"><p>RECENT</p>{messages.length ? <button>Current bootcamp conversation</button> : <span>Your conversations will appear here.</span>}</div>
        <div className="source-card"><div className="source-top"><span>◈</span><div><strong>Source-grounded</strong><p>Answers are generated from your OutSkill bootcamp material.</p></div></div><div className="source-stat"><span><i /> MATERIAL CONNECTED</span><b>3 DAYS</b></div></div>
        <div className="profile"><span>SM</span><div><strong>Sasikala M.</strong><small>AI learner</small></div><button aria-label="More options">•••</button></div>
      </aside>

      <section className="main-panel">
        <header><button className="menu" aria-label="Open menu" onClick={() => setSidebarOpen(true)}>☰</button><div><span className="status-dot" />BOOTCAMP KNOWLEDGE ACTIVE</div><button className="new-mobile" onClick={newChat}>＋ New chat</button></header>

        <div className={messages.length ? "conversation has-messages" : "conversation"}>
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="hero-mark"><LogoMark /><span className="orbit one" /><span className="orbit two" /></div>
              <p className="kicker"><span /> YOUR PERSONAL BOOTCAMP MENTOR</p>
              <h1>Turn learning into<br /><em>real progress.</em></h1>
              <p className="intro">Ask anything about your three-day OutSkill bootcamp. Get clear explanations, useful summaries, and practical next steps—grounded in the material.</p>
              <div className="prompt-grid">{prompts.map((prompt, index) => <button key={prompt.title} onClick={() => void sendMessage(prompt.text)}><span className="prompt-number">0{index + 1}</span><div><small>{prompt.eyebrow}</small><strong>{prompt.title}</strong></div><b>↗</b></button>)}</div>
            </div>
          ) : (
            <div className="messages">{messages.map((message, index) => <div className={`message ${message.role}`} key={`${message.role}-${index}`}><div className="avatar">{message.role === "assistant" ? <LogoMark small /> : "SM"}</div><div className="bubble"><span>{message.role === "assistant" ? "OUTSKILL MENTOR" : "YOU"}</span><p>{message.content}</p></div></div>)}{loading && <div className="message assistant"><div className="avatar"><LogoMark small /></div><div className="bubble"><span>OUTSKILL MENTOR</span><div className="typing"><i /><i /><i /></div></div></div>}<div ref={endRef} /></div>
          )}
        </div>

        <div className="composer-wrap">
          <form className="composer" onSubmit={submit}>
            <div className="composer-label"><SparkIcon /> ASK YOUR MENTOR</div>
            <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={handleKey} rows={1} placeholder="What would you like to understand?" aria-label="Message your mentor" />
            <button type="submit" disabled={!input.trim() || loading} aria-label="Send message"><ArrowIcon /></button>
          </form>
          <p className="disclaimer">OutSkill a Mentor answers from the connected bootcamp material. Verify important information.</p>
        </div>
      </section>
    </main>
  );
}
