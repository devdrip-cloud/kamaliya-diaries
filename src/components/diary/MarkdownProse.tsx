"use client";

import { memo } from "react";
import ReactMarkdown from "react-markdown";

/**
 * True when a string appears to use markdown syntax (bold, italics, lists,
 * quotes, headings, links, images, code). Plain-text entries with only
 * newlines keep their original pre-line rendering.
 */
export function looksLikeMarkdown(text: string): boolean {
  return /(^|\n)\s{0,3}#{1,6}\s|\*\*|(^|\n)\s{0,3}[-*+]\s|(^|\n)\s{0,3}>\s|\[[^\]]+\]\([^)]+\)|!\[[^\]]*\]\([^)]+\)|`[^`]+`|(^|\n)\s{0,3}\d+\.\s/.test(
    text
  );
}

/** Strips markdown syntax for plain-text previews (card teasers). */
export function stripMarkdown(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "• ")
    .trim();
}

/**
 * Renders diary/letter content as rich markdown with a literary book style.
 * Falls back to pre-line plain text so hand-typed entries keep their line breaks.
 */
function MarkdownProseImpl({ text, className = "" }: { text: string; className?: string }) {
  if (!looksLikeMarkdown(text)) {
    return <p className={`diary-prose whitespace-pre-line ${className}`}>{text}</p>;
  }
  return (
    <div className={`diary-prose ${className}`}>
      <ReactMarkdown
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

const MarkdownProse = memo(MarkdownProseImpl);
export default MarkdownProse;
