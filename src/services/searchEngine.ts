import { ARTICLE_CATALOG } from '../data/catalog';
import { ArticleCatalogItem, ArticleSectionContent, DifficultyLevel, RiskLevel } from '../types/survival';

export type SearchScope = 'all' | 'wiki-flora' | 'wiki-fauna' | 'survival';

export interface SearchQueryOptions {
  query: string;
  categoryId?: number | 'all';
  scope?: SearchScope;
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



interface IndexedSearchEntry {
  article: ArticleCatalogItem;
  normTitle: string;
  normCategory: string;
  normSummary: string;
  wikiExtra: string;
  titleWords: string[];
  keywordWords: string[];
  catWords: string[];
  summaryWords: string[];
  haystack: string;
}

let cachedSearchIndex: IndexedSearchEntry[] | null = null;

function getSearchIndex(): IndexedSearchEntry[] {
  if (cachedSearchIndex) return cachedSearchIndex;
  cachedSearchIndex = ARTICLE_CATALOG.map((item) => {
    const normTitle = normalizeText(item.title);
    const normCategory = normalizeText(item.categoryName);
    const normSummary = normalizeText(item.summary);
    const wikiExtra = item.wikiMeta
      ? normalizeText(
          `${item.wikiMeta.commonName} ${item.wikiMeta.latinName} ${item.wikiMeta.family} ${item.wikiMeta.habitat} ${item.wikiMeta.distribution}`
        )
      : '';
    const normKeywords = item.keywords.map(normalizeText);
    const titleWords = normTitle.split(' ');
    const summaryWords = normSummary.split(' ');
    const catWords = normCategory.split(' ');
    const keywordWords = [
      ...normKeywords.flatMap((k) => k.split(' ')),
      ...(wikiExtra ? wikiExtra.split(' ') : []),
    ];
    const haystack = `${normTitle} ${normCategory} ${normSummary} ${normKeywords.join(' ')} ${wikiExtra}`;
    return {
      article: item,
      normTitle,
      normCategory,
      normSummary,
      wikiExtra,
      titleWords,
      keywordWords,
      catWords,
      summaryWords,
      haystack,
    };
  });
  return cachedSearchIndex;
}

function fastTokenMatch(
  token: string,
  targetWords: string[],
  allowFuzzy: boolean
): 'exact' | 'prefix' | 'fuzzy' | null {
  if (targetWords.includes(token)) return 'exact';
  if (token.length >= 3 && targetWords.some((w) => w.startsWith(token))) return 'prefix';
  if (allowFuzzy && token.length >= 4) {
    const maxDist = token.length >= 7 ? 2 : 1;
    const firstChar = token[0];
    for (const w of targetWords) {
      if (w.length >= 4 && w[0] === firstChar && editDistance(token, w) <= maxDist) {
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
    scope = 'all',
    difficulty = 'all',
    riskLevel = 'all',
    onlyGenerated = false,
    generatedMap,
    limit = 100,
  } = options;

  const cleanQuery = normalizeText(query);
  const queryTokens = cleanQuery ? cleanQuery.split(' ').filter(Boolean) : [];
  const index = getSearchIndex();

  const results: SearchResultItem[] = [];

  for (const entry of index) {
    const item = entry.article;
    if (categoryId !== 'all' && item.categoryId !== categoryId) continue;
    if (scope === 'wiki-flora' && (item.categoryId < 301 || item.categoryId > 335)) continue;
    if (scope === 'wiki-fauna' && (item.categoryId < 336 || item.categoryId > 370)) continue;
    if (scope === 'survival' && item.categoryId > 300) continue;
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
      if (results.length >= limit * 2) continue;
      continue;
    }

    const isDirectId = item.id === cleanQuery || String(item.numericId) === cleanQuery;
    const hasQuickHit =
      isDirectId ||
      queryTokens.some((t) => entry.haystack.includes(t));

    // Only run fuzzy editDistance fallback on items that don't have an exact substring hit if needed
    const allowFuzzy = !hasQuickHit && queryTokens.length <= 2;

    if (!hasQuickHit && !allowFuzzy && !generated) continue;

    const bodyText = generated
      ? `${generated.basicExplanation.join(' ')} ${generated.toolsAndMaterials.join(' ')}`.toLowerCase()
      : '';

    let totalScore = 0;
    const matchedFields = new Set<string>();
    let matchedTokenCount = 0;

    // Exact title / species equality & prefix boosts (ensures "burung bangau" -> "Burung Bangau" is #1)
    if (cleanQuery.length >= 2) {
      if (entry.normTitle === cleanQuery) {
        totalScore += 500;
        matchedFields.add('Judul Persis');
      } else if (entry.normTitle.startsWith(cleanQuery)) {
        totalScore += 220;
        matchedFields.add('Judul');
      } else if (entry.normTitle.includes(cleanQuery)) {
        totalScore += 90;
        matchedFields.add('Judul');
      } else if (entry.wikiExtra && entry.wikiExtra.includes(cleanQuery)) {
        totalScore += 65;
        matchedFields.add('Taksonomi & Habitat');
      } else if (entry.normCategory.includes(cleanQuery)) {
        totalScore += 30;
        matchedFields.add('Kategori');
      }
    }

    // ID direct lookup ("0032" or "32")
    if (isDirectId) {
      totalScore += 600;
      matchedFields.add('ID Artikel');
      matchedTokenCount = queryTokens.length;
    }

    for (const token of queryTokens) {
      let tokenScore = 0;

      // 1. Title
      const titleMatch = fastTokenMatch(token, entry.titleWords, allowFuzzy);
      if (titleMatch === 'exact') {
        tokenScore += 32;
        matchedFields.add('Judul');
      } else if (titleMatch === 'prefix') {
        tokenScore += 18;
        matchedFields.add('Judul');
      } else if (titleMatch === 'fuzzy') {
        tokenScore += 10;
        matchedFields.add('Judul (Mirip)');
      }

      // 2. Keywords & Taxonomy
      const kwMatch = fastTokenMatch(token, entry.keywordWords, allowFuzzy);
      if (kwMatch === 'exact') {
        tokenScore += 20;
        matchedFields.add('Kata Kunci');
      } else if (kwMatch === 'prefix') {
        tokenScore += 12;
        matchedFields.add('Kata Kunci');
      } else if (kwMatch === 'fuzzy') {
        tokenScore += 7;
        matchedFields.add('Kata Kunci (Mirip)');
      }

      // 3. Category
      if (entry.catWords.includes(token)) {
        tokenScore += 14;
        matchedFields.add('Kategori');
      } else if (token.length >= 3 && entry.catWords.some((w) => w.startsWith(token))) {
        tokenScore += 8;
        matchedFields.add('Kategori');
      }

      // 4. Summary
      if (entry.summaryWords.includes(token)) {
        tokenScore += 10;
        matchedFields.add('Deskripsi');
      } else if (token.length >= 3 && entry.summaryWords.some((w) => w.startsWith(token))) {
        tokenScore += 6;
        matchedFields.add('Deskripsi');
      }

      // 5. Full generated article body (only check if not already scored high or if needed)
      if (bodyText && bodyText.includes(token)) {
        tokenScore += 5;
        matchedFields.add('Isi Artikel');
      }

      if (tokenScore > 0) {
        matchedTokenCount++;
        totalScore += tokenScore;
      }
    }

    // Multi-word bonus when all words appear
    if (matchedTokenCount === queryTokens.length && queryTokens.length > 1) {
      totalScore += 45;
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
