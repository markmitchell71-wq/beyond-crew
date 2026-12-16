// Emails crew members about a meetup. The sender must be active crew and the
// meetup's poster (or the organizer). Mail goes out through the trip's Gmail
// account, one message per recipient so addresses are never shared.
// Secrets: GMAIL_USER, GMAIL_APP_PASSWORD (a Google app password).
import { createClient } from "npm:@supabase/supabase-js@2";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const SITE = "https://markmitchell71-wq.github.io/beyond-crew/";
const HEADER = SITE + "invite-header.jpg";
const DAILY_LIMIT = 10;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const dayLabel = (d: number) =>
  new Date(Date.UTC(2027, 1, 14 + (Number(d) || 0))).toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", timeZone: "UTC",
  });
const timeLabel = (t: string) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(t || "");
  if (!m) return t || "";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
    const { data: who } = await admin.auth.getUser(jwt);
    const me = who?.user?.id;
    if (!me) return reply({ error: "Sign in again." }, 401);
    const { data: crew } = await admin.from("crew").select("id,name,admin,active");
    const sender = crew?.find((c) => c.id === me);
    if (!sender?.active) return reply({ error: "Only active crew can send meetup emails." }, 403);

    const { id, mode = "new" } = await req.json().catch(() => ({}));
    if (!["new", "update", "cancel"].includes(mode)) return reply({ error: "Unknown email type." }, 400);
    const { data: plan } = await admin.from("trip").select("*").eq("id", String(id || "")).maybeSingle();
    if (!plan || plan.kind !== "event" || !plan.data?.meetup) return reply({ error: "Meetup not found." }, 404);
    if (plan.owner !== me && !sender.admin) return reply({ error: "Only the person who posted it can email about it." }, 403);

    const active = (crew || []).filter((c) => c.active && c.id !== me);
    const want = plan.data.notified;
    const to = want === "all" ? active : active.filter((c) => Array.isArray(want) && want.includes(c.id));
    if (!to.length) return reply({ ok: true, message: "Saved. No one to email." });

    const user = Deno.env.get("GMAIL_USER"), pass = Deno.env.get("GMAIL_APP_PASSWORD");
    if (!user || !pass)
      return reply({ ok: true, message: "Meetup saved. Emails aren't switched on yet. The organizer needs to connect the trip's Gmail." });

    const since = new Date(Date.now() - 86400000).toISOString();
    const { data: log } = await admin.from("notify_log").select("count").eq("sender", me).gte("sent_at", since);
    const used = (log || []).reduce((a, r) => a + (r.count || 0), 0);
    if (used + to.length > DAILY_LIMIT)
      return reply({ error: `Saved, but that would pass the limit of ${DAILY_LIMIT} emails per person per day.` }, 429);

    const { data: users } = await admin.auth.admin.listUsers({ perPage: 200 });
    const emailOf = new Map((users?.users || []).map((u) => [u.id, u.email]));
    const d = plan.data;
    const head = { new: "🍸 New meetup", update: "✏️ Meetup updated", cancel: "❌ Meetup cancelled" }[mode as "new"];
    const subject = `${head}: ${d.title} · ${dayLabel(d.day).replace(/^\w+, /, "")}`;
    const when = [dayLabel(d.day), timeLabel(d.time)].filter(Boolean).join(" · ");
    const html = (first: string) => `<!doctype html><html><body style="margin:0;background:#e9f7f6;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e9f7f6;padding:20px 10px;"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fff;border-radius:16px;overflow:hidden;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#10354f;">
<tr><td><img src="${HEADER}" width="560" alt="Daddies Ahoy!" style="display:block;width:100%;height:auto;border:0;"></td></tr>
<tr><td style="padding:26px 30px 6px;">
<p style="margin:0 0 6px;font-size:13px;letter-spacing:2px;font-weight:700;color:#934ca5;">${esc(head.toUpperCase())}</p>
<h1 style="margin:0 0 12px;font-size:26px;line-height:1.2;${mode === "cancel" ? "text-decoration:line-through;" : ""}">${esc(d.title)}</h1>
<p style="margin:0 0 4px;font-size:16px;">🗓️ ${esc(when)}</p>
${d.place ? `<p style="margin:0 0 4px;font-size:16px;">📍 ${esc(d.place)}</p>` : ""}
${d.notes ? `<p style="margin:12px 0 0;font-size:15px;line-height:1.5;">${esc(d.notes)}</p>` : ""}
<p style="margin:14px 0 0;font-size:15px;">Hey ${esc(first)}, ${esc(sender.name)} ${mode === "cancel" ? "cancelled this one." : mode === "update" ? "changed the details." : "wants you there!"}</p>
</td></tr>
${mode === "cancel" ? "" : `<tr><td align="center" style="padding:20px 30px 28px;"><a href="${SITE}" style="display:inline-block;background:#10354f;color:#fff;text-decoration:none;font-weight:700;font-size:16px;padding:13px 28px;border-radius:999px;">See it & RSVP</a></td></tr>`}
<tr><td style="padding:0 30px 22px;font-size:12px;color:#7f97a6;">Sent by Daddies Ahoy! for ${esc(sender.name)}. Reply to RSVP in the app, not to this email.</td></tr>
</table></td></tr></table></body></html>`;

    const client = new SMTPClient({
      connection: { hostname: "smtp.gmail.com", port: 465, tls: true, auth: { username: user, password: pass } },
    });
    let sent = 0;
    const failed: string[] = [];
    for (const c of to) {
      const email = emailOf.get(c.id);
      if (!email) { failed.push(c.name); continue; }
      try {
        await client.send({ from: `Daddies Ahoy! <${user}>`, to: email, subject, html: html(c.name) });
        sent++;
      } catch {
        failed.push(c.name);
      }
    }
    await client.close();
    if (sent) await admin.from("notify_log").insert({ sender: me, count: sent, plan: plan.id, mode });
    const names = to.filter((c) => !failed.includes(c.name)).map((c) => c.name);
    return reply({
      ok: true,
      message: (sent ? `Saved. Emailed ${names.length === active.length ? "the whole crew" : names.join(", ")}.` : "Saved.") +
        (failed.length ? ` Couldn't email ${failed.join(", ")}.` : ""),
    });
  } catch (e) {
    return reply({ error: "Saved, but emails failed: " + (e instanceof Error ? e.message : String(e)) }, 500);
  }
});
