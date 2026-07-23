"use client";
import { useState } from "react";
import 'katex/dist/katex.min.css';
import ReactMarkdown from 'react-markdown';
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

export default function Home() {
  const [problem, setProblem] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setloading] = useState(false);

async function onClick() {
  setloading(true)
  const response = await fetch("/api/solve", {
    method: "POST",
    body: JSON.stringify({problem: problem}) /*Converting it to JSON format */
  })
  const display = await response.json()  /*Reverting it back from JSON format*/
  setAnswer(display.message)
  setloading(false)
}

  return (
    <div style={{ padding: "40px", maxWidth:"800px", margin:"0 auto"}}>
      <h1>AI Math Solver</h1>
      <textarea
        value={problem}
        onChange={(e) => setProblem(e.target.value)}
        placeholder="Type your math problem here..."
        rows={4}
        style={{ width: "100%", fontSize: "16px" }}
      />
      <br />
      <button onClick={() => onClick()}>
        {loading ? "Solving..." : "Solve"}
      </button>
      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{answer}</ReactMarkdown>
    </div>
  );
}