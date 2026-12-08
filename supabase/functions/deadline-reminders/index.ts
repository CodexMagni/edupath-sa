/**
 * EduPath SA — Deadline Reminder Edge Function
 * ─────────────────────────────────────────────
 * Triggered by a Supabase cron job (pg_cron) or manually via HTTP.
 * Finds applications whose deadline is 7 days or 1 day away
 * and sends a reminder email via Resend.
 *
 * SETUP:
 * 1. Add your Resend API key to Supabase secrets:
 *      supabase secrets set RESEND_API_KEY=re_xxxxxxxxxxxx
 * 2. Deploy this function:
 *      supabase functions deploy deadline-reminders
 * 3. Schedule it daily via Supabase Dashboard → Database → Extensions → pg_cron:
 *      select cron.schedule(
 *        'deadline-reminders-daily',
 *        '0 7 * * *',   -- 07:00 UTC every day
 *        $$
 *          select net.http_post(
 *            url := 'https://<your-project>.supabase.co/functions/v1/deadline-reminders',
 *            headers := '{"Authorization": "Bearer <service_role_key>"}'::jsonb
 *          );
 *        $$
 *      );
 */

import { createClient } from 'npm:@supabase/supabase-js@2'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const SUPABASE_URL   = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY    = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
// Optional: a dedicated secret for the cron job so the service-role key need not be stored in SQL.
const CRON_SECRET    = Deno.env.get('CRON_SECRET')
const FROM_EMAIL     = Deno.env.get('REMINDER_FROM_EMAIL') ?? 'reminders@edupathsa.co.za'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

// Learner-entered text goes into email HTML; escape it.
const esc = (value: unknown) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;')

function isAuthorisedCaller(req: Request) {
  const bearer = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  if (SERVICE_KEY && bearer === SERVICE_KEY) return true
  if (CRON_SECRET && req.headers.get('x-cron-secret') === CRON_SECRET) return true
  return false
}

Deno.serve(async (req) => {
  // Only the scheduler (service role or CRON_SECRET) may trigger bulk emails —
  // a normal learner JWT passes verify_jwt, so check explicitly.
  if (!isAuthorisedCaller(req)) return json({ ok: false, error: 'Not authorised.' }, 401)
  if (!RESEND_API_KEY) return json({ ok: false, error: 'RESEND_API_KEY is not configured.' }, 503)

  try {
    const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const today     = new Date()
    const in7Days   = new Date(today); in7Days.setDate(today.getDate() + 7)
    const in1Day    = new Date(today); in1Day.setDate(today.getDate() + 1)

    const fmt = (d: Date) => d.toISOString().slice(0, 10)

    // Fetch applications due in 7 or 1 day with their user's email
    const { data: apps, error } = await supabase
      .from('applications')
      .select(`
        id, user_id, application_deadline, status,
        courses:course_id(course_name),
        institutions:institution_id(institution_name),
        profiles!inner(full_name, preferred_lang)
      `)
      .in('application_deadline', [fmt(in7Days), fmt(in1Day)])
      .not('status', 'in', '("accepted","rejected","withdrawn","application_submitted")')

    if (error) throw error

    // The auth schema is not exposed through PostgREST, so look emails up via the Admin API (cached per run).
    const emailCache = new Map<string, string | null>()
    const emailFor = async (userId: string) => {
      if (!emailCache.has(userId)) {
        const { data } = await supabase.auth.admin.getUserById(userId)
        emailCache.set(userId, data?.user?.email ?? null)
      }
      return emailCache.get(userId)
    }

    let sent = 0
    let failed = 0
    for (const row of (apps ?? [])) {
      // Flatten the joined course and institution names into the fields the email uses.
      const app = {
        ...row,
        institution: (row as any).institutions?.institution_name ?? 'your institution',
        programme: (row as any).courses?.course_name ?? 'your course',
        deadline: row.application_deadline,
      }
      const userEmail  = await emailFor(app.user_id)
      const fullName   = esc((app as any).profiles?.full_name || 'Student')
      const institution = esc(app.institution)
      const programme   = esc(app.programme)
      const daysAway   = app.deadline === fmt(in1Day) ? 1 : 7

      if (!userEmail) continue

      const subject = daysAway === 1
        ? `⏰ Final reminder: ${String(app.institution).slice(0, 80)} deadline is TOMORROW`
        : `📅 Reminder: ${String(app.institution).slice(0, 80)} application due in 7 days`

      const html = `
        <div style="font-family: 'DM Sans', Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1c1c1c;">
          <div style="background: #1c1c1c; padding: 20px 28px;">
            <span style="color: #f4f4f0; font-size: 18px; font-weight: 600;">EduPath SA</span>
          </div>
          <div style="padding: 32px 28px; background: #f4f4f0; border: 1px solid #d6d3d1;">
            <p style="margin: 0 0 16px; font-size: 15px;">Hi ${fullName},</p>
            <p style="margin: 0 0 24px; font-size: 15px; line-height: 1.6;">
              This is a reminder that your <strong>${institution}</strong> application
              for <strong>${programme}</strong> has a deadline
              <strong>${daysAway === 1 ? 'tomorrow' : `in ${daysAway} days`}</strong>
              (${new Date(app.deadline).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}).
            </p>
            <div style="background: #fff; border: 1px solid #d6d3d1; padding: 16px 20px; margin-bottom: 24px;">
              <table style="width: 100%; font-size: 13px; border-collapse: collapse;">
                <tr><td style="padding: 4px 0; color: #78716c;">Institution</td><td style="padding: 4px 0; font-weight: 600;">${institution}</td></tr>
                <tr><td style="padding: 4px 0; color: #78716c;">Programme</td><td style="padding: 4px 0;">${programme}</td></tr>
                <tr><td style="padding: 4px 0; color: #78716c;">Deadline</td><td style="padding: 4px 0; ${daysAway === 1 ? 'color: #b34040; font-weight: 700;' : ''}">${app.deadline}</td></tr>
                <tr><td style="padding: 4px 0; color: #78716c;">Status</td><td style="padding: 4px 0; text-transform: capitalize;">${esc(String(app.status).replaceAll('_', ' '))}</td></tr>
              </table>
            </div>
            <p style="margin: 0 0 24px; font-size: 14px; color: #78716c;">
              Log in to EduPath SA to update your application status, upload documents, or mark it as submitted.
            </p>
            <a href="https://edupathsa.co.za/applications"
              style="display: inline-block; background: #1c1c1c; color: #f4f4f0; padding: 10px 24px; font-size: 13px; text-decoration: none; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase;">
              View Application →
            </a>
          </div>
          <div style="padding: 16px 28px; font-size: 11px; color: #a8a29e;">
            You're receiving this because you have a deadline tracked in EduPath SA.
            <a href="https://edupathsa.co.za/profile" style="color: #a8a29e;">Manage notifications</a>
          </div>
        </div>
      `

      const res = await fetch('https://api.resend.com/emails', {
        method:  'POST',
        headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body:    JSON.stringify({ from: FROM_EMAIL, to: userEmail, subject, html }),
      })

      if (res.ok) sent++
      else {
        failed++
        // Log the application id, never the learner's email address.
        console.error('Resend error for application', app.id, res.status)
      }
    }

    return json({ ok: true, checked: apps?.length ?? 0, sent, failed })
  } catch (err) {
    console.error('deadline-reminders failed:', err instanceof Error ? err.message : err)
    return json({ ok: false, error: 'Reminder run failed. Check the function logs.' }, 500)
  }
})
