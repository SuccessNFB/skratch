/**
 * Shortens a translated paragraph for the compact phone layout.
 *
 * It keeps the first sentence, and adds the second one when the first is very
 * short ("Non.", "Yes.") so the phone copy still makes sense. The desktop
 * version keeps the full text: components render this string only below the
 * `sm` breakpoint. Works for Latin, Persian and CJK punctuation.
 */
function splitSentences(clean: string): string[] {
  return (
    clean.match(/[^.!?。！？]+[.!?。！？]+["»”’)\]]*|[^.!?。！？]+$/g)?.map((part) => part.trim()).filter(Boolean) ?? [
      clean,
    ]
  );
}

export function firstSentence(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return clean;

  const sentences = splitSentences(clean);
  let short = sentences[0] ?? clean;
  if (short.length < 12 && sentences.length > 1) {
    const separator = /[.!?]["»”’)\]]*$/.test(short) ? " " : "";
    short += separator + sentences[1];
  }
  return short;
}

/**
 * The sentence that explains what ICEKEY does, for sections where the first
 * sentence only introduces the question (prospecting). Falls back to the
 * first sentence when the copy has only one sentence.
 */
export function secondSentence(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return clean;
  const sentences = splitSentences(clean);
  const second = sentences[1];
  return second && second.length > 20 ? second : firstSentence(clean);
}
