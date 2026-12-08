import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk@1";

const MODEL = Deno.env.get("CLAUDE_MODEL") ?? "claude-sonnet-5-5";
const CLAUDE_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");

// Edge Functions have a wall-clock limit, so cap each Claude call and retry once at most.
const anthropic = CLAUDE_API_KEY
  ? new Anthropic({ apiKey: CLAUDE_API_KEY, timeout: 110_000, maxRetries: 1 })
  : null;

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

function claudeSources(content: unknown) {
  if (!Array.isArray(content)) return [];
  const seen = new Set<string>();
  const sources: Array<{ title: string; url: string }> = [];
  const addSource = (title: unknown, rawUrl: unknown) => {
    if (typeof title !== "string" || typeof rawUrl !== "string") return;
    try {
      const url = new URL(rawUrl);
      if (url.protocol !== "https:" || seen.has(url.href)) return;
      seen.add(url.href);
      sources.push({ title: title.slice(0, 200), url: url.href });
    } catch {
      return;
    }
  };

  for (const block of content) {
    if (block?.type === "web_search_tool_result" && Array.isArray(block.content)) {
      for (const result of block.content) addSource(result?.title, result?.url);
    }
    if (block?.type === "text" && Array.isArray(block.citations)) {
      for (const citation of block.citations) {
        addSource(citation?.title, citation?.url);
      }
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

type Effort = "low" | "medium" | "high";

async function generate(prompt: string, options: {
  maxOutputTokens?: number;
  effort?: Effort;
  webSearch?: boolean;
}) {
  if (!anthropic) {
    throw new HttpError(
      "Claude is not configured. Add ANTHROPIC_API_KEY to Supabase Edge Function secrets.",
      503,
    );
  }

  const tools = options.webSearch
    ? [{ type: "web_search_20260318", name: "web_search", max_uses: 5 }]
    : undefined;
  const messages: Array<{ role: "user" | "assistant"; content: unknown }> = [
    { role: "user", content: prompt },
  ];
  // Content from every leg of the turn (web search can pause a long turn).
  const allContent: Array<Record<string, any>> = [];

  try {
    let response: Record<string, any> | null = null;
    for (let leg = 0; leg < 3; leg++) {
      response = await anthropic.beta.messages.create({
        model: MODEL,
        max_tokens: options.maxOutputTokens ?? 8000,
        // Thinking is adaptive by default on current models; effort trades depth for speed/cost.
        output_config: { effort: options.effort ?? "medium" },
        // If a safety classifier declines, the API retries on a suitable fallback model.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        messages,
        ...(tools ? { tools } : {}),
      } as any) as unknown as Record<string, any>;

      allContent.push(...(response.content ?? []));
      if (response.stop_reason !== "pause_turn") break;
      // Server tools paused a long turn: send it back unchanged so Claude resumes.
      messages.push({ role: "assistant", content: response.content });
    }

    if (!response || response.stop_reason === "pause_turn") {
      throw new HttpError("Claude took too long researching. Please try again.", 504);
    }
    if (response.stop_reason === "refusal") {
      throw new HttpError(
        "Claude could not help with this request. Try rephrasing your interests or question.",
        422,
      );
    }

    const text = response.content
      .filter((block: Record<string, unknown>) => block?.type === "text")
      .map((block: Record<string, unknown>) => block.text)
      .filter((value: unknown): value is string => typeof value === "string")
      .join("");
    if (!text.trim()) {
      throw new HttpError(
        response.stop_reason === "max_tokens"
          ? "Claude's response was cut off. Please try again."
          : "Claude returned no text.",
        502,
      );
    }

    const usage = response.usage ?? {};
    console.log(JSON.stringify({
      event: "claude_usage",
      model: response.model,
      input_tokens: usage.input_tokens,
      output_tokens: usage.output_tokens,
      web_searches: usage.server_tool_use?.web_search_requests ?? 0,
      stop_reason: response.stop_reason,
    }));

    return {
      text,
      finishReason: response.stop_reason,
      sources: claudeSources(allContent),
      provider: "claude",
    };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      console.error("Anthropic auth error:", error.message);
      throw new HttpError("EduPath AI is misconfigured. An administrator must check the Claude API key.", 502);
    }
    if (error instanceof Anthropic.NotFoundError) {
      console.error("Anthropic model error:", error.message);
      throw new HttpError(`The configured Claude model (${MODEL}) is not available to this account.`, 502);
    }
    if (error instanceof Anthropic.RateLimitError) {
      throw new HttpError("EduPath AI is busy right now. Please wait a minute and try again.", 429);
    }
    if (error instanceof Anthropic.APIConnectionTimeoutError) {
      throw new HttpError("Claude took too long to respond. Please try again.", 504);
    }
    if (error instanceof Anthropic.APIError) {
      console.error(`Anthropic API error ${error.status}:`, error.message);
      throw new HttpError("Claude could not complete the request. Please try again shortly.", 503);
    }
    console.error("Claude request failed:", error);
    throw new HttpError("Claude could not be reached. Please try again.", 502);
  }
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
  options: Parameters<typeof generate>[1],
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

async function handleAction(
  body: Record<string, any>,
  database: SupabaseClient<any, "public">,
) {
  switch (body.action) {
    case "health":
      // Cheap smoke test: confirms auth + secrets without calling Claude.
      return { ok: true, claudeConfigured: Boolean(anthropic), model: MODEL };
    case "pathway": {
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
        effort: "medium",
        webSearch: true,
      }, "object");
      return {
        ...result.parsed,
        sources: result.sources,
        provider: result.provider,
        research_checked_at: result.sources.length > 0 ? new Date().toISOString() : null,
      };
    }
    case "funding-status": {
      if (!Array.isArray(body.items) || body.items.length > 10) {
        throw new HttpError("Check between 1 and 10 funding opportunities at a time.");
      }
      if (!body.items.length) return [];
      const items = body.items.map((item: Record<string, unknown>) => ({
        name: requireString(item?.name, "Funding opportunity name", 200),
        funder: typeof item?.funder === "string" ? item.funder.slice(0, 150) : "",
      }));
      const result = await generateJson(fundingPrompt(items), {
        maxOutputTokens: 8000,
        effort: "low",
        webSearch: true,
      }, "array");
      return result.parsed.map((item: Record<string, unknown>) => ({
        name: String(item.name || "").trim(),
        status: ["open", "closed", "unknown"].includes(String(item.status)) ? item.status : "unknown",
        closing_date: typeof item.closing_date === "string" ? item.closing_date : null,
        note: typeof item.note === "string" ? item.note : null,
      }));
    }
    case "follow-up": {
      const question = requireString(body.question, "Question", 1000);
      const context = JSON.stringify(body.context ?? {}).slice(0, 12000);
      const result = await generate(
        `You are EduPath SA's education advisor for South African students.
Previous pathway context:
${context}

Student question: ${question}
Answer practically and encouragingly in no more than 200 words. Do not guarantee admissions or funding.`,
        { maxOutputTokens: 4000, effort: "low" },
      );
      return { text: result.text, provider: result.provider };
    }
    case "course-match": {
      if (!Array.isArray(body.subjects) || body.subjects.length < 2 || body.subjects.length > 20) {
        throw new HttpError("Add between 2 and 20 subjects before requesting course matches.");
      }
      if (!body.courses || !Array.isArray(body.courses) || body.courses.length === 0) {
        throw new HttpError("Provide at least one course to match against the learner's profile.");
      }
      if (body.courses.length > 50) {
        throw new HttpError("Refine your course filters and try again.");
      }

      const subjects = body.subjects.map((subject: Record<string, unknown>) => {
        const name = requireString(subject?.subject, "Subject", 100);
        const mark = Number(subject?.mark);
        if (!Number.isInteger(mark) || mark < 0 || mark > 100) {
          throw new HttpError(`The mark for ${name} must be between 0 and 100.`);
        }
        return { subject: name, mark };
      });

      const aps = calculateApsVariants(subjects);
      const bestSixAps = aps.variants.find(v => v.label.includes("excluding Life Orientation"))?.score || 0;

      const interests = typeof body.interests === "string" ? body.interests.slice(0, 500) : "";
      const careerGoals = typeof body.careerGoals === "string" ? body.careerGoals.slice(0, 500) : "";
      const province = typeof body.province === "string" ? body.province.slice(0, 80) : "";
      const institutionType = typeof body.institutionType === "string" ? body.institutionType.slice(0, 80) : "";
      const studyMode = typeof body.studyMode === "string" ? body.studyMode.slice(0, 80) : "";
      const studyStartYear = Number(body.studyStartYear);
      if (!Number.isInteger(studyStartYear) || studyStartYear < 2024 || studyStartYear > 2040) {
        throw new HttpError("Choose a valid intended study-start year.");
      }

      const requestedIds = [...new Set(
        body.courses
          .map((course: Record<string, unknown>) => course?.id)
          .filter((id: unknown): id is string =>
            typeof id === "string" &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
          ),
      )];
      if (!requestedIds.length) {
        throw new HttpError("No matching verified course records were found.");
      }

      const { data: databaseCourses, error: courseError } = await database
        .from("courses")
        .select(`
          id,
          course_name,
          qualification_type,
          minimum_aps,
          province,
          study_mode,
          institutions:institution_id (
            institution_name,
            institution_type
          ),
          course_requirements:course_requirements (
            subject_name,
            minimum_percentage,
            is_compulsory,
            accepted_alternatives
          )
        `)
        .in("id", requestedIds)
        .eq("is_active", true)
        .eq("verification_status", "verified")
        .limit(100);

      if (courseError) {
        console.error("Could not load courses for AI matching:", courseError.message);
        throw new HttpError("Verified course records could not be loaded. Please try again.", 502);
      }
      if (!databaseCourses?.length) {
        throw new HttpError("No matching verified course records were found.");
      }

      const courseData = databaseCourses.map((course: Record<string, any>) => ({
        id: course.id,
        name: course.course_name,
        institution: course.institutions?.institution_name ?? "",
        qualification_type: course.qualification_type,
        minimum_aps: course.minimum_aps,
        requirements: course.course_requirements ?? [],
        province: course.province,
        study_mode: course.study_mode,
        institution_type: course.institutions?.institution_type ?? "",
      }));

      // Build learner profile
      const subjectList = subjects.map((s: Record<string, unknown>) =>
        `- ${String(s.subject)}: ${Number(s.mark)}%`
      ).join("\n");

      const apsList = aps.variants.map((v: Record<string, unknown>) =>
        `- ${String(v.label)}: ${Number(v.score)} points`
      ).join("\n");

      const prompt = `You are EduPath SA's course matching assistant for South African students. Your task is to match learners to courses from a PRE-RETURNED list of courses. Do NOT search the internet or generate new courses. Only analyze the courses that have been provided.

LEARNER PROFILE
Subjects and marks:
${subjectList}
APS (Best 6 excluding Life Orientation): ${bestSixAps} points
Indicative APS calculations:
${apsList}
Interests: ${interests || "Not specified"}
Career goals: ${careerGoals || "Not specified"}
Preferred province: ${province || "Not specified"}
Preferred institution type: ${institutionType || "Any"}
Preferred study mode: ${studyMode || "Any"}
Intended study-start year: ${studyStartYear}

AVAILABLE COURSES (from Supabase database only):
${JSON.stringify(courseData, null, 2)}

YOUR TASK
1. Analyze each course in the provided list
2. Compare the learner's profile against the course requirements
3. Determine match category: strong_match, potential_match, alternative_pathway, or requirements_not_met
4. Calculate a match score (0-100) based on:
   - Academic compatibility (subject matches, APS match)
   - Preference compatibility (province, institution type, study mode)
5. Provide explainable reasoning for each match
6. Identify missing requirements
7. Do NOT generate new courses or institutions
8. Do NOT search the internet
9. Only use information from the provided course list

Return a single JSON object only with this exact shape:
{
  "recommendations": [{
    "course_id": "UUID or course ID from provided list",
    "course_name": "Full course name",
    "institution_name": "Institution name",
    "qualification_type": "Certificate/Diploma/Degree/etc",
    "match_category": "strong_match" | "potential_match" | "alternative_pathway" | "requirements_not_met",
    "match_score": 85,
    "reason": "Concise explanation of why this course was selected",
    "matching_subjects": ["Mathematics", "English"],
    "missing_requirements": [{
      "subject": "Mathematics",
      "required_percentage": 70,
      "learner_percentage": 65,
      "is_compulsory": true
    }],
    "warnings": ["Confirm current application deadline"],
    "insights": ["Your Mathematics mark meets the requirement", "Your APS is 5 points above minimum"]
  }],
  "summary": "2-3 sentence summary of overall matching results",
  "next_steps": ["Concrete action items for the learner"]
}

RULES:
- Only include courses from the provided list
- If a course_id is unknown, reject it
- For missing subject requirements, mark them clearly
- Be honest about gaps - don't over-promise
- Use the exact match categories specified
- Scores should be 0-100
- Provide actionable insights
- Be practical and cautious`;

      const result = await generateJson(prompt, {
        maxOutputTokens: 16000,
        effort: "medium",
      }, "object");

      const coursesById = new Map(
        databaseCourses.map((course: Record<string, any>) => [String(course.id), course]),
      );
      const matchedRecommendations = (Array.isArray(result.parsed?.recommendations)
        ? result.parsed.recommendations
        : [])
        .filter((rec: Record<string, unknown>) => coursesById.has(String(rec?.course_id)))
        .map((rec: Record<string, any>) => {
          const course = coursesById.get(String(rec.course_id))!;
          const courseRequirements = Array.isArray(course.course_requirements)
            ? course.course_requirements
            : [];
          const missingRequirements = courseRequirements.flatMap((requirement: Record<string, unknown>) => {
            const requiredSubject = String(requirement.subject_name ?? "").trim();
            const alternatives = typeof requirement.accepted_alternatives === "string"
              ? requirement.accepted_alternatives.split(/[,;/]/).map(value => value.trim()).filter(Boolean)
              : [];
            const learnerSubject = subjects.find((subject: Record<string, unknown>) =>
              [requiredSubject, ...alternatives].some(name =>
                name.localeCompare(String(subject.subject), undefined, { sensitivity: "base" }) === 0
              )
            );
            const minimum = Number(requirement.minimum_percentage);
            if (learnerSubject && (!Number.isFinite(minimum) || learnerSubject.mark >= minimum)) return [];
            return [{
              subject: requiredSubject,
              required_percentage: Number.isFinite(minimum) ? minimum : null,
              learner_percentage: learnerSubject?.mark ?? null,
              is_compulsory: requirement.is_compulsory !== false,
            }];
          });
          const apsRequirementMissed = Number.isFinite(Number(course.minimum_aps)) &&
            bestSixAps < Number(course.minimum_aps);
          const hasEligibilityGap = missingRequirements.length > 0 || apsRequirementMissed;
          const requirementsAreMissing = courseRequirements.length === 0 &&
            (course.minimum_aps === null || course.minimum_aps === undefined ||
              course.minimum_aps === "" || !Number.isFinite(Number(course.minimum_aps)));
          const allowedCategories = ["strong_match", "potential_match", "alternative_pathway", "requirements_not_met"];
          const matchCategory = hasEligibilityGap
            ? "requirements_not_met"
            : requirementsAreMissing
            ? "potential_match"
            : allowedCategories.includes(rec.match_category)
            ? rec.match_category
            : "potential_match";
          const score = Number(rec.match_score);

          return {
            course_id: course.id,
            course_name: course.course_name,
            institution_name: course.institutions?.institution_name ?? "",
            qualification_type: course.qualification_type,
            match_category: matchCategory,
            match_score: Number.isFinite(score) ? Math.min(100, Math.max(0, score)) : 0,
            reason: typeof rec.reason === "string" ? rec.reason.slice(0, 1000) : "",
            matching_subjects: Array.isArray(rec.matching_subjects)
              ? rec.matching_subjects
                .filter((name: unknown) => typeof name === "string" &&
                  subjects.some((subject: Record<string, unknown>) =>
                    String(subject.subject).localeCompare(name, undefined, { sensitivity: "base" }) === 0
                  ))
                .slice(0, 20)
              : [],
            missing_requirements: missingRequirements,
            warnings: [
              ...(Array.isArray(rec.warnings)
                ? rec.warnings.filter((warning: unknown) => typeof warning === "string").slice(0, 5)
                : []),
              ...(requirementsAreMissing ? ["Admission requirements are not listed; confirm them with the institution."] : []),
              ...(apsRequirementMissed ? [`Indicative APS is below the listed minimum of ${course.minimum_aps}.`] : []),
            ],
            insights: Array.isArray(rec.insights)
              ? rec.insights.filter((insight: unknown) => typeof insight === "string").slice(0, 5)
              : [],
          };
        });

      return {
        summary: typeof result.parsed?.summary === "string" ? result.parsed.summary.slice(0, 1200) : "",
        recommendations: matchedRecommendations,
        next_steps: Array.isArray(result.parsed?.next_steps)
          ? result.parsed.next_steps.filter((step: unknown) => typeof step === "string").slice(0, 10)
          : [],
        provider: result.provider,
        matched_count: matchedRecommendations.length,
        total_analyzed: databaseCourses.length,
      };
    }
    default:
      throw new HttpError("Unknown Claude action.");
  }
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Use POST for Claude requests." }, 405);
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
      throw new HttpError("Send a JSON object with a valid Claude action.");
    }
    return jsonResponse(await handleAction(body, supabase));
  } catch (error) {
    if (error instanceof HttpError) {
      return jsonResponse({ error: error.message }, error.status);
    }
    console.error("Claude function failed:", error);
    return jsonResponse({ error: "Claude could not complete the request. Please try again." }, 502);
  }
});
