import { CATEGORIES, PHOTO_ASSET_INFO, resolveVerifiedPhotoForArticle } from './categories';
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
import { ArticleCatalogItem, ImageMetadataRecord, WikiSpeciesMeta } from '../types/survival';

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

    // Strict visual verification: ONLY assign a photo if its actual visual subject depicts this object.
    // Never force mismatched species/topic photos (e.g. heron on Komodo).
    const verifiedPhoto = resolveVerifiedPhotoForArticle(cat, title, wikiMeta?.commonName);
    const fallbackJpg = isJpgCat && PHOTO_ASSET_INFO[cat.localImage] && !cat.isWikiAtlas
      ? verifiedPhoto
      : null;
    const photoInfo = verifiedPhoto ?? fallbackJpg;

    const imageRecord: ImageMetadataRecord = photoInfo
      ? {
          imageId: `img-${id}`,
          articleId: id,
          filename: photoInfo.filename,
          objectDepicted: photoInfo.objectDepicted,
          caption: `${title} — ${photoInfo.objectDepicted}`,
          sourceName: photoInfo.source,
          sourcePageUrl: photoInfo.path,
          sourceFileUrl: photoInfo.path,
          creator: photoInfo.creator,
          license: photoInfo.license,
          accessedAt: '2026-12-07',
          imageType: photoInfo.imageType,
          verificationStatus: 'VERIFIED',
          usageNote: photoInfo.usageNote,
          aiPrompt: photoInfo.aiPrompt,
        }
      : {
          imageId: `img-${id}-missing`,
          articleId: id,
          filename: hasSvg ? cat.localImage.split('/').pop() ?? '' : '',
          objectDepicted: wikiMeta
            ? `${wikiMeta.commonName} (${wikiMeta.latinName})`
            : title,
          caption: hasSvg
            ? `Diagram kategori ${cat.name} (foto dokumentasi objek spesifik belum tersedia)`
            : 'Foto dokumentasi objek belum tersedia',
          sourceName: hasSvg ? cat.imageSource : 'Belum Ada Sumber Foto Terverifikasi',
          sourcePageUrl: '',
          sourceFileUrl: hasSvg ? cat.localImage : '',
          creator: hasSvg ? 'Tim Diagram Teknis OSI' : '-',
          license: hasSvg ? cat.imageLicense : '-',
          accessedAt: '2026-12-07',
          imageType: hasSvg ? 'DIAGRAM' : 'UNKNOWN',
          verificationStatus: 'IMAGE_MISSING',
          usageNote:
            'Foto asli objek spesifik belum tersedia; membutuhkan foto terverifikasi (Wikimedia Commons / GBIF / iNaturalist / arsip resmi). Jangan diganti gambar acak.',
        };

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
      imageRecord,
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

