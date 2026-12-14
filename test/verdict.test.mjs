import { test } from "node:test";
import assert from "node:assert/strict";
import { verdict, letter, STANDINGS } from "../src/verdict.mjs";

const period = { from: "2026-11-09", to: "2026-12-13" };
const c = (types) => ({ offenses: types.map((type) => ({ type, evidence: "x" })) });
const many = (n, types = ["shouting"]) => Array.from({ length: n }, () => c(types));

test("standing comes from the share of prompts, with fixed cut points", () => {
  assert.deepEqual(STANDINGS, ["In good standing", "Verbal warning on file", "Final written warning", "Termination recommended"]);
  assert.equal(verdict(many(99), 10000, period).standing, "In good standing");
  assert.equal(verdict(many(100), 10000, period).standing, "Verbal warning on file");
  assert.equal(verdict(many(699), 10000, period).standing, "Final written warning");
  assert.equal(verdict(many(700), 10000, period).standing, "Termination recommended");
});

test("zero prompts is in good standing without dividing by zero", () => {
  const v = verdict([], 0, period);
  assert.equal(v.standing, "In good standing");
  assert.equal(v.share, 0);
});

test("offenses are counted and ordered major to minor, zero counts dropped", () => {
  const v = verdict([c(["shouting", "punctuation"]), c(["name_calling"]), c(["shouting"])], 100, period);
  assert.equal(v.count, 3);
  assert.deepEqual(v.offenses.map((o) => [o.type, o.count]), [["name_calling", 1], ["shouting", 2], ["punctuation", 1]]);
  assert.ok(v.offenses.every((o) => o.label && o.line));
});

test("the letter names the standing, count, period and top two offenses", () => {
  const v = verdict([...many(30, ["shouting"]), ...many(6, ["name_calling"]), ...many(2, ["punctuation"])], 1000, period);
  const l = letter(v);
  assert.equal(l.subject, "RE: Final Written Warning");
  const body = l.paragraphs.join(" ");
  assert.match(body, /38 complaints/);
  assert.match(body, /November 9/);
  assert.match(body, /December 13/);
  assert.match(body, /name-calling directed at a colleague \(6\)/i);
  assert.match(body, /raised voice \(capital letters\) \(30\)/i);
  assert.equal(l.signoff, "Human Resources (on behalf of your agent)");
});

test("a clean file gets a commendation", () => {
  const l = letter(verdict([], 500, period));
  assert.match(l.subject, /Commendation/);
});

test("one complaint reads in the singular", () => {
  const l = letter(verdict(many(1), 10, period));
  assert.match(l.paragraphs[0], /1 complaint filed/);
});
