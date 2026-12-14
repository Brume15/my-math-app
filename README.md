# Math Desk

A Next.js math tutor with hints, answer checks, and worked solutions. The built-in algebra solver runs without an OpenAI key. Other math questions can use the existing OpenAI integration.

## Run locally

Use Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For AI hints and solutions, set `OPENAI_API_KEY` in the root `.env.local` file and restart the server.

```sh
npm test
npm run lint
npm run build
```

## Two-minute demo

1. Choose `4x - 1 = 9` and get a hint. The tutor suggests moving the constant.
2. Check `3`, then `10/4`. The first attempt gets feedback and the second is accepted.
3. Reveal the worked solution. It shows the intermediate steps and `x = 5/2`.
4. Solve `3x + 2 = 3x - 5`. The variable terms cancel and the result is a contradiction.

## How a request works

1. [The page](app/page.tsx) sends the problem and a mode to `POST /api/solve`. The modes are `hint`, `check`, and `solution`. A check includes the learner's attempt.
2. [The route](app/api/solve/route.ts) validates the request and asks the algebra solver if it supports the input. A recognized equation gets an immediate, labeled response. Explanation requests outside that grammar can go to OpenAI. The key is read inside the server route.
3. [The solver](app/lib/linear.ts) groups each side into a coefficient of `x` and a constant. It subtracts the right coefficient from the left and the left constant from the right to get `ax = b`. When `a` is nonzero, it reduces `b/a` with the greatest common divisor. If `a` is zero, `b` determines whether every value works or no value works.
4. The page renders explanations using Markdown and KaTeX. An answer check compares two reduced fractions and returns a boolean. It works independently of the hint and solution requests.

## Interview walkthrough

A good starting point in your own words:

> The first version sent every question to a language model and displayed its response. I wanted learners to be able to try the next step themselves. The app now gives a hint, checks their attempt on supported equations, and reveals the worked solution when asked.

| Question you might get | What to explain |
| --- | --- |
| Why use an algebra solver? | Linear equations have a small, predictable solution procedure. That lets the app check answers exactly, run the demo without a model key, and test edge cases with known outcomes. |
| Why keep the AI path? | The exact solver handles sums of integer terms in `x` with one equals sign. OpenAI gives the app wider coverage for inputs such as word problems, parentheses, fractions in the equation, and other topics. AI output is labeled because its math can be wrong. |
| Why reduce fractions? | `10/4` and `5/2` describe the same value. Reducing both to the same numerator and positive denominator makes the equality check exact. Integer terms are capped at six digits and inputs at 2,000 characters, keeping the sums within JavaScript's safe integer range. |
| Why one route and no database? | Every request carries the information needed to answer it. The server can recompute the equation on a check, and the browser keeps the current problem and attempt in React state. A refresh clears that state. |
| Where can this fail? | Unsupported algebra syntax goes to the model when configured. The model may return incorrect math, reveal an answer in a hint, or time out. The route reports a friendly error if the model is unavailable. The public model endpoint would need shared quotas if usage grew. |

Read the route with the `4x - 1 = 9` example open. Then close the code and explain why it becomes `4x = 10`, why `10/4` passes the check, and what changes for a question about derivatives.
