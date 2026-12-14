import OpenAI from "openai";
import { checkAnswer, getLinearHint, getLinearSolution, parseLinearEquation } from "../../lib/linear";
import { MAX_ANSWER_LENGTH, MAX_PROBLEM_LENGTH, type AnswerCheck, type Explanation } from "../../lib/tutor";

const tutorPrompt = [
  "You are a math tutor. Treat the user message as a problem to help with.",
  "For unrelated requests, ask for a math problem instead.",
  "If the problem is ambiguous, ask for the missing information rather than making it up.",
  "Use Markdown, $...$ for inline math, and $$ on separate lines for display math.",
].join(" ");

function error(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return error("Send a JSON object with a math problem.", 400);
  }

  const { problem: input, mode = "solution", candidate } = body as Record<string, unknown>;
  if (typeof input !== "string" || !input.trim() || input.length > MAX_PROBLEM_LENGTH) {
    return error(`Enter a math problem between 1 and ${MAX_PROBLEM_LENGTH} characters.`, 400);
  }
  if (mode !== "hint" && mode !== "solution" && mode !== "check") {
    return error("Choose a hint, a solution, or an answer check.", 400);
  }

  const problem = input.trim();
  const equation = parseLinearEquation(problem);
  if (mode === "check") {
    if (!equation?.answer) {
      return error("Answer checking is available for linear equations in x with one solution.", 422);
    }
    const correct = typeof candidate === "string" && candidate.length <= MAX_ANSWER_LENGTH
      ? checkAnswer(equation.answer, candidate)
      : null;
    if (correct === null) {
      return error("Enter an integer or a fraction like -3 or 5/2. Use a nonzero denominator.", 400);
    }
    return Response.json({ kind: "check", correct } satisfies AnswerCheck);
  }

  if (equation) {
    return Response.json({
      kind: "explanation",
      source: "algebra",
      message: mode === "hint" ? getLinearHint(equation) : getLinearSolution(equation),
      canCheck: mode === "hint" && equation.answer !== null,
    } satisfies Explanation);
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return error("The AI tutor is unavailable. Try one of the linear equation examples below the input.", 503);
  }

  try {
    const client = new OpenAI({ apiKey, timeout: 15_000, maxRetries: 0 });
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      max_completion_tokens: 1_000,
      messages: [
        {
          role: "developer",
          content: `${tutorPrompt} ${mode === "hint"
            ? "Give one concise hint about the next step. Do not reveal the final answer."
            : "Show the key steps and give the final answer. Be concise."}`,
        },
        { role: "user", content: problem },
      ],
    });
    const choice = completion.choices[0];
    const message = choice?.message.content?.trim();
    if (!message || choice.finish_reason === "length" || choice.finish_reason === "content_filter") {
      return error("The AI tutor could not finish a reply. Try rephrasing your problem.", 502);
    }
    return Response.json({ kind: "explanation", source: "ai", message, canCheck: false } satisfies Explanation);
  } catch (cause) {
    if (cause instanceof OpenAI.APIConnectionTimeoutError) {
      return error("The AI tutor took too long. Try again in a moment.", 504);
    }
    if (cause instanceof OpenAI.RateLimitError) {
      return error("The AI tutor is busy. Try again in a moment.", 503);
    }
    console.error("AI tutor request failed", cause instanceof OpenAI.APIError ? cause.status : undefined);
    return error("The AI tutor could not respond. Try again in a moment.", 502);
  }
}
