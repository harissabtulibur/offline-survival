import { CATEGORIES } from './categories';
import { ARTICLE_CATALOG, CATEGORY_STATS } from './catalog';
import {
  ArticleAuditRecord,
  ArticleSectionContent,
  NormalizedCategory,
} from '../types/survival';

export interface CategoryOverlapGroup {
  id: string;
  topic: string;
  categoryIds: number[];
  reason: string;
  recommendation: string;
}

function normalizeCatName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\b(nusantara|indonesia|tropis|lokal|wikipedia|atlas|ensiklopedia|dasar|lanjutan)\b/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeCategory(name: string): string[] {
  const stop = new Set([
    'dan',
    'untuk',
    'di',
    'yang',
    'pada',
    'dari',
    'ke',
    'dalam',
    'serta',
    'flora',
    'fauna',
    'nusantara',
    'indonesia',
    'tropis',
    'wikipedia',
    'atlas',
  ]);
  return normalizeCatName(name)
    .split(' ')
    .filter((w) => w.length >= 4 && !stop.has(w));
}

// Compute real overlapping category pairs/clusters from the 370 categories
export const CATEGORY_OVERLAP_MAP: Map<number, number[]> = new Map();
export const CATEGORY_OVERLAPS: CategoryOverlapGroup[] = (() => {
  const overlaps: CategoryOverlapGroup[] = [];
  const tokenToCatIds = new Map<string, number[]>();

  for (const cat of CATEGORIES) {
    const tokens = tokenizeCategory(cat.name);
    for (const tok of tokens) {
      const list = tokenToCatIds.get(tok) ?? [];
      if (!list.includes(cat.id)) list.push(cat.id);
      tokenToCatIds.set(tok, list);
    }
  }

  // Group categories that share significant domain keywords across Survival (<=300) and Wiki (>=301) or within groups
  const seenPairs = new Set<string>();
  for (let i = 0; i < CATEGORIES.length; i++) {
    const a = CATEGORIES[i];
    const tokA = new Set(tokenizeCategory(a.name));
    if (tokA.size === 0) continue;

    for (let j = i + 1; j < CATEGORIES.length; j++) {
      const b = CATEGORIES[j];
      const tokB = tokenizeCategory(b.name);
      const shared = tokB.filter((t) => tokA.has(t));
      const sameNorm = normalizeCatName(a.name) === normalizeCatName(b.name);

      if (sameNorm || shared.length >= 2) {
        const key = `${a.id}-${b.id}`;
        if (seenPairs.has(key)) continue;
        seenPairs.add(key);

        const listA = CATEGORY_OVERLAP_MAP.get(a.id) ?? [];
        if (!listA.includes(b.id)) listA.push(b.id);
        CATEGORY_OVERLAP_MAP.set(a.id, listA);

        const listB = CATEGORY_OVERLAP_MAP.get(b.id) ?? [];
        if (!listB.includes(a.id)) listB.push(a.id);
        CATEGORY_OVERLAP_MAP.set(b.id, listB);

        overlaps.push({
          id: `ov-${a.id}-${b.id}`,
          topic: sameNorm ? a.name : shared.join(' · '),
          categoryIds: [a.id, b.id],
          reason: sameNorm
            ? `Nama kategori ternormalisasi identik ("${a.name}" vs "${b.name}")`
            : `Tumpang tindih topik pada kata kunci: ${shared.join(', ')}`,
          recommendation:
            'Pertahankan ID artikel yang ada sambil menautkan kedua kategori sebagai alias/relasi silang agar pencarian & direktori tetap menyatu.',
        });
      }
    }
  }

  return overlaps;
})();

const CATEGORY_ALIASES = new Map<number, string[]>([
  [1, ['Sumber Air', 'Panen Hujan', 'Hidrologi Dasar']],
  [2, ['Filtrasi Air', 'Disinfeksi Air', 'SODIS', 'Bio-pasir']],
  [11, ['Mikologi', 'Fungi Pangan', 'Jamur Beracun']],
  [12, ['P3K', 'Pertolongan Pertama', 'Medis Lapangan']],
  [17, ['PLTS', 'Fotovoltaik', 'Energi Matahari']],
  [25, ['Radio Darurat', 'VHF', 'HF', 'Komunikasi Off-Grid']],
  [28, ['Mitigasi Bencana', 'Gempa', 'Tsunami', 'Banjir']],
]);

export const ALL_NORMALIZED_DOMAINS = [
  'Semua',
  'Air & Pangan',
  'Botani & Medis',
  'Flora',
  'Fauna',
  'Energi & Teknik',
  'Konstruksi & Perkakas',
  'Navigasi & Alam',
  'Bencana & Keselamatan',
  'Sains & Literasi',
  'Masyarakat & Ekonomi',
] as const;

export function buildNormalizedCategories(
  generatedArticles: Map<string, ArticleSectionContent>,
  auditRecords: Map<string, ArticleAuditRecord>
): NormalizedCategory[] {
  return CATEGORIES.map((cat) => {
    const items = CATEGORY_STATS.get(cat.id)?.items ?? [];
    let verifiedCount = 0;
    let needsCorrectionCount = 0;
    let needsSourceCount = 0;
    let duplicateCount = 0;
    let incompleteCount = 0;

    for (const item of items) {
      const audit = auditRecords.get(item.id);
      const art = generatedArticles.get(item.id);
      const status = audit?.status ?? art?.verificationStatus ?? item.imageRecord?.verificationStatus ?? 'NOT_CHECKED';

      if (status === 'VERIFIED') verifiedCount++;
      else if (status === 'NEEDS_CORRECTION' || status === 'IMAGE_MISMATCH' || status === 'BROKEN_LINK') {
        needsCorrectionCount++;
      } else if (status === 'NEEDS_SOURCE' || status === 'IMAGE_MISSING') {
        needsSourceCount++;
      } else if (status === 'DUPLICATE') {
        duplicateCount++;
      } else if (status === 'INCOMPLETE' || !art) {
        incompleteCount++;
      }
    }

    const baseAliases = CATEGORY_ALIASES.get(cat.id) ?? [];
    const autoAlias = cat.isWikiAtlas
      ? ['Wikipedia Spesies', cat.group === 'Flora' ? 'Botani Nusantara' : 'Zoologi Nusantara']
      : [];

    return {
      id: cat.id,
      name: cat.name,
      normalizedName: cat.name.trim(),
      domain: cat.group,
      description: cat.description,
      aliases: Array.from(new Set([...baseAliases, ...autoAlias])),
      overlappingCategoryIds: CATEGORY_OVERLAP_MAP.get(cat.id) ?? [],
      articleCount: items.length,
      verifiedCount,
      needsCorrectionCount,
      needsSourceCount,
      duplicateCount,
      incompleteCount,
      isWikiAtlas: cat.isWikiAtlas,
    };
  });
}
