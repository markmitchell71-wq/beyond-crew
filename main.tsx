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
} from "lucide-react";
import { days, tasks, source } from "./data";
import { Fun, guide } from "./fun";
import { balances } from "./money.mjs";
import "./style.css";
const demo = import.meta.env.MODE === "demo";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const db = !demo && url && key ? createClient(url, key) : null;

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
                {!m.joined && (
                  <button
                    className="ghost fit"
                    disabled={busy}
                    onClick={() => {
                      if (confirm("Remove " + m.name + " from the crew?")) act({ action: "remove", id: m.id });
                    }}
                  >
                    Remove
                  </button>
                )}
              </>
            )}
            </div>
          </div>
        ))
      )}
      <p>
        Paused crew keep their history but can't see the trip. Upload a photo under Photos to set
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
  const [id, I] = useState(demo ? "0" : ""),
    [members, A] = useState<any[]>(demoCrew),
    [rows, R] = useState<any[]>(demo ? read("preview2") || example : []),
    [shoreDay, pickShore] = useState(demo ? 4 : 2),
    [tab, T] = useState(demo ? "Excursions" : "Itinerary"),
    [modal, M] = useState<any>(null),
    [msg, S] = useState(""),
    [online, O] = useState(navigator.onLine),
    [synced, Y] = useState(demo),
    [busy, B] = useState(false),
    [seen, L] = useState(""),
    [scope, F] = useState("task"),
    [now, N] = useState(Date.now());
  const dialog = useRef<HTMLDialogElement>(null);
  const me = members.find((x) => x.id === id),
    admin = me?.admin;
  const cabins = Object.entries(
    members
      .filter((m) => m.active !== false && m.cabin)
      .reduce((a: Record<string, string[]>, m) => {
        (a[m.cabin] = a[m.cabin] || []).push(m.name);
        return a;
      }, {}),
  ).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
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
        T("Itinerary");
        Y(false);
      } else if (s?.user) {
        S("");
        I(s.user.id);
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
        T("Itinerary");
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
  ) {
    if (locked) return;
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
        if (remove && kind === "photo")
          await db!.storage.from("crew").remove([old.data.path]);
        await refresh.current();
      }
      M(null);
      S(remove ? "Removed." : "Saved.");
    } catch (e) {
      S(e instanceof Error ? e.message : "Could not save.");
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
    if (kind === "photo") {
      const file = f.get("file") as File;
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
    await save(kind, d, k);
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
    .filter((r) => r.changed > seen && !["cabin", "mine"].includes(r.kind))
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
              onClick={() => {
                if (confirm("Remove this item?")) save(r.kind, {}, r.id, true);
              }}
            >
              <Trash2 />
            </button>
          </div>
        )}
      </div>
      {r.data.notes && <p>{r.data.notes}</p>}
      {safe(r.data.link) && (
        <a href={r.data.link} target="_blank" rel="noreferrer">
          Details & booking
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
        <small>
          {r.data.type || "Idea"} · {r.data.status || "Open"}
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
    "Itinerary",
    "Excursions",
    "Things to do",
    "Checklist",
    "Board",
    "Photos",
    "Expenses",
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
        {me && (
          <button className="primary" onClick={() => edit("share")}>
            <Share2 />
            Share trip
          </button>
        )}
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
        <div className="line">
          <Ship /> Celebrity Beyond · Caribbean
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
        {me && cabins.length > 0 && (
          <div className="manifest">
            {cabins.map(([c, names]) => (
              <span key={c}>
                <BedDouble />
                <b>{c}</b>
                {names.length > 1
                  ? names.slice(0, -1).join(", ") + " & " + names.at(-1)
                  : names[0]}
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
              {names.length > 1
                ? names.slice(0, -1).join(", ") + " & " + names.at(-1)
                : names[0]}
            </span>
          ))}
        </div>
      )}
      {!me ? (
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
                const email = String(
                  new FormData(e.currentTarget).get("email"),
                );
                if (sending) return;
                setSending(true);
                S("");
                try {
                  const r = await db!.auth.signInWithOtp({
                    email,
                    options: {
                      shouldCreateUser: false,
                      emailRedirectTo: siteLink,
                    },
                  });
                  S(
                    r.error
                      ? "Check your invitation and try again."
                      : "Check your email for a sign-in link.",
                  );
                } catch {
                  S(
                    "Could not send the link. Check your connection and try again.",
                  );
                } finally {
                  setSending(false);
                }
              }}
            >
              <p>
                Use the email on your crew invitation. Open the link in your
                inbox to see our plans, RSVP and share photos.
              </p>
              <label htmlFor="crew-email">Email address</label>
              <input
                id="crew-email"
                autoComplete="email"
                type="email"
                name="email"
                required
                placeholder="Invited email address"
              />
              <button disabled={sending} className="primary">
                {sending ? "Sending…" : "Email me a sign-in link"}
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
                    T("Itinerary");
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
              <>
                <span>
                  {me.name} ·{" "}
                  {online && synced
                    ? "Connected"
                    : "Saved itinerary only · read only"}
                </span>
                <button onClick={() => db!.auth.signOut({ scope: "local" })}>
                  Sign out
                </button>
              </>
            )}
          </div>
          <nav>
            {tabs.map((t) => (
              <button
                key={t}
                className={tab === t ? "selected" : ""}
                onClick={() => {
                  T(t);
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
                            <strong>{a.title}</strong>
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
              {tab === "Things to do" && (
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
              {["Board", "Photos", "Expenses"].includes(tab) &&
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
                      What's working, what's confusing, what's missing? Every
                      idea helps.
                    </p>
                    <small>
                      {list("feedback").filter((r) => r.data.status !== "Done")
                        .length}{" "}
                      open · {list("feedback").length} total
                    </small>
                  </article>
                  <article>
                    {list("feedback").length ? (
                      list("feedback").map(item)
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
                  {members.map((m) => (
                    <div key={m.id}>
                      <b>{m.name[0]}</b>
                      {m.name}
                    </div>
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
                    {
                      {
                        event: "Crew plan",
                        day: "Edit day",
                        notice: "Announcement",
                        post: "Crew board",
                        photo: "Add photo",
                        cost: "Expense I paid",
                        cabin: "My cabin",
                        feedback: "Share feedback",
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
                  {kind !== "cabin" && (
                    <>
                      {kind === "day" ? "Destination" : "Title"}
                      <input
                        name="title"
                        required
                        maxLength={125}
                        defaultValue={d.title}
                      />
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
                  {["event", "post", "notice", "feedback"].includes(kind) && (
                    <>
                      Notes
                      <textarea
                        name="notes"
                        maxLength={900}
                        defaultValue={d.notes}
                      />
                    </>
                  )}
                  {["event", "post", "notice", "day"].includes(kind) && (
                    <>
                      Link
                      <input
                        type="url"
                        name="link"
                        placeholder="https://"
                        defaultValue={d.link}
                      />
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
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (!demo && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
