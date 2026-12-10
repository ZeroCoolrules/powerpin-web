"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { type EventItem, when } from "../lib/launch";
import { qp } from "../lib/paths";
import CommunityNav from "../CommunityNav";

// Next Tuesday / Saturday (or any weekday) at a local hour, as a Date.
function nextWeekday(weekday: number, hour: number): Date {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  let add = (weekday - d.getDay() + 7) % 7;
  if (add === 0 && d.getTime() <= Date.now()) add = 7;
  d.setDate(d.getDate() + add);
  return d;
}
// A Date as the value of <input type="datetime-local">.
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

function Scheduler({ onChange }: { onChange: () => void }) {
  const [form, setForm] = useState({ title: "", details: "", startsAt: localInput(nextWeekday(2, 20)), durationMinutes: 60, repeatWeeks: 8 });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  async function create(items: { title: string; details: string; startsAt: Date; durationMinutes: number; repeatWeeks: number }[]) {
    setBusy(true);
    setError("");
    setNote("");
    try {
      let made = 0;
      for (const it of items) {
        const r = await api<{ events: EventItem[] }>("/admin/events", { method: "POST", body: { ...it, startsAt: it.startsAt.toISOString() } });
        made += r.events.length;
      }
      setNote(`Scheduled ${made} ${made === 1 ? "event" : "events"}.`);
      onChange();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="qp-card space-y-4 p-6">
      <div>
        <h2 className="text-2xl font-bold">Schedule events <span className="qp-chip align-middle">Admins</span></h2>
        <p className="qp-muted text-sm">Times are in your own time zone. Members see them in theirs.</p>
      </div>
      <div className="rounded-2xl p-4" style={{ background: "var(--qp-teal-soft)" }}>
        <p className="font-semibold">Twice a week, in one click</p>
        <p className="text-sm">Tuesday Mixer and Saturday Night Social, both at 8:00 PM your time, every week for 8 weeks.</p>
        <button
          className="qp-btn qp-btn-primary mt-3"
          disabled={busy}
          onClick={() =>
            create([
              { title: "Tuesday Mixer", details: "An easy midweek hello. Cameras on if you like, a host keeps the conversation moving, and nobody is put on the spot.", startsAt: nextWeekday(2, 20), durationMinutes: 60, repeatWeeks: 8 },
              { title: "Saturday Night Social", details: "The week's big get-together. Come say hi on camera, meet who's new and stay as long as you want.", startsAt: nextWeekday(6, 20), durationMinutes: 90, repeatWeeks: 8 },
            ])
          }
        >
          Set up the twice-weekly schedule
        </button>
      </div>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          create([{ ...form, startsAt: new Date(form.startsAt) }]);
        }}
      >
        <p className="font-semibold">Or schedule one yourself</p>
        <div>
          <label className="qp-label" htmlFor="ev-title">Name</label>
          <input id="ev-title" className="qp-input" required maxLength={100} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div>
          <label className="qp-label" htmlFor="ev-details">What to expect</label>
          <textarea id="ev-details" className="qp-input" rows={2} maxLength={1000} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="qp-label" htmlFor="ev-start">Starts</label>
            <input id="ev-start" className="qp-input" type="datetime-local" required value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
          </div>
          <div>
            <label className="qp-label" htmlFor="ev-mins">Minutes</label>
            <input id="ev-mins" className="qp-input" type="number" min={15} max={240} required value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
          </div>
          <div>
            <label className="qp-label" htmlFor="ev-weeks">Repeat weekly for</label>
            <select id="ev-weeks" className="qp-input" value={form.repeatWeeks} onChange={(e) => setForm({ ...form, repeatWeeks: Number(e.target.value) })}>
              {[1, 4, 8, 12, 26].map((w) => (
                <option key={w} value={w}>{w === 1 ? "Just once" : `${w} weeks`}</option>
              ))}
            </select>
          </div>
        </div>
        <button className="qp-btn qp-btn-ghost" disabled={busy}>{busy ? "Scheduling…" : "Schedule"}</button>
      </form>
      {note && <p role="status" style={{ color: "var(--qp-teal)" }}>{note}</p>}
      {error && <p className="qp-error" role="alert">{error}</p>}
    </section>
  );
}

export default function Events() {
  const router = useRouter();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [admin, setAdmin] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(() => {
    api<{ events: EventItem[]; isAdmin: boolean }>("/events")
      .then((r) => {
        setEvents(r.events);
        setAdmin(r.isAdmin);
      })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  async function act(id: number, fn: () => Promise<unknown>) {
    setBusy(id);
    setError("");
    try {
      await fn();
      load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Events</h1>
        <p className="qp-muted">Scheduled get-togethers on camera. Say you're going, then walk in when the room opens, ten minutes before the start.</p>
      </div>
      <CommunityNav />
      {error && <p className="qp-error" role="alert">{error}</p>}
      {events === null ? (
        <p className="qp-muted">Loading…</p>
      ) : events.length === 0 ? (
        <p className="qp-card qp-muted p-6 text-center">Nothing on the calendar yet. Check back soon.</p>
      ) : (
        <ul className="space-y-3">
          {(showAll ? events : events.slice(0, 6)).map((e) => (
            <li key={e.id} className="qp-card flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold" style={{ color: e.status === "live" ? "var(--qp-coral-dark)" : "var(--qp-teal)" }}>
                  {e.status === "live" ? "Happening now" : when(e.startsAt)}
                </p>
                <h2 className="text-xl font-bold">{e.title}</h2>
                {e.details && <p className="qp-muted text-sm">{e.details}</p>}
                <p className="mt-1 text-sm">{e.going === 0 ? "Be the first to say you're going" : `${e.going} going`}{e.amGoing ? " · including you" : ""}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {e.canJoin ? (
                  <button
                    className="qp-btn qp-btn-primary"
                    disabled={busy === e.id}
                    onClick={() => act(e.id, async () => {
                      const r = await api<{ roomId: number }>(`/events/${e.id}/join`, { method: "POST" });
                      router.push(qp(`rooms/${r.roomId}`));
                    })}
                  >
                    Walk in
                  </button>
                ) : e.amGoing ? (
                  <button className="qp-btn qp-btn-ghost" disabled={busy === e.id} onClick={() => act(e.id, () => api(`/events/${e.id}/rsvp`, { method: "DELETE" }))}>Can't make it</button>
                ) : (
                  <button className="qp-btn qp-btn-primary" disabled={busy === e.id} onClick={() => act(e.id, () => api(`/events/${e.id}/rsvp`, { method: "POST" }))}>I'm going</button>
                )}
                {admin && (
                  <button className="qp-btn qp-btn-ghost" disabled={busy === e.id} onClick={() => window.confirm(`Cancel "${e.title}" on ${when(e.startsAt)}?`) && act(e.id, () => api(`/admin/events/${e.id}`, { method: "DELETE" }))}>
                    Cancel
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {events && events.length > 6 && !showAll && (
        <button className="qp-btn qp-btn-ghost" onClick={() => setShowAll(true)}>Show all {events.length} events</button>
      )}
      {admin && <Scheduler onChange={load} />}
    </div>
  );
}
