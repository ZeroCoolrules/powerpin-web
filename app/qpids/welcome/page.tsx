"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, type Member } from "../lib/api";
import { useAuth } from "../lib/auth";
import type { MatchReport, Onboarding, OnboardingStep, Seeking, SeekingOptions } from "../lib/launch";
import { qp } from "../lib/paths";
import Avatar from "../Avatar";

// Joining, after the account exists: what you want, the questionnaire, about
// you, a photo. Each step saves by itself, so it can be done in sittings.
// Matches open once the required steps are done.

const DEFAULT_SEEKING: Seeking = { ageMin: 25, ageMax: 45, distance: "anywhere", state: "", traits: [], wants: [], seekingText: "", dealbreakers: "" };

function TraitPicker({ legend, all, max, value, onChange }: { legend: string; all: string[]; max: number; value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (t: string) => onChange(value.includes(t) ? value.filter((x) => x !== t) : value.length < max ? [...value, t] : value);
  return (
    <fieldset>
      <legend className="qp-label">
        {legend} <span className="qp-muted font-normal">(pick up to {max}, {value.length} chosen)</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {all.map((t) => (
          <button key={t} type="button" className="qp-chip" aria-pressed={value.includes(t)} data-on={value.includes(t) ? "true" : undefined} onClick={() => toggle(t)} disabled={!value.includes(t) && value.length >= max}>
            {t}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function SeekingForm({ onSaved }: { onSaved: () => void }) {
  const [options, setOptions] = useState<SeekingOptions | null>(null);
  const [form, setForm] = useState<Seeking>(DEFAULT_SEEKING);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api<SeekingOptions>("/public/seeking-options").then(setOptions).catch((e) => setError(e.message));
    api<{ seeking: Seeking | null }>("/me/seeking").then((r) => r.seeking && setForm(r.seeking)).catch(() => {});
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api("/me/seeking", { method: "PUT", body: form });
      onSaved();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!options) return <p className="qp-muted">{error || "Loading…"}</p>;
  return (
    <form onSubmit={save} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="qp-label" htmlFor="ageMin">Youngest age</label>
          <input id="ageMin" className="qp-input" type="number" min={options.minAge} max={99} required value={form.ageMin} onChange={(e) => setForm({ ...form, ageMin: Number(e.target.value) })} />
        </div>
        <div>
          <label className="qp-label" htmlFor="ageMax">Oldest age</label>
          <input id="ageMax" className="qp-input" type="number" min={options.minAge} max={99} required value={form.ageMax} onChange={(e) => setForm({ ...form, ageMax: Number(e.target.value) })} />
        </div>
      </div>
      <p className="qp-muted -mt-2 text-sm">You will only be shown people in this range, and only to people whose range includes you.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="qp-label" htmlFor="state">Your state</label>
          <select id="state" className="qp-input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}>
            <option value="">Choose…</option>
            {options.states.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="qp-label" htmlFor="distance">How far will you look?</label>
          <select id="distance" className="qp-input" value={form.distance} onChange={(e) => setForm({ ...form, distance: e.target.value as Seeking["distance"] })}>
            {options.distances.map((d) => (
              <option key={d.key} value={d.key}>{d.label}</option>
            ))}
          </select>
        </div>
      </div>
      <TraitPicker legend="The partner I'm looking for is" all={options.traits} max={options.traitsMax} value={form.wants} onChange={(wants) => setForm({ ...form, wants })} />
      <TraitPicker legend="People who know me would say I'm" all={options.traits} max={options.traitsMax} value={form.traits} onChange={(traits) => setForm({ ...form, traits })} />
      <div>
        <label className="qp-label" htmlFor="seekingText">In your own words, what are you hoping to find?</label>
        <textarea id="seekingText" className="qp-input" rows={3} maxLength={600} value={form.seekingText} onChange={(e) => setForm({ ...form, seekingText: e.target.value })} placeholder="The kind of relationship, the kind of person, the life you picture." />
      </div>
      <div>
        <label className="qp-label" htmlFor="dealbreakers">Anything that is a firm no for you?</label>
        <textarea id="dealbreakers" className="qp-input" rows={2} maxLength={400} value={form.dealbreakers} onChange={(e) => setForm({ ...form, dealbreakers: e.target.value })} />
        <p className="qp-muted mt-1 text-sm">Private. These two answers are never shown to other members.</p>
      </div>
      {error && <p className="qp-error" role="alert">{error}</p>}
      <button className="qp-btn qp-btn-primary" disabled={saving}>{saving ? "Saving…" : "Save and continue"}</button>
    </form>
  );
}

function AboutForm({ user, minLength, onSaved }: { user: Member; minLength: number; onSaved: (u: Member) => void }) {
  const [bio, setBio] = useState(user.bio || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const short = bio.trim().length < minLength;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const { user: updated } = await api<{ user: Member }>("/me", { method: "PUT", body: { bio: bio.trim() } });
      onSaved(updated);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-3">
      <label className="qp-label" htmlFor="bio">Tell people about yourself</label>
      <textarea id="bio" className="qp-input" rows={5} maxLength={1000} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="What you do, what a good weekend looks like, what makes you laugh. A few honest sentences beat a list." />
      <p className="qp-muted text-sm">{short ? `At least ${minLength} characters. ${Math.max(0, minLength - bio.trim().length)} to go.` : "That reads well. You can add interests and prompts on your profile later."}</p>
      {error && <p className="qp-error" role="alert">{error}</p>}
      <button className="qp-btn qp-btn-primary" disabled={saving || short}>{saving ? "Saving…" : "Save and continue"}</button>
    </form>
  );
}

function PhotoForm({ user, onSaved }: { user: Member; onSaved: (u: Member) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("photo", file);
      const { user: updated } = await api<{ user: Member }>("/me/photo", { method: "POST", form: fd });
      onSaved(updated);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Avatar name={user.displayName} photoUrl={user.photoUrl} emoji={user.avatarEmoji} color={user.avatarColor} size={88} />
      <div className="space-y-2">
        <p className="qp-muted text-sm">A clear, recent photo of your face. Just you. JPG, PNG or WebP under 5 MB. Our team looks at every photo.</p>
        <input ref={fileRef} id="photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={upload} />
        <label htmlFor="photo" className="qp-btn qp-btn-primary inline-block cursor-pointer">{uploading ? "Uploading…" : user.photoUrl ? "Change photo" : "Choose a photo"}</label>
        {error && <p className="qp-error" role="alert">{error}</p>}
      </div>
    </div>
  );
}

function Report() {
  const [report, setReport] = useState<MatchReport | null>(null);
  useEffect(() => {
    api<MatchReport>("/me/match-report").then(setReport).catch(() => {});
  }, []);
  if (!report) return null;
  return (
    <section className="qp-card space-y-4 p-6">
      <h2 className="text-2xl font-bold">What you told us</h2>
      <ul className="space-y-2">
        {report.summary.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {report.mustHaves.length > 0 && (
        <div>
          <h3 className="mb-2 text-lg font-bold">Your must-haves</h3>
          <ul className="space-y-1 text-sm">
            {report.mustHaves.map((m) => (
              <li key={m.question}>
                <span className="qp-muted">{m.question}</span> <strong>{m.answer}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
      {report.areas.length > 0 && (
        <div>
          <h3 className="mb-2 text-lg font-bold">How much each area matters to you</h3>
          <ul className="space-y-2">
            {report.areas.map((a) => (
              <li key={a.key}>
                <div className="flex justify-between text-sm">
                  <span>{a.title}</span>
                  <span className="qp-muted">{a.answered} of {a.of} answered</span>
                </div>
                <div className="qp-bar" role="img" aria-label={`${a.title}: ${a.care} out of 100`}>
                  <span style={{ width: `${Math.max(4, a.care)}%`, background: "var(--qp-teal)" }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="qp-muted text-sm">This page is only for you. Other members never see your answers, only how well the two of you line up.</p>
    </section>
  );
}

export default function Welcome() {
  const { user, setUser } = useAuth();
  const [state, setState] = useState<Onboarding | null>(null);
  const [open, setOpen] = useState<OnboardingStep["key"] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async (keepOpen = false) => {
    try {
      const s = await api<Onboarding>("/onboarding");
      setState(s);
      if (!keepOpen) setOpen(s.steps.find((x) => x.required && !x.done)?.key ?? null);
    } catch (err: any) {
      setError(err.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (!user || !state) return error ? <p className="qp-error mx-auto max-w-2xl" role="alert">{error}</p> : <p className="qp-muted py-16 text-center">Loading…</p>;

  const body = (step: OnboardingStep) => {
    switch (step.key) {
      case "seeking":
        return <SeekingForm onSaved={() => load()} />;
      case "quiz":
        return (
          <div className="space-y-3">
            <p>
              {step.total} questions on what new couples most often trip over: how you argue, money, family, pace, affection, values and plans.
              For each one you also say how much it matters. This is what we match on.
            </p>
            <p className="qp-muted text-sm">You've answered {step.answered} so far. Answer at least {step.needed} to open your matches. All of them is better.</p>
            <Link href={`${qp("quiz")}?from=welcome`} className="qp-btn qp-btn-primary inline-block">{step.answered ? "Carry on with the questionnaire" : "Start the questionnaire"}</Link>
          </div>
        );
      case "about":
        return <AboutForm user={user} minLength={step.minLength || 40} onSaved={(u) => { setUser(u); load(); }} />;
      case "photo":
        return <PhotoForm user={user} onSaved={(u) => { setUser(u); load(); }} />;
      case "verify":
        return (
          <div className="space-y-3">
            <p>Optional, and it earns a "Photo verified" badge. You send a selfie, our team checks it against your photo.</p>
            <Link href={qp("profile")} className="qp-btn qp-btn-ghost inline-block">Verify on my profile</Link>
          </div>
        );
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{state.complete ? `You're in, ${user.displayName}` : `Welcome, ${user.displayName}`}</h1>
        <p className="qp-muted">
          {state.complete
            ? "Your profile is ready and your matches are open. You can change any of this whenever you like."
            : "Your account is made. Four more steps and we can start matching you. Everything saves as you go, so you can stop and come back."}
        </p>
      </div>
      <div>
        <div className="mb-2 flex justify-between text-sm">
          <span className="font-semibold">{state.percent}% done</span>
          {state.complete && <Link href={qp("discover")} className="font-semibold" style={{ color: "var(--qp-coral)" }}>See my matches</Link>}
        </div>
        <div className="qp-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={state.percent} aria-label="Joining progress">
          <span style={{ width: `${state.percent}%`, background: "var(--qp-teal)" }} />
        </div>
      </div>
      {error && <p className="qp-error" role="alert">{error}</p>}

      <ol className="space-y-4">
        <li className="qp-card qp-step p-5">
          <span className="qp-step-mark" data-done="true" aria-hidden="true">✓</span>
          <div>
            <h2 className="text-xl font-bold">Your account</h2>
            <p className="qp-muted text-sm">Done. You confirmed you are 18 or older.</p>
          </div>
        </li>
        {state.steps.map((step, i) => (
          <li key={step.key} className="qp-card p-5">
            <div className="qp-step">
              <span className="qp-step-mark" data-done={step.done ? "true" : undefined} aria-hidden="true">{step.done ? "✓" : i + 2}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold">
                    {step.title} {!step.required && <span className="qp-chip align-middle">Optional</span>}
                  </h2>
                  <button className="qp-btn qp-btn-ghost px-4 py-2 text-sm" aria-expanded={open === step.key} onClick={() => setOpen(open === step.key ? null : step.key)}>
                    {open === step.key ? "Close" : step.done ? "Change" : "Start"}
                  </button>
                </div>
                <p className="qp-muted text-sm">{step.done ? "Done." : step.required ? "Needed before your matches open." : "Whenever you like."}</p>
              </div>
            </div>
            {open === step.key && <div className="mt-5 border-t pt-5" style={{ borderColor: "var(--qp-line)" }}>{body(step)}</div>}
          </li>
        ))}
      </ol>

      {state.complete && (
        <div className="flex flex-wrap gap-3">
          <Link href={qp("discover")} className="qp-btn qp-btn-primary">See my matches</Link>
          <Link href={qp("community")} className="qp-btn qp-btn-ghost">Look around the community</Link>
        </div>
      )}
      <Report />
    </div>
  );
}
