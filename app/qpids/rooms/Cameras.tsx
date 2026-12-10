"use client";

import {
  CallingState,
  CancelCallButton,
  OwnCapability,
  PaginatedGridLayout,
  Restricted,
  SpeakingWhileMutedNotification,
  StreamCall,
  StreamTheme,
  StreamVideo,
  StreamVideoClient,
  ToggleAudioPublishingButton,
  ToggleVideoPublishingButton,
  useCallStateHooks,
  type Call,
} from "@stream-io/video-react-sdk";
import "@stream-io/video-react-sdk/dist/css/styles.css";
import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import type { IdCheck } from "../lib/launch";

// The cameras for a room. Nothing connects until the member asks, and they
// arrive with camera and microphone off. A member who hasn't passed the ID
// check can watch but is not given the buttons (or the permission) to
// broadcast. There is no record button: nobody records other people's cameras.

function Stage({ canPublish, onLeave }: { canPublish: boolean; onLeave: () => void }) {
  const { useCallCallingState, useParticipantCount } = useCallStateHooks();
  const state = useCallCallingState();
  const count = useParticipantCount();
  if (state === CallingState.LEFT) return null;
  if (state !== CallingState.JOINED) return <p className="p-6 text-center">Connecting…</p>;
  return (
    <>
      <p className="px-4 pt-3 text-sm opacity-80">{count === 1 ? "You're the only one here so far." : `${count} people here`}</p>
      <PaginatedGridLayout />
      <div className="str-video__call-controls">
        {canPublish && (
          <>
            <Restricted requiredGrants={[OwnCapability.SEND_AUDIO]}>
              <SpeakingWhileMutedNotification>
                <ToggleAudioPublishingButton />
              </SpeakingWhileMutedNotification>
            </Restricted>
            <Restricted requiredGrants={[OwnCapability.SEND_VIDEO]}>
              <ToggleVideoPublishingButton />
            </Restricted>
          </>
        )}
        <CancelCallButton onLeave={onLeave} />
      </div>
    </>
  );
}

export default function Cameras({ roomId, returnPath }: { roomId: string; returnPath: string }) {
  const [phase, setPhase] = useState<"idle" | "opening" | "open">("idle");
  const [error, setError] = useState("");
  const [canPublish, setCanPublish] = useState(true);
  const [idCheck, setIdCheck] = useState<IdCheck | null>(null);
  const [starting, setStarting] = useState(false);
  const clientRef = useRef<StreamVideoClient | null>(null);
  const [call, setCall] = useState<Call | null>(null);

  useEffect(() => {
    api<IdCheck>("/me/id-check").then(setIdCheck).catch(() => {});
  }, []);

  async function close() {
    const c = call;
    setCall(null);
    setPhase("idle");
    await c?.leave().catch(() => {});
    await clientRef.current?.disconnectUser().catch(() => {});
    clientRef.current = null;
  }
  // Leave the call when the member leaves the page.
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => () => void closeRef.current(), []);

  async function open() {
    setPhase("opening");
    setError("");
    try {
      const creds = await api<{ apiKey: string; token: string; userId: string | number }>("/stream/credentials");
      const info = await api<{ callType: string; callId: string; canPublish: boolean }>(`/conversations/${roomId}/call`, { method: "POST" });
      const client = new StreamVideoClient({ apiKey: creds.apiKey, user: { id: String(creds.userId) }, token: creds.token });
      clientRef.current = client;
      const c = client.call(info.callType, info.callId);
      await c.camera.disable();
      await c.microphone.disable();
      await c.join();
      setCanPublish(info.canPublish);
      setCall(c);
      setPhase("open");
    } catch (err: any) {
      await clientRef.current?.disconnectUser().catch(() => {});
      clientRef.current = null;
      setError(err.status === 503 ? "Cameras aren't switched on for this site yet." : err.message || "Couldn't open the cameras.");
      setPhase("idle");
    }
  }

  async function startIdCheck() {
    setStarting(true);
    setError("");
    try {
      const r = await api<{ url: string | null }>("/me/id-check", { method: "POST", body: { returnPath } });
      if (r.url) window.location.href = r.url;
      else setIdCheck(await api<IdCheck>("/me/id-check"));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setStarting(false);
    }
  }

  const needsId = !!idCheck?.required && !idCheck.verified;
  const idNote = needsId && (
    <div className="rounded-2xl p-4 text-sm" style={{ background: "var(--qp-blush)", color: "var(--qp-ink)" }}>
      <p className="font-semibold">You can watch and chat now. To turn on your own camera, check your ID once.</p>
      <p className="mt-1">
        It keeps everyone on camera an adult. You show a government ID and take a selfie on a secure page run by Stripe. We never see or keep the document, only that you passed.
        {idCheck?.status === "pending" && " Your last check hasn't finished. You can pick it up again."}
        {idCheck?.status === "failed" && " Your last check didn't go through. You can try again."}
        {idCheck?.status === "review" && " Your check is being looked at by our team."}
      </p>
      {idCheck?.status !== "review" && (
        <button className="qp-btn qp-btn-primary mt-3" onClick={startIdCheck} disabled={starting}>{starting ? "Opening…" : "Check my ID"}</button>
      )}
    </div>
  );

  return (
    <section className="space-y-3" aria-label="Cameras">
      {phase === "open" && call && clientRef.current ? (
        <div className="qp-cams">
          <StreamVideo client={clientRef.current}>
            <StreamCall call={call}>
              <StreamTheme>
                <Stage canPublish={canPublish} onLeave={close} />
              </StreamTheme>
            </StreamCall>
          </StreamVideo>
        </div>
      ) : (
        <div className="qp-card flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="font-bold">Cameras</p>
            <p className="qp-muted text-sm">See who's on camera. You join with your camera and microphone off.</p>
          </div>
          <button className="qp-btn qp-btn-primary" onClick={open} disabled={phase === "opening"}>{phase === "opening" ? "Opening…" : "Open cameras"}</button>
        </div>
      )}
      {idNote}
      {error && <p className="qp-error" role="alert">{error}</p>}
    </section>
  );
}
