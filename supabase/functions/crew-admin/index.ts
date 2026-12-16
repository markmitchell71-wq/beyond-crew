// Crew management for the trip organizer. Runs on Supabase with the service key,
// which never reaches the browser. Every request must come from an active admin.
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = "https://markmitchell71-wq.github.io/beyond-crew/";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
    const { data: who } = await admin.auth.getUser(jwt);
    const me = who?.user?.id;
    if (!me) return reply({ error: "Sign in again." }, 401);
    const { data: mine } = await admin
      .from("crew")
      .select("admin,active")
      .eq("id", me)
      .maybeSingle();
    if (!mine?.admin || !mine?.active)
      return reply({ error: "Only the organizer can manage the crew." }, 403);

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "");
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const id = String(body.id || "");
    const cabin = String(body.cabin || "").trim().slice(0, 12) || null;

    if (action === "list") {
      const [{ data: crew }, { data: users }] = await Promise.all([
        admin.from("crew").select("*").order("name"),
        admin.auth.admin.listUsers({ perPage: 200 }),
      ]);
      const byId = new Map((users?.users || []).map((u) => [u.id, u]));
      return reply({
        crew: (crew || []).map((c) => {
          const u = byId.get(c.id);
          return {
            ...c,
            email: u?.email || "",
            joined: !!u?.last_sign_in_at,
            last: u?.last_sign_in_at || null,
            invited: u?.invited_at || u?.created_at || null,
          };
        }),
      });
    }

    if (action === "invite") {
      if (!name || name.length > 40) return reply({ error: "Enter a first name (up to 40 letters)." }, 400);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return reply({ error: "Enter a valid email." }, 400);
      const { data: taken } = await admin.from("crew").select("id").ilike("name", name).maybeSingle();
      if (taken) return reply({ error: `“${name}” is already on the crew. Use a last initial.` }, 400);
      let uid = "";
      const inv = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: SITE });
      if (inv.error) {
        // Already has a login (for example, invited before): reuse it.
        const { data: users } = await admin.auth.admin.listUsers({ perPage: 200 });
        const found = users?.users.find((u) => u.email?.toLowerCase() === email);
        if (!found) return reply({ error: "Invite failed: " + inv.error.message }, 400);
        uid = found.id;
      } else uid = inv.data.user.id;
      const { error } = await admin.from("crew").upsert({ id: uid, name, cabin, admin: false, active: true });
      if (error) return reply({ error: "Could not add to crew: " + error.message }, 400);
      return reply({ ok: true, message: inv.error ? `${name} already had a login. Added to the crew.` : `Invitation sent to ${email}.` });
    }

    if (!id) return reply({ error: "Missing crew member." }, 400);

    if (action === "resend") {
      const { data: u } = await admin.auth.admin.getUserById(id);
      if (!u?.user?.email) return reply({ error: "No email on file." }, 400);
      if (u.user.last_sign_in_at)
        return reply({ error: "They've already joined. They can sign in from the site with their email." }, 400);
      const inv = await admin.auth.admin.inviteUserByEmail(u.user.email, { redirectTo: SITE });
      if (inv.error) return reply({ error: "Could not resend: " + inv.error.message }, 400);
      return reply({ ok: true, message: `Invitation re-sent to ${u.user.email}.` });
    }

    if (action === "rename" || action === "update") {
      if (!name || name.length > 40) return reply({ error: "Enter a name (up to 40 letters)." }, 400);
      const { error } = await admin.from("crew").update({ name, cabin }).eq("id", id);
      if (error) return reply({ error: "That name is taken or invalid." }, 400);
      return reply({ ok: true, message: "Saved." });
    }

    if (action === "pause" || action === "resume") {
      if (id === me) return reply({ error: "You can't pause yourself." }, 400);
      const { error } = await admin.from("crew").update({ active: action === "resume" }).eq("id", id);
      if (error) return reply({ error: error.message }, 400);
      return reply({ ok: true, message: action === "pause" ? "Access paused. Their history stays." : "Access restored." });
    }

    if (action === "remove") {
      if (id === me) return reply({ error: "You can't remove yourself." }, 400);
      const { count } = await admin.from("trip").select("id", { count: "exact", head: true }).eq("owner", id);
      if (count) return reply({ error: "They've already added things to the trip. Pause them instead so their posts stay." }, 400);
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) return reply({ error: error.message }, 400);
      return reply({ ok: true, message: "Removed." });
    }

    return reply({ error: "Unknown action." }, 400);
  } catch (e) {
    return reply({ error: "Something went wrong: " + (e instanceof Error ? e.message : String(e)) }, 500);
  }
});
