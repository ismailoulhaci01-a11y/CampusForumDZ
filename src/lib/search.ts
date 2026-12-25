import type { Question } from '../types/models';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'what', 'how', 'why', 'when',
  'where', 'are', 'was', 'were', 'can', 'could', 'should', 'would', 'into', 'about', 'does',
  'في', 'من', 'على', 'إلى', 'عن', 'مع', 'هذا', 'هذه', 'ذلك', 'تلك', 'التي', 'الذي',
  'كيف', 'لماذا', 'متى', 'أين', 'ما', 'هل', 'كان', 'يكون', 'أن', 'إن', 'أو', 'ثم',
]);

/**
 * Normalizes both English and Arabic text for consistent Firestore token queries
 * and client-side TF-IDF similarity ranking.
 * Strips Arabic diacritics (tashkeel), unifies Alef/Ya/Ta Marbuta variants.
 */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // Arabic diacritics
    .replace(/[إأآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeText(input: string): string[] {
  const normalized = normalizeText(input);
  if (!normalized) return [];
  return normalized
    .split(' ')
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
}

/**
 * Produces up to 20 bounded search tokens stored in Firestore `searchTokens`
 * to support `array-contains` filtering in English and Arabic within Spark limits.
 */
export function buildSearchTokens(title: string, tags: string[], moduleCode: string): string[] {
  const set = new Set<string>();
  const codeNorm = normalizeText(moduleCode);
  if (codeNorm) set.add(codeNorm.slice(0, 48));

  for (const tag of tags) {
    const clean = normalizeText(tag);
    if (clean) set.add(clean.slice(0, 48));
  }

  for (const tok of tokenizeText(title)) {
    set.add(tok.slice(0, 48));
    if (set.size >= 20) break;
  }

  return Array.from(set).slice(0, 20);
}

/**
 * Lightweight, transparent TF-IDF cosine similarity ranker for "Similar Questions"
 * suggestions during the Ask Question flow (optional enhancement preview).
 * Always clearly labeled as suggestions, never as automated answers.
 */
export function rankSimilarQuestions(
  draftTitle: string,
  draftBody: string,
  candidates: Question[],
  maxResults = 4
): Array<{ question: Question; score: number }> {
  const queryTokens = tokenizeText(`${draftTitle} ${draftBody}`);
  if (queryTokens.length === 0 || candidates.length === 0) return [];

  const docs = candidates.map((q) => ({
    question: q,
    tokens: tokenizeText(`${q.title} ${q.body} ${q.tags.join(' ')}`),
  }));

  const docCount = docs.length + 1;
  const df = new Map<string, number>();

  for (const tok of new Set(queryTokens)) {
    df.set(tok, (df.get(tok) ?? 0) + 1);
  }
  for (const d of docs) {
    for (const tok of new Set(d.tokens)) {
      df.set(tok, (df.get(tok) ?? 0) + 1);
    }
  }

  const tfVector = (tokens: string[]): Map<string, number> => {
    const counts = new Map<string, number>();
    for (const tok of tokens) {
      counts.set(tok, (counts.get(tok) ?? 0) + 1);
    }
    const vec = new Map<string, number>();
    const total = tokens.length || 1;
    counts.forEach((count, term) => {
      const idf = Math.log(docCount / (df.get(term) ?? 1)) + 1;
      vec.set(term, (count / total) * idf);
    });
    return vec;
  };

  const cosine = (a: Map<string, number>, b: Map<string, number>): number => {
    let dot = 0;
    let magA = 0;
    let magB = 0;
    a.forEach((val, key) => {
      magA += val * val;
      if (b.has(key)) dot += val * (b.get(key) ?? 0);
    });
    b.forEach((val) => {
      magB += val * val;
    });
    if (magA === 0 || magB === 0) return 0;
    return dot / (Math.sqrt(magA) * Math.sqrt(magB));
  };

  const qVec = tfVector(queryTokens);

  return docs
    .map((d) => ({
      question: d.question,
      score: cosine(qVec, tfVector(d.tokens)),
    }))
    .filter((item) => item.score >= 0.12)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);
}
