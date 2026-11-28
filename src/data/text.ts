/**
 * Canonical form of a source text. All character offsets in the project
 * (chunks, evidence spans) refer to text in this form, so the same file
 * gives the same offsets on every OS and editor.
 *
 *   - a leading byte-order mark is removed
 *   - CRLF and lone CR line endings become LF
 *   - Unicode is normalised to NFC (e.g. "ş" is one code unit, not "s" + cedilla)
 *
 * Dependency-free on purpose: scripts/sync-eval-offsets.ts imports it under
 * plain Node.
 */
export function canonicalizeSourceText(raw: string): string {
  return raw.replace(/^﻿/, '').replace(/\r\n?/g, '\n').normalize('NFC');
}
