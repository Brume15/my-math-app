import assert from "node:assert/strict";
import test from "node:test";
import {
  checkAnswer,
  getLinearHint,
  getLinearSolution,
  parseLinearEquation,
} from "../app/lib/linear.ts";

test("combines terms with spaces, implicit coefficients, and Unicode minus", () => {
  const equation = parseLinearEquation("7 + X − 2 x + 3x = x + 10");
  assert.deepEqual(equation.left, { coefficient: 2, constant: 7 });
  assert.deepEqual(equation.right, { coefficient: 1, constant: 10 });
  assert.deepEqual(equation.answer, { numerator: 3, denominator: 1 });
});

test("reduces fractional answers with negative coefficients and normalizes zero", () => {
  const equation = parseLinearEquation("-4x + 1 = 11");
  assert.deepEqual(equation.answer, { numerator: -5, denominator: 2 });
  assert.match(getLinearSolution(equation), /\\boxed\{x = -\\frac\{5\}\{2\}\}/);
  assert.deepEqual(parseLinearEquation("-2x = 0").answer, { numerator: 0, denominator: 1 });
});

test("distinguishes identities from contradictions", () => {
  const identity = parseLinearEquation("2x + 3 = x + x + 3");
  const contradiction = parseLinearEquation("3x + 2 = 3x - 5");
  assert.equal(identity.answer, null);
  assert.equal(contradiction.answer, null);
  assert.match(getLinearSolution(identity), /infinitely many solutions/);
  assert.match(getLinearSolution(contradiction), /no solution/);
});

test("keeps a final answer out of the hint and accepts equivalent fractions", () => {
  const equation = parseLinearEquation("4x - 1 = 9");
  assert.doesNotMatch(getLinearHint(equation), /5\/2|\\frac|x\s*=/);
  assert.equal(checkAnswer(equation.answer, "10 / 4"), true);
  assert.equal(checkAnswer(equation.answer, "−10 / -4"), true);
  assert.equal(checkAnswer(equation.answer, "3"), false);
  assert.equal(checkAnswer(equation.answer, "5/0"), null);
  assert.equal(checkAnswer(equation.answer, "2.5"), null);
});

test("leaves unsupported and malformed syntax for the fallback", () => {
  for (const input of ["", "7 = 7", "2x+1=3=4", "x^2=4", "2(x+1)=4", "x/2=4",
    "2y=4", "2 3x=4", "x + -2=4", "x+2junk=4", "x=1000000", "Find x if x=3"]) {
    assert.equal(parseLinearEquation(input), null, input);
  }
});
