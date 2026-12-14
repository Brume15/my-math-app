"use client";

import { useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";
import {
  MAX_ANSWER_LENGTH,
  MAX_PROBLEM_LENGTH,
  type AnswerCheck,
  type Explanation,
  type ExplanationMode,
  type TutorRequest,
} from "./lib/tutor";

const examples = ["2x + 5 = x + 8", "4x - 1 = 9", "3x + 2 = 3x - 5"];

type Result = Explanation & { problem: string; mode: ExplanationMode };
type Task = ExplanationMode | "reveal" | "check";
type Feedback = { text: string; tone: "success" | "retry" | "error" };

async function requestTutor(payload: TutorRequest): Promise<Explanation | AnswerCheck> {
  const response = await fetch("/api/solve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => {
    throw new Error("Could not reach the tutor. Check your connection and try again.");
  });

  const data = await response.json().catch(() => null) as
    | Explanation | AnswerCheck | { error: string } | null;
  if (!response.ok || !data || "error" in data) {
    throw new Error(data && "error" in data ? data.error : "Something went wrong. Try again.");
  }
  return data;
}

export default function Home() {
  const [problem, setProblem] = useState("");
  const [mode, setMode] = useState<ExplanationMode>("hint");
  const [result, setResult] = useState<Result | null>(null);
  const [candidate, setCandidate] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, setPending] = useState<Task | null>(null);
  const [requestError, setRequestError] = useState<{ area: "form" | "result"; text: string } | null>(null);

  async function explain(value: string, explanationMode: ExplanationMode, reveal = false) {
    setPending(reveal ? "reveal" : explanationMode);
    setRequestError(null);
    if (!reveal) setResult(null);
    try {
      const reply = await requestTutor({ problem: value, mode: explanationMode });
      if (reply.kind === "explanation") {
        setResult({ ...reply, problem: value, mode: explanationMode });
        setCandidate("");
        setFeedback(null);
      }
    } catch (cause) {
      setRequestError({
        area: reveal ? "result" : "form",
        text: cause instanceof Error ? cause.message : "Try again.",
      });
    } finally {
      setPending(null);
    }
  }

  function submitProblem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = problem.trim();
    if (!pending && value) void explain(value, mode);
  }

  async function submitAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!result?.canCheck || pending || !candidate.trim()) return;

    setPending("check");
    setFeedback(null);
    setRequestError(null);
    try {
      const reply = await requestTutor({ problem: result.problem, mode: "check", candidate });
      if (reply.kind === "check") {
        setFeedback(reply.correct
          ? { tone: "success", text: "Correct. Your value satisfies the equation." }
          : { tone: "retry", text: "That value doesn’t satisfy the equation. Try another." });
      }
    } catch (cause) {
      setFeedback({ tone: "error", text: cause instanceof Error ? cause.message : "Try again." });
    } finally {
      setPending(null);
    }
  }

  return (
    <main className="shell">
      <header className="site-header">
        <span className="brand-mark" aria-hidden="true">x²</span>
        <span className="brand-name">Math Desk</span>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <h1 id="page-title">Work through a <em>math problem.</em></h1>
        <p>Get a hint, try the next step, or see a worked solution.</p>
      </section>

      <div className="workspace">
        <form className="panel problem-panel" onSubmit={submitProblem}>
          <label className="panel-title" htmlFor="problem">Your problem</label>
          <p id="problem-help" className="muted">Try an equation in <i>x</i> or type a math question.</p>
          <textarea
            id="problem"
            aria-describedby="problem-help"
            value={problem}
            onChange={(event) => {
              setProblem(event.target.value);
              if (requestError?.area === "form") setRequestError(null);
            }}
            placeholder="e.g. 2x + 5 = x + 8"
            rows={4}
            maxLength={MAX_PROBLEM_LENGTH}
            disabled={pending !== null}
            required
          />
          <div className="examples" aria-label="Example problems">
            <span>Try an example</span>
            <div className="example-list">
              {examples.map((example) => (
                <button
                  className="example"
                  type="button"
                  key={example}
                  disabled={pending !== null}
                  onClick={() => {
                    setProblem(example);
                    setRequestError(null);
                  }}
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          <fieldset className="mode-group" disabled={pending !== null}>
            <legend>How much help?</legend>
            <div className="mode-options">
              <label className="mode-option">
                <input type="radio" name="mode" checked={mode === "hint"} onChange={() => setMode("hint")} />
                <span>Hint</span>
              </label>
              <label className="mode-option">
                <input type="radio" name="mode" checked={mode === "solution"} onChange={() => setMode("solution")} />
                <span>Full solution</span>
              </label>
            </div>
          </fieldset>
          <button className="primary" type="submit" disabled={!problem.trim() || pending !== null}>
            {pending === "hint" || pending === "solution"
              ? "Working…"
              : mode === "hint" ? "Get a hint" : "Show solution"}
            <span aria-hidden="true">→</span>
          </button>
          {requestError?.area === "form" && <p className="error" role="alert">{requestError.text}</p>}
        </form>

        <section className="panel result-panel" aria-labelledby="result-title">
          <div className="result-heading">
            <h2 className="panel-title" id="result-title">
              {result?.mode === "hint" ? "Your hint" : result ? "Worked solution" : "Your workspace"}
            </h2>
            {result && <span className="source">{result.source === "algebra" ? "Exact algebra" : "AI tutor"}</span>}
          </div>

          <div aria-live="polite" aria-atomic="true">
            {result ? (
              <>
                <p className="submitted-problem">{result.problem}</p>
                <div className="math-output">
                  <ReactMarkdown
                    remarkPlugins={[remarkMath]}
                    rehypePlugins={[rehypeKatex]}
                    disallowedElements={["img", "a"]}
                    unwrapDisallowed
                  >
                    {result.message}
                  </ReactMarkdown>
                </div>
              </>
            ) : (
              <div className="empty-result">
                <span className="empty-mark" aria-hidden="true">∑</span>
                <p>{pending ? "Working on your problem…" : "Your hint or solution will appear here."}</p>
              </div>
            )}
          </div>

          {result?.canCheck && (
            <form className="answer-form" onSubmit={submitAnswer}>
              <label htmlFor="answer">Try your answer</label>
              <div className="answer-field">
                <span aria-hidden="true">x =</span>
                <input
                  id="answer"
                  value={candidate}
                  onChange={(event) => { setCandidate(event.target.value); setFeedback(null); }}
                  placeholder="e.g. 5/2"
                  aria-describedby="answer-help"
                  maxLength={MAX_ANSWER_LENGTH}
                  disabled={pending !== null}
                  required
                />
                <button className="secondary" type="submit" disabled={!candidate.trim() || pending !== null}>
                  {pending === "check" ? "Checking…" : "Check"}
                </button>
              </div>
              <p className="muted answer-help" id="answer-help">Use an integer or a fraction.</p>
              {feedback && <p className={feedback.tone} role="status">{feedback.text}</p>}
            </form>
          )}

          {result?.mode === "hint" && (
            <button
              className="reveal"
              type="button"
              disabled={pending !== null}
              onClick={() => void explain(result.problem, "solution", true)}
            >
              {pending === "reveal" ? "Working…" : "Reveal full solution"} <span aria-hidden="true">→</span>
            </button>
          )}
          {requestError?.area === "result" && <p className="error" role="alert">{requestError.text}</p>}
          {result?.source === "ai" && <p className="muted ai-note">Double-check AI-generated math.</p>}
        </section>
      </div>
    </main>
  );
}
