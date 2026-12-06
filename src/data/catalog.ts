import { CATEGORIES, PHOTO_ASSET_INFO, resolvePhotoForCategory } from './categories';
import { CATALOG_Q1, RawCatalogTuple } from './catalogQ1';
import { CATALOG_Q2 } from './catalogQ2';
import { CATALOG_Q3 } from './catalogQ3';
import { CATALOG_Q4 } from './catalogQ4';
import { CATALOG_Q5 } from './catalogQ5';
import { CATALOG_Q6 } from './catalogQ6';
import { CATALOG_Q6B } from './catalogQ6b';
import { CATALOG_Q7A } from './catalogQ7a';
import { CATALOG_Q7B } from './catalogQ7b';
import { CATALOG_Q8A } from './catalogQ8a';
import { CATALOG_Q8B } from './catalogQ8b';
import { CATALOG_Q9A } from './catalogQ9a';
import { CATALOG_Q9B } from './catalogQ9b';
import { CATALOG_Q10A } from './catalogQ10a';
import { CATALOG_Q10B } from './catalogQ10b';
import { CATALOG_FLORA } from './catalogFlora';
import { CATALOG_FAUNA } from './catalogFauna';
import { CATALOG_FLORA_2 } from './catalogFlora2';
import { CATALOG_FAUNA_2 } from './catalogFauna2';
import { CATALOG_WIKI_FLORA, WIKI_FLORA_META } from './catalogWikiFlora';
import { CATALOG_WIKI_FAUNA, WIKI_FAUNA_META } from './catalogWikiFauna';
import { ArticleCatalogItem, WikiSpeciesMeta } from '../types/survival';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
}

const RAW_ALL: RawCatalogTuple[] = [
  ...CATALOG_Q1,
  ...CATALOG_Q2,
  ...CATALOG_Q3,
  ...CATALOG_Q4,
  ...CATALOG_Q5,
  ...CATALOG_Q6,
  ...CATALOG_Q6B,
  ...CATALOG_Q7A,
  ...CATALOG_Q7B,
  ...CATALOG_Q8A,
  ...CATALOG_Q8B,
  ...CATALOG_Q9A,
  ...CATALOG_Q9B,
  ...CATALOG_Q10A,
  ...CATALOG_Q10B,
  ...CATALOG_FLORA,
  ...CATALOG_FAUNA,
  ...CATALOG_FLORA_2,
  ...CATALOG_FAUNA_2,
  ...CATALOG_WIKI_FLORA,
  ...CATALOG_WIKI_FAUNA,
];

const WIKI_META_BY_ID = new Map<string, WikiSpeciesMeta>([
  ...WIKI_FLORA_META.entries(),
  ...WIKI_FAUNA_META.entries(),
]);

const categoryMap = new Map(CATEGORIES.map((c) => [c.id, c]));

export const ARTICLE_CATALOG: ArticleCatalogItem[] = RAW_ALL.map(
  ([id, categoryId, title, summary, difficulty, riskLevel, keywords]) => {
    const cat = categoryMap.get(categoryId)!;
    const numericId = parseInt(id, 10);
    const hasSvg = cat.localImage.endsWith('.svg');
    const isJpgCat = cat.localImage.endsWith('.jpg');
    const wikiMeta = WIKI_META_BY_ID.get(id);

    // Target 60%–80% photo/AI image coverage across all 13,200 articles:
    // - 100% of Wikipedia Flora & Fauna articles (categories 301–370 = 4,200 articles)
    // - 60% of categories 1–300 (5,400+ articles), preserving SVG plates alongside them
    const includePhoto = categoryId >= 301 || isJpgCat || numericId % 5 < 3;
    const photoInfo = includePhoto
      ? isJpgCat && PHOTO_ASSET_INFO[cat.localImage]
        ? PHOTO_ASSET_INFO[cat.localImage]
        : resolvePhotoForCategory(cat)
      : undefined;

    return {
      id,
      numericId,
      categoryId,
      categoryName: cat.name,
      categorySlug: cat.slug,
      title,
      slug: `${id}-${slugify(title)}`,
      summary,
      difficulty,
      riskLevel,
      keywords,
      batchNumber: categoryId,
      diagramType: cat.diagramType,
      localImage: cat.localImage,
      svgImage: hasSvg ? cat.localImage : undefined,
      photoImage: photoInfo?.path,
      photoOrigin: photoInfo?.origin,
      photoSource: photoInfo?.source,
      wikiMeta,
    };
  }
);

export const ARTICLE_BY_ID = new Map(ARTICLE_CATALOG.map((item) => [item.id, item]));

export interface CategoryStats {
  categoryId: number;
  count: number;
  startId: string;
  endId: string;
  items: ArticleCatalogItem[];
}

export const CATEGORY_STATS = new Map<number, CategoryStats>();
for (const item of ARTICLE_CATALOG) {
  let entry = CATEGORY_STATS.get(item.categoryId);
  if (!entry) {
    entry = {
      categoryId: item.categoryId,
      count: 0,
      startId: item.id,
      endId: item.id,
      items: [],
    };
    CATEGORY_STATS.set(item.categoryId, entry);
  }
  entry.count += 1;
  entry.endId = item.id;
  entry.items.push(item);
}

export const FEATURED_ARTICLE_IDS = [
  '0001',
  '0002',
  '0031',
  '0331',
  '0511',
  '0812',
  '1471',
  '1801',
  '2101',
  '2821',
  '3062',
  '3571',
  '3631',
  '4801',
  '6001',
  '6301',
  '7501',
];

export const POPULAR_ARTICLE_IDS = [
  '0002',
  '0032',
  '0332',
  '0512',
  '2791',
  '3271',
  '6001',
  '7501',
];

export const RECOMMENDED_ARTICLE_IDS = [
  '0034',
  '0062',
  '0241',
  '1501',
  '2431',
  '3421',
];

