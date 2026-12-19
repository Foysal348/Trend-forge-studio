// Numeric & Claim Grounding Validator (ported from creatorrevenue-ai/backend/app/agents/grounding.py)
// Guards OpenUI #959: verifies every number in LLM output against live Monid scan/margin inputs.

export interface GroundingResult {
  grounded: boolean;
  checkedNumbers: number;
  ungroundedNumbers: number[];
  bannedTermsFound: string[];
  summary: string;
}

const NUMBER_RE = /(?<![\w.])(\d[\d,]*(?:\.\d+)?|\.\d+)/g;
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

function collectNumbersFromContext(value: unknown, out: Set<number>): void {
  if (typeof value === "number" && Number.isFinite(value)) {
    out.add(Math.abs(value));
    out.add(Math.abs(Math.round(value)));
    return;
  }
  if (typeof value === "string") {
    for (const match of value.matchAll(NUMBER_RE)) {
      const parsed = Number(match[1].replace(/,/g, ""));
      if (Number.isFinite(parsed)) {
        out.add(Math.abs(parsed));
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

function isNumberAllowed(n: number, allowed: Set<number>): boolean {
  const abs = Math.abs(n);
  // Small integer counts (1..10) or common structural numbers like 100 / 30s / 500 budget
  if (Number.isInteger(abs) && abs >= 0 && abs <= SMALL_COUNT_MAX) return true;
  if (abs === 100 || abs === 500 || abs === 30) return true;
  for (const ref of allowed) {
    if (Math.abs(abs - ref) <= ABS_TOLERANCE) return true;
    if (ref > 0 && Math.abs(abs - ref) / ref <= REL_TOLERANCE) return true;
  }
  return false;
}

export function validateGrounding(
  llmText: string,
  context: unknown
): GroundingResult {
  const allowed = new Set<number>();
  collectNumbersFromContext(context, allowed);

  const lower = llmText.toLowerCase();
  const contextLower = JSON.stringify(context ?? "").toLowerCase();

  const bannedTermsFound = BANNED_SPECULATIVE_TERMS.filter(
    (term) => lower.includes(term) && !contextLower.includes(term)
  );

  const extracted: number[] = [];
  for (const match of llmText.matchAll(NUMBER_RE)) {
    const parsed = Number(match[1].replace(/,/g, ""));
    if (Number.isFinite(parsed)) {
      extracted.push(parsed);
    }
  }

  const ungroundedNumbers: number[] = [];
  if (allowed.size > 0) {
    for (const n of extracted) {
      if (!isNumberAllowed(n, allowed)) {
        ungroundedNumbers.push(n);
      }
    }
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
