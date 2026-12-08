import { supabase } from './supabase'

// Name of the Supabase Edge Function that serves AI requests. Default is the Gemini
// function `ai`. Setting VITE_AI_FUNCTION=claude rolls back to the previous function
// (same request and response contract). This is a function name, not a secret.
const AI_FUNCTION = import.meta.env.VITE_AI_FUNCTION || 'ai'

async function callAi(action, payload) {
  const { data, error } = await supabase.functions.invoke(AI_FUNCTION, {
    body: { action, ...payload },
  })

  if (error) {
    let message = error.message || 'EduPath AI request failed.'
    const response = error.context

    if (response instanceof Response) {
      try {
        const body = await response.clone().json()
        if (body?.error) message = body.error
      } catch {
        // Keep the SDK error when the function did not return a JSON error.
      }
    }

    throw new Error(message)
  }

  if (data?.error) throw new Error(data.error)
  return data
}

// Learner pathway: built from match_courses() and the catalogue on the server.
// The AI (fast model, no Google Search) only writes the short overview; when it
// is capped or unavailable, summary_source is 'rules' and a plain summary is used.
// Save the learner's marks before calling this, because match_courses() reads them.
export async function getPathwayRecommendations({ interests, careerGoals } = {}) {
  const recommendations = await callAi('pathway', { interests, careerGoals })

  if (!recommendations || typeof recommendations !== 'object' || Array.isArray(recommendations)) {
    throw new Error('EduPath AI returned an unexpected response. Please try again.')
  }

  return {
    ...recommendations,
    top_pathways: Array.isArray(recommendations.top_pathways) ? recommendations.top_pathways : [],
    alternative_pathways: Array.isArray(recommendations.alternative_pathways) ? recommendations.alternative_pathways : [],
    next_steps: Array.isArray(recommendations.next_steps) ? recommendations.next_steps : [],
    summary_source: recommendations.summary_source === 'ai' ? 'ai' : 'rules',
  }
}

// Admin only: grounded research with Google Search (research model). Shows
// sources and Google's search suggestions, which must be displayed with it.
export async function researchPathway({ subjects, interests, careerGoals, grade, province, studyStartYear }) {
  const research = await callAi('pathway-research', {
    subjects,
    interests,
    careerGoals,
    grade,
    province,
    studyStartYear,
  })

  if (!research || typeof research !== 'object' || Array.isArray(research)) {
    throw new Error('EduPath AI returned an unexpected response. Please try again.')
  }

  return {
    ...research,
    top_pathways: Array.isArray(research.top_pathways) ? research.top_pathways : [],
    sources: Array.isArray(research.sources) ? research.sources : [],
    research_checked_at: research.research_checked_at || null,
    search_suggestions_html: research.search_suggestions_html || null,
  }
}

// Admin only: grounded "Check now" for up to 10 funding records by ID. The
// server stores last_checked_at and last_check_result on each record.
export async function checkFundingStatus(ids) {
  if (!ids?.length) return { results: [], sources: [], search_suggestions_html: null }

  const data = await callAi('funding-status', { ids })
  if (!data || !Array.isArray(data.results)) {
    throw new Error('EduPath AI returned an unexpected funding response. Please try again.')
  }

  return {
    results: data.results,
    checked_at: data.checked_at || null,
    sources: Array.isArray(data.sources) ? data.sources : [],
    search_suggestions_html: data.search_suggestions_html || null,
  }
}

export async function askFollowUpQuestion({ question, context }) {
  const data = await callAi('follow-up', { question, context })
  if (typeof data?.text !== 'string' || !data.text.trim()) {
    throw new Error('EduPath AI did not return an answer. Please try again.')
  }
  return data.text
}

// Explains up to 5 rule-matched courses in one request. Sends course IDs only:
// the Edge Function recomputes the facts with match_courses() and returns cached
// explanations where it can. Courses listed in fallback_course_ids got no AI
// answer (daily cap, AI switched off or unavailable) and should show the
// no-AI "Quick summary" instead.
export async function explainMatches(courseIds) {
  const data = await callAi('explain-matches', { course_ids: courseIds })
  return {
    explanations: Array.isArray(data?.explanations) ? data.explanations : [],
    fallbackCourseIds: Array.isArray(data?.fallback_course_ids) ? data.fallback_course_ids : [],
    fallbackReason: data?.fallback_reason || null,
  }
}

// Smoke test for deployments: confirms sign-in, secrets and that the configured
// models exist, without generating any text. Returns { ok, geminiConfigured, models }.
export async function checkAiHealth() {
  return callAi('health', {})
}
