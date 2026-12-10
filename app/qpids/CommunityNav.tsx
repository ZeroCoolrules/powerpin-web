"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { qp } from "./lib/paths";

const TABS = [
  { href: "community", label: "Overview" },
  { href: "rooms", label: "Rooms" },
  { href: "events", label: "Events" },
  { href: "discussions", label: "Discussions" },
  { href: "feed", label: "Feed" },
  { href: "meetups", label: "Meetups" },
  { href: "blog", label: "Blog" },
];

// The strip across the top of every community page.
export default function CommunityNav() {
  const section = (usePathname() || "").replace(/^\/qpids\/?/, "").replace(/^\//, "").split("/")[0];
  return (
    <nav className="qp-subnav" aria-label="Community">
      {TABS.map((t) => (
        <Link key={t.href} href={qp(t.href)} className="qp-navlink text-sm" aria-current={section === t.href ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
