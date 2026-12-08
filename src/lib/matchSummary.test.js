import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quickSummary } from './matchSummary.js'

test('qualifying course mentions the APS and a met subject', () => {
  const summary = quickSummary({
    course_id: 'c1',
    status: 'qualifies',
    aps: 33,
    aps_required: 30,
    subjects_met: [{ subject: 'Physical Sciences', mark: 72, minimum: 70 }],
    subjects_short: [],
  })
  assert.equal(summary.fit, 'You meet the APS of 30 with 33. Your Physical Sciences (72%) is above the 70% needed.')
  assert.equal(summary.watch_out, '')
  assert.equal(summary.source, 'quick')
  assert.deepEqual(summary.strengths, ['Physical Sciences (72%), needs 70%'])
})

test('close course says clearly what is missing', () => {
  const summary = quickSummary({
    course_id: 'c2',
    status: 'close',
    aps: 33,
    aps_required: 30,
    subjects_met: [{ subject: 'Physical Sciences', mark: 72, minimum: 70 }],
    subjects_short: [{ subject: 'Mathematics', mark: 68, minimum: 70 }],
  })
  assert.equal(summary.watch_out, 'Mathematics is 2 points below the 70% needed.')
  assert.match(summary.fit, /Mathematics is 2 points below the 70% needed\./)
  assert.match(summary.next_step, /^Work on Mathematics/)
})

test('APS gap without subject gaps is reported', () => {
  const summary = quickSummary({
    course_id: 'c3', status: 'close', aps: 32, aps_required: 35, subjects_met: [], subjects_short: [],
  })
  assert.equal(summary.watch_out, 'Your APS is 3 below the 35 needed.')
  assert.match(summary.fit, /Your APS of 32 is 3 below the 35 needed\./)
})

test('missing APS and missing subject are handled', () => {
  const summary = quickSummary({
    course_id: 'c4', status: 'not_eligible', aps: 28, aps_required: null,
    subjects_met: [], subjects_short: [{ subject: 'Mathematics', mark: null, minimum: 50 }],
  })
  assert.match(summary.fit, /does not list a minimum APS/)
  assert.equal(summary.watch_out, 'Mathematics is required and is not in your subjects.')
})
