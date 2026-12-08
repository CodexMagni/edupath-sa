// No-AI "Quick summary" for a rules-matched course. Used when the daily AI cap
// is spent, Gemini fails, or AI is switched off, so the learner always gets an
// answer. Built only from the facts match_courses() returned.

function describeMark(item) {
  if (item.mark === null || item.mark === undefined) return `${item.subject} (not taken)`
  return `${item.subject} (${item.mark}%)`
}

function shortBy(item) {
  if (item.mark === null || item.mark === undefined) return null
  return Number(item.minimum) - Number(item.mark)
}

export function quickSummary(match) {
  const met = Array.isArray(match?.subjects_met) ? match.subjects_met : []
  const short = Array.isArray(match?.subjects_short) ? match.subjects_short : []
  const aps = Number(match?.aps)
  const required = match?.aps_required === null || match?.aps_required === undefined
    ? null
    : Number(match.aps_required)

  const sentences = []
  if (required === null) {
    sentences.push('This course does not list a minimum APS, so check its official page.')
  } else if (aps >= required) {
    sentences.push(`You meet the APS of ${required} with ${aps}.`)
  } else {
    sentences.push(`Your APS of ${aps} is ${required - aps} below the ${required} needed.`)
  }

  const firstMet = met.find(item => item.minimum !== null && item.minimum !== undefined)
  if (firstMet) {
    sentences.push(`Your ${describeMark(firstMet)} is above the ${firstMet.minimum}% needed.`)
  }

  let watchOut = ''
  const firstShort = short[0]
  if (firstShort) {
    const gap = shortBy(firstShort)
    watchOut = gap === null
      ? `${firstShort.subject} is required and is not in your subjects.`
      : `${firstShort.subject} is ${gap} points below the ${firstShort.minimum}% needed.`
    sentences.push(watchOut)
  } else if (required !== null && aps < required) {
    watchOut = `Your APS is ${required - aps} below the ${required} needed.`
  }

  const strengths = met.slice(0, 2).map(item =>
    item.minimum === null || item.minimum === undefined
      ? `${describeMark(item)} meets the requirement`
      : `${describeMark(item)}, needs ${item.minimum}%`)

  const nextStep = match?.status === 'close'
    ? (firstShort
        ? `Work on ${firstShort.subject}, then check the official course page for the latest requirements.`
        : 'Work on your strongest subjects to lift your APS, then check the official course page.')
    : 'Check the official course page and application dates before you apply.'

  return {
    course_id: match?.course_id,
    fit: sentences.slice(0, 3).join(' '),
    strengths,
    watch_out: watchOut,
    next_step: nextStep,
    source: 'quick',
  }
}
