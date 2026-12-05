// What an avatar without a photo shows: the user's initials, drawn by the
// app itself. It replaced the DiceBear images, which were requested from a
// third party with each user's email in the URL (doc 05).

function firstLetter(word: string): string {
  return Array.from(word)[0] ?? "";
}

/**
 * Up to two letters: the first and last word of the name ("Ana María Gómez"
 * → "AG"), the start of a one-word name ("Ana" → "AN"), or the start of the
 * email when there is no name ("cajero@negocio.com" → "CA").
 */
export function userInitials(name?: string | null, email?: string | null): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (firstLetter(words[0]) + firstLetter(words[words.length - 1])).toUpperCase();
  }
  if (words.length === 1) {
    return Array.from(words[0]).slice(0, 2).join("").toUpperCase();
  }

  const local = (email ?? "").split("@")[0].replace(/[^\p{L}\p{N}]/gu, "");
  return Array.from(local).slice(0, 2).join("").toUpperCase() || "?";
}
