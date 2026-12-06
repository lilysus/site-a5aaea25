import Link from "next/link";
import type { ReactNode } from "react";

/** Render an approved body string: paragraphs split on blank lines, with
 * `[text](/href/)` inline links and `**bold**` — nothing else is interpreted. */
export function RichText({ text, className }: { text: string; className?: string }) {
  return (
    <>
      {text.split(/\n\n+/).map((para, pi) => (
        <p key={pi} className={className}>
          {inline(para, `p${pi}-`)}
        </p>
      ))}
    </>
  );
}

const LINK_RE = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const BOLD_RE = /\*\*([^*]+)\*\*/g;

function inline(text: string, keyBase: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  LINK_RE.lastIndex = 0;
  while ((match = LINK_RE.exec(text)) !== null) {
    if (match.index > last) nodes.push(...plain(text.slice(last, match.index), `${keyBase}t${match.index}`));
    nodes.push(
      <Link key={`${keyBase}l${match.index}`} href={match[2]}>
        {match[1]}
      </Link>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(...plain(text.slice(last), `${keyBase}te`));
  return nodes;
}

function plain(text: string, keyBase: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  BOLD_RE.lastIndex = 0;
  while ((match = BOLD_RE.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    nodes.push(<strong key={`${keyBase}b${match.index}`}>{match[1]}</strong>);
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export default RichText;
