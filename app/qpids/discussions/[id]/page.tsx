"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "../../lib/api";
import type { Reply, Topic } from "../../lib/launch";
import { qp } from "../../lib/paths";
import { timeAgo } from "../../lib/text";
import Byline from "../../HostBadge";

export default function TopicPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await api<{ topic: Topic; replies: Reply[] }>(`/discussions/${id}`);
      setTopic(r.topic);
      setReplies(r.replies);
    } catch (err: any) {
      setError(err.message);
    }
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setBusy(true);
    setError("");
    try {
      await api(`/discussions/${id}/replies`, { method: "POST", body: { body: draft.trim() } });
      setDraft("");
      await load();
      // A host may answer a moment later when the thread is quiet.
      setTimeout(load, 4000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(path: string, after: () => void) {
    if (!window.confirm("Remove this for good?")) return;
    try {
      await api(path, { method: "DELETE" });
      after();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function report(path: string) {
    const reason = window.prompt("What's wrong with this post?");
    if (reason === null) return;
    try {
      await api(path, { method: "POST", body: { reason } });
      setNotice("Thanks. Our team will take a look.");
    } catch (err: any) {
      setError(err.message);
    }
  }

  if (!topic) {
    return error ? (
      <div className="qp-card mx-auto max-w-md space-y-4 p-8 text-center">
        <p className="qp-error" role="alert">{error}</p>
        <Link href={qp("discussions")} className="qp-btn qp-btn-primary inline-block">Back to discussions</Link>
      </div>
    ) : (
      <p className="qp-muted py-16 text-center">Loading…</p>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href={qp("discussions")} className="font-semibold underline">← All discussions</Link>
      <article className={`qp-card space-y-3 p-6 ${topic.author?.ai ? "qp-host-post" : ""}`}>
        <p className="qp-muted text-sm">{topic.categoryTitle} · {timeAgo(topic.createdAt)}</p>
        <h1 className="text-3xl font-bold">{topic.title}</h1>
        <Byline author={topic.author} />
        <p className="whitespace-pre-wrap break-words text-lg">{topic.body}</p>
        <div className="flex gap-3 text-sm">
          {topic.canDelete && <button className="underline" onClick={() => remove(`/discussions/${id}`, () => router.push(qp("discussions")))}>Remove topic</button>}
          {!topic.mine && topic.author && !topic.author.ai && <button className="qp-muted underline" onClick={() => report(`/discussions/${id}/report`)}>Report</button>}
        </div>
      </article>

      <h2 className="text-xl font-bold">{replies.length === 0 ? "No replies yet" : `${replies.length} ${replies.length === 1 ? "reply" : "replies"}`}</h2>
      <ul className="space-y-3">
        {replies.map((r) => (
          <li key={r.id} className={`qp-card space-y-2 p-5 ${r.author?.ai ? "qp-host-post" : ""}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Byline author={r.author} size={32} />
              <span className="qp-muted text-sm">{timeAgo(r.createdAt)}</span>
            </div>
            <p className="whitespace-pre-wrap break-words">{r.body}</p>
            <div className="flex gap-3 text-sm">
              {r.canDelete && <button className="underline" onClick={() => remove(`/discussions/replies/${r.id}`, load)}>Remove</button>}
              {!r.mine && r.author && !r.author.ai && <button className="qp-muted underline" onClick={() => report(`/discussions/replies/${r.id}/report`)}>Report</button>}
            </div>
          </li>
        ))}
      </ul>

      {notice && <p role="status" style={{ color: "var(--qp-teal)" }}>{notice}</p>}
      {error && <p className="qp-error" role="alert">{error}</p>}
      <form onSubmit={send} className="qp-card space-y-3 p-5">
        <label className="qp-label" htmlFor="reply">Your reply</label>
        <textarea id="reply" className="qp-input" rows={4} maxLength={2000} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add what you think. Be kind, be real." />
        <button className="qp-btn qp-btn-primary" disabled={busy || !draft.trim()}>{busy ? "Posting…" : "Post reply"}</button>
      </form>
    </div>
  );
}
