import { isValidImageSrc, stripCloudinaryImageMarkers } from "./blog-images";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttribute(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function isValidLinkUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  if (
    trimmed.startsWith("javascript:") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("vbscript:")
  ) {
    return false;
  }
  return (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("#")
  );
}

/**
 * Lightweight, client-safe Markdown-to-HTML converter for loading legacy
 * Markdown articles into Tiptap without bundling Shiki in the client.
 */
export function markdownToEditorHtml(md: string): string {
  if (!md) return "";

  let html = stripCloudinaryImageMarkers(md);
  const codeBlocks: string[] = [];

  html = html.replace(/```([\w-]+)?\n?([\s\S]*?)```/g, (_, lang, code) => {
    const language = typeof lang === "string" && lang.trim() ? lang.trim() : "";
    const langAttr = language
      ? ` class="language-${escapeAttribute(language)}"`
      : "";
    const placeholder = `\u0000CODE_BLOCK_${codeBlocks.length}\u0000`;
    codeBlocks.push(`<pre><code${langAttr}>${escapeHtml(code.trim())}</code></pre>`);
    return placeholder;
  });

  html = escapeHtml(html);

  // Headings (Tiptap StarterKit is configured for h1/h2)
  html = html.replace(/^### (.*?)$/gm, "<h2>$1</h2>");
  html = html.replace(/^## (.*?)$/gm, "<h2>$1</h2>");
  html = html.replace(/^# (.*?)$/gm, "<h1>$1</h1>");

  // Bold & italic
  html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/__(.*?)__/g, "<strong>$1</strong>");
  html = html.replace(/\*(.*?)\*/g, "<em>$1</em>");
  html = html.replace(/_(.*?)_/g, "<em>$1</em>");

  // Images
  html = html.replace(/!\[(.*?)\]\((.*?)\)/g, (_, alt, url) => {
    if (!isValidImageSrc(url)) return "";
    return `<img src="${escapeAttribute(url)}" alt="${escapeAttribute(alt)}" />`;
  });

  // Links
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, (_, text, url) => {
    const clean = url.trim();
    if (!isValidLinkUrl(clean)) return text;
    return `<a href="${escapeAttribute(clean)}">${text}</a>`;
  });

  // Inline code
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

  // Blockquotes
  html = html.replace(/^&gt; (.*?)$/gm, "<blockquote><p>$1</p></blockquote>");

  // Lists
  html = html.replace(/^\s*-\s+(.*?)$/gm, "<li>$1</li>");
  html = html.replace(/^\s*\d+\.\s+(.*?)$/gm, "<li>$1</li>");

  html = html
    .split(/\n\n+/)
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";
      if (
        trimmed.startsWith("<h") ||
        trimmed.startsWith("<li") ||
        trimmed.startsWith("<img") ||
        trimmed.startsWith("<blockquote") ||
        trimmed.startsWith("\u0000CODE_BLOCK_")
      ) {
        return trimmed;
      }
      return `<p>${trimmed.replace(/\n/g, "<br/>")}</p>`;
    })
    .join("\n");

  codeBlocks.forEach((block, index) => {
    html = html.replace(`\u0000CODE_BLOCK_${index}\u0000`, block);
  });

  return html;
}
