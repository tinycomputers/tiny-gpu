/**
 * TinyGPU Gemini proxy - Cloudflare Worker for the two AI features on the docs site.
 *
 * It keeps the Gemini key off the page and only serves those two features: the prompts
 * live here, and a request can only pick a task and fill in its one input.
 *
 *   POST {"task": "kernel",  "input": "<description, up to 1000 characters>"}
 *   POST {"task": "explain", "input": "arrays" | "divergence" | "barriers"}
 *   -> {"text": "..."} or {"error": "..."}
 *
 * The Origin check only stops other websites, and the rate limits are approximate and
 * per Cloudflare location. Also set a quota or budget on the key itself.
 *
 * Deploy, from this directory:
 *   npx wrangler secret put GEMINI_API_KEY
 *   npx wrangler deploy
 */

const MAX_BODY_CHARS = 4096;
const MAX_INPUT_CHARS = 1000;
const MAX_OUTPUT_TOKENS = 2048;

const KERNEL_PROMPT = `You write kernels for TinyGPU, a small GPU simulator in Python.
Turn the user's description of a parallel algorithm into .tgpu assembly. If the text does
not describe one, say so in one line and write no code.
Use only these instructions. There is no SUB, DIV, MOD or shift.
- SET Rd, x | ADD Rd, a, b | MUL Rd, a, b (a, b, x: register or integer)
- LD Rd, addr | ST addr, Rs (global memory; addr: register or integer, no brackets)
- SHLD Rd, addr | SHST addr, Rs (memory shared by one block)
- CSWAP addrA, addrB (swap the two memory values if mem[addrA] > mem[addrB])
- JMP label | BEQ a, b, label | BNE a, b, label
- CMP a, b, then BRGT label, BRLT label or BRZ label
- SYNC (barrier for all threads) | SYNCB (barrier for one block) | NOP
Registers are R0 to R7. R5 is the block id, R6 the thread's index in its block and R7 the
thread id. A label sits on its own line, ends with a colon and must not start with R.
Comments start with ;. The program ends after its last line.
Comment the code to explain what each part does across threads.`;

const EXPLAIN_PROMPT = `You are a friendly computer science tutor. Explain the concept simply,
with an analogy suitable for a beginner, in under 4 sentences.`;

const CONCEPTS = {
  arrays:
    "How a GPU simulator can keep all registers, memory and program counters in arrays, so that the whole state can be recorded and plotted",
  divergence: "GPU branch divergence and execution masks",
  barriers: "Barrier synchronization in parallel computing",
};

/** Returns {system, prompt}, or null if the request is not one the site makes. */
function buildPrompt(body) {
  if (typeof body?.input !== "string") return null;
  const input = body.input.trim();
  if (body.task === "kernel" && input && input.length <= MAX_INPUT_CHARS) {
    return { system: KERNEL_PROMPT, prompt: input };
  }
  if (body.task === "explain" && Object.hasOwn(CONCEPTS, input)) {
    return { system: EXPLAIN_PROMPT, prompt: CONCEPTS[input] };
  }
  return null;
}

async function withinRateLimits(request, env) {
  const visitor = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const perVisitor = await env.VISITOR_LIMITER.limit({ key: visitor });
  if (!perVisitor.success) return false;
  return (await env.TOTAL_LIMITER.limit({ key: "all" })).success;
}

async function askGemini(env, { system, prompt }) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS },
      }),
    }
  );
  if (!response.ok) throw new Error(`Gemini returned ${response.status}`);
  const data = await response.json();
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  return parts.map((part) => part.text ?? "").join("");
}

export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN,
      Vary: "Origin",
    };
    const reply = (status, body) => Response.json(body, { status, headers: cors });

    if (request.headers.get("Origin") !== env.ALLOWED_ORIGIN) {
      return reply(403, { error: "Origin not allowed" });
    }
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          ...cors,
          "Access-Control-Allow-Methods": "POST",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
        },
      });
    }
    if (request.method !== "POST") {
      return reply(405, { error: "Method not allowed" });
    }

    try {
      // A missing limiter binding throws here, so a bad deploy never runs unlimited.
      if (!(await withinRateLimits(request, env))) {
        return reply(429, { error: "Too many requests" });
      }

      const raw = await request.text();
      let ask = null;
      if (raw.length <= MAX_BODY_CHARS) {
        try {
          ask = buildPrompt(JSON.parse(raw));
        } catch {
          // Not JSON: rejected below.
        }
      }
      if (!ask) return reply(400, { error: "Invalid request" });

      const text = await askGemini(env, ask);
      return reply(200, { text: text || "No response generated." });
    } catch (error) {
      console.error(error); // Details stay in the Worker's logs.
      return reply(502, { error: "AI service unavailable" });
    }
  },
};
