// Run with: node --test worker/index.test.mjs
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import worker from "./index.mjs";

const SITE = "https://site.example";
const realFetch = globalThis.fetch;
const realError = console.error;
afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
});

function limiter(limit) {
  const counts = new Map();
  return {
    async limit({ key }) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
      return { success: counts.get(key) <= limit };
    },
  };
}

function makeEnv(overrides = {}) {
  return {
    ALLOWED_ORIGIN: SITE,
    GEMINI_MODEL: "test-model",
    GEMINI_API_KEY: "test-key",
    VISITOR_LIMITER: limiter(5),
    TOTAL_LIMITER: limiter(30),
    ...overrides,
  };
}

/** Replaces the call to Gemini and records what the worker sent. */
function stubGemini(response = () => Response.json({ candidates: [{ content: { parts: [{ text: "ok" }] } }] })) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    return response();
  };
  return calls;
}

function send(body, { env = makeEnv(), origin = SITE, method = "POST", ip = "192.0.2.1" } = {}) {
  const headers = { "CF-Connecting-IP": ip };
  if (origin) headers.Origin = origin;
  const init = { method, headers };
  if (method === "POST") init.body = typeof body === "string" ? body : JSON.stringify(body);
  return worker.fetch(new Request("https://proxy.example/", init), env);
}

test("a kernel request uses the worker's own prompt, model and output cap", async () => {
  const calls = stubGemini();
  const response = await send({ task: "kernel", input: "add two vectors" });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { text: "ok" });
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), SITE);

  const [{ url, headers, body }] = calls;
  assert.match(url, /\/models\/test-model:generateContent$/); // the key is not in the URL
  assert.equal(headers["x-goog-api-key"], "test-key");
  assert.match(body.systemInstruction.parts[0].text, /TinyGPU/);
  assert.equal(body.contents[0].parts[0].text, "add two vectors");
  assert.ok(body.generationConfig.maxOutputTokens > 0);
});

test("explain only accepts the concepts on the page", async () => {
  const calls = stubGemini();
  for (const input of ["arrays", "divergence", "barriers"]) {
    assert.equal((await send({ task: "explain", input })).status, 200);
  }
  assert.equal(calls.length, 3);
  for (const input of ["something else", "constructor"]) {
    assert.equal((await send({ task: "explain", input })).status, 400);
  }
  assert.equal(calls.length, 3);
});

test("invalid requests are rejected without calling Gemini", async () => {
  const calls = stubGemini();
  const env = makeEnv({ VISITOR_LIMITER: limiter(100) });
  const invalid = [
    "not json",
    "null",
    {},
    { prompt: "hello", systemPrompt: "hello" },
    { task: "other", input: "x" },
    { task: "kernel", input: "  " },
    { task: "kernel", input: 5 },
    { task: "kernel", input: "x".repeat(1001) },
    { task: "kernel", input: "x", padding: "x".repeat(5000) },
  ];
  for (const body of invalid) assert.equal((await send(body, { env })).status, 400);
  assert.equal(calls.length, 0);
});

test("other origins and methods are refused", async () => {
  const calls = stubGemini();
  const body = { task: "kernel", input: "x" };
  assert.equal((await send(body, { origin: "https://other.example" })).status, 403);
  assert.equal((await send(body, { origin: null })).status, 403);
  assert.equal((await send(null, { method: "GET" })).status, 405);
  assert.equal(calls.length, 0);
});

test("preflight succeeds for the site", async () => {
  const response = await send(null, { method: "OPTIONS" });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), SITE);
});

test("both rate limits apply", async () => {
  const calls = stubGemini();
  const body = { task: "explain", input: "arrays" };

  const perVisitor = makeEnv({ VISITOR_LIMITER: limiter(1) });
  assert.equal((await send(body, { env: perVisitor })).status, 200);
  assert.equal((await send(body, { env: perVisitor })).status, 429);
  assert.equal((await send(body, { env: perVisitor, ip: "192.0.2.2" })).status, 200);

  const total = makeEnv({ TOTAL_LIMITER: limiter(1) });
  assert.equal((await send(body, { env: total })).status, 200);
  assert.equal((await send(body, { env: total, ip: "192.0.2.2" })).status, 429);
  assert.equal(calls.length, 3);
});

test("a deploy without the limiters serves nothing", async () => {
  console.error = () => {};
  const calls = stubGemini();
  const env = makeEnv({ VISITOR_LIMITER: undefined });
  assert.equal((await send({ task: "explain", input: "arrays" }, { env })).status, 502);
  assert.equal(calls.length, 0);
});

test("upstream errors are not passed on to the visitor", async () => {
  console.error = () => {};
  stubGemini(() => new Response("internal details", { status: 403 }));
  const response = await send({ task: "explain", input: "arrays" });
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: "AI service unavailable" });
});
