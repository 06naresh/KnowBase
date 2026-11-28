const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "em",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "blockquote",
  "code",
  "pre",
  "h2",
  "h3",
  "h4",
  "a",
]);

const ALLOWED_ATTRIBUTES: Record<string, Set<string>> = {
  a: new Set(["href", "title"]),
};

const REMOVE_ENTIRELY = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "form",
  "input",
  "button",
  "svg",
  "math",
]);

const SAFE_URL_PATTERN = /^(https?:\/\/|mailto:)/i;

/**
 * Client-side allowlist sanitizer. The backend sanitizes managed content too;
 * this second pass protects against unexpected or legacy stored markup.
 */
export function sanitizeRichHtml(html: string): string {
  if (typeof document === "undefined") {
    return "";
  }

  const template = document.createElement("template");
  template.innerHTML = html;
  const elements = Array.from(template.content.querySelectorAll("*"));

  for (const element of [...elements].reverse()) {
    const tag = element.tagName.toLowerCase();

    if (REMOVE_ENTIRELY.has(tag)) {
      element.remove();
      continue;
    }

    if (!ALLOWED_TAGS.has(tag)) {
      while (element.firstChild) {
        element.parentNode?.insertBefore(element.firstChild, element);
      }
      element.remove();
      continue;
    }

    const allowed = ALLOWED_ATTRIBUTES[tag] ?? new Set<string>();
    for (const attribute of Array.from(element.attributes)) {
      if (!allowed.has(attribute.name.toLowerCase())) {
        element.removeAttribute(attribute.name);
      }
    }

    if (tag === "a") {
      const href = element.getAttribute("href");
      if (!href || !SAFE_URL_PATTERN.test(href.trim())) {
        element.removeAttribute("href");
      } else {
        element.setAttribute("rel", "noopener noreferrer");
      }
    }
  }

  return template.innerHTML;
}
