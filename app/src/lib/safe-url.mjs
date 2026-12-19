/** @param {unknown} value @returns {string | undefined} */
export function sanitizeHttpUrl(value) {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value.trim())) return undefined;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    url.username = "";
    url.password = "";
    if (/(token|key|secret|auth|sig|session|password)/i.test(url.hash)) url.hash = "";
    return url.toString();
  } catch { return undefined; }
}

/** @param {string} text @param {(string | undefined)[]} secrets */
export function redactSecretText(text, secrets) {
  let result = text.replace(/Bearer\s+[^\s"',;]+/gi, "Bearer [REDACTED]");
  for (const secret of secrets) if (secret?.trim()) result = result.split(secret).join("[REDACTED]");
  return result;
}

/** @param {unknown} value @param {(string | undefined)[]} secrets @returns {unknown} */
export function redactUpstreamPayload(value, secrets) {
  if (typeof value === "string") return redactSecretText(value, secrets);
  if (Array.isArray(value)) return value.map((item) => redactUpstreamPayload(item, secrets));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !/^(?:authorization|proxy-authorization|headers|api[_-]?key|access[_-]?token|refresh[_-]?token|password|secret|cookie|set-cookie)$/i.test(key))
    .map(([key, item]) => [key, redactUpstreamPayload(item, secrets)]));
  return value;
}
