"use client";
import { useState } from "react";

export default function Home() {
  const [problem, setProblem] = useState("");
  const [answer, setAnswer] = useState("");

async function onClick() {
  const response = await fetch("/api/solve", {
    method: "POST",
    body: JSON.stringify({problem: problem}) /*Converting it to JSON format */
  })
  const display = await response.json()  /*Reverting it back from JSON format*/
  setAnswer(display.message)
}

  return (
    <div style={{ padding: "40px" }}>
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
        Solve
      </button>
      <p>{answer}</p>
    </div>
  );
}