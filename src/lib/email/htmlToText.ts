const INVISIBLE_CHARS_RE = new RegExp("[\\u200B-\\u200F\\uFEFF\\u00AD\\u0300-\\u036F]", "gu");
const SKIP_CONTENT_TAGS = new Set(["head", "style", "script"]);
const BLOCK_END_TAGS = new Set(["div", "p", "tr", "li", "h1", "h2", "h3", "h4", "h5", "h6"]);
const ENTITY_VALUES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  "#39": "'",
};

/** Finds the end of a closing tag, allowing whitespace before `>`. */
function findClosingTagEnd(html: string, lower: string, start: number, tag: string): number {
  const needle = `</${tag}`;
  let pos = start;
  while (pos < lower.length) {
    const index = lower.indexOf(needle, pos);
    if (index === -1) return -1;
    let cursor = index + needle.length;
    while (cursor < html.length && /\s/.test(html[cursor])) cursor += 1;
    if (html[cursor] === ">") return cursor + 1;
    pos = index + needle.length;
  }
  return -1;
}

export function htmlToPlainText(html: string): string {
  const lower = html.toLowerCase();
  let text = "";
  let index = 0;
  while (index < html.length) {
    const lt = html.indexOf("<", index);
    if (lt === -1) {
      text += html.slice(index);
      break;
    }
    text += html.slice(index, lt);
    const next = html[lt + 1] ?? "";
    if (!/[a-zA-Z/!?]/.test(next)) {
      text += "<";
      index = lt + 1;
      continue;
    }
    if (html.startsWith("<!--", lt)) {
      const end = html.indexOf("-->", lt + 4);
      index = end === -1 ? html.length : end + 3;
      continue;
    }
    if (next === "!" || next === "?") {
      const end = html.indexOf(">", lt + 2);
      index = end === -1 ? html.length : end + 1;
      continue;
    }
    let cursor = lt + 1;
    let quote: string | null = null;
    while (cursor < html.length) {
      const char = html[cursor];
      if (quote) {
        if (char === quote) quote = null;
      } else if (char === '"' || char === "'") {
        quote = char;
      } else if (char === ">") {
        break;
      }
      cursor += 1;
    }
    if (cursor >= html.length) {
      text += html.slice(lt);
      break;
    }
    const rawTag = html.slice(lt + 1, cursor).trim();
    index = cursor + 1;
    if (!rawTag) continue;
    const closing = rawTag.startsWith("/");
    const body = closing ? rawTag.slice(1).trim() : rawTag;
    const nameMatch = /^([a-zA-Z][a-zA-Z0-9:-]*)/.exec(body);
    if (!nameMatch) continue;
    const tag = nameMatch[1].toLowerCase();
    if (!closing && SKIP_CONTENT_TAGS.has(tag) && !rawTag.endsWith("/")) {
      const end = findClosingTagEnd(html, lower, index, tag);
      if (end !== -1) {
        index = end;
        continue;
      }
    }
    if (tag === "br") {
      text += "\n";
    } else if (closing && BLOCK_END_TAGS.has(tag)) {
      text += "\n";
    }
  }
  const decoded = text.replace(/&(nbsp|amp|lt|gt|quot|#39);/gi, (match, entity: string) => ENTITY_VALUES[entity.toLowerCase()] ?? match);
  const clean = decoded.replace(INVISIBLE_CHARS_RE, "");
  return clean.split("\n").map((line) => line.trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function looksLikeHtml(value: string): boolean {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}
