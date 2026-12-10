"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { type EventItem, type Room, type Topic, when } from "../lib/launch";
import { qp } from "../lib/paths";
import CommunityNav from "../CommunityNav";
import Byline from "../HostBadge";

// The front door to everything that isn't one-to-one: rooms, events and
// discussions, with what is happening now at the top.
export default function Community() {
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [topics, setTopics] = useState<Topic[] | null>(null);

  useEffect(() => {
    api<{ events: EventItem[] }>("/events").then((r) => setEvents(r.events)).catch(() => setEvents([]));
    api<{ rooms: Room[] }>("/rooms").then((r) => setRooms(r.rooms)).catch(() => setRooms([]));
    api<{ topics: Topic[] }>("/discussions").then((r) => setTopics(r.topics)).catch(() => setTopics([]));
  }, []);

  const next = events?.[0];
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Community</h1>
        <p className="qp-muted">Meet people the easy way first: in a room, at an event, or in a good conversation.</p>
      </div>
      <CommunityNav />

      {next && (
        <section className="qp-card flex flex-wrap items-center justify-between gap-4 p-6" style={{ background: "var(--qp-blush)" }}>
          <div>
            <p className="text-sm font-semibold" style={{ color: "var(--qp-coral-dark)" }}>{next.status === "live" ? "Happening now" : "Next event"}</p>
            <h2 className="text-2xl font-bold">{next.title}</h2>
            <p>{when(next.startsAt)} · {next.going} going</p>
          </div>
          <Link href={qp("events")} className="qp-btn qp-btn-primary">{next.canJoin ? "Join on camera" : "See events"}</Link>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold">Rooms</h2>
          <Link href={qp("rooms")} className="font-semibold underline">All rooms</Link>
        </div>
        {rooms === null ? (
          <p className="qp-muted">Loading…</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            {rooms.slice(0, 8).map((r) => (
              <li key={r.id}>
                <Link href={qp(`rooms/${r.id}`)} className="qp-card block h-full p-4">
                  <span className="text-3xl" aria-hidden="true">{r.emoji}</span>
                  <p className="font-bold">{r.title}</p>
                  <p className="qp-muted text-sm">{r.live ? `${r.live.count} on camera now` : r.topic}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold">Discussions</h2>
          <Link href={qp("discussions")} className="font-semibold underline">All topics</Link>
        </div>
        {topics === null ? (
          <p className="qp-muted">Loading…</p>
        ) : (
          <ul className="space-y-3">
            {topics.slice(0, 4).map((t) => (
              <li key={t.id}>
                <Link href={qp(`discussions/${t.id}`)} className="qp-card block p-4">
                  <p className="text-lg font-bold">{t.title}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <Byline author={t.author} size={28} />
                    <span className="qp-muted">{t.categoryTitle} · {t.replies} {t.replies === 1 ? "reply" : "replies"}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
