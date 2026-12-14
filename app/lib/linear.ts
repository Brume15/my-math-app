type Expression = { coefficient: number; constant: number };
type Fraction = { numerator: number; denominator: number };

export type LinearEquation = {
  left: Expression;
  right: Expression;
  coefficient: number;
  constant: number;
  answer: Fraction | null;
};

const termPattern = String.raw`(?:\d{0,6}\s*x|\d{1,6})`;
const sidePattern = new RegExp(
  String.raw`^[+-]?\s*${termPattern}(?:\s*[+-]\s*${termPattern})*$`,
  "i",
);
const signedTermPattern = new RegExp(String.raw`[+-]?\s*${termPattern}`, "gi");

function parseSide(side: string): Expression | null {
  if (!sidePattern.test(side)) return null;

  const expression = { coefficient: 0, constant: 0 };
  for (const [term] of side.matchAll(signedTermPattern)) {
    const value = term.replace(/\s/g, "").toLowerCase();
    if (value.endsWith("x")) {
      const coefficient = value.slice(0, -1);
      const hasExplicitCoefficient = /\d/.test(coefficient);
      expression.coefficient += Number(hasExplicitCoefficient ? coefficient : `${coefficient}1`);
    } else {
      expression.constant += Number(value);
    }
  }
  return expression;
}

function reduceFraction(numerator: number, denominator: number): Fraction {
  let divisor = Math.abs(numerator);
  let remainder = Math.abs(denominator);
  while (remainder !== 0) {
    [divisor, remainder] = [remainder, divisor % remainder];
  }

  const sign = Math.sign(denominator);
  return {
    numerator: numerator === 0 ? 0 : (numerator / divisor) * sign,
    denominator: Math.abs(denominator) / divisor,
  };
}

export function parseLinearEquation(problem: string): LinearEquation | null {
  const sides = problem.replace(/−/g, "-").split("=");
  if (sides.length !== 2 || !/x/i.test(problem)) return null;

  const left = parseSide(sides[0].trim());
  const right = parseSide(sides[1].trim());
  if (!left || !right) return null;

  // Move the variable terms left and the constants right to get coefficient * x = constant.
  const coefficient = left.coefficient - right.coefficient;
  const constant = right.constant - left.constant;
  const answer = coefficient === 0 ? null : reduceFraction(constant, coefficient);
  return { left, right, coefficient, constant, answer };
}

export function checkAnswer(answer: Fraction, candidate: string): boolean | null {
  const match = /^([+-]?\d{1,10})(?:\s*\/\s*([+-]?\d{1,10}))?$/.exec(
    candidate.trim().replace(/−/g, "-"),
  );
  if (!match) return null;

  const denominator = Number(match[2] ?? "1");
  if (denominator === 0) return null;

  const attempt = reduceFraction(Number(match[1]), denominator);
  return attempt.numerator === answer.numerator && attempt.denominator === answer.denominator;
}

function formatExpression({ coefficient, constant }: Expression): string {
  if (coefficient === 0) return String(constant);

  const variable = coefficient === 1 ? "x" : coefficient === -1 ? "-x" : `${coefficient}x`;
  if (constant === 0) return variable;

  return `${variable} ${constant < 0 ? "-" : "+"} ${Math.abs(constant)}`;
}

export function getLinearHint(equation: LinearEquation): string {
  if (equation.right.coefficient !== 0) {
    return "**Start by moving the variable terms together.** Subtract the $x$-term on the right from both sides. Then simplify each side.";
  }
  if (equation.left.constant !== 0) {
    return "**Start by moving the constant.** Subtract the constant on the left from both sides. What does that leave next to $x$?";
  }
  if (equation.coefficient === 0) {
    return "**Simplify both sides.** If the $x$-terms cancel, compare the constants. Do both sides have the same value?";
  }
  return "**Isolate $x$.** Divide both sides by the coefficient of $x$. Keep the result as a fraction if the division is uneven.";
}

export function getLinearSolution(equation: LinearEquation): string {
  const { left, right, coefficient, constant, answer } = equation;
  const simplified = `${formatExpression(left)} = ${formatExpression(right)}`;
  const rearranged = `${formatExpression({ coefficient, constant: 0 })} = ${constant}`;
  const steps = [
    "**1. Combine like terms.** Group the $x$-terms and constants on each side.",
    `$$\n${simplified}\n$$`,
    "**2. Rearrange.** Subtract the right-hand $x$-term and the left-hand constant from both sides.",
    `$$\n${rearranged}\n$$`,
  ];

  if (!answer) {
    steps.push(constant === 0
      ? "**3. Interpret the result.** Both sides are equal for every value of $x$. There are **infinitely many solutions**."
      : "**3. Interpret the result.** The constants are unequal for every value of $x$. There is **no solution**.");
    return steps.join("\n\n");
  }

  const sign = answer.numerator < 0 ? "-" : "";
  const value = answer.denominator === 1
    ? String(answer.numerator)
    : `${sign}\\frac{${Math.abs(answer.numerator)}}{${answer.denominator}}`;
  steps.push(coefficient === 1
    ? "**3. Read the answer.** The coefficient of $x$ is $1$, so $x$ is already isolated."
    : `**3. Isolate $x$.** Divide both sides by $${coefficient}$ and simplify.`);
  steps.push(`$$\n\\boxed{x = ${value}}\n$$`);
  return steps.join("\n\n");
}
