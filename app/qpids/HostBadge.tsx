import Avatar from "./Avatar";
import type { Author } from "./lib/launch";

// Who wrote a post. An AI host always carries the "AI host" label, so nobody
// mistakes one for a member.
export default function Byline({ author, size = 36 }: { author: Author | null; size?: number }) {
  if (!author) return <span className="qp-muted text-sm">A former member</span>;
  if (author.ai) {
    return (
      <span className="flex items-center gap-2">
        <Avatar name={author.displayName} emoji={author.emoji} color={author.color} size={size} />
        <span className="font-semibold">{author.displayName}</span>
        <span className="qp-ai" title={`${author.displayName} is an AI host, not a member. ${author.about}`}>AI host</span>
      </span>
    );
  }
  return (
    <span className="flex items-center gap-2">
      <Avatar name={author.displayName} photoUrl={author.photoUrl} emoji={author.avatarEmoji} color={author.avatarColor} size={size} />
      <span className="font-semibold">{author.displayName}</span>
      {author.isVerified && <span className="qp-chip qp-chip-teal">Verified</span>}
    </span>
  );
}
