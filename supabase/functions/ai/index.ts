import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { GoogleGenAI, ApiError } from "npm:@google/genai@1";
import Anthropic from "npm:@anthropic-ai/sdk@1";

// Model IDs are configured as Supabase secrets, never hardcoded: Gemini model
// availability changes, so the `health` action confirms them before go-live.
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
const MODEL_RESEARCH = Deno.env.get("GEMINI_MODEL_RESEARCH") ?? "";
const MODEL_FAST = Deno.env.get("GEMINI_MODEL_FAST") || MODEL_RESEARCH;
const REQUEST_TIMEOUT_MS = 100_000; // stays inside the Edge Function wall-clock limit

const gemini = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

// Claude runs alongside Gemini. AI_PRIMARY picks which provider is tried first
// ("gemini" by default); when it fails or is not configured, the other one answers.
const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
const CLAUDE_MODEL = Deno.env.get("CLAUDE_MODEL") || "claude-sonnet-5-5";
const CLAUDE_MODEL_FAST = Deno.env.get("CLAUDE_MODEL_FAST") || "claude-haiku-5-5";
const AI_PRIMARY = (Deno.env.get("AI_PRIMARY") || "gemini").toLowerCase() === "claude" ? "claude" : "gemini";
const anthropic = ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: ANTHROPIC_API_KEY, timeout: REQUEST_TIMEOUT_MS, maxRetries: 1 })
  : null;

const geminiReady = (tier?: "research" | "fast") =>
  Boolean(gemini) && Boolean(tier === "fast" ? MODEL_FAST : MODEL_RESEARCH);
const claudeReady = () => Boolean(anthropic);
const aiConfigured = (tier?: "research" | "fast") => geminiReady(tier) || claudeReady();

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

class HttpError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function requireString(value: unknown, label: string, maxLength: number) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new HttpError(`${label} is missing or invalid.`);
  }
  return value.trim();
}

function markToAps(mark: number) {
  if (mark >= 80) return 7;
  if (mark >= 70) return 6;
  if (mark >= 60) return 5;
  if (mark >= 50) return 4;
  if (mark >= 40) return 3;
  if (mark >= 30) return 2;
  return 1;
}

function calculateApsVariants(subjects: Array<{ subject: string; mark: number }>) {
  const marked = subjects.map(item => ({
    ...item,
    points: markToAps(item.mark),
  }));
  const nonLifeOrientation = marked
    .filter(item => item.subject !== "Life Orientation")
    .sort((left, right) => right.points - left.points);
  const bestSix = nonLifeOrientation.slice(0, 6);
  const lifeOrientation = marked.find(item => item.subject === "Life Orientation");
  const baseScore = bestSix.reduce((total, item) => total + item.points, 0);
  const halfLifeOrientation = lifeOrientation
    ? Math.min(2, Math.floor(lifeOrientation.points / 2))
    : 0;
  const bestSixOverall = [...marked]
    .sort((left, right) => right.points - left.points)
    .slice(0, 6);

  return {
    variants: [
      { label: "Best 6, excluding Life Orientation", score: baseScore },
      {
        label: "Best 6, including Life Orientation",
        score: bestSixOverall.reduce((total, item) => total + item.points, 0),
      },
      { label: "Best 6 + half Life Orientation", score: baseScore + halfLifeOrientation },
    ],
  };
}

function pathwayPrompt({
  subjects,
  interests,
  careerGoals,
  grade,
  province,
  studyStartYear,
  aps,
}: Record<string, any>) {
  const subjectList = subjects.map((subject: Record<string, unknown>) =>
    `- ${String(subject.subject)}: ${Number(subject.mark)}%`
  ).join("\n");
  const apsList = Array.isArray(aps?.variants)
    ? aps.variants.map((variant: Record<string, unknown>) =>
      `- ${String(variant.label)}: ${Number(variant.score)} points`
    ).join("\n")
    : "Not provided";

  return `You are EduPath SA's education advisor for South African students. Use web search to research current admission requirements for the requested study-start year. Prioritise official university, college and government websites. Be practical and cautious.

LEARNER PROFILE
Grade/level: ${grade || "Grade 12"}
Preferred province: ${province || "Not specified"}
Intended study-start year: ${studyStartYear || "Not specified"}
Subjects and marks:
${subjectList}
Indicative APS calculations (institution rules differ):
${apsList}
Interests: ${interests || "Not specified"}
Career goals: ${careerGoals || "Not specified"}

Return a single JSON object only. Use this shape:
{
  "summary": "Personalised 2-3 sentence summary",
  "top_pathways": [{
    "rank": 1,
    "field": "Field of study",
    "programmes": ["Programme"],
    "qualification_types": ["Degree", "Diploma"],
    "why_suitable": "Why it may fit",
    "key_requirements": "Typical requirements; explain that they vary",
    "requirements_to_check": ["Specific subject requirements or application condition to verify"],
    "profile_evidence": ["Learner subject/mark or stated interest that supports the match"],
    "potential_gaps": ["Specific missing/weak prerequisite, or state that no subject gaps were identified from the supplied profile"],
    "typical_aps_min": null,
    "aps_context": "Use a number only when found in a current source; otherwise null and say it varies",
    "improvement_actions": ["Practical step addressing a potential gap"],
    "institutions": ["South African institution"],
    "match_level": "strong_match"
  }],
  "alternative_pathways": [{
    "title": "Alternative route",
    "description": "What it involves",
    "suitable_if": "When to consider it"
  }],
  "improvement_tips": [{
    "subject": "Subject",
    "current_mark": 0,
    "tip": "Practical advice"
  }],
  "next_steps": ["Concrete action"],
  "funding_note": "General funding guidance"
}

Include university, diploma, TVET, bridging and other realistic routes where relevant. Prefer options in the learner's province, while noting strong national alternatives. For every recommendation, distinguish profile evidence from missing information and institution-specific requirements. Never infer a missing subject mark, guarantee admission or funding, or invent a minimum APS/subject mark; use null when no reliable current source confirms a value. Explain that the learner must confirm the current programme page and application deadline with the institution.`;
}

// Google Search grounding returns sources in groundingMetadata.groundingChunks.
function geminiSources(groundingMetadata: Record<string, any> | undefined) {
  const chunks = Array.isArray(groundingMetadata?.groundingChunks) ? groundingMetadata.groundingChunks : [];
  const seen = new Set<string>();
  const sources: Array<{ title: string; url: string }> = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    if (typeof uri !== "string") continue;
    try {
      const url = new URL(uri);
      if (url.protocol !== "https:" || seen.has(url.href)) continue;
      seen.add(url.href);
      const title = typeof chunk.web.title === "string" && chunk.web.title.trim()
        ? chunk.web.title.slice(0, 200)
        : url.hostname;
      sources.push({ title, url: url.href });
    } catch {
      continue;
    }
  }
  return sources;
}

function fundingPrompt(items: Array<{ name: string; funder?: string }>) {
  const list = items.map(item =>
    `- ${item.name}${item.funder ? ` (${item.funder})` : ""}`
  ).join("\n");

  return `Check the current application status of these South African student funding opportunities using web search:
${list}

Return only a JSON array, with one item per opportunity:
[{"name":"exact supplied name","status":"open","closing_date":"YYYY-MM-DD or null","note":"short explanation or null"}]

Use status open, closed, or unknown. An annual programme between application cycles is not permanently closed. Use unknown if reliable current information is unavailable. Do not guess dates.`;
}

const BLOCKED_REASONS = new Set(["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "RECITATION"]);
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

type GenerateOptions = {
  maxOutputTokens?: number;
  tier?: "research" | "fast";
  webSearch?: boolean;
  json?: boolean;
  systemInstruction?: string;
  responseSchema?: Record<string, unknown>;
  temperature?: number;
};

async function generateGemini(prompt: string, options: {
  maxOutputTokens?: number;
  tier?: "research" | "fast";
  webSearch?: boolean;
  json?: boolean;
  systemInstruction?: string;
  responseSchema?: Record<string, unknown>;
  temperature?: number;
}) {
  const model = options.tier === "fast" ? MODEL_FAST : MODEL_RESEARCH;
  if (!gemini || !model) {
    throw new HttpError(
      "EduPath AI is not configured. Set GEMINI_API_KEY and GEMINI_MODEL_RESEARCH in Supabase Edge Function secrets.",
      503,
    );
  }

  const config: Record<string, unknown> = {
    maxOutputTokens: options.maxOutputTokens ?? 8192,
    httpOptions: { timeout: REQUEST_TIMEOUT_MS },
  };
  if (options.webSearch) {
    // Grounding with Google Search. The JSON shape is requested in the prompt and validated
    // server-side, because grounding metadata can come back empty when combined with a schema.
    config.tools = [{ googleSearch: {} }];
  } else if (options.json || options.responseSchema) {
    config.responseMimeType = "application/json";
    if (options.responseSchema) config.responseSchema = options.responseSchema;
  }
  if (options.systemInstruction) config.systemInstruction = options.systemInstruction;
  if (typeof options.temperature === "number") config.temperature = options.temperature;

  const started = Date.now();
  let response: Record<string, any> | null = null;
  // One controlled retry, only for rate limits and transient server errors.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      response = await gemini.models.generateContent({ model, contents: prompt, config }) as unknown as Record<string, any>;
      break;
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0;
      const retryable = status === 429 || status >= 500;
      if (attempt === 0 && retryable) {
        await sleep(1500);
        continue;
      }
      if (status === 400 || status === 401 || status === 403) {
        console.error(`Gemini auth/config error ${status}:`, (error as Error).message);
        throw new HttpError("EduPath AI is misconfigured. An administrator must check the Gemini key and model.", 502);
      }
      if (status === 404) {
        throw new HttpError(`The configured Gemini model (${model}) is not available to this key.`, 502);
      }
      if (status === 429) {
        throw new HttpError("EduPath AI is busy right now. Please wait a minute and try again.", 429);
      }
      if (status >= 500) {
        throw new HttpError("Gemini is temporarily unavailable. Please try again shortly.", 503);
      }
      const message = error instanceof Error ? error.message : String(error);
      if (/abort|timeout/i.test(message)) {
        throw new HttpError("EduPath AI took too long to respond. Please try again.", 504);
      }
      console.error("Gemini request failed:", message);
      throw new HttpError("EduPath AI could not be reached. Please try again.", 502);
    }
  }
  if (!response) throw new HttpError("EduPath AI could not be reached. Please try again.", 502);

  const candidate = response.candidates?.[0];
  const finishReason: string | undefined = candidate?.finishReason;
  const usage = response.usageMetadata ?? {};
  console.log(JSON.stringify({
    event: "ai_usage",
    provider: "gemini",
    model,
    latency_ms: Date.now() - started,
    prompt_tokens: usage.promptTokenCount,
    output_tokens: usage.candidatesTokenCount,
    thinking_tokens: usage.thoughtsTokenCount,
    grounded: Boolean(options.webSearch),
    finish_reason: finishReason,
  }));

  if (response.promptFeedback?.blockReason || (finishReason && BLOCKED_REASONS.has(finishReason))) {
    throw new HttpError(
      "EduPath AI could not help with this request. Try rephrasing your interests or question.",
      422,
    );
  }

  const text = typeof response.text === "string" ? response.text : "";
  if (!text.trim()) {
    throw new HttpError(
      finishReason === "MAX_TOKENS"
        ? "The AI response was cut off. Please try again."
        : "EduPath AI returned no answer. Please try again.",
      502,
    );
  }

  const groundingMetadata = candidate?.groundingMetadata;
  return {
    text,
    finishReason,
    sources: geminiSources(groundingMetadata),
    // Google's grounding terms require showing these search suggestions alongside grounded answers.
    searchSuggestionsHtml: typeof groundingMetadata?.searchEntryPoint?.renderedContent === "string"
      ? groundingMetadata.searchEntryPoint.renderedContent
      : null,
    provider: "gemini",
    model,
  };
}

function claudeSources(content: unknown) {
  if (!Array.isArray(content)) return [];
  const seen = new Set<string>();
  const sources: Array<{ title: string; url: string }> = [];
  const addSource = (title: unknown, rawUrl: unknown) => {
    if (typeof rawUrl !== "string") return;
    try {
      const url = new URL(rawUrl);
      if (url.protocol !== "https:" || seen.has(url.href)) return;
      seen.add(url.href);
      const label = typeof title === "string" && title.trim() ? title.slice(0, 200) : url.hostname;
      sources.push({ title: label, url: url.href });
    } catch {
      return;
    }
  };
  for (const block of content) {
    if (block?.type === "web_search_tool_result" && Array.isArray(block.content)) {
      for (const result of block.content) addSource(result?.title, result?.url);
    }
    if (block?.type === "text" && Array.isArray(block.citations)) {
      for (const citation of block.citations) addSource(citation?.title, citation?.url);
    }
  }
  return sources;
}

async function generateClaude(prompt: string, options: GenerateOptions) {
  if (!anthropic) {
    throw new HttpError("Claude is not configured. Set ANTHROPIC_API_KEY in Supabase Edge Function secrets.", 503);
  }
  const model = options.tier === "fast" ? CLAUDE_MODEL_FAST : CLAUDE_MODEL;
  let system = options.systemInstruction ?? "";
  if (options.json || options.responseSchema) {
    system += "\n\nRespond with valid JSON only: no prose and no code fences.";
    if (options.responseSchema) system += `\nThe JSON must match this schema: ${JSON.stringify(options.responseSchema)}`;
  }
  const tools = options.webSearch
    ? [{ type: "web_search_20260318", name: "web_search", max_uses: 5 }]
    : undefined;
  const messages: Array<{ role: "user" | "assistant"; content: unknown }> = [{ role: "user", content: prompt }];
  const allContent: Array<Record<string, any>> = [];
  const started = Date.now();

  let response: Record<string, any> | null = null;
  try {
    for (let leg = 0; leg < 3; leg++) {
      response = await anthropic.messages.create({
        model,
        max_tokens: options.maxOutputTokens ?? 8192,
        ...(system.trim() ? { system: system.trim() } : {}),
        ...(typeof options.temperature === "number" ? { temperature: options.temperature } : {}),
        ...(tools ? { tools } : {}),
        messages,
      } as any) as unknown as Record<string, any>;
      allContent.push(...(response.content ?? []));
      if (response.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: response.content });
    }
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      console.error("Anthropic auth error:", error.message);
      throw new HttpError("EduPath AI is misconfigured. An administrator must check the Claude API key.", 502);
    }
    if (error instanceof Anthropic.NotFoundError) {
      throw new HttpError(`The configured Claude model (${model}) is not available to this key.`, 502);
    }
    if (error instanceof Anthropic.RateLimitError) {
      throw new HttpError("EduPath AI is busy right now. Please wait a minute and try again.", 429);
    }
    if (error instanceof Anthropic.APIConnectionTimeoutError) {
      throw new HttpError("EduPath AI took too long to respond. Please try again.", 504);
    }
    if (error instanceof Anthropic.APIError) {
      console.error(`Anthropic API error ${error.status}:`, error.message);
      throw new HttpError("Claude is temporarily unavailable. Please try again shortly.", 503);
    }
    console.error("Claude request failed:", error);
    throw new HttpError("EduPath AI could not be reached. Please try again.", 502);
  }

  if (!response || response.stop_reason === "pause_turn") {
    throw new HttpError("EduPath AI took too long researching. Please try again.", 504);
  }
  const usage = response.usage ?? {};
  console.log(JSON.stringify({
    event: "ai_usage",
    provider: "claude",
    model: response.model ?? model,
    latency_ms: Date.now() - started,
    prompt_tokens: usage.input_tokens,
    output_tokens: usage.output_tokens,
    web_searches: usage.server_tool_use?.web_search_requests ?? 0,
    grounded: Boolean(options.webSearch),
    finish_reason: response.stop_reason,
  }));
  if (response.stop_reason === "refusal") {
    throw new HttpError("EduPath AI could not help with this request. Try rephrasing your interests or question.", 422);
  }
  // Only the final leg's text is the answer; earlier legs are search narration.
  const text = (response.content ?? [])
    .filter((block: Record<string, unknown>) => block?.type === "text" && typeof block.text === "string")
    .map((block: Record<string, unknown>) => block.text as string)
    .join("");
  if (!text.trim()) {
    throw new HttpError(
      response.stop_reason === "max_tokens"
        ? "The AI response was cut off. Please try again."
        : "EduPath AI returned no answer. Please try again.",
      502,
    );
  }
  return {
    text,
    finishReason: response.stop_reason as string | undefined,
    sources: claudeSources(allContent),
    searchSuggestionsHtml: null as string | null,
    provider: "claude",
    model: (response.model as string) ?? model,
  };
}

// Tries the primary provider, then the other one. A refusal (422) is final:
// the request itself is the problem, so the second provider is not asked.
async function generate(prompt: string, options: GenerateOptions) {
  const order = AI_PRIMARY === "claude" ? ["claude", "gemini"] : ["gemini", "claude"];
  const available = order.filter(name => name === "claude" ? claudeReady() : geminiReady(options.tier));
  if (!available.length) {
    throw new HttpError(
      "EduPath AI is not configured. Set GEMINI_API_KEY/GEMINI_MODEL_RESEARCH or ANTHROPIC_API_KEY in Supabase Edge Function secrets.",
      503,
    );
  }
  let lastError: unknown = null;
  for (const name of available) {
    try {
      return name === "claude" ? await generateClaude(prompt, options) : await generateGemini(prompt, options);
    } catch (error) {
      if (error instanceof HttpError && error.status === 422) throw error;
      lastError = error;
      console.error(`${name} failed, trying next provider:`, error instanceof Error ? error.message : error);
    }
  }
  throw lastError;
}

function parseJson(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf("{");
    const arrayStart = text.indexOf("[");
    const jsonStart = start < 0 ? arrayStart : arrayStart < 0 ? start : Math.min(start, arrayStart);
    if (jsonStart < 0) throw new HttpError("The AI provider returned invalid JSON. Please try again.", 502);

    const opening = text[jsonStart];
    const closing = opening === "{" ? "}" : "]";
    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let index = jsonStart; index < text.length; index++) {
      const char = text[index];
      if (inString) {
        if (escaped) escaped = false;
        else if (char === "\\") escaped = true;
        else if (char === '"') inString = false;
      } else if (char === '"') {
        inString = true;
      } else if (char === opening) {
        depth++;
      } else if (char === closing) {
        depth--;
        if (depth === 0) return JSON.parse(text.slice(jsonStart, index + 1));
      }
    }

    throw new HttpError(
      "The AI provider's response was incomplete. Please try again.",
      502,
    );
  }
}

async function generateJson(
  prompt: string,
  options: GenerateOptions,
  expected: "object" | "array",
) {
  function parseExpected(text: string) {
    const parsed = parseJson(text);
    const valid = expected === "array"
      ? Array.isArray(parsed)
      : parsed !== null && typeof parsed === "object" && !Array.isArray(parsed);
    if (!valid) {
      throw new HttpError(`The AI provider returned an invalid ${expected} response. Please try again.`, 502);
    }
    return parsed;
  }

  const result = await generate(prompt, options);
  return { ...result, parsed: parseExpected(result.text) };
}

// ─── Daily quota ─────────────────────────────────────────────────────────────
// consume_ai_quota() adds 1 to today's count only if the learner cap, the global
// cap and the per-action on/off switch (app_settings.ai_limits) all allow it.
async function consumeQuota(database: SupabaseClient<any, "public">, action: string) {
  const { data, error } = await database.rpc("consume_ai_quota", { p_action: action });
  if (error) {
    // The quota migration has not been applied yet: keep legacy actions working
    // (they still have the 429 retry guard) but log it loudly.
    if (error.code === "PGRST202" || /consume_ai_quota/.test(error.message)) {
      console.error("consume_ai_quota is missing; apply the ai_explanations_and_quota migration.");
      return true;
    }
    console.error("Quota check failed:", error.message);
    return false;
  }
  return data === true;
}

async function requireQuota(database: SupabaseClient<any, "public">, action: string) {
  if (!(await consumeQuota(database, action))) {
    throw new HttpError(
      "You've reached today's EduPath AI limit for this feature, or it is switched off. Try again tomorrow.",
      429,
    );
  }
}

// ─── explain-matches ─────────────────────────────────────────────────────────
// The page sends only course IDs. Facts come from match_courses() run with the
// caller's session, so a learner cannot change the facts or the prompt.
const PROMPT_VERSION = "explain-v1";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const URL_PATTERN = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|org|net|edu|ac\.za|co\.za|gov\.za|za)\b)/i;

const EXPLAIN_SYSTEM_INSTRUCTION = `You explain to a South African school learner why each course below suits them.
Use ONLY the facts given. Do not add courses, requirements, fees, dates, links or institutions.
For each course write: fit (max 2 sentences, plain English, Grade 11 reading level),
strengths (max 2 short items taken from subjects_met or interests),
watch_out (max 1 short item from subjects_short or aps gap, or empty),
next_step (1 short sentence, e.g. check the official page or improve one subject).
If status is "close", say clearly what is missing. Never promise admission.
Return JSON matching the schema.`;

const EXPLAIN_SCHEMA = {
  type: "OBJECT",
  properties: {
    explanations: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          course_id: { type: "STRING" },
          fit: { type: "STRING" },
          strengths: { type: "ARRAY", items: { type: "STRING" } },
          watch_out: { type: "STRING" },
          next_step: { type: "STRING" },
        },
        required: ["course_id", "fit", "strengths", "watch_out", "next_step"],
      },
    },
  },
  required: ["explanations"],
};

type MatchRow = {
  course_id: string;
  course_name: string;
  institution_name: string;
  field_tags: string[] | null;
  course_updated_at: string;
  status: "qualifies" | "close" | "not_eligible";
  aps: number;
  aps_required: number | null;
  subjects_met: Array<{ subject: string; mark: number | null; minimum: number | null }>;
  subjects_short: Array<{ subject: string; mark: number | null; minimum: number | null }>;
};

function formatSubjectFact(item: { subject: string; mark: number | null; minimum: number | null }) {
  return `${item.subject} ${item.mark ?? "missing"}/${item.minimum ?? "pass"}`;
}

async function sha256(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, "0")).join("");
}

function interestList(profile: Record<string, any> | null) {
  const text = [profile?.career_interests, profile?.study_fields]
    .filter(value => typeof value === "string")
    .join(",");
  return [...new Set(
    text.split(/[,;\n]/).map(item => item.trim().toLowerCase().slice(0, 40)).filter(Boolean),
  )].slice(0, 6);
}

function cleanText(value: unknown, maxLength: number) {
  if (typeof value !== "string") return null;
  const text = value.trim().replace(/\s+/g, " ");
  if (text.length > maxLength || URL_PATTERN.test(text)) return null;
  return text;
}

function validateExplanation(item: Record<string, unknown>, allowedIds: Set<string>) {
  const courseId = typeof item?.course_id === "string" ? item.course_id : "";
  if (!allowedIds.has(courseId)) return null;
  const fit = cleanText(item.fit, 400);
  const nextStep = cleanText(item.next_step, 220);
  const watchOut = item.watch_out === "" ? "" : cleanText(item.watch_out, 180);
  if (!fit || !nextStep || watchOut === null || !Array.isArray(item.strengths)) return null;
  const strengths = item.strengths.slice(0, 2).map(value => cleanText(value, 120));
  if (strengths.some(value => value === null)) return null;
  return {
    course_id: courseId,
    fit,
    strengths: strengths as string[],
    watch_out: watchOut,
    next_step: nextStep,
  };
}

async function explainMatches(
  body: Record<string, any>,
  database: SupabaseClient<any, "public">,
  userId: string,
) {
  const ids = body.course_ids;
  if (
    !Array.isArray(ids) || ids.length < 1 || ids.length > 5 ||
    !ids.every(id => typeof id === "string" && UUID_PATTERN.test(id)) ||
    new Set(ids.map((id: string) => id.toLowerCase())).size !== ids.length
  ) {
    throw new HttpError("Send between 1 and 5 different course IDs.");
  }

  const [{ data: matches, error: matchError }, { data: profile }] = await Promise.all([
    database.rpc("match_courses", { course_ids: ids }),
    database.from("profiles")
      .select("career_interests, study_fields, preferred_provinces, province")
      .eq("id", userId)
      .maybeSingle(),
  ]);
  if (matchError) {
    console.error("match_courses failed:", matchError.message);
    throw new HttpError("Your course matches could not be loaded. Please try again.", 502);
  }

  // Only active, verified courses come back from match_courses(); drop Not eligible too.
  const eligible = ((matches ?? []) as MatchRow[]).filter(row => row.status !== "not_eligible");
  if (!eligible.length) return { explanations: [], fallback_course_ids: [], fallback: false };

  const interests = interestList(profile);
  const provinces = Array.isArray(profile?.preferred_provinces) && profile.preferred_provinces.length
    ? profile.preferred_provinces.slice(0, 3)
    : profile?.province ? [profile.province] : [];

  // Cache key: the learner's facts for this course + interests + course version + prompt version.
  // Including the facts means a changed mark or a changed course requirement gives a new key.
  const hashed = await Promise.all(eligible.map(async row => ({
    row,
    hash: await sha256(JSON.stringify({
      course_id: row.course_id,
      updated_at: row.course_updated_at,
      status: row.status,
      aps: row.aps,
      aps_required: row.aps_required,
      met: row.subjects_met,
      short: row.subjects_short,
      interests,
      provinces,
      prompt: PROMPT_VERSION,
    })),
  })));

  const { data: cachedRows, error: cacheError } = await database
    .from("course_match_explanations")
    .select("course_id, input_hash, explanation")
    .eq("user_id", userId)
    .eq("prompt_version", PROMPT_VERSION)
    .in("input_hash", hashed.map(item => item.hash));
  if (cacheError) console.error("Explanation cache read failed:", cacheError.message);

  const cachedByKey = new Map(
    (cachedRows ?? []).map((row: Record<string, any>) => [`${row.course_id}:${row.input_hash}`, row.explanation]),
  );
  const explanations: Array<Record<string, unknown>> = [];
  const pending: typeof hashed = [];
  for (const item of hashed) {
    const cached = cachedByKey.get(`${item.row.course_id}:${item.hash}`);
    if (cached) explanations.push({ ...cached, course_id: item.row.course_id, source: "cache" });
    else pending.push(item);
  }

  const logCache = (aiCalls: number) => console.log(JSON.stringify({
    event: "ai_usage",
    action: "explain-matches",
    cache_hits: explanations.length,
    cache_misses: pending.length,
    ai_calls: aiCalls,
  }));

  const fallback = (reason: string) => {
    logCache(0);
    return {
      explanations,
      fallback_course_ids: pending.map(item => item.row.course_id),
      fallback: pending.length > 0,
      fallback_reason: reason,
    };
  };

  if (!pending.length) return fallback("none");
  // Check configuration before spending quota.
  if (!aiConfigured("fast")) return fallback("ai_not_configured");
  if (!(await consumeQuota(database, "explain"))) return fallback("quota");

  // Compact input: no name, school, email or ID number.
  const userContent = JSON.stringify({
    learner: { aps: pending[0].row.aps, interests, provinces },
    courses: pending.map(({ row }) => ({
      id: row.course_id,
      name: row.course_name,
      institution: row.institution_name,
      status: row.status,
      aps_required: row.aps_required,
      subjects_met: row.subjects_met.map(formatSubjectFact),
      subjects_short: row.subjects_short.map(formatSubjectFact),
      tags: (row.field_tags ?? []).slice(0, 6),
    })),
  });

  let parsed: Record<string, any>;
  let model = MODEL_FAST;
  try {
    const result = await generateJson(userContent, {
      tier: "fast",
      systemInstruction: EXPLAIN_SYSTEM_INSTRUCTION,
      responseSchema: EXPLAIN_SCHEMA,
      temperature: 0.3,
      maxOutputTokens: 150 + 120 * pending.length,
    }, "object");
    parsed = result.parsed;
    model = result.model;
  } catch (error) {
    console.error("explain-matches generation failed:", error instanceof Error ? error.message : error);
    return fallback("ai_error");
  }

  const allowed = new Set(pending.map(item => item.row.course_id));
  const fresh = new Map<string, ReturnType<typeof validateExplanation>>();
  for (const item of Array.isArray(parsed?.explanations) ? parsed.explanations : []) {
    const valid = validateExplanation(item, allowed);
    if (valid && !fresh.has(valid.course_id)) fresh.set(valid.course_id, valid);
  }

  const rowsToCache = pending
    .filter(item => fresh.has(item.row.course_id))
    .map(item => {
      const { course_id: _courseId, ...explanation } = fresh.get(item.row.course_id)!;
      return {
        user_id: userId,
        course_id: item.row.course_id,
        input_hash: item.hash,
        prompt_version: PROMPT_VERSION,
        model,
        explanation,
      };
    });
  if (rowsToCache.length) {
    const { error } = await database
      .from("course_match_explanations")
      .upsert(rowsToCache, { onConflict: "user_id,course_id,input_hash,prompt_version", ignoreDuplicates: true });
    if (error) console.error("Explanation cache write failed:", error.message);
  }

  for (const value of fresh.values()) explanations.push({ ...value!, source: "ai" });
  const missing = pending.filter(item => !fresh.has(item.row.course_id)).map(item => item.row.course_id);
  logCache(1);
  return {
    explanations,
    fallback_course_ids: missing,
    fallback: missing.length > 0,
    fallback_reason: missing.length ? "invalid_ai_output" : "none",
    model,
  };
}

// ─── Admin check ─────────────────────────────────────────────────────────────
// Grounded (Google Search) actions cost far more of the free tier, so only
// admins can run them. Roles match the database policies.
async function requireAdmin(database: SupabaseClient<any, "public">, userId: string) {
  const { data, error } = await database.from("profiles").select("role").eq("id", userId).maybeSingle();
  if (error) {
    console.error("Role check failed:", error.message);
    throw new HttpError("Your role could not be checked. Please try again.", 502);
  }
  if (!["admin", "system_admin"].includes(String(data?.role ?? ""))) {
    throw new HttpError("This tool is for administrators only.", 403);
  }
}

// ─── pathway ─────────────────────────────────────────────────────────────────
// The pathway is built from match_courses() and catalogue data. The AI (fast
// model, no Google Search) only writes a short overview of the top matches.
const PATHWAY_SYSTEM_INSTRUCTION = `You write a short overview for a South African school learner about their best course matches.
Use ONLY the facts given. Do not add courses, institutions, requirements, fees, dates or links.
Write 3 or 4 plain sentences (Grade 11 reading level, at most 90 words): which fields fit best and why,
what the "close" courses still need, and one practical next step.
If stated_career is given, start with it: say plainly whether the learner qualifies for it.
If not, name the main gap and point to the next_best courses as the second-best route.
Never promise admission or funding. Return plain text only.`;

type PathwayRow = MatchRow & {
  qualification_type: string | null;
  summary_plain: string | null;
  score: number | null;
};

const ALTERNATIVE_ROUTES = [
  {
    title: "Higher Certificate",
    description: "A one-year qualification at a university or college that can lead into a diploma or degree.",
    suitable_if: "you are a few APS points short of a diploma or degree.",
  },
  {
    title: "Extended (foundation) programme",
    description: "The same degree or diploma spread over an extra year with academic support.",
    suitable_if: "you meet most requirements but want extra support in the first year.",
  },
  {
    title: "TVET college programme",
    description: "Practical NC(V) or N-programmes at a public TVET college, often closer to home.",
    suitable_if: "you prefer hands-on learning or a trade.",
  },
  {
    title: "Improve your marks",
    description: "Rewrite subjects through the Department of Basic Education Second Chance Matric Programme.",
    suitable_if: "one or two subject marks keep you from the course you want.",
  },
];

function fieldLabel(row: PathwayRow) {
  const tag = (row.field_tags ?? []).find(item => typeof item === "string" && item.trim());
  if (tag) return tag.trim().replace(/[-_]+/g, " ").replace(/\b\w/g, char => char.toUpperCase());
  return row.qualification_type || "Other courses";
}

function unique<T>(values: T[], limit: number) {
  return [...new Set(values.filter(value => value !== null && value !== undefined && value !== ""))].slice(0, limit);
}

function subjectGapText(item: { subject: string; mark: number | null; minimum: number | null }) {
  return item.mark === null
    ? `${item.subject}: no mark entered (needs ${item.minimum ?? "a pass"}%)`
    : `${item.subject}: ${item.mark}% (needs ${item.minimum ?? "a pass"}%)`;
}

// ─── career interest ────────────────────────────────────────────────────────
// What the learner types under "Career interests" / "Career goals" is the
// starting point: courses for that career come first. When the learner does not
// qualify for them yet, the gaps are shown together with the next-best related
// courses they do qualify (or nearly qualify) for. Matching is rules-based, not AI.
type CareerFamily = {
  label: string;
  triggers: RegExp;
  // A course is a target when its name contains one of `names`, or its tags or
  // category contain one of `tags`.
  names?: string[];
  tags?: string[];
  // Related ("second best") courses: tags, category or name contain one of these.
  related: string[];
};

const CAREER_FAMILIES: CareerFamily[] = [
  {
    label: "Medicine (doctor)",
    triggers: /\b(doctor|doctors|medicine|medical doctor|surgeon|physician|gp|mbchb|mbbch|paediatrician|pediatrician)\b/,
    names: ["mbchb", "mbbch", "bachelor of medicine"],
    related: ["health", "pharmacy", "nursing", "medical laboratory", "biomedical", "physiotherap", "dental", "radiograph", "sports science"],
  },
  {
    label: "Pharmacy",
    triggers: /\b(pharmac\w*)\b/,
    names: ["pharmacy", "bpharm"],
    related: ["health", "medical laboratory", "nursing", "biomedical"],
  },
  {
    label: "Nursing",
    triggers: /\b(nurse|nurses|nursing|midwi\w*)\b/,
    names: ["nursing"],
    related: ["health", "sports science", "medical laboratory"],
  },
  {
    label: "Software development and IT",
    triggers: /\b(software|developer|programm\w*|coding|coder|computer\w*|information technology|data scien\w*|cyber\w*|web|app developer)\b/,
    tags: ["computers", "programming", "computer science"],
    related: ["technology", "engineering", "information"],
  },
  {
    label: "Engineering",
    triggers: /\b(engineer\w*)\b/,
    tags: ["engineering"],
    related: ["technology", "computers", "science"],
  },
  {
    label: "Law",
    triggers: /\b(law|lawyer|attorney|advocate|legal|judge)\b/,
    tags: ["law", "legal"],
    related: ["humanities", "business", "languages"],
  },
  {
    label: "Accounting",
    triggers: /\b(accountant|accounting|accountancy|chartered|auditor|ca)\b/,
    names: ["accounting", "accountancy", "chartered"],
    related: ["finance", "business", "commerce"],
  },
  {
    label: "Business and finance",
    triggers: /\b(business|management|manager|entrepreneur\w*|finance|financial|economics|marketing|banking)\b/,
    tags: ["business", "finance"],
    related: ["accounting", "commerce"],
  },
  {
    label: "Teaching",
    triggers: /\b(teach\w*|educat\w*)\b/,
    tags: ["teaching", "education"],
    related: ["humanities", "languages"],
  },
  {
    label: "Creative arts",
    triggers: /\b(art|arts|artist|music\w*|design\w*|creative|film|drama|fashion|actor|actress)\b/,
    tags: ["arts", "music", "creative"],
    related: ["languages", "humanities"],
  },
  {
    label: "Agriculture, animals and environment",
    triggers: /\b(vet|veterinar\w*|animal\w*|agricultur\w*|farm\w*|environment\w*)\b/,
    tags: ["agriculture", "environment"],
    names: ["animal"],
    related: ["health", "science"],
  },
];

const INTEREST_STOPWORDS = new Set([
  "want", "would", "like", "become", "study", "studying", "career", "work", "working", "with", "into",
  "maybe", "something", "field", "help", "people", "good", "love", "interested", "interest", "future",
]);

type CourseDetail = { career_outcomes: string[]; course_category: string | null };

function courseText(row: PathwayRow, detail?: CourseDetail) {
  return [
    row.course_name,
    ...(row.field_tags ?? []),
    detail?.course_category ?? "",
    ...(detail?.career_outcomes ?? []),
  ].join(" ").toLowerCase();
}

function courseTagText(row: PathwayRow, detail?: CourseDetail) {
  return [...(row.field_tags ?? []), detail?.course_category ?? ""].join(" ").toLowerCase();
}

function gapList(row: PathwayRow) {
  const gaps = row.subjects_short.map(subjectGapText);
  if (typeof row.aps_required === "number" && row.aps < row.aps_required) {
    gaps.push(`APS ${row.aps} (needs ${row.aps_required})`);
  }
  return gaps.slice(0, 4);
}

const STATUS_ORDER: Record<string, number> = { qualifies: 0, close: 1, not_eligible: 2 };

function interestFocus(
  query: string,
  rows: PathwayRow[],
  details: Map<string, CourseDetail>,
) {
  const text = query.toLowerCase();
  const families = CAREER_FAMILIES.filter(family => family.triggers.test(text)).slice(0, 2);

  let isTarget: (row: PathwayRow) => boolean;
  let relatedTerms: string[];
  let label: string;

  if (families.length) {
    label = families.map(family => family.label).join(" / ");
    relatedTerms = families.flatMap(family => family.related);
    isTarget = row => {
      const name = row.course_name.toLowerCase();
      const tags = courseTagText(row, details.get(row.course_id));
      return families.some(family =>
        (family.names ?? []).some(term => name.includes(term)) ||
        (family.tags ?? []).some(term => tags.includes(term))
      );
    };
  } else {
    // Not a known career: match the learner's own words against the catalogue.
    const words = [...new Set(text.split(/[^a-z]+/).filter(word => word.length >= 4 && !INTEREST_STOPWORDS.has(word)))];
    if (!words.length) return null;
    label = query.trim().slice(0, 60);
    relatedTerms = [];
    isTarget = row => {
      const haystack = courseText(row, details.get(row.course_id));
      return words.some(word => haystack.includes(word));
    };
  }

  const targets = rows.filter(isTarget);
  const targetIds = new Set(targets.map(row => row.course_id));
  const targetCategories = new Set(
    targets.map(row => details.get(row.course_id)?.course_category).filter((value): value is string => Boolean(value)),
  );
  const related = rows.filter(row => {
    if (targetIds.has(row.course_id)) return false;
    const category = details.get(row.course_id)?.course_category;
    if (category && targetCategories.has(category)) return true;
    const haystack = courseText(row, details.get(row.course_id));
    return relatedTerms.some(term => haystack.includes(term));
  });
  const relatedIds = new Set(related.map(row => row.course_id));

  const byStatus = (a: PathwayRow, b: PathwayRow) =>
    (STATUS_ORDER[a.status] ?? 3) - (STATUS_ORDER[b.status] ?? 3) || (b.score ?? 0) - (a.score ?? 0);

  const sortedTargets = [...targets].sort(byStatus);
  const best = sortedTargets[0];
  const status: "qualifies" | "close" | "not_yet" | "not_in_catalogue" = !best
    ? "not_in_catalogue"
    : best.status === "qualifies" ? "qualifies"
    : best.status === "close" ? "close"
    : "not_yet";

  // Second best: related courses first, then any other course the learner
  // qualifies for, so there is always somewhere to go next.
  const eligibleRelated = related.filter(row => row.status !== "not_eligible").sort(byStatus);
  const otherEligible = rows
    .filter(row => row.status !== "not_eligible" && !targetIds.has(row.course_id) && !relatedIds.has(row.course_id))
    .sort(byStatus);
  const secondBest = (status === "qualifies" ? eligibleRelated : [...eligibleRelated, ...otherEligible]).slice(0, 6);

  const qualifyingTargets = sortedTargets.filter(row => row.status === "qualifies").length;
  const message = status === "qualifies"
    ? `You meet the listed requirements for ${qualifyingTargets} ${label} ${qualifyingTargets === 1 ? "course" : "courses"}. They are shown first below.`
    : status === "close"
    ? `You are close to ${label}: one subject or a few APS points short. The gaps are listed below, with related courses you can also apply for.`
    : status === "not_yet"
    ? `Your marks do not meet ${label} requirements yet. Here is what is missing, and the next-best courses you qualify for${eligibleRelated.length ? " in related fields" : ""}.`
    : `EduPath's catalogue has no ${label} courses yet. These are the closest courses you qualify for.`;

  return {
    focus: {
      query: query.trim().slice(0, 120),
      label,
      status,
      message,
      target_courses: sortedTargets.slice(0, 6).map(row => ({
        id: row.course_id,
        name: row.course_name,
        institution: row.institution_name,
        status: row.status,
        aps: row.aps,
        aps_required: row.aps_required,
        gaps: gapList(row),
      })),
      second_best: secondBest.map(row => ({
        id: row.course_id,
        name: row.course_name,
        institution: row.institution_name,
        status: row.status,
        field: fieldLabel(row),
        related: relatedIds.has(row.course_id),
      })),
    },
    // 0 = the career itself, 1 = related, 2 = everything else.
    tierOf: (row: PathwayRow) => targetIds.has(row.course_id) ? 0 : relatedIds.has(row.course_id) ? 1 : 2,
  };
}

async function buildPathway(body: Record<string, any>, database: SupabaseClient<any, "public">) {
  const interests = typeof body.interests === "string" ? body.interests.slice(0, 300) : "";
  const careerGoals = typeof body.careerGoals === "string" ? body.careerGoals.slice(0, 300) : "";

  const { data, error } = await database.rpc("match_courses");
  if (error) {
    console.error("match_courses failed:", error.message);
    throw new HttpError("Your course matches could not be loaded. Please try again.", 502);
  }
  const rows = (data ?? []) as PathwayRow[];
  const eligible = rows.filter(row => row.status !== "not_eligible");
  const qualifiesCount = eligible.filter(row => row.status === "qualifies").length;
  const closeCount = eligible.length - qualifiesCount;
  const aps = rows[0]?.aps ?? null;

  const details = new Map<string, CourseDetail>();
  if (rows.length) {
    const { data: detailRows, error: detailError } = await database
      .from("courses")
      .select("id, career_outcomes, course_category")
      .in("id", rows.map(row => row.course_id));
    if (detailError) console.error("Course details failed:", detailError.message);
    for (const item of (detailRows ?? []) as Array<{ id: string; career_outcomes: string[] | null; course_category: string | null }>) {
      details.set(item.id, {
        career_outcomes: Array.isArray(item.career_outcomes) ? item.career_outcomes : [],
        course_category: item.course_category,
      });
    }
  }
  const outcomes = new Map<string, string[]>(
    [...details.entries()].map(([id, detail]) => [id, detail.career_outcomes]),
  );

  // The learner's stated career comes first, then related fields, then the rest.
  // match_courses() already orders by status, then score; the sort is stable.
  const interestQuery = [interests, careerGoals].filter(Boolean).join(", ");
  const interest = interestQuery.trim() ? interestFocus(interestQuery, rows, details) : null;
  const ordered = interest
    ? [...eligible].sort((a, b) => interest.tierOf(a) - interest.tierOf(b))
    : eligible;
  const top = ordered.slice(0, 12);

  const groups = new Map<string, PathwayRow[]>();
  for (const row of top) {
    const field = fieldLabel(row);
    groups.set(field, [...(groups.get(field) ?? []), row]);
  }

  const topPathways = [...groups.entries()].slice(0, 5).map(([field, items], index) => {
    const required = items.map(row => row.aps_required).filter((value): value is number => typeof value === "number");
    const apsMin = required.length ? Math.min(...required) : null;
    const shortItems = items.flatMap(row => row.subjects_short);
    const apsGaps = items
      .filter(row => typeof row.aps_required === "number" && row.aps < row.aps_required)
      .map(row => `APS ${row.aps} is below ${row.aps_required} for ${row.course_name}`);
    const gaps = unique([...shortItems.map(subjectGapText), ...apsGaps], 5);
    return {
      rank: index + 1,
      field,
      programmes: unique(items.map(row => row.course_name), 5),
      course_ids: items.map(row => row.course_id).slice(0, 5),
      courses: items.slice(0, 5).map(row => ({
        id: row.course_id,
        name: row.course_name,
        institution: row.institution_name,
        status: row.status,
      })),
      qualification_types: unique(items.map(row => row.qualification_type), 4),
      institutions: unique(items.map(row => row.institution_name), 5),
      match_level: items.some(row => row.status === "qualifies") ? "strong_match" : "possible_match",
      why_suitable: items.find(row => row.summary_plain)?.summary_plain ||
        `${items.length} published ${items.length === 1 ? "course matches" : "courses match"} your marks in this field.`,
      key_requirements: apsMin === null
        ? "No minimum APS is listed for these courses; check each course's subject requirements."
        : `Listed minimum APS from ${apsMin}. Your APS is ${aps ?? "not calculated"}.`,
      typical_aps_min: apsMin,
      profile_evidence: unique(
        items.flatMap(row => row.subjects_met).map(item => `${item.subject}: ${item.mark}%`),
        4,
      ),
      potential_gaps: gaps.length ? gaps : ["No subject gaps found for these courses from the marks you entered."],
      improvement_actions: unique(
        shortItems.map(item => `Raise ${item.subject} to at least ${item.minimum ?? 50}%.`),
        3,
      ),
      requirements_to_check: ["Confirm the current requirements and closing date on each official course page."],
      career_outcomes: unique(items.flatMap(row => outcomes.get(row.course_id) ?? []), 5),
    };
  });

  const closeRows = eligible.filter(row => row.status === "close").slice(0, 2);
  const nextSteps = eligible.length
    ? [
      ...closeRows.flatMap(row => row.subjects_short.slice(0, 1).map(item =>
        `Work on ${item.subject}: ${row.course_name} needs ${item.minimum ?? "a pass"}%, you have ${item.mark ?? "no mark"}.`
      )),
      "Open each recommended course in the catalogue and confirm the requirements and closing date.",
      "Save the courses you like so the Application tracker can remind you of deadlines.",
      "Check the Funding directory for bursaries that are open now.",
    ]
    : [
      "Add all your subjects and marks so every course can be checked.",
      "Look at the alternative routes below, such as a Higher Certificate or TVET programme.",
      "Talk to your school's Life Orientation teacher or a career adviser about your options.",
    ];

  const fields = topPathways.map(item => item.field);
  const baseSummary = eligible.length
    ? `You qualify for ${qualifiesCount} published ${qualifiesCount === 1 ? "course" : "courses"} and are close to ${closeCount} more. ` +
      `Your strongest fields are ${fields.slice(0, 3).join(", ")}.`
    : rows.length
    ? "None of the published courses match your marks yet. The alternative routes below can still lead to the studies you want."
    : "There are no published courses to match yet. Check back soon, or explore the alternative routes below.";
  const rulesSummary = interest && rows.length ? `${interest.focus.message} ${baseSummary}` : baseSummary;

  let summary = rulesSummary;
  let summarySource: "ai" | "rules" = "rules";
  let fallbackReason = eligible.length ? "none" : "no_matches";
  let model: string | null = null;
  let provider: string | null = null;

  if (eligible.length) {
    if (!aiConfigured("fast")) fallbackReason = "ai_not_configured";
    else if (!(await consumeQuota(database, "pathway"))) fallbackReason = "quota";
    else {
      // Compact facts only: no name, school, email or ID number.
      const facts = JSON.stringify({
        learner: { aps, interests, career_goals: careerGoals },
        stated_career: interest
          ? {
            career: interest.focus.label,
            status: interest.focus.status,
            gaps: interest.focus.target_courses[0]?.gaps ?? [],
            next_best: interest.focus.second_best.slice(0, 3).map(item => item.name),
          }
          : null,
        counts: { qualifies: qualifiesCount, close: closeCount },
        fields: topPathways.map(item => ({
          field: item.field,
          match: item.match_level,
          courses: item.programmes.slice(0, 3),
          gaps: item.potential_gaps.slice(0, 2),
        })),
      });
      try {
        const result = await generate(facts, {
          tier: "fast",
          systemInstruction: PATHWAY_SYSTEM_INSTRUCTION,
          temperature: 0.3,
          maxOutputTokens: 600,
        });
        const text = cleanText(result.text, 900);
        if (text) {
          summary = text;
          summarySource = "ai";
          model = result.model;
          provider = result.provider;
        } else fallbackReason = "invalid_ai_output";
      } catch (error) {
        console.error("pathway overview failed:", error instanceof Error ? error.message : error);
        fallbackReason = "ai_error";
      }
    }
  }

  return {
    summary,
    summary_source: summarySource,
    fallback_reason: fallbackReason,
    interest_focus: interest?.focus ?? null,
    top_pathways: topPathways,
    alternative_pathways: ALTERNATIVE_ROUTES,
    next_steps: nextSteps,
    funding_note: "Public university and TVET students can apply to NSFAS. The Funding directory shows which bursaries are open now and when each record was last checked.",
    aps,
    counts: { qualifies: qualifiesCount, close: closeCount, total: rows.length },
    grounded: false,
    sources: [],
    search_suggestions_html: null,
    provider,
    model,
    generated_at: new Date().toISOString(),
  };
}

// ─── funding-status (admin only, grounded) ───────────────────────────────────
// Loads the records by ID, asks Gemini with Google Search, stores the result
// and the check time on each record. Learner-facing status comes from SQL.
async function checkFundingStatus(body: Record<string, any>, database: SupabaseClient<any, "public">) {
  const ids = body.ids;
  if (
    !Array.isArray(ids) || ids.length < 1 || ids.length > 10 ||
    !ids.every(id => typeof id === "string" && UUID_PATTERN.test(id))
  ) {
    throw new HttpError("Check between 1 and 10 funding opportunities at a time.");
  }
  const { data: records, error } = await database
    .from("funding_opportunities")
    .select("id, opportunity_name, provider")
    .in("id", ids);
  if (error) {
    console.error("Funding records failed:", error.message);
    throw new HttpError("The funding records could not be loaded. Please try again.", 502);
  }
  if (!records?.length) throw new HttpError("No matching funding records were found.", 404);

  await requireQuota(database, "funding-status");
  const result = await generateJson(
    fundingPrompt(records.map((item: Record<string, any>) => ({ name: item.opportunity_name, funder: item.provider }))),
    { maxOutputTokens: 8192, tier: "research", webSearch: true },
    "array",
  );

  const checkedAt = new Date().toISOString();
  const answers = new Map<string, Record<string, unknown>>(
    (result.parsed as Array<Record<string, unknown>>).map(item => [String(item?.name ?? "").trim().toLowerCase(), item]),
  );
  const results = [];
  for (const record of records as Array<Record<string, any>>) {
    const answer = answers.get(String(record.opportunity_name).trim().toLowerCase()) ?? {};
    const closingDate = typeof answer.closing_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(answer.closing_date)
      ? answer.closing_date
      : null;
    const check = {
      status: ["open", "closed", "unknown"].includes(String(answer.status)) ? String(answer.status) : "unknown",
      closing_date: closingDate,
      note: typeof answer.note === "string" ? answer.note.slice(0, 500) : null,
      sources: result.sources.slice(0, 5),
      model: result.model,
    };
    const { error: updateError } = await database
      .from("funding_opportunities")
      .update({ last_checked_at: checkedAt, last_check_result: check })
      .eq("id", record.id);
    if (updateError) console.error("Funding check save failed:", updateError.message);
    results.push({ id: record.id, name: record.opportunity_name, ...check, saved: !updateError });
  }

  return {
    results,
    checked_at: checkedAt,
    sources: result.sources,
    // Google's grounding terms require showing these alongside grounded answers.
    search_suggestions_html: result.searchSuggestionsHtml,
  };
}

async function handleAction(
  body: Record<string, any>,
  database: SupabaseClient<any, "public">,
  userId: string,
) {
  switch (body.action) {
    case "health": {
      // Smoke test: confirms sign-in, secrets and that each configured model exists.
      // Uses the model metadata endpoint only, so it costs no generation tokens.
      const check = async (model: string) => {
        if (!gemini || !model) return { model: model || null, available: false };
        try {
          await gemini.models.get({ model });
          return { model, available: true };
        } catch (error) {
          return { model, available: false, status: error instanceof ApiError ? error.status : null };
        }
      };
      const [research, fast, usage] = await Promise.all([
        check(MODEL_RESEARCH),
        check(MODEL_FAST),
        // Admin-only: today's usage against the caps. Returns null for other roles.
        database.rpc("ai_usage_today").then(({ data }) => data ?? null, () => null),
      ]);
      let claude: Record<string, unknown> = { model: CLAUDE_MODEL, available: false };
      if (anthropic) {
        try {
          await anthropic.models.retrieve(CLAUDE_MODEL);
          claude = { model: CLAUDE_MODEL, available: true };
        } catch (error) {
          claude = { model: CLAUDE_MODEL, available: false, status: error instanceof Anthropic.APIError ? error.status : null };
        }
      }
      const geminiOk = Boolean(gemini) && research.available && fast.available;
      return {
        ok: geminiOk || Boolean(claude.available),
        primary: AI_PRIMARY,
        geminiConfigured: Boolean(gemini),
        claudeConfigured: Boolean(anthropic),
        models: { research, fast, claude },
        usage,
      };
    }
    case "explain-matches": {
      return await explainMatches(body, database, userId);
    }
    case "pathway": {
      return await buildPathway(body, database);
    }
    case "pathway-research": {
      // Admin-only grounded research (Google Search). Learners use "pathway".
      await requireAdmin(database, userId);
      if (!Array.isArray(body.subjects) || body.subjects.length < 2 || body.subjects.length > 20) {
        throw new HttpError("Add between 2 and 20 subjects before requesting recommendations.");
      }
      const subjects = body.subjects.map((subject: Record<string, unknown>) => {
        const name = requireString(subject?.subject, "Subject", 100);
        const mark = Number(subject?.mark);
        if (!Number.isInteger(mark) || mark < 0 || mark > 100) {
          throw new HttpError(`The mark for ${name} must be between 0 and 100.`);
        }
        return { subject: name, mark };
      });
      const interests = typeof body.interests === "string" ? body.interests.slice(0, 500) : "";
      const careerGoals = typeof body.careerGoals === "string" ? body.careerGoals.slice(0, 500) : "";
      const grade = typeof body.grade === "string" ? body.grade.slice(0, 80) : "";
      const province = typeof body.province === "string" ? body.province.slice(0, 80) : "";
      const studyStartYear = Number(body.studyStartYear);
      if (!Number.isInteger(studyStartYear) || studyStartYear < 2024 || studyStartYear > 2040) {
        throw new HttpError("Choose a valid intended study-start year.");
      }
      const aps = calculateApsVariants(subjects);
      await requireQuota(database, "pathway-research");
      const prompt = pathwayPrompt({
        subjects,
        interests,
        careerGoals,
        grade,
        province,
        studyStartYear,
        aps,
      });
      const result = await generateJson(prompt, {
        maxOutputTokens: 16000,
        tier: "research",
        webSearch: true,
      }, "object");
      return {
        ...result.parsed,
        sources: result.sources,
        search_suggestions_html: result.searchSuggestionsHtml,
        provider: result.provider,
        model: result.model,
        research_checked_at: new Date().toISOString(),
        sources_verified: result.sources.length > 0,
      };
    }
    case "funding-status": {
      await requireAdmin(database, userId);
      return await checkFundingStatus(body, database);
    }
    case "follow-up": {
      const question = requireString(body.question, "Question", 1000);
      const context = JSON.stringify(body.context ?? {}).slice(0, 12000);
      await requireQuota(database, "follow-up");
      const result = await generate(
        `You are EduPath SA's education advisor for South African students.
Previous pathway context:
${context}

Student question: ${question}
Answer practically and encouragingly in no more than 200 words. Do not guarantee admissions or funding.`,
        { maxOutputTokens: 4096, tier: "fast" },
      );
      return { text: result.text, provider: result.provider };
    }
    default:
      throw new HttpError("Unknown AI action.");
  }
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Use POST for AI requests." }, 405);
  }

  const authorization = request.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY") ??
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  if (!authorization?.startsWith("Bearer ") || !supabaseUrl || !supabaseKey) {
    return jsonResponse({ error: "Sign in to use EduPath AI." }, 401);
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return jsonResponse({ error: "Your session has expired. Sign in again to use EduPath AI." }, 401);
  }

  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new HttpError("Send a JSON object with a valid AI action.");
    }
    return jsonResponse(await handleAction(body, supabase, user.id));
  } catch (error) {
    if (error instanceof HttpError) {
      return jsonResponse({ error: error.message }, error.status);
    }
    console.error("AI function failed:", error);
    return jsonResponse({ error: "EduPath AI could not complete the request. Please try again." }, 502);
  }
});
