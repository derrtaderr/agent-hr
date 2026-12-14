import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { readSessions, stripPasted, isTyped } from "../src/read.mjs";

const ROOT = fileURLToPath(new URL("./fixtures/projects", import.meta.url));

test("reads only typed prompts from interactive top-level sessions", async () => {
  const prompts = await readSessions(ROOT);
  assert.deepEqual(prompts.map((p) => p.text), ["WHY DID YOU DELETE MY FILE", "please fix the tests"]);
  assert.equal(prompts[0].project, "proj-a");
  assert.equal(prompts[0].sessionId, "s1");
  assert.equal(prompts[0].ts, "2026-12-01T10:00:00Z");
});

test("since filters out older prompts", async () => {
  assert.deepEqual(await readSessions(ROOT, { since: "2099-01-01" }), []);
});

test("stripPasted removes pasted blocks and fenced code", () => {
  assert.equal(stripPasted("look at this <pasted_content id=1>ERROR FATAL</pasted_content> WHY"), "look at this  WHY");
  assert.equal(stripPasted("see\n```\nSELECT * FROM X\n```\nok"), "see\n\nok");
});

test("isTyped rejects tool results, meta, wrappers and continuations", () => {
  assert.equal(isTyped({ type: "user", entrypoint: "cli", message: { content: "hi" } }), true);
  assert.equal(isTyped({ type: "user", entrypoint: "sdk-cli", message: { content: "hi" } }), false);
  assert.equal(isTyped({ type: "user", entrypoint: "cli", isMeta: true, message: { content: "hi" } }), false);
  assert.equal(isTyped({ type: "user", entrypoint: "cli", message: { content: [{ type: "tool_result" }] } }), false);
  assert.equal(isTyped({ type: "user", entrypoint: "cli", message: { content: "<command-name>x" } }), false);
});
