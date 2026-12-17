/**
 * First readable sentence(s) of a markdown description, for one-line previews.
 * Cuts at the first horizontal rule or "Tech Stack" heading and removes markdown syntax.
 */
export function previewFromMarkdown(md: string | null | undefined, maxChars = 180): string {
  if (!md) return "";
  let text = md.split(/\n\s*(?:---|\*\*\*|#{1,6}\s*tech stack|\*\*tech stack\*\*)/i)[0];
  text = text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars);
  const end = cut.lastIndexOf(". ");
  return end > 60 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, "") + "…";
}
