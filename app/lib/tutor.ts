export const MAX_PROBLEM_LENGTH = 2_000;
export const MAX_ANSWER_LENGTH = 40;

export type ExplanationMode = "hint" | "solution";

export type TutorRequest =
  | { problem: string; mode: ExplanationMode }
  | { problem: string; mode: "check"; candidate: string };

export type Explanation = {
  kind: "explanation";
  source: "algebra" | "ai";
  message: string;
  canCheck: boolean;
};

export type AnswerCheck = { kind: "check"; correct: boolean };
