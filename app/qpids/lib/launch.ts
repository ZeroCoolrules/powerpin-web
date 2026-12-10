// Shapes for joining (seeking, checklist, summary), events, discussions and
// the ID check.

export type Seeking = {
  ageMin: number;
  ageMax: number;
  distance: "city" | "state" | "anywhere";
  state: string;
  traits: string[];
  wants: string[];
  seekingText: string;
  dealbreakers: string;
};

export type SeekingOptions = { traits: string[]; traitsMax: number; distances: { key: Seeking["distance"]; label: string }[]; states: string[]; minAge: number };

export type OnboardingStep = { key: "seeking" | "quiz" | "about" | "photo" | "verify"; title: string; done: boolean; required: boolean; answered?: number; needed?: number; total?: number; minLength?: number };
export type Onboarding = { steps: OnboardingStep[]; complete: boolean; percent: number };

export type MatchReport = {
  answered: number;
  total: number;
  summary: string[];
  areas: { key: string; title: string; answered: number; of: number; care: number; lines: { question: string; answer: string; importance: string }[] }[];
  mustHaves: { area: string; question: string; answer: string }[];
  seeking: Seeking | null;
};

export type EventItem = {
  id: number;
  title: string;
  details: string;
  startsAt: string;
  endsAt: string;
  status: "upcoming" | "live" | "ended";
  canJoin: boolean;
  opensAt: string;
  going: number;
  amGoing: boolean;
  cancelled: boolean;
};

// A post is written by a member or by an AI host. Hosts are always labelled.
export type Author =
  | { ai: true; key: string; displayName: string; emoji: string; color: string; label: string; about: string }
  | { ai: false; id: number; displayName: string; photoUrl: string | null; avatarEmoji: string; avatarColor: string; isVerified: boolean };

export type Topic = {
  id: number;
  category: string;
  categoryTitle: string;
  title: string;
  body: string;
  pinned: boolean;
  replies: number;
  createdAt: string;
  activeAt: string;
  author: Author | null;
  mine: boolean;
  canDelete: boolean;
};

export type Reply = { id: number; body: string; createdAt: string; author: Author | null; mine: boolean; canDelete: boolean };

export type Room = {
  id: number;
  title: string;
  topic: string;
  emoji: string;
  color: string;
  memberCount: number;
  amIMember: boolean;
  house: boolean;
  createdById: number | null;
  live: { count: number; users: { id: number; name: string }[] } | null;
};

export type IdCheck = { required: boolean; available: boolean; status: string; verified: boolean; verifiedAt: string | null };

// "Tue, Dec 15, 8:00 PM" in the reader's own time zone.
export function when(isoTime: string): string {
  const d = new Date(isoTime);
  return `${d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}, ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
}
