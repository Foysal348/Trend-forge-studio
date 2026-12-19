// Numeric & Claim Grounding Validator (ported from creatorrevenue-ai/backend/app/agents/grounding.py)
// Guards OpenUI #959: verifies every number in LLM output against live Monid scan/margin inputs.

export interface GroundingResult {
  grounded: boolean;
  checkedNumbers: number;
  ungroundedNumbers: number[];
  bannedTermsFound: string[];
  summary: string;
}

const CONTEXT_NUMBER_RE = /(?<![\w.])(-?\d[\d,]*(?:\.\d+)?|-?\.\d+)/g;
const TEXT_NUMBER_RE =
  /(?<![\w.#])(?:(-\s*\$|\$\s*-|-|\$)\s*)?(\d[\d,]*(?:\.\d+)?|\.\d+)(%)?(?![A-Za-z0-9_.])/g;
const URL_RE = /https?:\/\/[^\s"'<>)\]]+/gi;
const HEX_COLOR_RE = /#[0-9a-fA-F]{3,8}\b/g;
const DURATION_RE = /\b\d{1,3}(?:-\d{1,3})?(?:s|sec|secs|ms)\b/gi;
const REL_TOLERANCE = 0.05;
const ABS_TOLERANCE = 0.01;
const SMALL_COUNT_MAX = 10;

const BANNED_SPECULATIVE_TERMS = [
  "guaranteed profit",
  "guaranteed winner",
  "risk-free",
  "100% certain",
  "fake review",
  "buy box guaranteed",
] as const;

interface ExtractedNumber {
  value: number;
  isPercent: boolean;
  isCurrency: boolean;
}

function collectNumbersFromContext(value: unknown, out: Set<number>): void {
  if (typeof value === "number" && Number.isFinite(value)) {
    out.add(value);
    return;
  }
  if (typeof value === "string") {
    for (const match of value.matchAll(CONTEXT_NUMBER_RE)) {
      const parsed = Number(match[1].replace(/,/g, ""));
      if (Number.isFinite(parsed)) {
        out.add(parsed);
      }
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectNumbersFromContext(item, out);
    }
    return;
  }
  if (value && typeof value === "object") {
    for (const v of Object.values(value as Record<string, unknown>)) {
      collectNumbersFromContext(v, out);
    }
  }
}

function matchesAllowedRef(abs: number, allowed: Set<number>): boolean {
  for (const ref of allowed) {
    if (Math.abs(abs - ref) <= ABS_TOLERANCE) return true;
    if (ref !== 0 && Math.abs(abs - ref) / Math.abs(ref) <= REL_TOLERANCE) return true;
  }
  return false;
}

function isNumberAllowed(
  item: ExtractedNumber,
  allowed: Set<number>
): boolean {
  const abs = item.value;
  // Small integer counts (0..10), common structural numbers (30, 100, 500), or calendar years (2020..2035)
  if (!item.isCurrency && !item.isPercent && Number.isInteger(abs) && abs >= 0 && abs <= SMALL_COUNT_MAX) return true;
  if (!item.isCurrency && !item.isPercent && (abs === 100 || abs === 500 || abs === 30)) return true;
  if (!item.isPercent && !item.isCurrency && Number.isInteger(abs) && abs >= 2020 && abs <= 2035) {
    return true;
  }
  if (matchesAllowedRef(abs, allowed)) return true;
  if (item.isPercent && matchesAllowedRef(abs / 100, allowed)) return true;
  return false;
}

function extractNumbersFromText(text: string): ExtractedNumber[] {
  // Strip URLs, hex colors, and benign duration tokens (e.g. 30s, 4-12s, 15sec)
  const scrubbed = text
    .replace(URL_RE, " ")
    .replace(HEX_COLOR_RE, " ")
    .replace(DURATION_RE, " ");

  const extracted: ExtractedNumber[] = [];
  for (const match of scrubbed.matchAll(TEXT_NUMBER_RE)) {
    const prefix = match[1] ?? "";
    const digits = match[2];
    const isPercent = match[3] === "%";
    const magnitude = Number(digits.replace(/,/g, ""));
    if (!Number.isFinite(magnitude)) continue;

    // Only treat leading '-' as negative if not attached to a preceding word (e.g., sku-123)
    const matchIndex = match.index ?? 0;
    const prevChar = matchIndex > 0 ? scrubbed[matchIndex - 1] : "";
    const isNegative =
      prefix.includes("-") && !/[A-Za-z0-9_]/.test(prevChar);
    const value = isNegative && magnitude !== 0 ? -magnitude : magnitude;
    extracted.push({ value, isPercent, isCurrency: prefix.includes("$") });
  }
  return extracted;
}

export function validateGrounding(
  llmText: string,
  context: unknown
): GroundingResult {
  const allowed = new Set<number>();
  collectNumbersFromContext(context, allowed);

  const lower = llmText.toLowerCase();
  let contextLower = "";
  try {
    contextLower = JSON.stringify(context ?? "").toLowerCase();
  } catch {
    contextLower = "";
  }

  const bannedTermsFound = BANNED_SPECULATIVE_TERMS.filter(
    (term) => lower.includes(term) && !contextLower.includes(term)
  );

  const extracted = extractNumbersFromText(llmText);

  const ungroundedNumbers: number[] = [];
  for (const item of extracted) {
    if (!isNumberAllowed(item, allowed)) ungroundedNumbers.push(item.value);
  }

  const grounded =
    ungroundedNumbers.length === 0 && bannedTermsFound.length === 0;

  const summary = grounded
    ? `Verified grounded (${extracted.length} numeric values checked within 5% tolerance of live Monid data).`
    : [
        ungroundedNumbers.length > 0
          ? `Flagged ${ungroundedNumbers.length} ungrounded number(s): ${ungroundedNumbers.slice(0, 4).join(", ")}`
          : null,
        bannedTermsFound.length > 0
          ? `Blocked speculative claim(s): ${bannedTermsFound.join(", ")}`
          : null,
      ]
        .filter(Boolean)
        .join(" · ");

  return {
    grounded,
    checkedNumbers: extracted.length,
    ungroundedNumbers,
    bannedTermsFound,
    summary,
  };
}
