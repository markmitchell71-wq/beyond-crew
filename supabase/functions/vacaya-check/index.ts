// Organizer-only: snapshots VACAYA's trip pages and reports what changed since
// the last check, so the organizer can update the itinerary and plans by hand.
import { createClient } from "npm:@supabase/supabase-js@2";

const SOURCES = [
  { name: "VACAYA trip page (itinerary & timeline)", url: "https://www.myvacaya.com/trip/caribbean-cruise-2027/" },
  { name: "VACAYA Get Ready guide for this sailing", url: "https://getready.myvacaya.com/caribbean-cruise-2027/" },
  { name: "VACAYA Get Ready hub (theme nights)", url: "https://www.myvacaya.com/get-ready/" },
];
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const ent: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " ", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—", hellip: "…" };
function textLines(html: string) {
  const body = html
    .replace(/<(script|style|noscript|svg|iframe|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(br|\/p|\/div|\/li|\/h\d|\/tr|\/section|\/article|\/header|\/footer)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#\d+|#x[0-9a-f]+|\w+);/gi, (m, e) =>
      e[0] === "#" ? String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ent[e] ?? m);
  const seen = new Set<string>();
  return body
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 2 && l.length < 400 && !/cookie|©|all rights reserved/i.test(l))
    .filter((l) => (seen.has(l) ? false : (seen.add(l), true)));
}
async function sha(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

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
    const { data: mine } = await admin.from("crew").select("admin,active").eq("id", me).maybeSingle();
    if (!mine?.admin || !mine?.active) return reply({ error: "Only the organizer can run this check." }, 403);

    const { action = "status" } = await req.json().catch(() => ({}));
    const { data: snaps } = await admin.from("source_snap").select("*");
    const byUrl = new Map((snaps || []).map((s) => [s.url, s]));
    const out = [];
    let changed = 0;
    for (const src of SOURCES) {
      const old = byUrl.get(src.url);
      if (action !== "check") {
        out.push({ ...src, status: old?.status || "new", checked_at: old?.checked_at, changed_at: old?.changed_at, added: old?.status === "changed" ? old.added : [], removed: old?.status === "changed" ? old.removed : [] });
        continue;
      }
      const now = new Date().toISOString();
      try {
        const r = await fetch(src.url, { headers: { "User-Agent": "Mozilla/5.0 (Beyond Crew trip check)", Accept: "text/html" } });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const lines = textLines(await r.text());
        if (lines.length < 5) throw new Error("page had no readable text");
        const hash = await sha(lines.join("\n"));
        let status = "first", added: string[] = [], removed: string[] = [], changed_at = old?.changed_at || null;
        if (old?.hash) {
          if (old.hash === hash) status = "same";
          else {
            const before = new Set<string>(old.lines || []), after = new Set(lines);
            added = lines.filter((l) => !before.has(l)).slice(0, 12);
            removed = (old.lines || []).filter((l: string) => !after.has(l)).slice(0, 12);
            status = added.length || removed.length ? "changed" : "same";
            if (status === "changed") { changed_at = now; changed++; }
          }
        }
        await admin.from("source_snap").upsert({ url: src.url, hash, lines, added, removed, status, checked_at: now, changed_at });
        out.push({ ...src, status, checked_at: now, changed_at, added, removed });
      } catch (e) {
        await admin.from("source_snap").upsert({ url: src.url, hash: old?.hash, lines: old?.lines || [], status: "error", checked_at: now, changed_at: old?.changed_at || null });
        out.push({ ...src, status: "error", checked_at: now, changed_at: old?.changed_at, added: [], removed: [], error: String(e) });
      }
    }
    const message = action !== "check"
      ? ""
      : out.every((s) => s.status === "first")
        ? "Baseline saved. Next time you check, anything VACAYA changes will show here."
        : changed
          ? `${changed} page${changed > 1 ? "s" : ""} changed. Review the highlighted lines and update the itinerary if needed.`
          : out.some((s) => s.status === "error")
            ? "Some pages couldn't be loaded. Try again later."
            : "No changes since the last check.";
    return reply({ sources: out, message });
  } catch (e) {
    return reply({ error: "Check failed: " + (e instanceof Error ? e.message : String(e)) }, 500);
  }
});
