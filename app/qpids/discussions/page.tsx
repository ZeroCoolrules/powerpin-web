"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Author, Topic } from "../lib/launch";
import { qp } from "../lib/paths";
import { timeAgo } from "../lib/text";
import CommunityNav from "../CommunityNav";
import Byline from "../HostBadge";

type Listing = { topics: Topic[]; categories: { key: string; title: string }[]; hosts: Author[] };

// Longer conversations than a chat room allows. Members open topics; the AI
// hosts (always labelled) open some too and keep a quiet thread moving.
export default function Discussions() {
  const router = useRouter();
  const [data, setData] = useState<Listing | null>(null);
  const [category, setCategory] = useState("");
  const [writing, setWriting] = useState(false);
  const [form, setForm] = useState({ title: "", body: "", category: "open" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<Listing>(`/discussions${category ? `?category=${category}` : ""}`).then(setData).catch((e) => setError(e.message));
  }, [category]);
  useEffect(load, [load]);

  async function post(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api<{ topic: Topic }>("/discussions", { method: "POST", body: form });
      router.push(qp(`discussions/${r.topic.id}`));
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Discussions</h1>
          <p className="qp-muted">The conversations worth having before a first date. Read, answer, or start your own.</p>
        </div>
        <button className="qp-btn qp-btn-primary" onClick={() => setWriting((w) => !w)} aria-expanded={writing}>Start a topic</button>
      </div>
      <CommunityNav />

      {writing && data && (
        <form onSubmit={post} className="qp-card space-y-3 p-5">
          <div>
            <label className="qp-label" htmlFor="t-title">Your question or topic</label>
            <input id="t-title" className="qp-input" required minLength={8} maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="qp-label" htmlFor="t-cat">Where it belongs</label>
            <select id="t-cat" className="qp-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {data.categories.map((c) => (
                <option key={c.key} value={c.key}>{c.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="qp-label" htmlFor="t-body">Say more</label>
            <textarea id="t-body" className="qp-input" rows={5} required minLength={40} maxLength={4000} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="What's on your mind, and what do you want to hear from others?" />
          </div>
          <button className="qp-btn qp-btn-primary" disabled={busy}>{busy ? "Posting…" : "Post topic"}</button>
        </form>
      )}
      {error && <p className="qp-error" role="alert">{error}</p>}

      {data && (
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Topic areas">
          {[{ key: "", title: "All" }, ...data.categories].map((c) => (
            <button key={c.key} role="tab" aria-selected={category === c.key} className="qp-navlink text-sm" aria-current={category === c.key ? "page" : undefined} onClick={() => setCategory(c.key)}>
              {c.title}
            </button>
          ))}
        </div>
      )}

      {!data ? (
        <p className="qp-muted">Loading…</p>
      ) : data.topics.length === 0 ? (
        <p className="qp-card qp-muted p-6 text-center">Nothing here yet. Start the first one.</p>
      ) : (
        <ul className="space-y-3">
          {data.topics.map((t) => (
            <li key={t.id}>
              <Link href={qp(`discussions/${t.id}`)} className="qp-card block p-5">
                <p className="text-xl font-bold">{t.pinned ? "📌 " : ""}{t.title}</p>
                <p className="qp-muted mt-1 line-clamp-2">{t.body}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <Byline author={t.author} size={28} />
                  <span className="qp-muted">{t.categoryTitle} · {t.replies} {t.replies === 1 ? "reply" : "replies"} · active {timeAgo(t.activeAt)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {data && (
        <aside className="qp-card space-y-3 p-5">
          <h2 className="text-lg font-bold">About the AI hosts</h2>
          <p className="text-sm">
            While the community is young, three AI hosts help keep conversations going. They are computer programs, not members and not people.
            Every post of theirs carries the <span className="qp-ai">AI host</span> label. They have no dating profile and can't be matched or messaged. Everyone else you meet here is a real member.
          </p>
          <ul className="grid gap-3 sm:grid-cols-3">
            {data.hosts.map((h) => h.ai && (
              <li key={h.key} className="text-sm">
                <Byline author={h} size={32} />
                <p className="qp-muted mt-1">{h.about}</p>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}
