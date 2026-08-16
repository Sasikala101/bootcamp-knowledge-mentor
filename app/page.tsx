"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

const prompts = [
  { icon: "✦", title: "Key takeaways", text: "What were the most important takeaways from the three-day OutSkill bootcamp?" },
  { icon: "⌁", title: "Action plan", text: "Turn the bootcamp lessons into a practical 7-day action plan for me." },
  { icon: "▣", title: "Concept review", text: "Quiz me on the core concepts covered in the OutSkill bootcamp." },
  { icon: "ϟ", title: "Build an idea", text: "Based on the bootcamp, help me choose and shape a project idea I can build." },
];

function LogoMark({ small = false }: { small?: boolean }) {
  return <span className={small ? "logo-mark small" : "logo-mark"} aria-hidden="true"><i>×</i></span>;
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

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(text = input) {
    const clean = text.trim();
    if (!clean || loading) return;
    const userMessage: Message = { role: "user", content: clean };
    setMessages((current) => [...current, userMessage]);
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
      const answer = data.answer || "I couldn't find an answer in the bootcamp material.";
      setMessages((current) => [...current, { role: "assistant", content: answer }]);
    } catch (error) {
      const content = error instanceof Error ? error.message : "Something went wrong. Please try again.";
      setMessages((current) => [...current, { role: "assistant", content }]);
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
        <div className="brand"><LogoMark /><div><strong>Bootcamp</strong><span>KNOWLEDGE MENTOR</span></div></div>
        <button className="new-chat" onClick={newChat}><span>＋</span> New conversation <kbd>⌘ K</kbd></button>
        <div className="side-section"><p>YOUR MENTOR</p><div className="mentor-card"><div className="mentor-icon"><SparkIcon /></div><div><strong>Bootcamp Mentor</strong><span><i /> Knowledge ready</span></div></div></div>
        <div className="side-section recent"><p>YOUR CONVERSATIONS</p>{messages.length ? <button>Current bootcamp conversation <small>Today</small></button> : <span>Your conversations will appear here.</span>}</div>
        <div className="source-card"><div className="source-top"><span>●</span><div><strong>Bootcamp knowledge</strong><p>6 transcripts connected</p></div></div></div>
        <div className="profile"><span>SM</span><div><strong>Sasikala M.</strong><small>AI learner</small></div><button aria-label="More options">•••</button></div>
      </aside>

      <section className="main-panel">
        <header><button className="menu" aria-label="Open menu" onClick={() => setSidebarOpen(true)}>☰</button><div>Bootcamp Knowledge Mentor <b><span className="status-dot" /> LIVE</b></div><button className="new-mobile" onClick={newChat}>＋ New chat</button></header>

        <div className={messages.length ? "conversation has-messages" : "conversation"}>
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="hero-mark"><LogoMark /><span className="orbit one" /><span className="orbit two" /></div>
              <p className="kicker"><span /> YOUR BOOTCAMP, ON DEMAND</p>
              <h1>What do you want to<br /><em>master today?</em></h1>
              <p className="intro">Ask anything from your OutSkill sessions. I&apos;ll turn three days of learning into clear answers, practical steps, and momentum.</p>
              <div className="prompt-grid">{prompts.map((prompt) => <button key={prompt.title} onClick={() => void sendMessage(prompt.text)}><span className="prompt-icon">{prompt.icon}</span><div><strong>{prompt.title}</strong><small>{prompt.text}</small></div><b>↗</b></button>)}</div>
            </div>
          ) : (
            <div className="messages">{messages.map((message, index) => <div className={`message ${message.role}`} key={`${message.role}-${index}`}><div className="avatar">{message.role === "assistant" ? <LogoMark small /> : "SM"}</div><div className="bubble"><span>{message.role === "assistant" ? "BOOTCAMP KNOWLEDGE MENTOR" : "YOU"}</span><p>{message.content}</p></div></div>)}{loading && <div className="message assistant"><div className="avatar"><LogoMark small /></div><div className="bubble"><span>BOOTCAMP KNOWLEDGE MENTOR</span><div className="typing"><i /><i /><i /></div></div></div>}<div ref={endRef} /></div>
          )}
        </div>

        <div className="composer-wrap">
          <form className="composer" onSubmit={submit}>
            <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={handleKey} rows={1} placeholder="Ask your Bootcamp Knowledge Mentor..." aria-label="Message Bootcamp Knowledge Mentor" />
            <button type="submit" disabled={!input.trim() || loading} aria-label="Send message"><ArrowIcon /></button>
          </form>
          <p className="disclaimer"><span>↵ Send</span><span>⇧ ↵ New line</span><b><i /> Answers grounded in your bootcamp sources</b></p>
        </div>
      </section>
    </main>
  );
}
