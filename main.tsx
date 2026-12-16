import { Excursions } from "./excursions";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import {
  Anchor,
  Ship,
  CalendarDays,
  Sun,
  Share2,
  Plus,
  X,
  Check,
  Trash2,
  MapPin,
  Waves,
  Pencil,
  BedDouble,
  Users,
  ThumbsUp,
  Mail,
  ArrowLeft,
  Camera,
  Navigation,
  Sparkles,
  Moon,
  Heart,
  LogOut,
  KeyRound,
  RefreshCw,
} from "lucide-react";
import { days, tasks, source } from "./data";
import { Fun, guide, TripPrep, partyThemes } from "./fun";
import { balances } from "./money.mjs";
import "./style.css";
const demo = import.meta.env.MODE === "demo";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const db = !demo && url && key ? createClient(url, key) : null;

// Version 1.0 launch: setup and test activity before this moment never counts as an update.
const LAUNCH = "2026-12-16T17:40:00";
const VERSION = "1.0";
const SITE_NAMES: Record<string, string> = {
  "myvacaya.com": "VACAYA",
  "getready.myvacaya.com": "VACAYA guide",
  "celebritycruises.com": "Celebrity Cruises",
  "mailchi.mp": "VACAYA email",
  "youtube.com": "YouTube",
  "youtu.be": "YouTube",
  "instagram.com": "Instagram",
  "facebook.com": "Facebook",
  "google.com": "Google",
  "docs.google.com": "Google Doc",
  "tripadvisor.com": "Tripadvisor",
  "viator.com": "Viator",
};
function linkName(d: any) {
  if (d.linkLabel?.trim()) return d.linkLabel.trim();
  try {
    const host = new URL(d.link).hostname.replace(/^www\./, "");
    const hit = Object.keys(SITE_NAMES).find((k) => host === k || host.endsWith("." + k));
    if (hit) return SITE_NAMES[host] || SITE_NAMES[hit];
    const base = host.split(".").slice(-2, -1)[0] || host;
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return "Open link";
  }
}

function SourceCheck({ onReload }: { onReload: () => Promise<void> }) {
  const [res, setRes] = useState<any[] | null>(null);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const run = async (action: string) => {
    if (!db) return setNote("Checks run on the live site only.");
    setBusy(action);
    setNote("");
    const { data, error } = await db.functions.invoke("vacaya-check", { body: { action } });
    setBusy("");
    if (error) {
      let t = "Could not reach the checker.";
      try {
        t = (await (error as any).context.json()).error || t;
      } catch {}
      return setNote(t);
    }
    setRes(data.sources);
    if (data.message) setNote(data.message);
  };
  useEffect(() => {
    run("status");
  }, []);
  const when = (t: string) =>
    t ? new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "never";
  return (
    <article className="pad sources">
      <h3>Keep the trip current</h3>
      <p>
        Checks VACAYA's trip pages for changes to the schedule, parties or guide since the last
        check. Anything new is listed here so you can update the itinerary or plans.
      </p>
      <div className="tools crewtools">
        <button className="primary" disabled={!!busy} onClick={() => run("check")}>
          <RefreshCw />
          {busy === "check" ? "Checking…" : "Check VACAYA for changes"}
        </button>
        <button
          className="ghost fit"
          disabled={!!busy}
          onClick={async () => {
            setBusy("reload");
            await onReload();
            setBusy("");
            setNote("Crew plans, RSVPs and posts reloaded.");
          }}
        >
          {busy === "reload" ? "Reloading…" : "Reload crew data"}
        </button>
      </div>
      {note && <p className="note">{note}</p>}
      {res?.map((s) => (
        <div className="entry" key={s.url}>
          <div className="between">
            <strong>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.name}
              </a>
            </strong>
            <small className={"pill " + s.status}>
              {{ changed: "Changed", same: "No changes", first: "Baseline saved", error: "Couldn't load", new: "Not checked yet" }[s.status as "same"] || s.status}
            </small>
          </div>
          <small>
            Checked {when(s.checked_at)}
            {s.changed_at ? " · last change seen " + when(s.changed_at) : ""}
          </small>
          {!!s.added?.length && (
            <ul className="diff add">
              {s.added.map((x: string, i: number) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          )}
          {!!s.removed?.length && (
            <ul className="diff del">
              {s.removed.map((x: string, i: number) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </article>
  );
}

function CrewDesk({ onChange }: { onChange: () => void }) {
  const [crew, setCrew] = useState<any[] | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [renaming, setRenaming] = useState("");
  const call = async (body: any) => {
    if (!db) {
      setMsg("Crew management works on the live site only.");
      return null;
    }
    setBusy(true);
    setMsg("");
    try {
      const { data, error } = await db.functions.invoke("crew-admin", { body });
      if (error) {
        let text = "Could not reach the crew service.";
        try {
          text = (await (error as any).context.json()).error || text;
        } catch {}
        setMsg(text);
        return null;
      }
      if (data?.message) setMsg(data.message);
      return data;
    } finally {
      setBusy(false);
    }
  };
  const load = async () => {
    const d = await call({ action: "list" });
    if (d?.crew) setCrew(d.crew);
  };
  const act = async (body: any) => {
    const d = await call(body);
    if (d?.ok) {
      await load();
      onChange();
    }
    return d;
  };
  useEffect(() => {
    load();
  }, []);
  const when = (t: string | null) =>
    t ? new Date(t).toLocaleDateString([], { month: "short", day: "numeric" }) : "";
  return (
    <article className="pad">
      <h3>Crew access</h3>
      <form
        className="crewinvite"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const form = e.currentTarget;
          const d = await act({
            action: "invite",
            name: String(f.get("name") || ""),
            email: String(f.get("email") || ""),
            cabin: String(f.get("cabin") || ""),
          });
          if (d?.ok) form.reset();
        }}
      >
        <strong>Invite a crew member</strong>
        First name
        <input name="name" required maxLength={40} placeholder="Chris" />
        Email
        <input name="email" type="email" required placeholder="chris@example.com" />
        Cabin (optional)
        <input name="cabin" maxLength={12} placeholder="9123" />
        <button className="primary" disabled={busy}>
          <Plus />
          Send invitation
        </button>
      </form>
      {msg && <p className="note">{msg}</p>}
      {!crew ? (
        <p>{busy ? "Loading crew…" : "Crew list unavailable."}</p>
      ) : (
        crew.map((m) => (
          <div className="entry" key={m.id}>
            <div className="between">
              {renaming === m.id ? (
                <form
                  className="rename"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    const d = await act({
                      action: "update",
                      id: m.id,
                      name: String(f.get("name") || ""),
                      cabin: String(f.get("cabin") || ""),
                    });
                    if (d?.ok) setRenaming("");
                  }}
                >
                  <input name="name" defaultValue={m.name} maxLength={40} required aria-label="Name" />
                  <input name="cabin" defaultValue={m.cabin || ""} maxLength={12} placeholder="Cabin" aria-label="Cabin" />
                  <button className="ghost fit" disabled={busy}>Save</button>
                  <button type="button" className="ghost fit" onClick={() => setRenaming("")}>Cancel</button>
                </form>
              ) : (
                <strong>
                  {m.name}
                  {m.admin ? " · Organizer" : ""}
                  {m.cabin ? " · Cabin " + m.cabin : ""}
                </strong>
              )}
              <small>
                {!m.active
                  ? "⏸ Paused"
                  : m.joined
                    ? "✅ Joined" + (m.last ? " · last seen " + when(m.last) : "")
                    : "✉️ Invited " + when(m.invited) + " · not joined yet"}
              </small>
            </div>
            <small>{m.email}</small>
            <div className="tools crewtools">
              <button className="ghost fit" disabled={busy} onClick={() => setRenaming(m.id)}>
                Edit name & cabin
              </button>
            {!m.admin && (
              <>
                {!m.joined && m.active && (
                  <button className="ghost fit" disabled={busy} onClick={() => act({ action: "resend", id: m.id })}>
                    Resend invite
                  </button>
                )}
                <button
                  className="ghost fit"
                  disabled={busy}
                  onClick={() => act({ action: m.active ? "pause" : "resume", id: m.id })}
                >
                  {m.active ? "Pause access" : "Restore access"}
                </button>
                <button
                  className="ghost fit danger"
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        "Delete " + m.name + "?\n\nThis removes their login, posts, RSVPs and photos for good. To keep their history, use Pause access instead.",
                      )
                    )
                      act({ action: "remove", id: m.id });
                  }}
                >
                  <Trash2 /> Delete
                </button>
              </>
            )}
            </div>
          </div>
        ))
      )}
      <p>
        Paused crew keep their history but can't see the trip. Delete removes a person and everything they posted. Upload a photo under Photos to set
        the crew picture.
      </p>
    </article>
  );
}
const local = (() => {
  try {
    return window.localStorage;
  } catch {
    const memory = new Map<string, string>();
    return {
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => memory.set(k, v),
      removeItem: (k: string) => memory.delete(k),
    };
  }
})();
const read = (k: string) => JSON.parse(local.getItem(k) || "null");
const cache = (k: string, v: any) => local.setItem(k, JSON.stringify(v));
const uuid = () => crypto.randomUUID();
const money = (n: number) =>
  (n / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const stamp = (t: string) =>
  new Date(t).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
const safe = (s: string) => /^https:\/\//i.test(s || "");
const demoCrew = demo
  ? ["Host", "Alex", "Sam", "Pat", "Jo"].map((name, i) => ({
      id: String(i),
      name,
      admin: i === 0,
      active: true,
      cabin: ["9123", "9123", "9140", "9140", "10211"][i],
    }))
  : [];
const example = demo
  ? [
      {
        id: "cabin:1",
        owner: "0",
        kind: "cabin",
        changed: "",
        data: {
          number: "Example",
          details: "Example cabin",
          fare: 0,
          paid: "",
        },
      },
    ]
  : [];
const faceCache = new Map<string, string>();
const Face = ({ path, name }: { path?: string; name: string }) => {
  const [src, S] = useState(path ? faceCache.get(path) || "" : "");
  useEffect(() => {
    if (!path) return S("");
    if (faceCache.has(path)) return S(faceCache.get(path)!);
    let active = true;
    const done = (u: string) => {
      faceCache.set(path, u);
      if (active) S(u);
    };
    if (demo) done(path);
    else
      db!.storage
        .from("crew")
        .download(path)
        .then(({ data }) => data && done(URL.createObjectURL(data)));
    return () => {
      active = false;
    };
  }, [path]);
  return src ? <img src={src} alt={name} /> : <b>{name[0]}</b>;
};
async function shrink(file: File, max = 600): Promise<File> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.min(bmp.width, bmp.height));
  const side = Math.round(Math.min(bmp.width, bmp.height) * k);
  const c = document.createElement("canvas");
  c.width = c.height = side;
  const sx = (bmp.width - Math.min(bmp.width, bmp.height)) / 2;
  const sy = (bmp.height - Math.min(bmp.width, bmp.height)) / 2;
  c.getContext("2d")!.drawImage(bmp, sx, sy, Math.min(bmp.width, bmp.height), Math.min(bmp.width, bmp.height), 0, 0, side, side);
  const blob: Blob = await new Promise((r, j) => c.toBlob((b) => (b ? r(b) : j()), "image/jpeg", 0.85));
  return new File([blob], "selfie.jpg", { type: "image/jpeg" });
}
const Photo = ({ path, alt }: { path: string; alt: string }) => {
  const [src, S] = useState("");
  useEffect(() => {
    let active = true;
    if (demo) S(path);
    else
      db!.storage
        .from("crew")
        .download(path)
        .then(({ data }) => {
          if (active && data) S(URL.createObjectURL(data));
        });
    return () => {
      active = false;
    };
  }, [path]);
  useEffect(
    () => () => {
      if (src.startsWith("blob:")) URL.revokeObjectURL(src);
    },
    [src],
  );
  return src ? <img src={src} alt={alt} /> : <p>Photo unavailable</p>;
};
function App() {
  const [sending, setSending] = useState(false);
  const [needPw, NP] = useState(false);
  const [theme, setTheme] = useState<string>(() => {
    try {
      return localStorage.getItem("theme") || "light";
    } catch {
      return "light";
    }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0b1726" : "#cfe8ff");
    try {
      localStorage.setItem("theme", theme);
    } catch {}
  }, [theme]);
  const [hasPw, HP] = useState(false);
  const [id, I] = useState(demo ? "0" : ""),
    [members, A] = useState<any[]>(demoCrew),
    [rows, R] = useState<any[]>(demo ? read("preview2") || example : []),
    [shoreDay, pickShore] = useState(demo ? 4 : 2),
    [tab, T] = useState("On the Ship"),
    [person, P] = useState(""),
    [board, BV] = useState(0),
    [modal, M] = useState<any>(null),
    [msg, S] = useState(""),
    [online, O] = useState(navigator.onLine),
    [synced, Y] = useState(demo),
    [busy, B] = useState(false),
    [seen, L] = useState(""),
    [scope, F] = useState("task"),
    [now, N] = useState(Date.now());
  const dialog = useRef<HTMLDialogElement>(null);
  const [selfieTick, setSelfieTick] = useState(0);
  const nudged =
    selfieTick > 0 || Date.now() - Number(local.getItem("selfieLater:" + id) || 0) < 3 * 864e5;
  const me = members.find((x) => x.id === id),
    admin = me?.admin;
  const crewList = members.filter((m) => m.active !== false);
  const cabins = Object.entries(
    crewList
      .filter((m) => m.cabin)
      .reduce((a: Record<string, any[]>, m) => {
        (a[m.cabin] = a[m.cabin] || []).push(m);
        return a;
      }, {}),
  ).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
  const latest = (kind: string, uid: string) =>
    rows
      .filter((r) => r.kind === kind && r.owner === uid)
      .sort((a, b) => b.changed.localeCompare(a.changed))[0];
  const answerOf = (uid: string, ev: any) =>
    rows.find((r) => r.id === "reply:" + uid + ":" + ev.id)?.data.answer;
  const goingTo = (uid: string, ev: any) => {
    const a = answerOf(uid, ev);
    return a === "In" || a === "Maybe" || (ev.owner === uid && a !== "Pass");
  };
  const faceOf = (m: any) => <Face path={latest("profile", m.id)?.data?.path} name={m.name || "?"} />;
  const removeRow = async (r: any) => {
    if (!confirm("Remove this item?")) return;
    const n = r.data.notified;
    if (r.kind === "event" && r.data.meetup && (n === "all" || n?.length) &&
      confirm("Email the crew that this meetup is cancelled?"))
      await notify(r.id, "cancel");
    save(r.kind, {}, r.id, true);
  };
  const openPerson = (uid: string) => {
    P(uid);
    T("Crew");
    S("");
    setTimeout(() => document.querySelector("nav")?.scrollIntoView(), 0);
  };
  const joinNames = (xs: string[]) =>
    xs.length > 1 ? xs.slice(0, -1).join(", ") + " & " + xs.at(-1) : xs[0] || "";
  const name = (uid: string) =>
    members.find((x) => x.id === uid)?.name || "Former member";
  const get = (k: string) => rows.find((x) => x.id === k);
  const list = (kind: string) =>
    rows
      .filter((x) => x.kind === kind)
      .sort((a, b) => b.changed.localeCompare(a.changed));
  const lastKey = "last:" + id;
  const refresh = useRef(async () => {});
  useEffect(() => {
    const tick = setInterval(() => {
      O(navigator.onLine);
      N(Date.now());
    }, 10000);
    const net = () => O(navigator.onLine);
    window.addEventListener("online", net);
    window.addEventListener("offline", net);
    const sub = db?.auth.onAuthStateChange((event, s) => {
      if (event === "SIGNED_OUT") {
        local.removeItem("sailing");
        A([]);
        R([]);
        I("");
        M(null);
        T("On the Ship");
        Y(false);
      } else if (s?.user) {
        if (event !== "TOKEN_REFRESHED") S("");
        I(s.user.id);
        HP(!!s.user.user_metadata?.has_password);
        NP(event === "PASSWORD_RECOVERY" || !s.user.user_metadata?.has_password);
      } else if (!navigator.onLine && read("sailing")) I(read("sailing").id);
    });
    return () => {
      sub?.data.subscription.unsubscribe();
      clearInterval(tick);
      window.removeEventListener("online", net);
      window.removeEventListener("offline", net);
    };
  }, []);
  useEffect(() => {
    L(local.getItem(lastKey) || "");
    if (!db || !id) return;
    let ok = true,
      seq = 0;
    const cached = read("sailing");
    if (cached?.id === id) {
      A(cached.people);
      R(cached.rows);
    }
    Y(false);
    if (!online) return;
    const load = async () => {
      const serial = ++seq;
      const [a, r] = await Promise.all([
        db!.from("crew").select("*").order("name"),
        db!
          .from("trip")
          .select("*")
          .order("changed", { ascending: false })
          .limit(1000),
      ]);
      if (!ok || seq !== serial) return;
      if (a.error || r.error) {
        Y(false);
        S("Could not sync. Reconnect or sign in again.");
        return;
      }
      if (!a.data.some((p) => p.id === id && p.active)) {
        Y(false);
        M(null);
        T("On the Ship");
        A([]);
        R([]);
        local.removeItem("sailing");
        S("This account is not on the guest list yet.");
        return;
      }
      A(a.data);
      R(r.data);
      Y(true);
      try {
        cache("sailing", {
          id,
          people: a.data,
          rows: r.data.filter((v) =>
            ["day", "event", "notice"].includes(v.kind),
          ),
        });
      } catch {
        S("Device storage full. Offline copy unavailable.");
      }
    };
    refresh.current = load;
    load();
    const ch = db!
      .channel("crew")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "trip" },
        load,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "crew" },
        load,
      )
      .subscribe();
    const timer = setInterval(load, 30000);
    return () => {
      ok = false;
      clearInterval(timer);
      db!.removeChannel(ch);
    };
  }, [id, online]);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  const locked = busy || (!demo && (!synced || !online));
  const edit = (kind: string, row?: any, data: any = {}) => {
    S("");
    M(row || { kind, data });
  };
  const mine = (r: any) => r.owner === id || admin;
  async function save(
    kind: string,
    data: any,
    k = kind + ":" + uuid(),
    remove = false,
    quiet = false,
  ) {
    if (locked) return false;
    B(true);
    S("");
    try {
      const old = get(k);
      if (demo) {
        const next = rows.filter((x) => x.id !== k);
        if (!remove)
          next.push({
            id: k,
            data,
            kind,
            owner: old?.owner || id,
            changed: new Date().toISOString(),
          });
        cache("preview2", next);
        R(next);
      } else {
        const q = db!.from("trip");
        const op = remove
          ? q.delete().eq("id", k)
          : old
            ? q.update({ data }).eq("id", k)
            : q.insert({ kind, id: k, data });
        const result = await op.select("id").single();
        if (result.error)
          throw Error("Could not save. Refresh and check your access.");
        if (
          remove &&
          kind === "photo" &&
          get("cover:1")?.data.path === old.data.path &&
          admin
        )
          await db!.from("trip").delete().eq("id", "cover:1");
        if (remove && ["photo", "outfit", "profile"].includes(kind) && old?.data?.path)
          await db!.storage.from("crew").remove([old.data.path]);
        await refresh.current();
      }
      M(null);
      if (!quiet) S(remove ? "Removed." : "Saved.");
      return true;
    } catch (e) {
      S(e instanceof Error ? e.message : "Could not save.");
      return false;
    } finally {
      B(false);
    }
  }
  async function submit(e: any) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      v = (n: string) => String(f.get(n) || "").trim();
    const { kind, id: k } = modal;
    let d: any = Object.fromEntries(f);
    if (f.has("title") && !v("title")) return S("Enter a title.");
    if (f.has("link") && v("link") && !safe(v("link")))
      return S("Use a secure https link.");
    if (kind === "cost") {
      d.cents = Math.round(Number(v("amount")) * 100);
      d.split = f.getAll("split");
      if (!d.split.length) return S("Choose at least one person.");
    }
    let file = f.get("file") as File | null;
    const hasFile = !!file && file.size > 0;
    if (kind === "poll") {
      d.options = v("options")
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 8);
      if (d.options.length < 2) return S("Add at least two options, one per line.");
    }
    if (["outfit", "profile"].includes(kind) && !hasFile) {
      delete d.file;
      if (modal.data?.path) d.path = modal.data.path;
    }
    if (kind === "profile" && hasFile && file) {
      try {
        file = await shrink(file);
      } catch {
        return S("That photo couldn't be read. Try a JPEG or PNG.");
      }
    }
    if (kind === "photo" || (["outfit", "profile"].includes(kind) && hasFile)) {
      if (!file) return S("Choose a photo.");
      if (
        !["image/jpeg", "image/webp", "image/png"].includes(file.type) ||
        file.size > (demo ? 1500000 : 8388608)
      )
        return S(
          "Choose a JPEG, PNG or WebP up to " + (demo ? "1.5" : "8") + " MB.",
        );
      B(true);
      try {
        if (demo)
          d.path = await new Promise((resolve, reject) => {
            let reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
        else {
          d.path = id + "/" + uuid();
          const up = await db!.storage.from("crew").upload(d.path, file);
          if (up.error) throw up.error;
        }
        delete d.file;
      } catch {
        S("Photo upload failed.");
        B(false);
        return;
      }
      B(false);
    }
    if (kind === "cabin" && Number(v("paid")) > Number(v("fare")))
      return S("Paid total exceeds fare.");
    if (kind === "event") d.day = Number(v("day"));
    let notifyMode = "";
    if (kind === "event" && f.has("meetup")) {
      d.meetup = true;
      if (!k) {
        const who = v("notifyMode") === "some" ? f.getAll("notify").map(String) : "all";
        d.notified = who;
        if (who === "all" || who.length) notifyMode = "new";
      } else {
        d.notified = modal.data?.notified || [];
        if (f.has("renotify")) notifyMode = "update";
      }
    }
    delete d.notifyMode;
    delete d.notify;
    delete d.renotify;
    const key = k || kind + ":" + uuid();
    const ok = await save(kind, d, key, false, !!notifyMode);
    if (ok && notifyMode) await notify(key, notifyMode);
  }
  async function notify(planId: string, mode: string) {
    if (demo || !db) {
      S("Saved. Emails are sent from the live site only.");
      return;
    }
    S("Saved. Sending emails…");
    const { data, error } = await db.functions.invoke("notify", {
      body: { id: planId, mode },
    });
    let m = data?.message;
    if (error) {
      try {
        m = (await (error as any).context.json()).error;
      } catch {
        m = "Saved, but the emails could not be sent.";
      }
    }
    S(m || "Saved.");
  }
  const schedule = days.map(([w, n, p, t], i) => ({
    w,
    title: n,
    port: p,
    time: t,
    ...get("day:" + i)?.data,
  }));
  const events = (i: number) =>
    list("event")
      .filter((x) => x.data.day === i)
      .sort((a, b) => (a.data.time || "99").localeCompare(b.data.time || "99"));
  const headline = (d: any) =>
    [d.time, d.title, d.place].filter(Boolean).join(" · ");
  const siteLink = location.origin + location.pathname;
  const summary = [
    "Beyond Crew • Celebrity Beyond • February 14–21, 2027",
    ...schedule.map((d, i) =>
      [
        "",
        "Feb " + (14 + i) + " • " + headline(d),
        ...events(i).map((r) => "• " + headline(r.data)),
      ].join("\n"),
    ),
    "",
    ...tasks.map((t, i) => (get("task:" + i)?.data.done ? "✓ " : "○ ") + t),
    guide,
  ].join("\n");
  const changes = rows
    .filter(
      (r) =>
        r.changed > (seen > LAUNCH ? seen : LAUNCH) &&
        !["cabin", "mine", "profile", "status", "vote", "upvote"].includes(r.kind),
    )
    .sort((a, b) => b.changed.localeCompare(a.changed));
  const paid = balances(
    members.map((m) => m.id),
    list("cost"),
  );
  const delta = Math.round(
    (Date.UTC(2027, 1, 14) -
      Date.parse(
        new Date(now).toLocaleDateString("sv-SE", {
          timeZone: "America/New_York",
        }),
      )) /
      86400000,
  );
  const cover =
    list("photo").find((p) => p.data.path === get("cover:1")?.data.path)?.data
      .path || "";
  const item = (r: any) => (
    <div key={r.id} className="entry">
      <div className="between">
        <strong>{headline(r.data)}</strong>
        {mine(r) && (
          <div className="tools">
            {r.kind !== "photo" && (
              <button
                aria-label="Edit"
                disabled={locked}
                onClick={() => edit(r.kind, r)}
              >
                <Pencil />
              </button>
            )}
            <button
              aria-label="Remove"
              disabled={locked}
              onClick={async () => {
                if (!confirm("Remove this item?")) return;
                const n = r.data.notified;
                if (r.kind === "event" && r.data.meetup && (n === "all" || n?.length) &&
                  confirm("Email the crew that this meetup is cancelled?"))
                  await notify(r.id, "cancel");
                save(r.kind, {}, r.id, true);
              }}
            >
              <Trash2 />
            </button>
          </div>
        )}
      </div>
      {r.data.notes && <p>{r.data.notes}</p>}
      {safe(r.data.link) && (
        <a href={r.data.link} target="_blank" rel="noreferrer" className="itemlink">
          {linkName(r.data)} ↗
        </a>
      )}
      {r.kind === "photo" && (
        <>
          <Photo path={r.data.path} alt={r.data.title} />
          {admin && (
            <button
              className="ghost"
              disabled={locked}
              onClick={() => save("cover", { path: r.data.path }, "cover:1")}
            >
              Use as crew photo
            </button>
          )}
        </>
      )}
      {r.kind === "feedback" && (
        <div className="between">
          <small>
            {r.data.type || "Idea"} · {r.data.status || "Open"}
          </small>
          {(() => {
            const k = "upvote:" + r.id + ":" + id;
            const voters = new Set(
              rows.filter((x) => x.kind === "upvote" && x.data.feedback === r.id).map((x) => x.owner),
            );
            const mineUp = !!get(k);
            return (
              <button
                className={"upvote" + (mineUp ? " on" : "")}
                aria-pressed={mineUp}
                disabled={locked}
                title={[...voters].map(name).join(", ")}
                onClick={() =>
                  mineUp
                    ? save("upvote", {}, k, true, true)
                    : save("upvote", { feedback: r.id }, k, false, true)
                }
              >
                <ThumbsUp /> {voters.size}
              </button>
            );
          })()}
        </div>
      )}
      {r.kind === "poll" &&
        (() => {
          const votes = new Map<string, number>();
          rows
            .filter((x) => x.kind === "vote" && x.data.poll === r.id)
            .sort((a, b) => a.changed.localeCompare(b.changed))
            .forEach((x) => votes.set(x.owner, x.data.choice));
          const total = votes.size;
          const myKey = "vote:" + r.id + ":" + id;
          return (
            <div className="poll">
              {(r.data.options || []).map((o: string, i: number) => {
                const who = [...votes].filter(([, c]) => c === i).map(([u]) => u);
                const pct = total ? Math.round((who.length / total) * 100) : 0;
                const mineVote = votes.get(id) === i;
                return (
                  <button
                    key={i}
                    className={"option" + (mineVote ? " on" : "")}
                    disabled={locked}
                    onClick={() =>
                      save("vote", { poll: r.id, choice: i, title: r.data.title }, myKey, false, true)
                    }
                  >
                    <span className="bar" style={{ width: pct + "%" }} />
                    <span className="label">
                      {mineVote ? "✓ " : ""}
                      {o}
                    </span>
                    <span className="count">
                      {who.length} {who.length ? "· " + joinNames(who.map(name)) : ""}
                    </span>
                  </button>
                );
              })}
              <small>{total} vote{total === 1 ? "" : "s"} · tap to vote or change</small>
            </div>
          );
        })()}
      {r.kind === "outfit" && (
        <>
          <small className="theme">{r.data.theme}</small>
          {r.data.path && <Photo path={r.data.path} alt={r.data.title} />}
        </>
      )}
      {r.kind === "event" && r.data.meetup && (
        <small className="meetup">
          <Sparkles /> Meetup posted by {name(r.owner)}
        </small>
      )}
      {r.kind === "cost" && (
        <p>
          {name(r.owner)} paid {money(r.data.cents)} · Split with{" "}
          {r.data.split.map(name).join(", ")}
        </p>
      )}
      {r.kind === "event" && (
        <>
          <div className="rsvp">
            {["In", "Maybe", "Pass"].map((x) => (
              <button
                disabled={locked}
                key={x}
                aria-pressed={
                  get("reply:" + id + ":" + r.id)?.data.answer === x
                }
                onClick={() =>
                  save(
                    "reply",
                    { answer: x, title: r.data.title },
                    "reply:" + id + ":" + r.id,
                  )
                }
              >
                {x}
              </button>
            ))}
          </div>
          <small>
            {members
              .map(
                (m) =>
                  m.name +
                  " · " +
                  (get("reply:" + m.id + ":" + r.id)?.data.answer || "—"),
              )
              .join("   /   ")}
          </small>
        </>
      )}
      <small>
        {name(r.owner)} · {stamp(r.changed)}
      </small>
    </div>
  );
  const d = modal?.data || {},
    kind = modal?.kind;
  const tabs = [
    "On the Ship",
    "Itinerary",
    "Crew",
    "Excursions",
    "Checklist",
    "Trip Info",
    "Board",
    "Photos",
    "Feedback",
    "Updates",
    ...(admin ? ["Admin"] : []),
  ];
  return (
    <main>
      <header>
        <strong>
          <Anchor />
          Beyond Crew
        </strong>
        <div className="headtools">
          <button
            className="iconbtn"
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun /> : <Moon />}
          </button>
          {me && (
            <button className="primary sharebtn" aria-label="Share trip" onClick={() => edit("share")}>
              <Share2 />
              <span>Share trip</span>
            </button>
          )}
          {me && !demo && (
            <details className="menu">
              <summary aria-label="Account menu">
                <span className={"me-dot" + (online && synced ? "" : " off")}><span className="face">{faceOf(me)}</span></span>
              </summary>
              <div className="menupanel">
                <strong>{me.name}</strong>
                <small>{online && synced ? "Connected" : "Offline · saved itinerary only"}</small>
                <button
                  onClick={(e) => {
                    (e.currentTarget.closest("details") as HTMLDetailsElement).open = false;
                    openPerson(id);
                  }}
                >
                  <CalendarDays /> My week
                </button>
                <button
                  onClick={(e) => {
                    (e.currentTarget.closest("details") as HTMLDetailsElement).open = false;
                    NP(true);
                  }}
                >
                  <KeyRound /> Change password
                </button>
                <button onClick={() => db!.auth.signOut({ scope: "local" })}>
                  <LogOut /> Sign out
                </button>
              </div>
            </details>
          )}
        </div>
      </header>
      <section className="hero">
        <b className="tag">
          <span /> VACAYA • 2027
        </b>
        <h1>
          Daddies
          <br />
          Ahoy!
        </h1>
        <p className="tagline">Bears, Beaches &amp; Bon Voyage</p>
        <img className="cupid" src="./cupid-bear.svg" alt="" aria-hidden="true" />
        <span className="hearts" aria-hidden="true">
          <i>♥</i>
          <i>♥</i>
          <i>♥</i>
          <i>♥</i>
          <i>♥</i>
        </span>
        <div className="line">
          <Ship /> Celebrity Beyond · Caribbean
        </div>
        <div className="line vline">
          <Heart /> Sailing away on Valentine's Day
        </div>
        <div className="line">
          <CalendarDays /> February 14–21, 2027
        </div>
        <div className="count">
          <Sun />
          {delta > 0
            ? delta + " days to go"
            : delta === 0
              ? "Sail-away day"
              : delta >= -7
                ? "On board"
                : "Trip complete"}
        </div>
        <button
          className="bowl"
          onClick={() => {
            T("On the Ship");
            P("");
            setTimeout(() => document.querySelector(".fun")?.scrollIntoView({ behavior: "smooth" }), 50);
          }}
        >
          <svg viewBox="0 0 64 40" aria-hidden="true" className="ball">
            <ellipse cx="32" cy="20" rx="30" ry="17" fill="#8a4b22" />
            <path d="M8 12 Q4 20 8 28 M56 12 Q60 20 56 28" stroke="#fff" strokeWidth="2.4" fill="none" />
            <path d="M20 20 H44" stroke="#fff" strokeWidth="2.4" />
            <path d="M24 16 V24 M28 16 V24 M32 16 V24 M36 16 V24 M40 16 V24" stroke="#fff" strokeWidth="2" />
          </svg>
          <span>
            <b>
              Super Bowl<span className="xl"> LXI at sea</span>
            </b>
            <small>Feb 14 · 6:30 PM kickoff · Grand Plaza</small>
          </span>
        </button>
        {me && cabins.length > 0 && (
          <div className="manifest">
            {cabins.map(([c, names]) => (
              <span key={c}>
                <BedDouble />
                <b>{c}</b>
                {names.map((m: any, j: number) => (
                  <span key={m.id} className="chipnames">
                    {j ? (j === names.length - 1 ? " & " : ", ") : ""}
                    <button className="chipname" onClick={() => openPerson(m.id)}>
                      {m.name}
                    </button>
                  </span>
                ))}
              </span>
            ))}
          </div>
        )}
      </section>
      {me && cabins.length > 0 && (
        <div className="manifest out">
          {cabins.map(([c, names]) => (
            <span key={c}>
              <BedDouble />
              <b>{c}</b>
              {names.map((m: any, j: number) => (
                <span key={m.id} className="chipnames">
                  {j ? (j === names.length - 1 ? " & " : ", ") : ""}
                  <button className="chipname" onClick={() => openPerson(m.id)}>
                    {m.name}
                  </button>
                </span>
              ))}
            </span>
          ))}
        </div>
      )}
      {db && id && needPw ? (
        <article className="pad login">
          <h2>Create your password</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const pw = String(f.get("password") || "");
              if (pw.length < 6) return S("Use at least 6 characters.");
              if (pw !== String(f.get("confirm") || "")) return S("The two passwords don't match.");
              setSending(true);
              const r = await db!.auth.updateUser({ password: pw, data: { has_password: true } });
              setSending(false);
              if (r.error)
                return S(
                  /same/i.test(r.error.message)
                    ? "That's already your password. Pick a new one or tap Keep current password."
                    : "Could not save your password. Try again.",
                );
              NP(false);
              HP(true);
              S("Password saved. Next time, sign in with your email and this password.");
            }}
          >
            <p>
              One quick step: pick a password you'll remember. From now on you just sign in with
              your email and password. No more emails.
            </p>
            <label htmlFor="pw1">Password (6 or more characters)</label>
            <input id="pw1" type="password" name="password" autoComplete="new-password" minLength={6} required />
            <label htmlFor="pw2">Type it again</label>
            <input id="pw2" type="password" name="confirm" autoComplete="new-password" minLength={6} required />
            <button disabled={sending} className="primary">
              {sending ? "Saving…" : "Save password"}
            </button>
            {hasPw && (
              <button type="button" className="ghost fit" onClick={() => { NP(false); S(""); }}>
                Keep current password
              </button>
            )}
          </form>
          <p role="status">{msg}</p>
        </article>
      ) : !me ? (
        <article className="pad login">
          <h2>Crew sign-in</h2>
          {!db ? (
            <p>Connect Supabase to enable the live planner.</p>
          ) : id ? (
            <button onClick={() => db!.auth.signOut()}>Sign out</button>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const email = String(f.get("email") || "").trim();
                const forgot = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("name") === "forgot";
                if (sending) return;
                setSending(true);
                S("");
                try {
                  if (forgot) {
                    if (!email) return S("Enter your email first, then tap Forgot password.");
                    const r = await db!.auth.resetPasswordForEmail(email, { redirectTo: siteLink });
                    S(r.error ? "Could not send the reset email. Try again in a few minutes." : "Check your email for a link to set a new password.");
                  } else {
                    const r = await db!.auth.signInWithPassword({
                      email,
                      password: String(f.get("password") || ""),
                    });
                    if (r.error)
                      S(
                        "That email and password don't match. First time here? Use the link in your invitation email. Forgot it? Tap Forgot password.",
                      );
                  }
                } catch {
                  S("Could not reach the server. Check your connection and try again.");
                } finally {
                  setSending(false);
                }
              }}
            >
              <p>Sign in with the email from your invitation and the password you created.</p>
              <label htmlFor="crew-email">Email address</label>
              <input
                id="crew-email"
                autoComplete="email"
                type="email"
                name="email"
                required
                placeholder="Invited email address"
              />
              <label htmlFor="crew-pw">Password</label>
              <input id="crew-pw" type="password" name="password" autoComplete="current-password" />
              <button disabled={sending} className="primary">
                {sending ? "One moment…" : "Sign in"}
              </button>
              <button type="submit" name="forgot" formNoValidate className="ghost fit linkish" disabled={sending}>
                Forgot password?
              </button>
            </form>
          )}
          <p role="status">{msg}</p>
        </article>
      ) : (
        <>
          <div className="account">
            {demo ? (
              <>
                <span>Private preview · Changes stay in this browser</span>
                <select
                  aria-label="Preview as"
                  value={id}
                  onChange={(e) => {
                    I(e.target.value);
                    T("On the Ship");
                    S("");
                  }}
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      View as {m.name}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              !(online && synced) && <span className="offline">Offline · showing the saved itinerary (read only)</span>
            )}
          </div>
          <nav>
            {tabs.map((t) => (
              <button
                key={t}
                className={tab === t ? "selected" : ""}
                onClick={() => {
                  T(t);
                  P("");
                  S("");
                }}
              >
                {t}
                {t === "Updates" && changes.length
                  ? " (" + changes.length + ")"
                  : ""}
              </button>
            ))}
          </nav>
          {msg && !modal && <p role="status">{msg}</p>}
          {me && synced && !latest("profile", id)?.data?.path && !nudged && (
            <article className="pad selfie">
              <span className="face big">📸</span>
              <div>
                <strong>Add your selfie, sailor!</strong>
                <small>So the crew knows which bear to wave at on the pool deck. It shows up everywhere your name does.</small>
              </div>
              <div className="tools">
                <button
                  className="primary fit"
                  disabled={locked}
                  onClick={() =>
                    edit("profile", latest("profile", id) || { kind: "profile", id: "profile:" + id, data: {} })
                  }
                >
                  <Camera /> Add selfie
                </button>
                <button
                  className="ghost fit"
                  onClick={() => {
                    local.setItem("selfieLater:" + id, String(Date.now()));
                    setSelfieTick(1);
                  }}
                >
                  Later
                </button>
              </div>
            </article>
          )}
          {list("notice")
            .slice(0, 1)
            .map((r) => (
              <article className="pad spotlight" key={r.id}>
                <b>Captain’s note</b>
                {item(r)}
              </article>
            ))}
          <div className="grid">
            <div>
              {tab === "Itinerary" && (
                <>
                  <div className="title">
                    <h2>Our itinerary</h2>
                    <span>February 2027</span>
                  </div>
                  <article>
                    {schedule.map((a, i) => (
                      <section key={i} className="day">
                        <div className="row">
                          <div className="date">
                            {a.w}
                            <strong>{i + 14}</strong>
                          </div>
                          <div className="pin">
                            {a.port ? <MapPin /> : <Waves />}
                          </div>
                          <div className="info">
                            <strong>
                                {a.title}
                                {i === 0 && <span className="vday">♥ Valentine's Day</span>}
                              </strong>
                            <small>{a.port}</small>
                            <small>{a.time}</small>
                            {i >= 2 && i <= 4 && a.title === days[i][1] && (
                              <button
                                className="shoreLink"
                                onClick={() => {
                                  pickShore(i);
                                  T("Excursions");
                                  document
                                    .querySelector("nav")
                                    ?.scrollIntoView();
                                }}
                              >
                                {i === 4
                                  ? "Maho day plan & excursions ↗"
                                  : "Explore excursions ↗"}
                              </button>
                            )}
                            {safe(a.link) && <a href={a.link}>Port info</a>}
                          </div>
                          {admin && (
                            <button
                              aria-label={"Edit February " + (14 + i)}
                              disabled={locked}
                              onClick={() =>
                                edit("day", {
                                  kind: "day",
                                  id: "day:" + i,
                                  data: a,
                                })
                              }
                            >
                              <Pencil />
                            </button>
                          )}
                          <button
                            className="add"
                            aria-label={"Add plan for February " + (14 + i)}
                            disabled={locked}
                            onClick={() => edit("event", null, { day: i })}
                          >
                            <Plus />
                            <span>Add plan</span>
                          </button>
                        </div>
                        {events(i).map(item)}
                      </section>
                    ))}
                  </article>
                  <p>
                    Confirm times with the ship.{" "}
                    <a href={source}>Official itinerary</a>
                  </p>
                </>
              )}
              {tab === "Crew" && !person && (
                <>
                  <div className="title">
                    <h2>Our crew</h2>
                    <button
                      className="primary"
                      disabled={locked}
                      onClick={() => edit("event", null, { meetup: true, day: Math.min(Math.max(-delta, 0), 7) })}
                    >
                      <Plus />
                      New meetup
                    </button>
                  </div>
                  <article className="pad mebar">
                    <div className="between">
                      <strong>
                        <Navigation /> {latest("status", id)?.data.title ? "You're at: " + latest("status", id).data.title : "Where are you?"}
                      </strong>
                      <div className="tools crewtools">
                        <button
                          className="ghost fit"
                          disabled={locked}
                          onClick={() =>
                            edit("status", latest("status", id) || { kind: "status", id: "status:" + id, data: {} })
                          }
                        >
                          I'm at…
                        </button>
                        {latest("status", id) && (
                          <button
                            className="ghost fit"
                            disabled={locked}
                            onClick={() => save("status", {}, latest("status", id).id, true, true)}
                          >
                            Clear
                          </button>
                        )}
                        <button
                          className="ghost fit"
                          disabled={locked}
                          onClick={() =>
                            edit("profile", latest("profile", id) || { kind: "profile", id: "profile:" + id, data: {} })
                          }
                        >
                          <Camera /> My profile
                        </button>
                        <button className="ghost fit" onClick={() => openPerson(id)}>
                          My week
                        </button>
                      </div>
                    </div>
                    <small>Phones barely work at sea. Share where to find you, like "Sunset Bar till 7".</small>
                  </article>
                  <div className="crewgrid">
                    {crewList.map((m) => {
                      const prof = latest("profile", m.id)?.data || {};
                      const st = latest("status", m.id);
                      const mine = list("event").filter((e) => goingTo(m.id, e));
                      const mates = crewList.filter((x) => x.cabin && x.cabin === m.cabin && x.id !== m.id);
                      return (
                        <button key={m.id} className="crewcard" onClick={() => openPerson(m.id)}>
                          <span className="avatar">
                            {faceOf(m)}
                          </span>
                          <span className="who">
                            <strong>
                              {m.name}
                              {m.admin ? " ⚓" : ""}
                            </strong>
                            <small>
                              {m.cabin ? "Cabin " + m.cabin : "Cabin TBA"}
                              {mates.length ? " with " + joinNames(mates.map((x) => x.name)) : ""}
                            </small>
                            {prof.bio && <em>{prof.bio}</em>}
                            {st?.data.title && (
                              <small className="at">
                                📍 {st.data.title} · {stamp(st.changed)}
                              </small>
                            )}
                            <small>
                              {mine.length} plan{mine.length === 1 ? "" : "s"} this week
                            </small>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
              {tab === "Crew" && person &&
                (() => {
                  const m = members.find((x) => x.id === person);
                  if (!m) return <p>Crew member not found.</p>;
                  const prof = latest("profile", m.id)?.data || {};
                  const st = latest("status", m.id);
                  const isMe = m.id === id;
                  return (
                    <>
                      <button className="ghost fit back" onClick={() => P("")}>
                        <ArrowLeft /> All crew
                      </button>
                      <article className="pad profile">
                        <span className="avatar big">
                          {faceOf(m)}
                        </span>
                        <div>
                          <h2>{isMe ? "My week" : m.name + "'s week"}</h2>
                          {isMe && <small className="hint">Tap ✏️ to change a plan, 🗑 or Leave to drop it, or + Add plan on any day.</small>}
                          <small>{m.cabin ? "Cabin " + m.cabin : "Cabin TBA"}</small>
                          {prof.bio && <p>{prof.bio}</p>}
                          {st?.data.title && (
                            <p className="at">
                              📍 {st.data.title} · {stamp(st.changed)}
                            </p>
                          )}
                        </div>
                      </article>
                      <article>
                        {schedule.map((a, i) => {
                          const plans = events(i).filter((e) => goingTo(m.id, e));
                          return (
                            <section key={i} className="day">
                              <div className="row">
                                <div className="date">
                                  {a.w}
                                  <strong>{i + 14}</strong>
                                </div>
                                <div className="pin">{a.port ? <MapPin /> : <Waves />}</div>
                                <div className="info">
                                  <strong>
                                {a.title}
                                {i === 0 && <span className="vday">♥ Valentine's Day</span>}
                              </strong>
                                  <small>{a.time}</small>
                                </div>
                              </div>
                              {plans.length ? (
                                plans.map((e) => {
                                  const going = crewList
                                    .filter((x) => goingTo(x.id, e))
                                    .map((x) => x.name + (answerOf(x.id, e) === "Maybe" ? " (maybe)" : ""));
                                  const imIn = goingTo(id, e) && answerOf(id, e) !== "Maybe";
                                  return (
                                    <div className="entry" key={e.id}>
                                      <div className="between">
                                        <strong>
                                          {headline(e.data)}
                                          {answerOf(m.id, e) === "Maybe" ? " · Maybe" : ""}
                                        </strong>
                                        {isMe ? (
                                          <div className="tools">
                                            {mine(e) && (
                                              <button aria-label="Edit plan" disabled={locked} onClick={() => edit("event", e)}>
                                                <Pencil />
                                              </button>
                                            )}
                                            {e.owner === id ? (
                                              <button aria-label="Delete plan" disabled={locked} onClick={() => removeRow(e)}>
                                                <Trash2 />
                                              </button>
                                            ) : (
                                              <button
                                                className="ghost fit"
                                                disabled={locked}
                                                onClick={() =>
                                                  save("reply", { answer: "Pass", title: e.data.title }, "reply:" + id + ":" + e.id)
                                                }
                                              >
                                                Leave
                                              </button>
                                            )}
                                          </div>
                                        ) : (
                                          !imIn && (
                                            <button
                                              className="ghost fit"
                                              disabled={locked}
                                              onClick={() =>
                                                save(
                                                  "reply",
                                                  { answer: "In", title: e.data.title },
                                                  "reply:" + id + ":" + e.id,
                                                )
                                              }
                                            >
                                              <Plus /> Join
                                            </button>
                                          )
                                        )}
                                      </div>
                                      {e.data.notes && <p>{e.data.notes}</p>}
                                      <small>Going: {joinNames(going)}</small>
                                    </div>
                                  );
                                })
                              ) : (
                                <p className="quiet">Nothing planned{isMe ? " yet" : ""}.</p>
                              )}
                              {isMe && (
                                <button
                                  className="ghost fit addplan"
                                  disabled={locked}
                                  onClick={() => edit("event", null, { day: i })}
                                >
                                  <Plus /> Add plan
                                </button>
                              )}
                            </section>
                          );
                        })}
                      </article>
                    </>
                  );
                })()}
              {tab === "Excursions" && (
                <Excursions
                  day={shoreDay}
                  pick={pickShore}
                  schedule={schedule}
                  locked={locked}
                  planned={(title) =>
                    events(shoreDay).some((r) => r.data.title === title)
                  }
                  add={(data) => edit("event", null, data)}
                />
              )}
              {tab === "On the Ship" && (
                <Fun
                  values={Object.fromEntries(
                    list("event").map((r) => [
                      "plan" + r.data.day + "-" + r.id,
                      r.data.title,
                    ]),
                  )}
                  add={(day, title) => edit("event", null, { day, title })}
                />
              )}
              {tab === "Checklist" && (
                <>
                  <h2>Before we sail</h2>
                  <div className="rsvp">
                    {["task", "mine"].map((s, i) => (
                      <button
                        key={s}
                        aria-pressed={scope === s}
                        onClick={() => F(s)}
                      >
                        {i ? "My list" : "Group list"}
                      </button>
                    ))}
                  </div>
                  <article>
                    {(scope === "task"
                      ? tasks
                      : [
                          "Check passport",
                          "Finish check-in",
                          "Save boarding pass",
                          "Pack party outfits",
                          "Pack chargers",
                          "Download offline plans",
                        ]
                    ).map((t, i) => {
                      const k =
                        scope === "task" ? "task:" + i : "mine:" + id + ":" + i;
                      return (
                        <label key={k}>
                          <input
                            type="checkbox"
                            disabled={locked}
                            checked={!!get(k)?.data.done}
                            onChange={(e) =>
                              save(
                                scope,
                                { done: e.target.checked, title: t },
                                k,
                              )
                            }
                          />
                          {t}
                        </label>
                      );
                    })}
                  </article>
                </>
              )}
              {tab === "Trip Info" && (
                <>
                  <h2>Trip info</h2>
                  <p>Booking, check-in, packages and the VACAYA guide, all in one place.</p>
                  <TripPrep />
                </>
              )}
              {tab === "Board" && (
                <div className="filters boardtabs">
                  {["Posts", "Polls", "Party looks"].map((n, i) => (
                    <button key={n} aria-pressed={board === i} onClick={() => BV(i)}>
                      {n}
                    </button>
                  ))}
                </div>
              )}
              {tab === "Board" && board === 1 && (
                <>
                  <div className="title">
                    <h2>Polls</h2>
                    <button className="primary" disabled={locked} onClick={() => edit("poll")}>
                      <Plus />
                      Poll
                    </button>
                  </div>
                  <article>
                    {list("poll").length ? (
                      list("poll").map(item)
                    ) : (
                      <p className="pad">Settle it with a vote: which specialty dinner, which night, which look.</p>
                    )}
                  </article>
                </>
              )}
              {tab === "Board" && board === 2 && (
                <>
                  <div className="title">
                    <h2>Party looks</h2>
                    <button className="primary" disabled={locked} onClick={() => edit("outfit")}>
                      <Plus />
                      Look
                    </button>
                  </div>
                  <p>Post outfit ideas for each theme night and coordinate group looks.</p>
                  {partyThemes
                    .filter((t) => list("outfit").some((o) => o.data.theme === t))
                    .map((t) => (
                      <article key={t}>
                        <h3 className="pad">{t}</h3>
                        {list("outfit")
                          .filter((o) => o.data.theme === t)
                          .map(item)}
                      </article>
                    ))}
                  {!list("outfit").length && <article className="pad">No looks yet. Be the first!</article>}
                </>
              )}
              {["Board", "Photos", "Expenses"].includes(tab) &&
                !(tab === "Board" && board > 0) &&
                (() => {
                  const k =
                    tab === "Board"
                      ? "post"
                      : tab === "Photos"
                        ? "photo"
                        : "cost";
                  return (
                    <>
                      <div className="title">
                        <h2>{tab}</h2>
                        <button
                          className="primary"
                          disabled={locked}
                          onClick={() => edit(k)}
                        >
                          <Plus />
                          {k === "post"
                            ? "Post"
                            : k === "photo"
                              ? "Photo"
                              : "Expense"}
                        </button>
                      </div>
                      {tab === "Expenses" && (
                        <article className="pad">
                          {members.map((m) => (
                            <div className="between" key={m.id}>
                              <strong>{m.name}</strong>
                              {paid[m.id] > 0
                                ? "Gets back " + money(paid[m.id])
                                : paid[m.id] < 0
                                  ? "Owes " + money(-paid[m.id])
                                  : "Even"}
                            </div>
                          ))}
                          <p>
                            USD · Each expense is split equally among the people
                            selected. Any spare cents go to the first names
                            selected in list order.
                          </p>
                        </article>
                      )}
                      <article>
                        {list(k).length ? (
                          list(k).map(item)
                        ) : (
                          <p className="pad">
                            {k === "post"
                              ? "Suggest a meeting spot, share a link or coordinate outfits."
                              : k === "photo"
                                ? "Add a photo for the crew."
                                : "Add a shared cost you paid for."}
                          </p>
                        )}
                      </article>
                    </>
                  );
                })()}
              {tab === "Feedback" && (
                <>
                  <div className="title">
                    <h2>Feedback</h2>
                    <button
                      className="primary"
                      disabled={locked}
                      onClick={() => edit("feedback")}
                    >
                      <Plus />
                      Feedback
                    </button>
                  </div>
                  <article className="pad">
                    <p>
                      What's working, what's confusing, what's missing? Tap the
                      thumbs-up on ideas you want next. Most votes rise to the top.
                    </p>
                    <small>
                      {list("feedback").filter((r) => r.data.status !== "Done")
                        .length}{" "}
                      open · {list("feedback").length} total
                    </small>
                  </article>
                  <article>
                    {list("feedback").length ? (
                      list("feedback")
                        .map((r) => ({
                          r,
                          n: new Set(
                            rows.filter((x) => x.kind === "upvote" && x.data.feedback === r.id).map((x) => x.owner),
                          ).size,
                        }))
                        .sort((a, b) => b.n - a.n)
                        .map((x) => item(x.r))
                    ) : (
                      <p className="pad">No feedback yet.</p>
                    )}
                  </article>
                </>
              )}
              {tab === "Updates" && (
                <>
                  <div className="title">
                    <h2>What’s new</h2>
                    <button
                      className="ghost fit"
                      onClick={() => {
                        const t = new Date().toISOString();
                        L(t);
                        local.setItem(lastKey, t);
                      }}
                    >
                      Mark read
                    </button>
                  </div>
                  <article>
                    {changes.length ? (
                      changes.map((r) => (
                        <div className="entry" key={r.id}>
                          <strong>{r.data.title || "Crew photo"}</strong>
                          <p>
                            {name(r.owner)} ·{" "}
                            {r.data.answer ||
                              {
                                day: "Schedule",
                                task: r.data.done ? "Completed" : "Reopened",
                                post: "Board",
                                notice: "Announcement",
                                cost: "Expense",
                                event: "Plan",
                                photo: "Photo",
                                feedback: "Feedback",
                                poll: "Poll",
                                outfit: "Party look",
                              }[r.kind as "day"] ||
                              "Update"}{" "}
                            · {stamp(r.changed)}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="pad">You’re caught up.</p>
                    )}
                  </article>
                </>
              )}
              {tab === "Admin" && admin && (
                <>
                  <h2>Captain’s desk</h2>
                  <SourceCheck onReload={() => refresh.current()} />
                  <div className="dash">
                    {[
                      ["Crew itineraries", crewList.length + " crew", () => { T("Crew"); P(""); }],
                      ["Updates", changes.length + " new", () => T("Updates")],
                      ["Crew plans", list("event").length + " plans", () => T("Itinerary")],
                      ["Excursions", "Port days", () => T("Excursions")],
                      ["On the Ship", "Parties & shows", () => T("On the Ship")],
                      [
                        "Feedback",
                        list("feedback").filter((r) => !["Done", "Won't do"].includes(r.data.status)).length + " open",
                        () => T("Feedback"),
                      ],
                    ].map(([t, n, go]: any) => (
                      <button key={t} className="tile" onClick={go}>
                        <small>{t}</small>
                        <strong>{n}</strong>
                      </button>
                    ))}
                  </div>
                  <article className="pad">
                    <h3>Manage the trip</h3>
                    <p>
                      Use the pencil on any itinerary day to update the port and
                      times. Edit plans to change venues or booking links.
                    </p>
                    <button
                      className="primary"
                      disabled={locked}
                      onClick={() => edit("notice")}
                    >
                      Post announcement
                    </button>
                    {list("notice").slice(1).map(item)}
                  </article>
                  <article className="pad">
                    <h3>Private cabin & payments</h3>
                    {get("cabin:1") && (
                      <>
                        <strong>Cabin {get("cabin:1").data.number}</strong>
                        <p>{get("cabin:1").data.details}</p>
                        <p>
                          Total {money(get("cabin:1").data.fare * 100)} ·{" "}
                          {get("cabin:1").data.paid === ""
                            ? "Deposit amount unknown"
                            : money(
                                (get("cabin:1").data.fare -
                                  get("cabin:1").data.paid) *
                                  100,
                              ) + " remaining"}
                        </p>
                      </>
                    )}
                    <button
                      className="ghost"
                      disabled={locked}
                      onClick={() =>
                        edit(
                          "cabin",
                          get("cabin:1") || {
                            kind: "cabin",
                            id: "cabin:1",
                            data: {},
                          },
                        )
                      }
                    >
                      Update cabin
                    </button>
                  </article>
                  <CrewDesk onChange={() => refresh.current()} />
                </>
              )}
            </div>
            <aside>
              <article className="pad">
                <h3>Our crew</h3>
                {cover && (
                  <figure className="crewphoto">
                    <Photo path={cover} alt="Crew photo" />
                  </figure>
                )}
                <div className="people">
                  {crewList.map((m) => (
                    <button key={m.id} onClick={() => openPerson(m.id)} title={"See " + m.name + "'s week"}>
                      <span className="face">{faceOf(m)}</span>
                      {m.name}
                    </button>
                  ))}
                </div>
              </article>
              <article className="pad">
                <h3>Before we sail</h3>
                <progress
                  max={tasks.length}
                  value={
                    tasks.filter((_, i) => get("task:" + i)?.data.done).length
                  }
                />
                <p>
                  {tasks.filter((_, i) => get("task:" + i)?.data.done).length}{" "}
                  of {tasks.length} crew tasks complete
                </p>
                <a href={guide}>VACAYA Get Ready guide</a>
              </article>
            </aside>
          </div>
          <dialog ref={dialog} onCancel={() => M(null)}>
            <button
              className="close"
              onClick={() => M(null)}
              aria-label="Close"
            >
              <X />
            </button>
            {kind === "share" ? (
              <>
                <h2>Share trip</h2>
                {!demo && (
                  <>
                    <p>
                      Send this link to invited crew. Each person signs in with
                      their own email.
                    </p>
                    <input
                      aria-label="Crew website address"
                      readOnly
                      value={siteLink}
                      onFocus={(e) => e.target.select()}
                    />
                    <button
                      className="primary"
                      onClick={async () => {
                        try {
                          if (navigator.share)
                            await navigator.share({
                              title: "Beyond Crew",
                              url: siteLink,
                            });
                          else {
                            await navigator.clipboard.writeText(siteLink);
                            S("Website link copied.");
                          }
                        } catch {
                          S("Select the website address to copy it.");
                        }
                      }}
                    >
                      Share website link
                    </button>
                  </>
                )}
                <details open={demo}>
                  <summary>Send a copy of the itinerary</summary>
                  <p>
                    Anyone who receives this text can read the itinerary and
                    group checklist. Review it before sharing.
                  </p>
                  <textarea
                    readOnly
                    rows={10}
                    value={summary}
                    onFocus={(e) => e.target.select()}
                  />
                  <button
                    className="primary"
                    onClick={async () => {
                      try {
                        if (navigator.share)
                          await navigator.share({ text: summary });
                        else {
                          await navigator.clipboard.writeText(summary);
                          S("Copied.");
                        }
                      } catch {
                        S("Select the text to copy.");
                      }
                    }}
                  >
                    Share or copy itinerary
                  </button>
                </details>
              </>
            ) : (
              modal && (
                <form key={kind + (modal.id || "")} onSubmit={submit}>
                  <h2>
                    {kind === "event" && d.meetup ? (modal.id ? "Edit meetup" : "New meetup") : 
                      {
                        event: "Crew plan",
                        day: "Edit day",
                        notice: "Announcement",
                        post: "Crew board",
                        photo: "Add photo",
                        cost: "Expense I paid",
                        cabin: "My cabin",
                        feedback: "Share feedback",
                        poll: "New poll",
                        outfit: "Party look",
                        profile: "My profile",
                        status: "Where I'm at",
                      }[kind as "event"]
                    }
                  </h2>
                  {kind === "event" && (
                    <>
                      Day
                      <select name="day" defaultValue={d.day}>
                        {schedule.map((a, i) => (
                          <option key={i} value={i}>
                            Feb {14 + i} · {a.title}
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                  {kind === "profile" && (
                    <>
                      One-line bio
                      <input
                        name="bio"
                        maxLength={90}
                        placeholder="Here for the drag brunch and the White Party"
                        defaultValue={d.bio}
                      />
                      Profile photo {d.path ? "(leave empty to keep current)" : ""}
                      <input type="file" accept="image/png,image/jpeg,image/webp" name="file" />
                    </>
                  )}
                  {!["cabin", "profile"].includes(kind) && (
                    <>
                      {kind === "day"
                        ? "Destination"
                        : kind === "poll"
                          ? "Question"
                          : kind === "status"
                            ? "Where are you?"
                            : "Title"}
                      <input
                        name="title"
                        required
                        maxLength={125}
                        defaultValue={d.title}
                      />
                    </>
                  )}
                  {kind === "poll" && (
                    <>
                      Options (one per line)
                      <textarea
                        name="options"
                        required
                        defaultValue={(d.options || []).join("\n")}
                        placeholder={"Tuscan Grille\nLe Voyage\nEden"}
                      />
                    </>
                  )}
                  {kind === "outfit" && (
                    <>
                      Theme night
                      <select name="theme" defaultValue={d.theme || partyThemes[0]}>
                        {partyThemes.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                      Photo (optional{d.path ? ", leave empty to keep current" : ""})
                      <input type="file" accept="image/png,image/jpeg,image/webp" name="file" />
                    </>
                  )}
                  {kind === "day" && (
                    <>
                      Region
                      <input name="port" defaultValue={d.port} />
                      Arrival and departure
                      <input name="time" defaultValue={d.time} />
                    </>
                  )}
                  {kind === "event" && (
                    <>
                      Meeting time
                      <input type="time" name="time" defaultValue={d.time} />
                      Location
                      <input name="place" defaultValue={d.place} />
                    </>
                  )}
                  {kind === "feedback" && (
                    <>
                      Type
                      <select name="type" defaultValue={d.type || "Idea"}>
                        {["Idea", "Bug", "Question", "Other"].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                      {admin ? (
                        <>
                          Status
                          <select
                            name="status"
                            defaultValue={d.status || "Open"}
                          >
                            {["Open", "Planned", "Done", "Won't do"].map(
                              (x) => (
                                <option key={x}>{x}</option>
                              ),
                            )}
                          </select>
                        </>
                      ) : (
                        <input
                          type="hidden"
                          name="status"
                          value={d.status || "Open"}
                        />
                      )}
                    </>
                  )}
                  {["event", "post", "notice", "feedback", "outfit"].includes(kind) && (
                    <>
                      Notes
                      <textarea
                        name="notes"
                        maxLength={900}
                        defaultValue={d.notes}
                      />
                    </>
                  )}
                  {["event", "post", "notice", "day", "outfit"].includes(kind) && (
                    <>
                      Link
                      <input
                        type="url"
                        name="link"
                        placeholder="https://"
                        defaultValue={d.link}
                      />
                      Link name (optional)
                      <input
                        name="linkLabel"
                        maxLength={40}
                        placeholder="e.g. VACAYA party schedule"
                        defaultValue={d.linkLabel}
                      />
                    </>
                  )}
                  {kind === "event" && d.meetup && (
                    <>
                      <input type="hidden" name="meetup" value="1" />
                      {!modal.id ? (
                        <fieldset className="notify">
                          <legend>
                            <Mail /> Email the crew
                          </legend>
                          <label>
                            <input type="radio" name="notifyMode" value="all" defaultChecked /> Everyone
                          </label>
                          <label>
                            <input type="radio" name="notifyMode" value="some" /> Just these people:
                          </label>
                          <div className="picks">
                            {crewList
                              .filter((m) => m.id !== id)
                              .map((m) => (
                                <label key={m.id}>
                                  <input type="checkbox" name="notify" value={m.id} /> {m.name}
                                </label>
                              ))}
                          </div>
                        </fieldset>
                      ) : (
                        <label>
                          <input type="checkbox" name="renotify" /> Email the same people about this change
                        </label>
                      )}
                    </>
                  )}
                  {kind === "cost" && (
                    <>
                      Amount ($)
                      <input
                        type="number"
                        required
                        min=".01"
                        max="999999"
                        step=".01"
                        name="amount"
                        defaultValue={d.amount}
                      />
                      Split among
                      {members.map((m) => (
                        <label key={m.id}>
                          <input
                            type="checkbox"
                            name="split"
                            value={m.id}
                            defaultChecked={!d.split || d.split.includes(m.id)}
                          />
                          {m.name}
                        </label>
                      ))}
                    </>
                  )}
                  {kind === "photo" && (
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      name="file"
                      required
                    />
                  )}
                  {kind === "cabin" && (
                    <>
                      Cabin number
                      <input name="number" required defaultValue={d.number} />
                      Details
                      <textarea name="details" defaultValue={d.details} />
                      Total fare ($)
                      <input
                        type="number"
                        name="fare"
                        required
                        min="0"
                        step=".01"
                        defaultValue={d.fare}
                      />
                      Total paid ($)
                      <input
                        type="number"
                        name="paid"
                        min="0"
                        step=".01"
                        defaultValue={d.paid}
                      />
                    </>
                  )}
                  <button className="primary" disabled={locked}>
                    <Check />
                    Save
                  </button>
                </form>
              )
            )}
            {msg && <p role="status">{msg}</p>}
          </dialog>
        </>
      )}
      <footer className="credits">
        <span>Daddies Ahoy! · v{VERSION}</span>
        <span>Created by BeachBear 🐻 · © 2027 All rights reserved</span>
      </footer>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (!demo && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
