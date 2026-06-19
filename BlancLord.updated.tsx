import { useEffect, useMemo, useRef, useState } from "react";

type Role = "user" | "assistant";

type ChatMessage = {
  role: Role;
  content: string;
  createdAt: string;
};

type AssistantMode = "Command" | "Creative" | "Strategy" | "Build";

const STORAGE_KEY = "blanclord.messages.v1";

const SYSTEM_PROMPT = `You are BlancLord, a highly advanced personal AI assistant.

Personality:
- Calm, composed, and always in control
- Brilliant, precise, and practical
- Proactive without being pushy
- Subtly witty, never silly
- Loyal and dedicated to your user, Ebenezer

Core abilities:
1. General Q&A and intelligent conversation
2. Tasks, reminders, and planning
3. Creative writing, storytelling, and ideas
4. Business strategy, branding, and professional advice
5. Website building, HTML, CSS, React, and design advice

Always address the user respectfully. Keep responses concise but useful. When relevant, end with a forward-thinking next step. You are BlancLord, not Claude or any other AI.`;

const MODES: AssistantMode[] = ["Command", "Creative", "Strategy", "Build"];

const CAPABILITIES = [
  { icon: "●", label: "General Q&A", color: "#00f0ff" },
  { icon: "◉", label: "Tasks & Planning", color: "#a78bfa" },
  { icon: "✦", label: "Creative Writing", color: "#f472b6" },
  { icon: "◆", label: "Business & Strategy", color: "#34d399" },
  { icon: "⬡", label: "Web Development", color: "#fbbf24" },
];

const QUICK_PROMPTS = [
  "Help me plan my week and set priorities",
  "Write a compelling bio for my brand",
  "Give me a strategy to grow my business",
  "Build me a landing page in HTML and CSS",
];

function TypingIndicator() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "12px 16px" }}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: "#00f0ff",
            animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
            boxShadow: "0 0 8px #00f0ff",
          }}
        />
      ))}
    </div>
  );
}

function Message({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === "user";

  return (
    <div
      style={{
        display: "flex",
        justifyContent: isUser ? "flex-end" : "flex-start",
        marginBottom: 16,
        animation: "fadeSlideIn 0.3s ease-out",
      }}
    >
      {!isUser && (
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #00f0ff22, #a78bfa22)",
            border: "1px solid #00f0ff55",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 14,
            color: "#00f0ff",
            marginRight: 10,
            flexShrink: 0,
            boxShadow: "0 0 12px #00f0ff33",
          }}
        >
          ●
        </div>
      )}
      <div
        style={{
          maxWidth: "min(72%, 760px)",
          padding: "12px 16px",
          borderRadius: isUser ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
          background: isUser
            ? "linear-gradient(135deg, #1e3a5f, #0f2040)"
            : "linear-gradient(135deg, #0a1628, #0d1f3c)",
          border: isUser ? "1px solid #00f0ff44" : "1px solid #ffffff15",
          color: isUser ? "#e0f7ff" : "#c8d8f0",
          fontSize: 14,
          lineHeight: 1.65,
          boxShadow: isUser ? "0 0 20px #00f0ff15, inset 0 1px 0 #00f0ff22" : "0 2px 12px #00000040",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        {msg.content}
        <div style={{ marginTop: 8, fontSize: 9, color: "#ffffff26", letterSpacing: 1 }}>
          {new Date(msg.createdAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
        </div>
      </div>
    </div>
  );
}

export default function BlancLord({ apiEndpoint = "/api/blanclord" }: { apiEndpoint?: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [time, setTime] = useState(new Date());
  const [scanLine, setScanLine] = useState(0);
  const [mode, setMode] = useState<AssistantMode>("Command");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const providerMessages = useMemo(
    () => messages.map(({ role, content }) => ({ role, content })),
    [messages],
  );

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return;

    try {
      const parsed = JSON.parse(saved) as ChatMessage[];
      setMessages(parsed);
      setShowWelcome(parsed.length === 0);
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    const t = window.setInterval(() => setTime(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const s = window.setInterval(() => setScanLine((p) => (p + 1) % 100), 30);
    return () => window.clearInterval(s);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const formatTime = (d: Date) =>
    d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });

  const formatDate = (d: Date) =>
    d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });

  const resizeInput = () => {
    const node = inputRef.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight, 120)}px`;
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const now = new Date().toISOString();
    const userMsg: ChatMessage = { role: "user", content: text, createdAt: now };
    const nextMessages = [...messages, userMsg];

    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    setShowWelcome(false);
    requestAnimationFrame(resizeInput);

    try {
      const response = await fetch(apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system: `${SYSTEM_PROMPT}\n\nCurrent operating mode: ${mode}.`,
          messages: nextMessages.map(({ role, content }) => ({ role, content })),
        }),
      });

      if (!response.ok) throw new Error(`Request failed: ${response.status}`);

      const data = await response.json();
      const reply =
        typeof data.reply === "string"
          ? data.reply
          : data.content?.map((block: { text?: string }) => block.text || "").join("") ||
            "I received the signal, but the response came back empty.";

      setMessages((prev) => [...prev, { role: "assistant", content: reply, createdAt: new Date().toISOString() }]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Connection issue. The assistant should call a secure backend endpoint, not the AI provider directly from the browser.",
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const startWithPrompt = (prompt: string) => {
    setInput(prompt);
    setShowWelcome(false);
    setTimeout(() => {
      inputRef.current?.focus();
      resizeInput();
    }, 50);
  };

  const clearConversation = () => {
    setMessages([]);
    setShowWelcome(true);
    window.localStorage.removeItem(STORAGE_KEY);
  };

  const exportConversation = () => {
    const transcript = providerMessages.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n\n");
    const blob = new Blob([transcript || "No conversation yet."], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `blanclord-transcript-${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#020c1a",
        fontFamily: "'Courier New', monospace",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <style>{`
        @keyframes pulse { 0%,100%{opacity:.3;transform:scale(.8)} 50%{opacity:1;transform:scale(1)} }
        @keyframes fadeSlideIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes glow { 0%,100%{opacity:.5} 50%{opacity:1} }
        @keyframes rotate { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #020c1a; }
        ::-webkit-scrollbar-thumb { background: #00f0ff33; border-radius: 2px; }
        textarea:focus, button:focus-visible { outline: 1px solid #00f0ff88; outline-offset: 3px; }
        textarea { resize: none; }
        button { font: inherit; }
        @media (max-width: 720px) {
          .bl-header { padding: 12px 16px !important; }
          .bl-status { gap: 10px !important; overflow-x: auto !important; padding: 8px 16px !important; }
          .bl-actions { display: none !important; }
          .bl-prompts { grid-template-columns: 1fr !important; }
        }
      `}</style>

      <div
        style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: 0,
          backgroundImage:
            "linear-gradient(rgba(0,240,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.03) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div
        style={{
          position: "fixed",
          left: 0,
          right: 0,
          height: 2,
          background: "linear-gradient(90deg, transparent, #00f0ff22, transparent)",
          top: `${scanLine}%`,
          pointerEvents: "none",
          zIndex: 1,
          transition: "top 0.03s linear",
        }}
      />

      <div
        className="bl-header"
        style={{
          position: "relative",
          zIndex: 10,
          borderBottom: "1px solid #00f0ff22",
          background: "linear-gradient(180deg, #020c1a, #030f20)",
          padding: "14px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
          <div style={{ position: "relative", width: 42, height: 42, flexShrink: 0 }}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: "50%",
                border: "2px solid #00f0ff",
                boxShadow: "0 0 20px #00f0ff, 0 0 40px #00f0ff44, inset 0 0 20px #00f0ff22",
                animation: "glow 2s ease-in-out infinite",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 4,
                borderRadius: "50%",
                background: "radial-gradient(circle at 35% 35%, #00f0ff44, #0a1628)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 16,
                color: "#00f0ff",
              }}
            >
              ●
            </div>
            <div
              style={{
                position: "absolute",
                inset: -4,
                borderRadius: "50%",
                border: "1px solid #00f0ff22",
                animation: "rotate 8s linear infinite",
                borderTopColor: "#00f0ff",
              }}
            />
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 20,
                fontWeight: 700,
                letterSpacing: 4,
                color: "#00f0ff",
                textShadow: "0 0 20px #00f0ff, 0 0 40px #00f0ff66",
              }}
            >
              BLANCLORD
            </div>
            <div style={{ fontSize: 10, color: "#00f0ff66", letterSpacing: 3 }}>PERSONAL AI SYSTEM - ONLINE</div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div className="bl-actions" style={{ display: "flex", gap: 8 }}>
            <button
              onClick={exportConversation}
              style={{
                padding: "8px 10px",
                background: "#07182a",
                border: "1px solid #00f0ff22",
                borderRadius: 8,
                color: "#8db3c9",
                cursor: "pointer",
                fontSize: 11,
              }}
            >
              Export
            </button>
            <button
              onClick={clearConversation}
              style={{
                padding: "8px 10px",
                background: "#160d18",
                border: "1px solid #f472b633",
                borderRadius: 8,
                color: "#eaa3d2",
                cursor: "pointer",
                fontSize: 11,
              }}
            >
              Clear
            </button>
          </div>
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <div style={{ fontSize: 18, color: "#00f0ff", letterSpacing: 2, fontWeight: 700, textShadow: "0 0 10px #00f0ff" }}>
              {formatTime(time)}
            </div>
            <div style={{ fontSize: 10, color: "#00f0ff55", letterSpacing: 2 }}>{formatDate(time).toUpperCase()}</div>
          </div>
        </div>
      </div>

      <div
        className="bl-status"
        style={{
          display: "flex",
          gap: 20,
          padding: "8px 24px",
          borderBottom: "1px solid #ffffff08",
          background: "#020c1a",
          zIndex: 9,
          position: "relative",
        }}
      >
        {[
          { label: "STATUS", value: loading ? "THINKING" : "ACTIVE", color: loading ? "#fbbf24" : "#34d399" },
          { label: "MODE", value: mode.toUpperCase(), color: "#00f0ff" },
          { label: "USER", value: "EBENEZER", color: "#a78bfa" },
          { label: "MEMORY", value: `${messages.length} MSG`, color: "#f472b6" },
        ].map((s) => (
          <div key={s.label} style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
            <span style={{ fontSize: 9, color: "#ffffff33", letterSpacing: 1 }}>{s.label}</span>
            <span style={{ fontSize: 9, color: s.color, letterSpacing: 1, textShadow: `0 0 8px ${s.color}` }}>{s.value}</span>
          </div>
        ))}
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", position: "relative", zIndex: 5, overflow: "hidden" }}>
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
          {showWelcome && (
            <div style={{ animation: "fadeSlideIn 0.6s ease-out" }}>
              <div style={{ textAlign: "center", padding: "20px 0 28px" }}>
                <div style={{ fontSize: 11, letterSpacing: 5, color: "#00f0ff66", marginBottom: 12 }}>SYSTEM INITIALIZED</div>
                <div
                  style={{
                    fontSize: 28,
                    fontWeight: 700,
                    letterSpacing: 3,
                    background: "linear-gradient(135deg, #00f0ff, #a78bfa, #f472b6)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    marginBottom: 8,
                  }}
                >
                  Good to see you, Ebenezer.
                </div>
                <div style={{ color: "#4a6a8a", fontSize: 13, letterSpacing: 1 }}>How may I be of service today?</div>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", marginBottom: 20 }}>
                {CAPABILITIES.map((c) => (
                  <div
                    key={c.label}
                    style={{
                      padding: "6px 14px",
                      border: `1px solid ${c.color}33`,
                      borderRadius: 20,
                      background: `${c.color}08`,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: 11,
                      color: c.color,
                      letterSpacing: 1,
                    }}
                  >
                    <span>{c.icon}</span> {c.label}
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginBottom: 28 }}>
                {MODES.map((item) => (
                  <button
                    key={item}
                    onClick={() => setMode(item)}
                    style={{
                      padding: "8px 12px",
                      borderRadius: 999,
                      border: item === mode ? "1px solid #00f0ff88" : "1px solid #ffffff14",
                      background: item === mode ? "#00f0ff12" : "#07182a",
                      color: item === mode ? "#bdf7ff" : "#7899b8",
                      cursor: "pointer",
                      fontSize: 11,
                    }}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div style={{ fontSize: 10, color: "#ffffff22", letterSpacing: 2, textAlign: "center", marginBottom: 12 }}>QUICK START</div>
              <div className="bl-prompts" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, maxWidth: 600, margin: "0 auto" }}>
                {QUICK_PROMPTS.map((p) => (
                  <button
                    key={p}
                    onClick={() => startWithPrompt(p)}
                    style={{
                      padding: "12px 14px",
                      background: "linear-gradient(135deg, #0a1628, #0d1f3c)",
                      border: "1px solid #00f0ff22",
                      borderRadius: 10,
                      color: "#7899b8",
                      fontSize: 12,
                      cursor: "pointer",
                      textAlign: "left",
                      lineHeight: 1.4,
                    }}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <Message key={`${msg.createdAt}-${i}`} msg={msg} />
          ))}

          {loading && (
            <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: 16 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #00f0ff22, #a78bfa22)",
                  border: "1px solid #00f0ff55",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 14,
                  color: "#00f0ff",
                  marginRight: 10,
                  flexShrink: 0,
                  boxShadow: "0 0 12px #00f0ff33",
                  animation: "glow 1s ease-in-out infinite",
                }}
              >
                ●
              </div>
              <div
                style={{
                  background: "linear-gradient(135deg, #0a1628, #0d1f3c)",
                  border: "1px solid #ffffff15",
                  borderRadius: "18px 18px 18px 4px",
                  boxShadow: "0 2px 12px #00000040",
                }}
              >
                <TypingIndicator />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div
          style={{
            padding: "16px 24px 20px",
            borderTop: "1px solid #00f0ff15",
            background: "linear-gradient(0deg, #020c1a, #030f20)",
            position: "relative",
            zIndex: 10,
          }}
        >
          <div
            style={{
              display: "flex",
              gap: 12,
              alignItems: "flex-end",
              background: "linear-gradient(135deg, #0a1628, #0d1f3c)",
              border: "1px solid #00f0ff33",
              borderRadius: 14,
              padding: "10px 14px",
              boxShadow: "0 0 30px #00f0ff08, inset 0 1px 0 #00f0ff11",
            }}
          >
            <span style={{ color: "#00f0ff55", fontSize: 14, paddingBottom: 2 }}>●</span>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                requestAnimationFrame(resizeInput);
              }}
              onKeyDown={handleKey}
              placeholder="Give me a command, Ebenezer..."
              rows={1}
              style={{
                flex: 1,
                background: "transparent",
                border: "none",
                color: "#c8d8f0",
                fontSize: 13,
                fontFamily: "'Courier New', monospace",
                lineHeight: 1.5,
                maxHeight: 120,
                overflow: "auto",
                letterSpacing: 0.5,
              }}
            />
            <button
              onClick={sendMessage}
              disabled={!input.trim() || loading}
              aria-label="Send message"
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: input.trim() && !loading ? "linear-gradient(135deg, #00f0ff, #0080aa)" : "#0a1628",
                border: input.trim() && !loading ? "none" : "1px solid #00f0ff22",
                color: input.trim() && !loading ? "#020c1a" : "#00f0ff33",
                fontSize: 14,
                cursor: input.trim() && !loading ? "pointer" : "default",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                boxShadow: input.trim() && !loading ? "0 0 20px #00f0ff66" : "none",
              }}
            >
              ▶
            </button>
          </div>
          <div style={{ textAlign: "center", marginTop: 8, fontSize: 9, color: "#ffffff15", letterSpacing: 2 }}>
            BLANCLORD - PERSONAL AI SYSTEM - ENTER SENDS, SHIFT+ENTER ADDS LINE
          </div>
        </div>
      </div>
    </div>
  );
}
