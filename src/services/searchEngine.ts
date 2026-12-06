import { ARTICLE_CATALOG } from '../data/catalog';
import { ArticleCatalogItem, ArticleSectionContent, DifficultyLevel, RiskLevel } from '../types/survival';

export interface SearchQueryOptions {
  query: string;
  categoryId?: number | 'all';
  difficulty?: DifficultyLevel | 'all';
  riskLevel?: RiskLevel | 'all';
  onlyGenerated?: boolean;
  generatedMap?: Map<string, ArticleSectionContent>;
  limit?: number;
}

export interface SearchResultItem {
  article: ArticleCatalogItem;
  score: number;
  isGenerated: boolean;
  matchedFields: string[];
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Fast bounded Levenshtein distance for typo-tolerant Indonesian search
function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 99;
  const m = a.length;
  const n = b.length;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);

  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

function fuzzyTokenMatch(token: string, targetWords: string[]): 'exact' | 'prefix' | 'fuzzy' | null {
  if (targetWords.includes(token)) return 'exact';
  if (token.length >= 3 && targetWords.some((w) => w.startsWith(token))) return 'prefix';
  if (token.length >= 4) {
    const maxDist = token.length >= 7 ? 2 : 1;
    for (const w of targetWords) {
      if (w.length >= 4 && editDistance(token, w) <= maxDist) {
        return 'fuzzy';
      }
    }
  }
  return null;
}

export function searchArticles(options: SearchQueryOptions): SearchResultItem[] {
  const {
    query,
    categoryId = 'all',
    difficulty = 'all',
    riskLevel = 'all',
    onlyGenerated = false,
    generatedMap,
    limit = 100,
  } = options;

  const cleanQuery = normalizeText(query);
  const queryTokens = cleanQuery ? cleanQuery.split(' ').filter(Boolean) : [];

  const results: SearchResultItem[] = [];

  for (const item of ARTICLE_CATALOG) {
    if (categoryId !== 'all' && item.categoryId !== categoryId) continue;
    if (difficulty !== 'all' && item.difficulty !== difficulty) continue;
    if (riskLevel !== 'all' && item.riskLevel !== riskLevel) continue;

    const generated = generatedMap?.get(item.id);
    const isGenerated = Boolean(generated);
    if (onlyGenerated && !isGenerated) continue;

    if (queryTokens.length === 0) {
      results.push({
        article: item,
        score: isGenerated ? 10 : 1,
        isGenerated,
        matchedFields: [],
      });
      continue;
    }

    const normTitle = normalizeText(item.title);
    const normCategory = normalizeText(item.categoryName);
    const normSummary = normalizeText(item.summary);
    const normKeywords = item.keywords.map(normalizeText);
    const titleWords = normTitle.split(' ');
    const summaryWords = normSummary.split(' ');
    const catWords = normCategory.split(' ');
    const keywordWords = normKeywords.flatMap((k) => k.split(' '));
    const bodyText = generated
      ? normalizeText(
          `${generated.basicExplanation.join(' ')} ${generated.toolsAndMaterials.join(' ')} ${generated.executionSteps.map((s) => `${s.heading} ${s.detail}`).join(' ')}`
        )
      : '';

    let totalScore = 0;
    const matchedFields = new Set<string>();
    let matchedTokenCount = 0;

    // Exact phrase boost
    if (cleanQuery.length >= 3) {
      if (normTitle.includes(cleanQuery)) {
        totalScore += 50;
        matchedFields.add('Judul');
      } else if (normCategory.includes(cleanQuery)) {
        totalScore += 30;
        matchedFields.add('Kategori');
      }
    }

    // ID direct lookup ("0032" or "32")
    if (item.id === cleanQuery || String(item.numericId) === cleanQuery) {
      totalScore += 120;
      matchedFields.add('ID Artikel');
      matchedTokenCount = queryTokens.length;
    }

    for (const token of queryTokens) {
      let tokenScore = 0;

      // 1. Title
      const titleMatch = fuzzyTokenMatch(token, titleWords);
      if (titleMatch === 'exact') {
        tokenScore += 24;
        matchedFields.add('Judul');
      } else if (titleMatch === 'prefix') {
        tokenScore += 16;
        matchedFields.add('Judul');
      } else if (titleMatch === 'fuzzy') {
        tokenScore += 10;
        matchedFields.add('Judul (Mirip)');
      }

      // 2. Keywords
      const kwMatch = fuzzyTokenMatch(token, keywordWords);
      if (kwMatch === 'exact') {
        tokenScore += 18;
        matchedFields.add('Kata Kunci');
      } else if (kwMatch === 'prefix') {
        tokenScore += 12;
        matchedFields.add('Kata Kunci');
      } else if (kwMatch === 'fuzzy') {
        tokenScore += 7;
        matchedFields.add('Kata Kunci (Mirip)');
      }

      // 3. Category
      const catMatch = fuzzyTokenMatch(token, catWords);
      if (catMatch) {
        tokenScore += catMatch === 'exact' ? 14 : 8;
        matchedFields.add('Kategori');
      }

      // 4. Summary
      const sumMatch = fuzzyTokenMatch(token, summaryWords);
      if (sumMatch === 'exact') {
        tokenScore += 10;
        matchedFields.add('Deskripsi');
      } else if (sumMatch === 'prefix') {
        tokenScore += 6;
        matchedFields.add('Deskripsi');
      } else if (sumMatch === 'fuzzy') {
        tokenScore += 4;
        matchedFields.add('Deskripsi');
      }

      // 5. Full generated article body
      if (bodyText && bodyText.includes(token)) {
        tokenScore += 7;
        matchedFields.add('Isi Artikel');
      }

      if (tokenScore > 0) {
        matchedTokenCount++;
        totalScore += tokenScore;
      }
    }

    // Multi-word bonus when all words appear
    if (matchedTokenCount === queryTokens.length && queryTokens.length > 1) {
      totalScore += 25;
    }

    if (totalScore > 0) {
      if (isGenerated) totalScore += 3;
      results.push({
        article: item,
        score: totalScore,
        isGenerated,
        matchedFields: Array.from(matchedFields),
      });
    }
  }

  results.sort((a, b) => b.score - a.score || a.article.numericId - b.article.numericId);
  return results.slice(0, limit);
}

export function getRelatedRecommendations(
  article: ArticleCatalogItem,
  limit = 5
): ArticleCatalogItem[] {
  const kw = new Set(article.keywords.map((k) => k.toLowerCase()));
  const scored = ARTICLE_CATALOG.filter((a) => a.id !== article.id).map((candidate) => {
    let score = 0;
    if (candidate.categoryId === article.categoryId) score += 10;
    for (const k of candidate.keywords) {
      if (kw.has(k.toLowerCase())) score += 6;
    }
    return { candidate, score };
  });

  scored.sort((a, b) => b.score - a.score || a.candidate.numericId - b.candidate.numericId);
  return scored.slice(0, limit).map((s) => s.candidate);
}
