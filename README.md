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
