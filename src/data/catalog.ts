import { CATEGORIES } from './categories';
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
import { ArticleCatalogItem } from '../types/survival';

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
];

const categoryMap = new Map(CATEGORIES.map((c) => [c.id, c]));

export const ARTICLE_CATALOG: ArticleCatalogItem[] = RAW_ALL.map(
  ([id, categoryId, title, summary, difficulty, riskLevel, keywords]) => {
    const cat = categoryMap.get(categoryId)!;
    const numericId = parseInt(id, 10);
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
      batchNumber: Math.ceil(numericId / 30),
      diagramType: cat.diagramType,
      localImage: cat.localImage,
    };
  }
);

export const ARTICLE_BY_ID = new Map(ARTICLE_CATALOG.map((item) => [item.id, item]));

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
];

export const POPULAR_ARTICLE_IDS = [
  '0002',
  '0032',
  '0332',
  '0512',
  '2791',
  '3271',
];

export const RECOMMENDED_ARTICLE_IDS = [
  '0034',
  '0062',
  '0241',
  '1501',
  '2431',
  '3421',
];

