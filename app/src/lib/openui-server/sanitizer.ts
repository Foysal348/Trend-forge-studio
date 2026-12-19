/**
 * OpenUI Lang output sanitizer guarding known OpenUI parser issues:
 * - #1945: Non-breaking spaces (\u00A0, \u202F) break tokenizer
 * - #1925: Stray markdown triple-backtick fences around OpenUI Lang
 * - #1978: Model preamble commentary before the first OpenUI statement
 * - #1980: Unbounded response length / cyclic expansion guard
 */

export const MAX_OPENUI_OUTPUT_CHARS = 32_000;

const OPENUI_STATEMENT_REGEX = /^[A-Za-z_][A-Za-z0-9_]*\s*=\s*[A-Za-z_][A-Za-z0-9_]*\s*\(/;

/**
 * Lightweight chunk-level normalization safe to run during streaming.
 */
export function sanitizeOpenUIChunk(chunk: string): string {
  return chunk
    .replace(/[\u00A0\u202F\u2007]/g, " ")
    .replace(/\uFEFF/g, "");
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

  // 4. Trim and cap length on a clean line boundary (#1980)
  cleaned = cleaned.trim();
  if (cleaned.length > MAX_OPENUI_OUTPUT_CHARS) {
    const truncated = cleaned.slice(0, MAX_OPENUI_OUTPUT_CHARS);
    const lastNewline = truncated.lastIndexOf("\n");
    cleaned = (lastNewline > 0 ? truncated.slice(0, lastNewline) : truncated).trimEnd();
  }

  return cleaned;
}
