"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Room } from "../lib/launch";
import { qp } from "../lib/paths";
import CommunityNav from "../CommunityNav";

// Named rooms: group chat with cameras. The house rooms are always here;
// members can open their own.
export default function Rooms() {
  const router = useRouter();
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(false);
  const [form, setForm] = useState({ title: "", topic: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const load = () => api<{ rooms: Room[] }>("/rooms").then((r) => setRooms(r.rooms)).catch((e) => setError(e.message));
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api<{ room: Room }>("/rooms", { method: "POST", body: { ...form, emoji: "💬", color: "#f0545c" } });
      router.push(qp(`rooms/${r.room.id}`));
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Rooms</h1>
          <p className="qp-muted">Walk in, say hello, turn your camera on if you feel like it.</p>
        </div>
        <button className="qp-btn qp-btn-ghost" onClick={() => setOpening((o) => !o)} aria-expanded={opening}>Open a room</button>
      </div>
      <CommunityNav />
      {opening && (
        <form onSubmit={create} className="qp-card space-y-3 p-5">
          <div>
            <label className="qp-label" htmlFor="room-title">Room name</label>
            <input id="room-title" className="qp-input" required maxLength={60} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="qp-label" htmlFor="room-topic">What it's for</label>
            <input id="room-topic" className="qp-input" maxLength={140} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} />
          </div>
          <button className="qp-btn qp-btn-primary" disabled={busy}>{busy ? "Opening…" : "Open it"}</button>
        </form>
      )}
      {error && <p className="qp-error" role="alert">{error}</p>}
      {rooms === null ? (
        <p className="qp-muted">Loading…</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {rooms.map((r) => (
            <li key={r.id}>
              <Link href={qp(`rooms/${r.id}`)} className="qp-card flex h-full flex-col gap-2 p-5">
                <span className="flex items-center justify-between">
                  <span className="text-4xl" aria-hidden="true">{r.emoji}</span>
                  {r.live ? <span className="qp-chip" style={{ background: "var(--qp-coral)", color: "#fff" }}>{r.live.count} on camera</span> : r.house ? <span className="qp-chip qp-chip-teal">House room</span> : null}
                </span>
                <span className="text-xl font-bold">{r.title}</span>
                <span className="qp-muted flex-1 text-sm">{r.topic}</span>
                <span className="text-sm">{r.memberCount === 0 ? "Be the first in" : `${r.memberCount} ${r.memberCount === 1 ? "member" : "members"}`}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
