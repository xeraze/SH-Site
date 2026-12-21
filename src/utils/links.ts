const BASE = import.meta.env.BASE_URL;

export function hrefFor(to: string): string {
  const base = BASE.endsWith("/") ? BASE.slice(0, -1) : BASE;
  if (to === "/") return base || "/";
  return base + (to.startsWith("/") ? to : `/${to}`);
}

/** Схеми, які дозволено відкривати як посилання. */
const SAFE_SCHEMES = ["http:", "https:", "mailto:", "tel:"];

/**
 * Перевіряє адресу перед тим, як віддати її в href. Дозволені http/https,
 * mailto, tel і відносні адреси; `javascript:`, `data:` та інші схеми
 * відкидаються (повертається null — рендеримо текстом, без посилання).
 * Схема шукається в очищеному від пробілів і керуючих символів рядку:
 * браузер теж ігнорує їх при розпізнаванні `java\tscript:`.
 */
export function safeHref(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  // Прибираємо пробіли та керуючі символи лише для перевірки схеми:
  // браузер теж ігнорує їх, розпізнаючи `java\tscript:`.
  const probe = [...value]
    .filter((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      return code > 0x20 && !(code >= 0x7f && code <= 0x9f);
    })
    .join("");
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(probe)) return value;
  try {
    const url = new URL(value);
    return SAFE_SCHEMES.includes(url.protocol) ? value : null;
  } catch {
    return null;
  }
}
