import { ARTICLE_BY_ID, ARTICLE_CATALOG, CATEGORY_STATS } from '../data/catalog';
import { CATEGORIES, PHOTO_ASSET_INFO } from '../data/categories';
import { ArticleSectionContent, BatchCheckpoint, StorageReport } from '../types/survival';
import { compileArticleContent } from './articleEngine';

const DB_NAME = 'offline_survival_internet_db';
const DB_VERSION = 1;
const STORE_ARTICLES = 'articles';
const STORE_META = 'meta';

const MAX_8GB_BYTES = 8 * 1024 * 1024 * 1024; // 8 GB

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_ARTICLES)) {
        db.createObjectStore(STORE_ARTICLES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// Memory fallback if IndexedDB is blocked in strict sandbox
const memoryArticles = new Map<string, ArticleSectionContent>();
let memoryCheckpoint: BatchCheckpoint | null = null;

export async function getAllGeneratedArticles(): Promise<Map<string, ArticleSectionContent>> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_ARTICLES, 'readonly');
      const store = tx.objectStore(STORE_ARTICLES);
      const req = store.getAll();
      req.onsuccess = () => {
        const map = new Map<string, ArticleSectionContent>();
        for (const row of req.result as ArticleSectionContent[]) {
          map.set(row.id, row);
        }
        resolve(map);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return new Map(memoryArticles);
  }
}

export async function saveArticlesBatch(articles: ArticleSectionContent[]): Promise<void> {
  for (const a of articles) {
    memoryArticles.set(a.id, a);
  }
  try {
    const db = await openDb();
    const chunkSize = 1000;
    for (let i = 0; i < articles.length; i += chunkSize) {
      const slice = articles.slice(i, i + chunkSize);
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_ARTICLES, 'readwrite');
        const store = tx.objectStore(STORE_ARTICLES);
        for (const a of slice) {
          store.put(a);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }
  } catch {
    // Fallback already stored in memoryArticles
  }
}

export async function clearAllGeneratedArticles(): Promise<void> {
  memoryArticles.clear();
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_ARTICLES, STORE_META], 'readwrite');
      tx.objectStore(STORE_ARTICLES).clear();
      tx.objectStore(STORE_META).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    memoryCheckpoint = null;
  }
}

export function buildCheckpointFromArticles(
  articlesMap: Map<string, ArticleSectionContent>,
  failedIds: { id: string; reason: string }[] = [],
  status: BatchCheckpoint['status'] = 'paused',
  lastBatchNumber?: number
): BatchCheckpoint {
  const completedIds = Array.from(articlesMap.keys()).sort();
  const completedSet = new Set(completedIds);

  const completedCategoryIds = CATEGORIES.filter((cat) => {
    const catItems = CATEGORY_STATS.get(cat.id)?.items ?? [];
    return catItems.length > 0 && catItems.every((item) => completedSet.has(item.id));
  }).map((c) => c.id);

  const highestBatch =
    lastBatchNumber ??
    completedIds.reduce((max, id) => {
      const b = ARTICLE_BY_ID.get(id)?.batchNumber ?? 1;
      return b > max ? b : max;
    }, 0);

  const finalStatus: BatchCheckpoint['status'] =
    completedIds.length >= ARTICLE_CATALOG.length ? 'completed' : status;

  const uniqueImageCount = new Set([
    ...Object.keys(PHOTO_ASSET_INFO),
    ...CATEGORIES.map((c) => c.localImage),
  ]).size;

  return {
    totalArticles: ARTICLE_CATALOG.length,
    completedIds,
    failedIds,
    downloadedImagesCount: uniqueImageCount,
    completedCategoryIds,
    lastBatchNumber: highestBatch,
    status: finalStatus,
    updatedAt: new Date().toISOString(),
  };
}

export async function loadCheckpoint(): Promise<BatchCheckpoint | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get('checkpoint');
      req.onsuccess = () => resolve(req.result?.value ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return memoryCheckpoint;
  }
}

export async function saveCheckpoint(checkpoint: BatchCheckpoint): Promise<void> {
  memoryCheckpoint = checkpoint;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put({ key: 'checkpoint', value: checkpoint });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // memory fallback
  }
}

export async function initializeLibraryStorage(
  seedMode: 'all' | 'batch1' = 'all'
): Promise<{
  articles: Map<string, ArticleSectionContent>;
  checkpoint: BatchCheckpoint;
}> {
  let articles = await getAllGeneratedArticles();
  let checkpoint = await loadCheckpoint();

  let alreadyUpgradedFull = false;
  try {
    alreadyUpgradedFull = localStorage.getItem('osi_v6_13200') === '1';
  } catch {
    alreadyUpgradedFull = false;
  }

  const shouldUpgradeToFullCatalog =
    seedMode === 'all' &&
    !alreadyUpgradedFull &&
    articles.size < ARTICLE_CATALOG.length;

  // Seed articles automatically on first visit (or upgrade previous cached sets to 13.200 articles)
  if ((articles.size === 0 && !checkpoint) || shouldUpgradeToFullCatalog) {
    const seedItems =
      seedMode === 'batch1'
        ? CATEGORY_STATS.get(1)?.items ?? ARTICLE_CATALOG.slice(0, 30)
        : ARTICLE_CATALOG;
    const compiledSeed = seedItems.map((item) =>
      compileArticleContent(item, seedMode === 'batch1' ? 'preloaded' : 'offline-engine')
    );
    await saveArticlesBatch(compiledSeed);
    articles = new Map(compiledSeed.map((a) => [a.id, a]));
    checkpoint = buildCheckpointFromArticles(
      articles,
      [],
      seedMode === 'batch1' ? 'paused' : 'completed',
      seedMode === 'batch1' ? 1 : CATEGORIES.length
    );
    await saveCheckpoint(checkpoint);
    try {
      localStorage.setItem('osi_v6_13200', '1');
    } catch {
      // ignore
    }
  } else if (!checkpoint) {
    checkpoint = buildCheckpointFromArticles(articles, [], 'paused');
    await saveCheckpoint(checkpoint);
  }

  return { articles, checkpoint };
}

export function calculateStorageReport(
  articles: Map<string, ArticleSectionContent>
): StorageReport {
  let articlesHtmlBytes = 0;
  for (const a of articles.values()) {
    articlesHtmlBytes += a.byteSize || new TextEncoder().encode(a.htmlBody).length;
  }

  // Approximate real byte sizes of catalog metadata & bundled local assets
  const catalogJsonBytes = new TextEncoder().encode(
    JSON.stringify(ARTICLE_CATALOG)
  ).length;
  const svgPlateCount = CATEGORIES.filter((c) => c.localImage.endsWith('.svg')).length;
  const photoAssetCount = Object.keys(PHOTO_ASSET_INFO).length;
  const localImagesBytes = photoAssetCount * 900 * 1024 + svgPlateCount * 4500;
  const appAssetsBytes = 320 * 1024; // CSS/JS/Icons bundled offline
  const totalBytes =
    articlesHtmlBytes + catalogJsonBytes + localImagesBytes + appAssetsBytes;

  const avgArticleBytes =
    articles.size > 0 ? Math.round(articlesHtmlBytes / articles.size) : 8000;
  const estimatedFullBytes =
    avgArticleBytes * ARTICLE_CATALOG.length +
    catalogJsonBytes +
    localImagesBytes +
    appAssetsBytes;

  return {
    totalBytes,
    maxBytes: MAX_8GB_BYTES,
    percentUsed: (totalBytes / MAX_8GB_BYTES) * 100,
    articlesHtmlBytes,
    catalogJsonBytes,
    localImagesBytes,
    appAssetsBytes,
    articleCountGenerated: articles.size,
    estimatedFullBytes,
  };
}
