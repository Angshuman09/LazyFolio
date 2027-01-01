/**
 * Returns true when text contains scripts whose glyphs join or stack
 * (Arabic, Hebrew, Indic, Thai, etc.), so reveal animations split by word
 * rather than grapheme to preserve shaping.
 */
const JOINED_SCRIPT_RE =
  /[\u0600-\u06FF\u0700-\u074F\u0750-\u077F\u08A0-\u08FF\u0900-\u0DFF\u0E00-\u0E7F\u1000-\u109F\u1780-\u17FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

export function joinsLetters(text: string): boolean {
  return JOINED_SCRIPT_RE.test(text);
}
