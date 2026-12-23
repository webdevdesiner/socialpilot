import { describe, expect, it } from 'vitest';
import { matchesKeywords, normalizeText } from '../lib/keywords.js';

describe('keywords', () => {
  it('normalizes accents and case', () => {
    expect(normalizeText('Orçamento')).toBe('orcamento');
  });

  it('matches keyword in message', () => {
    expect(matchesKeywords('Quanto custa o site?', ['preco', 'quanto custa'])).toBe(true);
  });

  it('does not match unrelated text', () => {
    expect(matchesKeywords('bom dia', ['orcamento'])).toBe(false);
  });
});