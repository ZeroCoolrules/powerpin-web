"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { qp } from "../../lib/paths";
import ChatBox from "../../chats/ChatBox";

// The video code only runs in the browser.
const Cameras = dynamic(() => import("../Cameras"), { ssr: false, loading: () => <p className="qp-muted">Loading cameras…</p> });

// A room: walk in (join), then chat with cameras above the messages.
export default function RoomPage() {
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<"joining" | "in" | "error">("joining");
  const [error, setError] = useState("");

  useEffect(() => {
    setState("joining");
    api(`/rooms/${id}/join`, { method: "POST" })
      .then(() => setState("in"))
      .catch((e) => {
        setError(e.message === "no such room" ? "That room isn't open any more." : e.message);
        setState("error");
      });
  }, [id]);

  if (state === "joining") return <p className="qp-muted py-16 text-center">Walking in…</p>;
  if (state === "error") {
    return (
      <div className="qp-card mx-auto max-w-md space-y-4 p-8 text-center">
        <p className="qp-error" role="alert">{error}</p>
        <Link href={qp("rooms")} className="qp-btn qp-btn-primary inline-block">Back to rooms</Link>
      </div>
    );
  }
  return (
    <ChatBox id={id} back="rooms" backLabel="Back to rooms">
      <Cameras roomId={id} returnPath={qp(`rooms/${id}`)} />
    </ChatBox>
  );
}
