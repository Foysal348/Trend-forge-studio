/**
 * OpenUI Lang output sanitizer guarding known OpenUI parser issues:
 * - #1945: Non-breaking spaces (\u00A0, \u202F) break tokenizer
 * - #1925: Stray markdown triple-backtick fences around OpenUI Lang
 * - #1978: Model preamble commentary before the first OpenUI statement
 * - #1980: Unbounded response length / cyclic expansion guard
 * - #1445: Raw tabs/newlines inside double-quoted string literals break parser
 * - #1531: Incomplete trailing unicode escapes (\u[0-9a-fA-F]{0,3}) crash lexer
 */

export const MAX_OPENUI_OUTPUT_CHARS = 32_000;

const OPENUI_STATEMENT_REGEX = /^[A-Za-z_][A-Za-z0-9_]*\s*=\s*[A-Za-z_][A-Za-z0-9_]*\s*\(/;
const INCOMPLETE_UNICODE_ESCAPE_REGEX = /(^|[^\\])\\u[0-9a-fA-F]{0,3}(?="|$)/g;

/**
 * Escapes raw tabs (\t) and raw newlines (\n, \r) inside double-quoted string literals (#1445).
 */
function escapeControlCharsInQuotedStrings(input: string): string {
  let out = "";
  let inString = false;
  let escaped = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (!inString) {
      if (ch === '"') {
        inString = true;
      }
      out += ch;
      continue;
    }

    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }

    if (ch === "\\") {
      out += ch;
      escaped = true;
    } else if (ch === '"') {
      out += ch;
      inString = false;
    } else if (ch === "\t") {
      out += "\\t";
    } else if (ch === "\n") {
      out += "\\n";
    } else if (ch === "\r") {
      out += "\\n";
    } else {
      out += ch;
    }
  }

  return out;
}

/**
 * Lightweight chunk-level normalization safe to run during streaming.
 */
export function sanitizeOpenUIChunk(chunk: string): string {
  return chunk
    .replace(/[\u00A0\u202F\u2007]/g, " ")
    .replace(/\uFEFF/g, "")
    .replace(INCOMPLETE_UNICODE_ESCAPE_REGEX, "$1");
}

/**
 * Full sanitizer for completed OpenUI Lang output.
 */
export function sanitizeOpenUILang(text: string): string {
  if (!text) return "";

  // 1. Normalize NBSP, narrow NBSP, figure space, BOM, and CRLF (#1945)
  let cleaned = text
    .replace(/\r\n?/g, "\n")
    .replace(/[\u00A0\u202F\u2007]/g, " ")
    .replace(/\uFEFF/g, "");

  // 2. Extract fenced OpenUI block if wrapped in markdown fences (#1925), else strip stray fences
  const fencedBlocks = Array.from(
    cleaned.matchAll(/```[a-zA-Z0-9_-]*[ \t]*\n([\s\S]*?)```/g),
  ).map((m) => m[1] ?? "");

  const openUiBlock = fencedBlocks.find((block) =>
    block.split("\n").some((line) => OPENUI_STATEMENT_REGEX.test(line.trim())),
  );

  if (openUiBlock !== undefined) {
    cleaned = openUiBlock;
  } else {
    cleaned = cleaned
      .replace(/```[a-zA-Z0-9_-]*[ \t]*\n?/g, "")
      .replace(/```/g, "");
  }

  // 3. Strip model preamble notes before the first OpenUI statement (#1978)
  const lines = cleaned.split("\n");
  const firstStatementIdx = lines.findIndex((line) =>
    OPENUI_STATEMENT_REGEX.test(line.trim()),
  );

  if (firstStatementIdx > 0) {
    cleaned = lines.slice(firstStatementIdx).join("\n");
  }

  // 4. Escape raw tabs/newlines inside double-quoted literals (#1445)
  //    and strip incomplete trailing unicode escapes (#1531)
  cleaned = escapeControlCharsInQuotedStrings(cleaned).replace(
    INCOMPLETE_UNICODE_ESCAPE_REGEX,
    "$1",
  );

  // Drop conversational tail after a complete line-oriented assignment.
  const programLines = cleaned.split("\n");
  const lastStatement = programLines.findLastIndex((line) => OPENUI_STATEMENT_REGEX.test(line.trim()));
  if (lastStatement >= 0 && /\)\s*$/.test(programLines[lastStatement])) {
    cleaned = programLines.slice(0, lastStatement + 1).join("\n");
  }

  // 5. Trim and cap length on a clean line boundary (#1980)
  cleaned = cleaned.trim();
  if (cleaned.length > MAX_OPENUI_OUTPUT_CHARS) {
    const truncated = cleaned.slice(0, MAX_OPENUI_OUTPUT_CHARS);
    const lastNewline = truncated.lastIndexOf("\n");
    cleaned = (lastNewline > 0 ? truncated.slice(0, lastNewline) : truncated)
      .trimEnd()
      .replace(INCOMPLETE_UNICODE_ESCAPE_REGEX, "$1");
  }

  return cleaned;
}
