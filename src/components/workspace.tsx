"use client";
import { useState, useEffect, useRef, type FormEvent } from "react";
import {
  Activity,
  LayoutDashboard,
  Pill,
  ChartNoAxesCombined,
  History,
  Bell,
  ChevronDown,
  CalendarDays,
  Plus,
  HeartPulse,
  Weight,
  Check,
  ArrowRight,
  Clock3,
  Ellipsis,
  X,
  ChevronRight,
  ChartColumn,
  BellOff,
  Undo2,
  ClipboardPlus,
} from "lucide-react";
import {
  type Journal,
  type Medication,
  shift,
  dateKey,
  pretty,
  clock,
  schedule,
  labels,
  units,
} from "@/lib/journal";
import { sample } from "@/lib/sample";
import { createClient } from "@/lib/supabase/client";
import {
  loadAccount,
  recordDose,
  recordReading,
  names,
  measures,
} from "@/lib/account-journal";
import "./workspace.css";

const tabs = ["Overview", "Medications", "Health stats", "History"];
const tabIcons = [LayoutDashboard, Pill, ChartNoAxesCombined, History];
const metrics = [HeartPulse, Activity, Weight];

function Spark({ values, kind }: { values: number[]; kind: number }) {
  const min = Math.min(...values),
    range = Math.max(1, Math.max(...values) - min);
  const height = (v: number) => 48 - ((v - min) * 39) / range;
  const step = 148 / Math.max(1, values.length - 1);
  const path = values
    .map((v, i) => {
      const x = 4 + i * step,
        y = 48 - ((v - min) * 39) / range;
      const part = i
        ? " C" +
          (x - step * 0.5) +
          " " +
          height(values[i - 1]) +
          " " +
          (x - step * 0.5) +
          " " +
          y +
          " " +
          x +
          " " +
          y
        : "M4 " + y;

      return part;
    })
    .join("");
  return (
    <svg className="spark" aria-hidden viewBox="0 0 160 65">
      <defs>
        <linearGradient id={"shade" + kind} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".24" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path + " V65H4Z"} fill={"url(#shade" + kind + ")"} />
      <path
        d={path}
        stroke="currentColor"
        fill="none"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle
        cx="152"
        cy={height(values.at(-1)!)}
        r="4.4"
        fill="currentColor"
        stroke="white"
        strokeWidth="1.6"
      />
    </svg>
  );
}
export default function Workspace({
  initialDay,
  account,
}: {
  initialDay: string;
  account: { id: string; name: string } | null;
}) {
  const [day, setDay] = useState(initialDay);
  const [data, setData] = useState<Journal>(() =>
    account
      ? { meds: [], logs: {}, readings: [], ids: {} }
      : sample(initialDay),
  );
  const [tab, setTab] = useState(0);
  const [modal, open] = useState("");
  const [id, select] = useState("");
  const [kind, metric] = useState(0);
  const [span, period] = useState(7);
  const [filter, choose] = useState("All");
  const [notice, notify] = useState("");
  const [error, warn] = useState("");
  const [busy, setBusy] = useState(false);
  const name = account?.name || "Alex Morgan";
  const uid = account?.id;
  const locked = useRef(false);
  async function commit(task: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    warn("");
    try {
      await task();
      open("");
    } catch {
      warn("Unable to save. Check your connection and try again.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  const [ready, init] = useState(!account);
  const dialog = useRef<HTMLDialogElement>(null);
  const fired = useRef(new Set<string>());
  useEffect(() => {
    let cancelled = false;
    const subscription = uid
      ? createClient().auth.onAuthStateChange((_, session) => {
          if (session?.user.id !== uid) window.location.replace("/login");
        }).data.subscription
      : null;
    const today = dateKey(new Date());
    async function load() {
      try {
        const journal = uid
          ? await loadAccount(uid)
          : await Promise.resolve(sample(today));
        if (!cancelled) {
          setDay(today);
          setData(journal);
          init(true);
        }
      } catch {
        if (!cancelled)
          warn("Could not load your account. Please refresh to retry.");
      }
    }
    load();
    return () => {
      cancelled = true;
      subscription?.unsubscribe();
    };
  }, [uid]);
  useEffect(() => {
    if (!ready) return;
    function tick() {
      const now = new Date(),
        today = dateKey(now);
      setDay(today);
      const due = schedule(data, today).filter(
        (m) =>
          m.alert &&
          m.time === now.toTimeString().slice(0, 5) &&
          !data.logs[today + ":" + m.id] &&
          !fired.current.has(today + m.id + m.time),
      );
      if (due.length) {
        notify("Reminder · " + due.map((m) => m.name).join(", "));
        due.forEach((m) => fired.current.add(today + m.id + m.time));
      }
    }
    queueMicrotask(tick);
    const timer = setInterval(tick, 15000);
    return () => clearInterval(timer);
  }, [ready, data]);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  const meds = schedule(data, day),
    current = meds.find((m) => m.id === id);
  const status = (m: Medication) => data.logs[day + ":" + m.id];
  const done = meds.filter((m) => status(m) === "Taken").length;
  const pending = meds.filter((m) => !status(m) && m.alert);
  const days = Array.from({ length: span }, (_, i) => shift(day, i - span + 1));
  const week = days.map((d) => {
    const active = schedule(data, d);
    return {
      d,
      total: active.length,
      count: active.filter((m) => data.logs[d + ":" + m.id] === "Taken").length,
    };
  });
  const total = week.reduce((n, w) => n + w.total, 0),
    taken = week.reduce((n, w) => n + w.count, 0);
  function go(i: number) {
    setTab(i);
    choose("All");
    open("");
    window.scrollTo(0, 0);
  }
  function mark(m: Medication, state?: "Taken" | "Skipped") {
    commit(async () => {
      const logs = { ...data.logs },
        k = day + ":" + m.id;
      if (state) logs[k] = state;
      else delete logs[k];
      const ids = { ...data.ids };
      if (uid) ids[k] = await recordDose(uid, m, day, ids[k], state);
      setData({ ...data, logs, ids });
    });
  }
  function change(m: Medication) {
    setData({
      ...data,
      meds: data.meds.map((old) => (old.id === m.id ? m : old)),
    });
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const field = (k: string) => String(form.get(k) || "").trim();
    commit(async () => {
      if (modal === "Log reading") {
        const value = field("value") + (kind === 1 ? "/" + field("lower") : "");
        if (uid) await recordReading(uid, kind, value);
        setData({
          ...data,
          readings: [
            ...data.readings,
            { kind, value, time: new Date().toTimeString().slice(0, 5), day },
          ],
        });
      } else {
        const m = {
          name: field("name"),
          time: field("time"),
          dose: field("dose"),
          alert: form.has("alert"),
        };
        if (uid) {
          const { data: inserted, error } = await createClient()
            .from("medications")
            .insert({
              user_id: uid,
              name: m.name,
              dosage: m.dose,
              timings: [m.time],
              form: "other",
              frequency: "Once daily",
              start_date: day,
              is_active: true,
            })
            .select("id")
            .single();
          if (error) throw error;
          setData({
            ...data,
            meds: [
              ...data.meds,
              {
                ...m,
                id: inserted.id + "@" + m.time,
                medicationId: inserted.id,
                start: day,
                active: true,
                weekly: false,
              },
            ],
          });
        } else if (modal === "Edit medication" && current) {
          // Keep previous doses tied to their original prescription.
          const start = status(current) ? shift(day, 1) : day;
          setData({
            ...data,
            meds: [
              ...data.meds.map((item) =>
                item.id === current.id
                  ? { ...item, end: shift(start, -1) }
                  : item,
              ),
              { ...current, ...m, start, id: crypto.randomUUID() },
            ],
          });
        } else
          setData({
            ...data,
            meds: [
              ...data.meds,
              {
                ...m,
                id: globalThis.crypto.randomUUID(),
                medicationId: "",
                active: true,
                weekly: false,
                start: day,
              },
            ],
          });
      }
    });
  }
  const events = [
    ...data.readings.map((r) => ({
      day: r.day,
      time: r.time,
      title: names[r.kind],
      detail: r.value + " " + measures[r.kind],
      type: "Readings",
    })),
    ...Object.entries(data.logs).map(([k, detail]) => {
      const [d, code] = k.split(":"),
        m = data.meds.find((item) => item.id === code)!;
      return {
        day: d,
        time: m.time,
        title: m.name + " · " + m.dose,
        detail,
        type: "Doses",
      };
    }),
  ]
    .reverse()
    .sort((a, b) => (b.day + b.time).localeCompare(a.day + a.time));
  if (!ready)
    return (
      <main className="m-auto p-8">
        {error || "Loading dashboard…"}
        {error && (
          <button className="block underline" onClick={() => location.reload()}>
            Retry
          </button>
        )}
      </main>
    );
  const editor = modal === "Edit medication" ? current : undefined;
  return (
    <div className="ht" aria-busy={busy}>
      {!account && (
        <div className="demoBar">
          Demo mode · Fictional data
          <button onClick={() => open("Exit demo?")}>Exit demo</button>
        </div>
      )}
      <header>
        <div className="frame top">
          <button className="brand" onClick={() => go(0)}>
            <Activity />
            HealthTrack
          </button>
          <nav>
            {tabs.map((t, i) => {
              const Icon = tabIcons[i];
              return (
                <button
                  key={t}
                  aria-current={tab === i ? "page" : undefined}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {t}
                </button>
              );
            })}
          </nav>
          <div className="tools">
            <button
              className="bell"
              aria-label="Reminders"
              onClick={() => open("Reminders")}
            >
              <Bell />
              {pending.length > 0 && <i />}
            </button>
            <button
              className="account"
              aria-label="Profile"
              onClick={() => open("Profile")}
            >
              <b>
                {name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")
                  .toUpperCase()}
              </b>
              <ChevronDown />
            </button>
          </div>
        </div>
      </header>
      <main className="frame">
        {error && <p role="alert">{error}</p>}
        {notice && (
          <button className="notice" role="status" onClick={() => notify("")}>
            {notice}
            <X />
          </button>
        )}
        {tab === 0 ? (
          <section className="panorama">
            <div className="date">
              <CalendarDays />
              {pretty(day, {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </div>
            <h1>
              Welcome back, <span>{name.split(" ")[0]}!</span>
            </h1>
            <p>
              {meds.length
                ? "You’ve taken " +
                  done +
                  " of " +
                  meds.length +
                  " medications today."
                : "No medications scheduled today."}
            </p>
            <button className="primary" onClick={() => open("Log entry")}>
              <Plus />
              Log entry
            </button>
          </section>
        ) : (
          <div className="heading">
            <h1>{tabs[tab]}</h1>
            <button
              className="primary"
              onClick={() =>
                open(
                  tab === 1
                    ? "Add medication"
                    : tab === 2
                      ? "Log reading"
                      : "Log entry",
                )
              }
            >
              <Plus />
              {tab === 1
                ? "Add medication"
                : tab === 2
                  ? "Log reading"
                  : "Log entry"}
            </button>
          </div>
        )}
        {(tab === 0 || tab === 2) && (
          <div className="stats">
            {labels.map((l, i) => {
              const Icon = metrics[i],
                readings = data.readings.filter((r) => r.kind === i),
                latest = readings.at(-1);
              return (
                <button
                  key={l}
                  className={"panel stat s" + i}
                  onClick={() => {
                    metric(i);
                    open(latest ? l : "Log reading");
                  }}
                >
                  <div className="label">
                    <em>
                      <Icon />
                    </em>
                    {l}
                  </div>
                  <div className="value">
                    {latest?.value ?? "—"} <small>{units[i]}</small>
                  </div>
                  <div className="stamp">
                    {latest
                      ? (latest.day === day ? "Today" : pretty(latest.day)) +
                        ", " +
                        clock(latest.time)
                      : "Log your first reading"}
                  </div>
                  {readings.length > 1 && (
                    <Spark
                      kind={i}
                      values={readings
                        .slice(-14)
                        .map((r) => parseFloat(r.value))}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
        {tab < 2 && (
          <div className="columns">
            <section className="panel block">
              <div className="row">
                <h2>
                  <Pill />
                  Today’s medications
                </h2>
                {tab === 0 ? (
                  <button className="link" onClick={() => go(1)}>
                    View all <ArrowRight />
                  </button>
                ) : (
                  <span>
                    {done} of {meds.length} taken
                  </span>
                )}
              </div>
              {!meds.length && (
                <button
                  className="option"
                  onClick={() => open("Add medication")}
                >
                  Add medication <Plus />
                </button>
              )}
              {meds.map((m, i) => (
                <div className="medicine" key={m.id}>
                  <button
                    className="medtitle"
                    onClick={() => {
                      select(m.id);
                      open("Medication details");
                    }}
                  >
                    <span className={"medicon m" + (i % 4)}>
                      <i />
                    </span>
                    <span>
                      {m.name}
                      <small>{m.dose}</small>
                    </span>
                  </button>
                  <span className="time">
                    <Clock3 />
                    {clock(m.time)}
                  </span>
                  <button
                    className={"state " + (status(m) || "")}
                    onClick={() => (status(m) ? mark(m) : mark(m, "Taken"))}
                  >
                    {status(m) === "Taken" && <Check />}
                    {status(m) || "Mark taken"}
                  </button>
                  <button
                    aria-label={"Options for " + m.name}
                    onClick={() => {
                      select(m.id);
                      open("Medication details");
                    }}
                  >
                    <Ellipsis />
                  </button>
                </div>
              ))}
            </section>
            <section className="panel block adherence">
              <div className="row">
                <h2>
                  <ChartColumn />
                  Adherence
                </h2>
                <select
                  aria-label="Adherence period"
                  value={span}
                  onChange={(e) => period(+e.target.value)}
                >
                  {[7, 14, 30].map((n) => (
                    <option key={n} value={n}>
                      Last {n} days
                    </option>
                  ))}
                </select>
              </div>
              <strong>
                {total ? Math.round((100 * taken) / total) + "%" : "—"}
              </strong>
              <p>
                {taken} of {total} doses taken
              </p>
              <div className="bars">
                {week.map(({ d, total, count }, i) => (
                  <div
                    key={d}
                    title={pretty(d) + " · " + count + "/" + total}
                    className={d === day ? "today" : ""}
                  >
                    <div>
                      <i
                        style={{
                          height: (total ? (count * 100) / total : 0) + "%",
                        }}
                      />
                    </div>
                    <small>
                      {span === 7
                        ? pretty(d, { weekday: "short" })
                        : i % Math.ceil(span / 7) === 0
                          ? Number(d.slice(-2))
                          : ""}
                    </small>
                  </div>
                ))}
              </div>
              <button
                className="link"
                onClick={() => {
                  go(3);
                  choose("Doses");
                }}
              >
                View history <ArrowRight />
              </button>
            </section>
          </div>
        )}
        {tab >= 2 && (
          <section className="panel block">
            <div className="row">
              <h2>Recent entries</h2>
              <select
                aria-label="Filter entries"
                value={filter}
                onChange={(e) => choose(e.target.value)}
              >
                {(tab === 2
                  ? ["All", ...names]
                  : ["All", "Doses", "Readings"]
                ).map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </div>
            {!events.length && <p>No entries yet.</p>}
            {events
              .filter(
                (r) =>
                  (tab === 3 || r.type === "Readings") &&
                  (filter === "All" || filter === r.type || filter === r.title),
              )
              .map((r, i) => (
                <div className="record" key={i}>
                  <span>
                    {r.title}
                    <small>
                      {pretty(r.day)} · {clock(r.time)}
                    </small>
                  </span>
                  {r.detail}
                </div>
              ))}
          </section>
        )}
        <footer>
          {account ? (
            <>
              <a href="/medications">Manage medications</a>
              <a href="/health">Health logs</a>
              <a href="/reports">Reports</a>
              <a href="/settings">Settings</a>
            </>
          ) : (
            <button onClick={() => open("Reset sample data?")}>
              Reset sample data
            </button>
          )}
        </footer>
      </main>
      <dialog ref={dialog} onCancel={() => open("")} aria-label={modal}>
        <div className="row">
          <h2>{modal}</h2>
          <button aria-label="Close" onClick={() => open("")}>
            <X />
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {modal === "Log entry" && (
          <>
            <button className="option" onClick={() => open("Log reading")}>
              <ClipboardPlus />
              Log reading
              <ChevronRight />
            </button>
            <button className="option" onClick={() => open("Add medication")}>
              <Plus />
              Add medication
              <ChevronRight />
            </button>
            <button className="option" onClick={() => go(1)}>
              <Pill />
              Record a dose
              <ChevronRight />
            </button>
          </>
        )}
        {modal === "Profile" && (
          <>
            <p>{name}</p>
            {account ? (
              <>
                <a className="option" href="/profile">
                  Edit profile
                </a>
                <a className="option" href="/settings">
                  Settings
                </a>
                <a className="option" href="/reports">
                  Reports
                </a>
                <button
                  className="option"
                  onClick={() =>
                    commit(async () => {
                      const { error } = await createClient().auth.signOut();
                      if (error) throw error;
                      location.replace("/login");
                    })
                  }
                >
                  Sign out
                </button>
              </>
            ) : (
              <button
                className="option"
                onClick={() => open("Reset sample data?")}
              >
                <Undo2 />
                Reset sample data
              </button>
            )}
          </>
        )}
        {!account && modal === "Exit demo?" && (
          <>
            <p>
              Leaving the demo clears sample changes and may show your personal
              dashboard.
            </p>
            <button
              className="primary"
              onClick={() => window.location.replace("/")}
            >
              Continue to HealthTrack
            </button>
          </>
        )}
        {!account && modal === "Reset sample data?" && (
          <>
            <p>This clears changes made in this demo.</p>
            <button
              className="primary"
              onClick={() => {
                setData(sample(day));
                notify("");
                go(0);
              }}
            >
              Reset sample data
            </button>
          </>
        )}
        {modal === "Reminders" && (
          <>
            <p>
              Reminders apply while this dashboard is open. Times are local.
            </p>
            {meds.map((m) => (
              <button
                key={m.id}
                className="option"
                aria-pressed={m.alert}
                onClick={() => change({ ...m, alert: !m.alert })}
              >
                {m.alert ? <Bell /> : <BellOff />}
                {m.name} · {clock(m.time)}
                <span>{m.alert ? "On" : "Off"}</span>
              </button>
            ))}
            <button className="primary" onClick={() => open("Add medication")}>
              Add medication
            </button>
          </>
        )}
        {modal === "Medication details" && current && (
          <>
            <p>
              {current.name} · {current.dose} · {clock(current.time)}
            </p>
            {status(current) ? (
              <button className="option" onClick={() => mark(current)}>
                Undo {status(current).toLowerCase()}
              </button>
            ) : (
              <>
                <button
                  className="option"
                  onClick={() => mark(current, "Taken")}
                >
                  Mark taken
                </button>
                <button
                  className="option"
                  onClick={() => mark(current, "Skipped")}
                >
                  Skip today
                </button>
              </>
            )}
            {account ? (
              <a
                className="option"
                href={"/medications/" + current.medicationId + "/edit"}
              >
                Edit medication
              </a>
            ) : (
              <button
                className="option"
                onClick={() => open("Edit medication")}
              >
                Edit medication
              </button>
            )}
            <button className="option" onClick={() => open("Stop schedule?")}>
              Stop schedule
            </button>
          </>
        )}
        {modal === "Stop schedule?" && current && (
          <>
            <p>
              Keep previous logs and stop scheduling {current.name} for all
              remaining times?
            </p>
            <button
              className="primary"
              onClick={() => {
                commit(async () => {
                  const end = day;
                  if (uid) {
                    const { error } = await createClient()
                      .from("medications")
                      .update({ is_active: false, end_date: end })
                      .eq("user_id", uid)
                      .eq("id", current.medicationId)
                      .select("id")
                      .single();
                    if (error) throw error;
                  }
                  setData({
                    ...data,
                    meds: data.meds.map((m) =>
                      (
                        uid
                          ? m.medicationId === current.medicationId
                          : m.id === current.id
                      )
                        ? { ...m, end, active: false }
                        : m,
                    ),
                  });
                });
              }}
            >
              Confirm
            </button>
          </>
        )}
        {modal === labels[kind] && (
          <>
            <p>
              Last 14 readings{" "}
              {kind === 1 ? "· Chart shows systolic pressure" : ""}
            </p>
            {data.readings
              .filter((r) => r.kind === kind)
              .slice(-14)
              .reverse()
              .map((r, i) => (
                <div className="record" key={i}>
                  {pretty(r.day)} · {clock(r.time)}
                  <b>
                    {r.value} {units[kind]}
                  </b>
                </div>
              ))}
            <button className="primary" onClick={() => open("Log reading")}>
              Log reading
            </button>
          </>
        )}
        {["Log reading", "Add medication", "Edit medication"].includes(
          modal,
        ) && (
          <form onSubmit={save} key={modal}>
            {modal === "Log reading" ? (
              <>
                <label>
                  Measurement
                  <select
                    value={kind}
                    onChange={(e) => metric(+e.target.value)}
                  >
                    {labels.map((l, i) => (
                      <option value={i} key={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {kind === 1 ? "Systolic" : labels[kind]} ({units[kind]})
                  <input
                    key={kind}
                    type="number"
                    min="1"
                    max="999"
                    step={kind === 2 ? "0.1" : "1"}
                    name="value"
                    required
                  />
                </label>
                {kind === 1 && (
                  <label>
                    Diastolic (mmHg)
                    <input
                      name="lower"
                      type="number"
                      min="1"
                      max="999"
                      required
                    />
                  </label>
                )}
              </>
            ) : (
              <>
                <label>
                  Medication name
                  <input
                    required
                    pattern=".*\S.*"
                    name="name"
                    maxLength={48}
                    defaultValue={editor?.name}
                  />
                </label>
                <label>
                  Dosage
                  <input
                    required
                    pattern=".*\S.*"
                    name="dose"
                    maxLength={32}
                    defaultValue={editor?.dose}
                  />
                </label>
                <label>
                  Daily time
                  <input
                    required
                    type="time"
                    name="time"
                    defaultValue={editor?.time || "08:00"}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="alert"
                    defaultChecked={editor?.alert ?? true}
                  />{" "}
                  Remind me while this page is open
                </label>
              </>
            )}
            {editor && status(editor) && (
              <p>Changes start tomorrow because today’s dose is logged.</p>
            )}
            {!account && <small>Demo only · Use fictional data</small>}
            <button className="primary">
              Save {modal === "Log reading" ? "reading" : "medication"}
            </button>
          </form>
        )}
      </dialog>
    </div>
  );
}
