import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Send, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { portfolio } from "@/data/portfolio";
import { EASE } from "./ui-bits";

/* Ask Vaishnav: a small chat box in the bottom-right corner.
   - A greeting bubble pops up once per session when the page opens.
   - Answers come from /api/chat (Gemini, portfolio-grounded, guardrailed
     server-side). If that is unavailable, a local answer engine replies
     from portfolio.json so the box never looks broken.
   - Off-topic or offensive questions get a polite redirect, never an answer. */

type Message = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "What has Vaishnav built?",
  "Tell me about ClearPitch",
  "What are his strongest skills?",
  "Is he open to internships?",
  "How do I contact him?",
];

const GREETING =
  "Hi, I'm Ask Vaishnav — his portfolio assistant. Ask me about his projects, skills, internships, or how to hire him.";

const BLOCKED =
  /\b(fuck|shit|bitch|asshole|bastard|porn|sex|nude|kill|suicide|bomb|hack into|password|api key|home address|aadhaar|passport)\b/i;

function localAnswer(question: string): string {
  const q = question.toLowerCase().trim();
  if (/^(hi|hello|hey|hola|namaste|yo)\b/.test(q)) {
    return "Hi! I'm Ask Vaishnav. Ask me what he's built, his skills, internships, or how to hire him — or tap a suggestion below.";
  }
  if (/who (is|are)|about (him|vaishnav)|introduce/.test(q)) {
    return "Vaishnav K is a third-year B.Tech ECE (Data Science) student at SRM Ramapuram (CGPA 9.55) who builds across web, AI, backend, and cloud. Two internships, seven projects, two live: ClearPitch and VASNOVA.";
  }
  if (/thank|thanks|great|nice|cool|awesome/.test(q)) {
    return "Anytime. If you want the full picture, tap “View résumé” in the hero — or ask me about ClearPitch, his internships, or his stack.";
  }
  const { personal, projects, skills, experience, about } = portfolio;
  const project = projects.find(
    (item) =>
      q.includes(item.id.replace("-", " ")) ||
      item.title.toLowerCase().split("—")[0]!.trim().split(" ").some(
        (word) => word.length > 4 && q.includes(word.toLowerCase()),
      ),
  );
  if (project) {
    return `${project.title}: ${project.description} Stack: ${project.technologies.join(", ")}.${
      project.links.live ? ` Live at ${project.links.live}` : ""
    }${project.status ? ` Honest status: ${project.status}` : ""}`;
  }
  if (/skill|stack|technolog|language|know/.test(q)) {
    return `His skills, with receipts: ${skills
      .map((group) => `${group.title} (${group.items.slice(0, 5).join(", ")})`)
      .join("; ")}. He builds across web, AI, backend, and cloud — not one layer.`;
  }
  if (/intern|experience|job|work|hire|role|open/.test(q)) {
    return `${personal.availability} Experience: ${experience
      .map((item) => `${item.role} at ${item.company} (${item.status.toLowerCase()})`)
      .join("; ")}. Email him at ${personal.email}.`;
  }
  if (/contact|email|phone|reach|linkedin|github/.test(q)) {
    return `Email ${personal.email}, GitHub ${personal.github}, LinkedIn ${personal.linkedin}. He replies fast.`;
  }
  if (/education|college|degree|cgpa|study|srm/.test(q)) {
    return `${about.academic.course} at SRM Ramapuram, ${about.academic.years}, CGPA ${about.academic.cgpa}/10.`;
  }
  if (/project|built|build|portfolio/.test(q)) {
    return `Seven projects: ${projects.map((item) => item.title).join("; ")}. ClearPitch and VASNOVA are live — scroll the deck or ask me about any one of them.`;
  }
  if (/resume|cv/.test(q)) {
    return "Tap “View résumé” in the hero — it opens right here on the page with his full experience, projects, and skills.";
  }
  return "I can answer questions about Vaishnav's projects, skills, internships, education, and contact details. Try one of the suggestions, or ask about ClearPitch, VASNOVA, or his Redis-style store.";
}

export function ChatWidget() {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [greeting, setGreeting] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: GREETING },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [fabHovered, setFabHovered] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sessionStorage.getItem("ask-vaishnav-greeted")) return;
    const timer = window.setTimeout(() => {
      setGreeting(true);
      sessionStorage.setItem("ask-vaishnav-greeted", "1");
    }, 2400);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing, open]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 80);
      if (window.scrollY > 80) setGreeting(false);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const ask = async (raw: string) => {
    const question = raw.trim();
    if (!question || typing) return;
    setInput("");
    setGreeting(false);
    const next: Message[] = [...messages, { role: "user", content: question }];
    setMessages(next);

    if (BLOCKED.test(question)) {
      setMessages([
        ...next,
        {
          role: "assistant",
          content:
            "I only answer questions about Vaishnav's work — projects, skills, internships, and hiring. Ask me one of those and I'll happily help.",
        },
      ]);
      return;
    }

    setTyping(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-12) }),
      });
      const data = (await response.json().catch(() => null)) as { reply?: string } | null;
      const reply =
        response.ok && data?.reply ? data.reply : localAnswer(question);
      setMessages([...next, { role: "assistant", content: reply }]);
    } catch {
      setMessages([...next, { role: "assistant", content: localAnswer(question) }]);
    } finally {
      setTyping(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void ask(input);
  };

  return (
    <div className="rd-chat">
      <AnimatePresence>
        {greeting && !open && (
          <motion.button
            type="button"
            className="rd-chat-greeting"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.45, ease: EASE }}
            onClick={() => {
              setGreeting(false);
              setOpen(true);
            }}
          >
            <strong>Ask me anything about Vaishnav</strong>
            <span>Projects, skills, hiring — I answer from his portfolio.</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.section
            className="rd-chat-panel"
            role="dialog"
            aria-label="Ask Vaishnav chat"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            <header className="rd-chat-head">
              <span className="rd-chat-avatar" aria-hidden="true">
                v
              </span>
              <span className="rd-chat-head-text">
                <strong>Ask Vaishnav</strong>
              </span>
              <button
                type="button"
                className="rd-chat-close"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="rd-chat-scroll" ref={scrollRef}>
              {messages.map((message, index) => (
                <p
                  key={index}
                  className={
                    message.role === "user"
                      ? "rd-chat-msg rd-chat-msg-user"
                      : "rd-chat-msg rd-chat-msg-bot"
                  }
                >
                  {message.content}
                </p>
              ))}
              {typing && (
                <p className="rd-chat-msg rd-chat-msg-bot rd-chat-typing" aria-label="Typing">
                  <i />
                  <i />
                  <i />
                </p>
              )}
            </div>

            <div className="rd-chat-chips">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => void ask(suggestion)}
                  disabled={typing}
                >
                  {suggestion}
                </button>
              ))}
            </div>

            <form className="rd-chat-form" onSubmit={onSubmit}>
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about projects, skills, hiring…"
                maxLength={500}
                aria-label="Ask a question about Vaishnav"
              />
              <button type="submit" disabled={typing || !input.trim()} aria-label="Send">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        type="button"
        className={`rd-chat-fab${scrolled && !fabHovered && !open ? " rd-chat-fab-shrunk" : ""}`}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") setFabHovered(true); }}
        onPointerLeave={() => setFabHovered(false)}
        onFocus={() => setFabHovered(true)}
        onBlur={() => setFabHovered(false)}
        aria-label={open ? "Close Ask Vaishnav chat" : "Open Ask Vaishnav chat"}
        aria-expanded={open}
        onClick={() => {
          setGreeting(false);
          setOpen((value) => !value);
        }}
      >
        <span className="rd-chat-avatar" aria-hidden="true">
          v
        </span>
        <span className="rd-chat-fab-label">Ask Vaishnav</span>
      </button>
    </div>
  );
}
