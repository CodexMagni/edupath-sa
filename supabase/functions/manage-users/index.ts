import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

type ProfileRow = {
  id: string;
  full_name: string | null;
  role: string | null;
  created_at: string | null;
};

type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: { id: string; full_name?: string | null; role?: string | null };
        Update: { full_name?: string | null; role?: string | null };
        Relationships: [];
      };
      admin_activity_logs: {
        Row: {
          id: string;
          user_id: string | null;
          action: string;
          target_type: string | null;
          target_id: string | null;
          description: string | null;
        };
        Insert: {
          user_id?: string | null;
          action: string;
          target_type?: string | null;
          target_id?: string | null;
          description?: string | null;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const VALID_ROLES = ["learner", "admin", "staff", "content_admin", "system_admin"];

class HttpError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function respond(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function requiredString(value: unknown, label: string, maxLength: number) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maxLength) {
    throw new HttpError(`${label} is missing or invalid.`);
  }
  return value.trim();
}

function requiredRole(value: unknown) {
  if (typeof value !== "string" || !VALID_ROLES.includes(value)) {
    throw new HttpError("Select a valid account role.");
  }
  return value;
}

async function writeAuditLog(
  service: SupabaseClient<Database>,
  actorId: string,
  action: string,
  targetId: string,
  description: string,
) {
  const { error } = await service.from("admin_activity_logs").insert({
    user_id: actorId,
    action,
    target_type: "profile",
    target_id: targetId,
    description,
  });
  if (error) {
    console.error("Could not write user-management audit log:", error);
    throw new HttpError("The account change was made, but its audit log could not be saved. Contact the database administrator.", 500);
  }
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return respond({ error: "Use POST for user-management requests." }, 405);

  const authorization = request.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization?.startsWith("Bearer ") || !supabaseUrl || !anonKey || !serviceKey) {
    return respond({ error: "User-management service is not configured." }, 503);
  }

  const callerClient = createClient<Database>(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user: actor }, error: authError } = await callerClient.auth.getUser();
  if (authError || !actor) return respond({ error: "Sign in again to manage accounts." }, 401);

  const { data: actorProfile, error: roleError } = await callerClient
    .from("profiles")
    .select("role")
    .eq("id", actor.id)
    .maybeSingle();
  if (roleError) {
    console.error("Could not verify user-management role:", roleError);
    return respond({ error: "Could not verify your account role." }, 500);
  }
  if (actorProfile?.role !== "system_admin") {
    return respond({ error: "Only a SysAdmin can manage user accounts and roles." }, 403);
  }

  const service = createClient<Database>(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new HttpError("Send a valid user-management request.");
    }

    if (body.action === "list") {
      const page = Number.isInteger(body.page) ? Math.max(1, body.page) : 1;
      const perPage = Number.isInteger(body.perPage) ? Math.min(100, Math.max(1, body.perPage)) : 50;
      const { data, error } = await service.auth.admin.listUsers({ page, perPage });
      if (error) throw new HttpError(error.message, 502);
      const userIds = data.users.map((user) => user.id);
      let profiles: ProfileRow[] = [];
      if (userIds.length) {
        const { data: profileRows, error: profilesError } = await service
          .from("profiles")
          .select("id,full_name,role,created_at")
          .in("id", userIds);
        if (profilesError) throw new HttpError(profilesError.message, 502);
        profiles = profileRows || [];
      }
      const profileById = new Map((profiles || []).map((profile) => [profile.id, profile]));
      const total = data.total ?? null;
      return respond({
        users: data.users.map((user) => {
          const profile = profileById.get(user.id);
          return {
            id: user.id,
            email: user.email ?? "",
            full_name: profile?.full_name ?? "",
            role: profile?.role ?? "learner",
            created_at: user.created_at,
            banned_until: user.banned_until ?? null,
          };
        }),
        page,
        perPage,
        total,
        hasNext: total === null ? data.users.length === perPage : page * perPage < total,
      });
    }

    if (body.action === "invite") {
      const email = requiredString(body.email, "Email", 254).toLowerCase();
      const fullName = requiredString(body.fullName, "Full name", 200);
      const role = requiredRole(body.role);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError("Enter a valid email address.");

      const { data, error } = await service.auth.admin.inviteUserByEmail(email, {
        data: { full_name: fullName },
      });
      if (error || !data.user) throw new HttpError(error?.message || "The invitation could not be created.", 502);

      const { error: profileError } = await service.from("profiles").upsert(
        { id: data.user.id, full_name: fullName, role },
        { onConflict: "id" },
      );
      if (profileError) throw new HttpError(`The invitation was sent, but the profile role could not be saved: ${profileError.message}`, 500);

      await writeAuditLog(service, actor.id, "user_invited", data.user.id, `Invited ${email} as ${role}.`);
      return respond({ userId: data.user.id, message: "Invitation sent." }, 201);
    }

    if (body.action === "change-role") {
      const userId = requiredString(body.userId, "User ID", 64);
      const role = requiredRole(body.role);
      if (userId === actor.id) throw new HttpError("You cannot change your own role.", 403);

      const { data: target, error: targetError } = await service
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();
      if (targetError) throw new HttpError(targetError.message, 502);
      if (!target) throw new HttpError("User not found.", 404);
      if (target.role === "system_admin" && role !== "system_admin") {
        const { count, error: countError } = await service
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "system_admin");
        if (countError) throw new HttpError(countError.message, 502);
        if ((count ?? 0) <= 1) throw new HttpError("The last SysAdmin cannot be demoted.", 409);
      }

      const { error } = await service.from("profiles").update({ role }).eq("id", userId);
      if (error) throw new HttpError(error.message, 502);
      await writeAuditLog(service, actor.id, "role_changed", userId, `Changed role from ${target.role} to ${role}.`);
      return respond({ message: "Role updated." });
    }

    if (body.action === "set-active") {
      const userId = requiredString(body.userId, "User ID", 64);
      if (userId === actor.id) throw new HttpError("You cannot suspend your own account.", 403);
      if (typeof body.active !== "boolean") throw new HttpError("Choose whether the account should be active.");

      const { data, error } = await service.auth.admin.updateUserById(userId, {
        ban_duration: body.active ? "none" : "876000h",
      });
      if (error || !data.user) throw new HttpError(error?.message || "The account status could not be changed.", 502);
      await writeAuditLog(service, actor.id, body.active ? "user_activated" : "user_suspended", userId, `Account ${body.active ? "activated" : "suspended"}.`);
      return respond({ message: `Account ${body.active ? "activated" : "suspended"}.` });
    }

    throw new HttpError("Unknown user-management action.");
  } catch (error) {
    if (error instanceof HttpError) return respond({ error: error.message }, error.status);
    console.error("User-management request failed:", error);
    return respond({ error: "The user-management request failed. Check the function logs." }, 500);
  }
});
