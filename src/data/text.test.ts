import { describe, expect, it } from 'vitest';
import { canonicalizeSourceText } from './text';

describe('canonicalizeSourceText', () => {
  it('converts CRLF and lone CR line endings to LF', () => {
    expect(canonicalizeSourceText('a\r\nb\rc\nd')).toBe('a\nb\nc\nd');
  });

  it('removes a leading byte-order mark only', () => {
    expect(canonicalizeSourceText('﻿bal')).toBe('bal');
    expect(canonicalizeSourceText('a﻿b')).toBe('a﻿b');
  });

  it('normalises decomposed Turkish letters to NFC', () => {
    const decomposed = 'ş'.normalize('NFD'); // "s" + combining cedilla
    expect(decomposed.length).toBe(2);
    expect(canonicalizeSourceText(`ba${decomposed}`)).toBe('baş');
    expect(canonicalizeSourceText(`ba${decomposed}`).length).toBe(3);
  });

  it('leaves canonical text unchanged', () => {
    const text = 'İşçi arılar\nIĞDIR, ılık\n';
    expect(canonicalizeSourceText(text)).toBe(text);
  });
});
