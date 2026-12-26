/** Whether a pasted link can be used: the link to use, or why not. */
/** Said when Paste finds no link: that there isn't one, and how to get it. */
export const NO_LINK_TO_PASTE = {
  title: "No link to paste yet",
  steps: ["Open the sermon in YouTube", "Tap Share, then Copy link", "Come back and tap Paste"],
} as const;

export type LinkCheck = { valid: true; url: string } | { valid: false; message: string };

const EMPTY_MESSAGE = "Paste a link to a sermon video.";
const INVALID_MESSAGE = "That doesn't look like a link. Try copying it again.";
const UNSUPPORTED_MESSAGE = "For now, paste a YouTube sermon link.";

/**
 * A light check of a pasted sermon link: trimmed, with `https://` added if
 * it was left off, and shaped like a web address — a host with a dot and no
 * spaces. Whether the video itself works is found out when the plan is built.
 */
export function checkSermonLink(input: string): LinkCheck {
  const trimmed = input.trim();
  if (!trimmed) return { valid: false, message: EMPTY_MESSAGE };
  const url = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const host = /^https?:\/\/([^/?#]+)/i.exec(url)?.[1] ?? "";
  const labels = (host.split(":").at(0) ?? "").split(".");
  const looksValid =
    !/\s/.test(url) && labels.length >= 2 && labels.every((label) => /^[a-z0-9-]+$/i.test(label));
  if (!looksValid) return { valid: false, message: INVALID_MESSAGE };
  const hostname = (host.split(":").at(0) ?? "").toLowerCase();
  const youtube =
    hostname === "youtube.com" ||
    hostname.endsWith(".youtube.com") ||
    hostname === "youtu.be" ||
    hostname.endsWith(".youtu.be");
  return youtube ? { valid: true, url } : { valid: false, message: UNSUPPORTED_MESSAGE };
}

/**
 * Whether what's in New Plan's one field is a link to check rather than words
 * to search: a web address, with or without `https://` — no spaces, and a
 * host with a dot followed by a path. "john3.16" is still a search.
 */
export function looksLikeLink(input: string): boolean {
  const trimmed = input.trim();
  if (/\s/.test(trimmed)) return false;
  return /^https?:\/\//i.test(trimmed) || /^[a-z0-9-]+(\.[a-z0-9-]+)+\//i.test(trimmed);
}

/**
 * Whether a change to the field landed a whole link at once — pasted, by our
 * button or iOS's own — rather than one being typed or deleted: more than a
 * character went in, and what's there now is a link.
 */
export function isLinkArrival(previous: string, next: string): boolean {
  if (!looksLikeLink(next)) return false;
  const shorter = Math.min(previous.length, next.length);
  let head = 0;
  while (head < shorter && previous.charAt(head) === next.charAt(head)) head += 1;
  let tail = 0;
  while (
    tail < shorter - head &&
    previous.charAt(previous.length - 1 - tail) === next.charAt(next.length - 1 - tail)
  ) {
    tail += 1;
  }
  return next.length - head - tail > 1;
}
