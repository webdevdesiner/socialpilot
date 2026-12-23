export function normalizeText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
}

export function parseKeywords(csv: string | null | undefined): string[] {
  if (!csv?.trim()) return [];
  return csv
    .split(',')
    .map((k) => normalizeText(k))
    .filter(Boolean);
}

export function matchesKeywords(text: string, keywords: string[]): boolean {
  if (keywords.length === 0) return true;
  const normalized = normalizeText(text);
  return keywords.some((kw) => normalized.includes(kw));
}