import { ARTICLE_BY_ID, ARTICLE_CATALOG, CATEGORY_STATS } from '../data/catalog';
import { CATEGORIES, PHOTO_ASSET_INFO } from '../data/categories';
import {
  AppSettings,
  ArticleAuditRecord,
  ArticleRevision,
  ArticleSectionContent,
  AuditLogEntry,
  BatchCheckpoint,
  BrowserTab,
  StorageReport,
} from '../types/survival';
import { compileArticleContent } from './articleEngine';

const DB_NAME = 'offline_survival_internet_db';
const DB_VERSION = 2;
const STORE_ARTICLES = 'articles';
const STORE_META = 'meta';
const STORE_REVISIONS = 'revisions';
const STORE_AUDIT_RECORDS = 'audit_records';
const STORE_AUDIT_LOGS = 'audit_logs';

const MAX_8GB_BYTES = 8 * 1024 * 1024 * 1024; // 8 GB
const UPGRADE_FLAG_KEY = 'osi_v7_200_audit';
const SETTINGS_STORAGE_KEY = 'osi_app_settings_v2';
const TABS_SESSION_KEY = 'osi_browser_tabs_v2';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: 'light',
  fontSize: 'md',
  fontFamily: 'serif-body',
  paragraphSpacing: 'normal',
  articleWidth: 'standard',
  imageSize: 'medium',
  directoryLayout: 'list',
  density: 'comfortable',
  language: 'id',

  maxTabs: 12,
  restoreTabsOnStartup: true,
  linkBehavior: 'active-tab',
  confirmTabCloseWithDraft: true,

  showReferences: true,
  showRelatedAndBacklinks: true,
  showMetadataPanel: true,
  readingMode: false,
  autosaveDrafts: true,
  confirmUnsavedLeave: true,

  defaultSearchScope: 'all',
  fuzzySearchEnabled: true,
  searchSortBy: 'relevance',
  searchResultLimit: 120,

  showImages: true,
  showImageSource: true,
  showImageLicense: true,
  thumbnailSize: 'md',

  externalStoragePath: 'Documents/OfflineSurvivalInternet/Database',
  androidSafUri: 'content://com.android.externalstorage.documents/tree/primary%3ADownload%2FOfflineSurvival',
  storageWarningThresholdPct: 85,
};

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
      if (!db.objectStoreNames.contains(STORE_REVISIONS)) {
        const revStore = db.createObjectStore(STORE_REVISIONS, { keyPath: 'revisionId' });
        revStore.createIndex('objectId', 'objectId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_AUDIT_RECORDS)) {
        db.createObjectStore(STORE_AUDIT_RECORDS, { keyPath: 'articleId' });
      }
      if (!db.objectStoreNames.contains(STORE_AUDIT_LOGS)) {
        db.createObjectStore(STORE_AUDIT_LOGS, { keyPath: 'logId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// Memory fallback if IndexedDB is blocked in strict sandbox
const memoryArticles = new Map<string, ArticleSectionContent>();
const memoryRevisions = new Map<string, ArticleRevision>();
const memoryAuditRecords = new Map<string, ArticleAuditRecord>();
const memoryAuditLogs: AuditLogEntry[] = [];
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

export async function saveSingleArticle(article: ArticleSectionContent): Promise<void> {
  return saveArticlesBatch([article]);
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

export async function saveArticleRevision(revision: ArticleRevision): Promise<void> {
  memoryRevisions.set(revision.revisionId, revision);
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_REVISIONS, 'readwrite');
      tx.objectStore(STORE_REVISIONS).put(revision);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // memory fallback
  }
}

export async function getArticleRevisions(articleId?: string): Promise<ArticleRevision[]> {
  try {
    const db = await openDb();
    const all: ArticleRevision[] = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_REVISIONS, 'readonly');
      const store = tx.objectStore(STORE_REVISIONS);
      const req = articleId ? store.index('objectId').getAll(articleId) : store.getAll();
      req.onsuccess = () => resolve(req.result as ArticleRevision[]);
      req.onerror = () => reject(req.error);
    });
    return all.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  } catch {
    const all = Array.from(memoryRevisions.values());
    const filtered = articleId ? all.filter((r) => r.objectId === articleId) : all;
    return filtered.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }
}

export async function saveAuditRecord(record: ArticleAuditRecord): Promise<void> {
  memoryAuditRecords.set(record.articleId, record);
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIT_RECORDS, 'readwrite');
      tx.objectStore(STORE_AUDIT_RECORDS).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // memory fallback
  }
}

export async function getAllAuditRecords(): Promise<Map<string, ArticleAuditRecord>> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIT_RECORDS, 'readonly');
      const req = tx.objectStore(STORE_AUDIT_RECORDS).getAll();
      req.onsuccess = () => {
        const map = new Map<string, ArticleAuditRecord>();
        for (const r of req.result as ArticleAuditRecord[]) {
          map.set(r.articleId, r);
        }
        resolve(map);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return new Map(memoryAuditRecords);
  }
}

export async function appendAuditLog(entry: AuditLogEntry): Promise<void> {
  memoryAuditLogs.unshift(entry);
  if (memoryAuditLogs.length > 500) memoryAuditLogs.length = 500;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIT_LOGS, 'readwrite');
      tx.objectStore(STORE_AUDIT_LOGS).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // memory fallback
  }
}

export async function getAuditLogs(limit = 100): Promise<AuditLogEntry[]> {
  try {
    const db = await openDb();
    const all: AuditLogEntry[] = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIT_LOGS, 'readonly');
      const req = tx.objectStore(STORE_AUDIT_LOGS).getAll();
      req.onsuccess = () => resolve(req.result as AuditLogEntry[]);
      req.onerror = () => reject(req.error);
    });
    return all.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, limit);
  } catch {
    return memoryAuditLogs.slice(0, limit);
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

  let alreadyUpgradedAudit = false;
  try {
    alreadyUpgradedAudit = localStorage.getItem(UPGRADE_FLAG_KEY) === '1';
  } catch {
    alreadyUpgradedAudit = false;
  }

  const needsFullSeed = articles.size === 0 && !checkpoint;
  const needsAuditUpgrade = seedMode === 'all' && !alreadyUpgradedAudit;

  if (needsFullSeed || needsAuditUpgrade) {
    const seedItems =
      seedMode === 'batch1'
        ? CATEGORY_STATS.get(1)?.items ?? ARTICLE_CATALOG.slice(0, 30)
        : ARTICLE_CATALOG;

    // Non-destructive upgrade: preserve any article with MANUAL_EDIT, re-compile SYSTEM articles
    // so mismatched photos (e.g. heron on Komodo) and broken links are completely cleaned up.
    const toSave: ArticleSectionContent[] = [];
    const nextMap = new Map<string, ArticleSectionContent>(articles);

    for (const item of seedItems) {
      const existing = articles.get(item.id);
      if (existing && existing.editSource === 'MANUAL_EDIT') {
        continue;
      }
      const compiled = compileArticleContent(
        item,
        seedMode === 'batch1' ? 'preloaded' : 'offline-engine'
      );
      nextMap.set(compiled.id, compiled);
      toSave.push(compiled);
    }

    if (toSave.length > 0) {
      await saveArticlesBatch(toSave);
    }
    articles = nextMap;
    checkpoint = buildCheckpointFromArticles(
      articles,
      [],
      seedMode === 'batch1' ? 'paused' : 'completed',
      seedMode === 'batch1' ? 1 : CATEGORIES.length
    );
    await saveCheckpoint(checkpoint);
    try {
      localStorage.setItem(UPGRADE_FLAG_KEY, '1');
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

export function loadAppSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      const legacyTheme = localStorage.getItem('osi_theme');
      return {
        ...DEFAULT_APP_SETTINGS,
        theme: legacyTheme === 'dark' ? 'dark' : 'light',
      };
    }
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_APP_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

export function saveAppSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    localStorage.setItem('osi_theme', settings.theme === 'dark' ? 'dark' : 'light');
  } catch {
    // ignore storage failure
  }
}

export function loadTabsSession(): { tabs: BrowserTab[]; activeTabId: string } | null {
  try {
    const raw = localStorage.getItem(TABS_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.tabs) || parsed.tabs.length === 0) return null;
    return {
      tabs: parsed.tabs,
      activeTabId: String(parsed.activeTabId || parsed.tabs[0].tabId),
    };
  } catch {
    return null;
  }
}

export function saveTabsSession(tabs: BrowserTab[], activeTabId: string): void {
  try {
    localStorage.setItem(
      TABS_SESSION_KEY,
      JSON.stringify({ tabs: tabs.slice(0, 24), activeTabId })
    );
  } catch {
    // ignore
  }
}

export function calculateStorageReport(
  articles: Map<string, ArticleSectionContent>
): StorageReport {
  let articlesHtmlBytes = 0;
  for (const a of articles.values()) {
    articlesHtmlBytes += a.byteSize || new TextEncoder().encode(a.htmlBody).length;
  }

  const catalogJsonBytes = new TextEncoder().encode(
    JSON.stringify(ARTICLE_CATALOG)
  ).length;
  const svgPlateCount = CATEGORIES.filter((c) => c.localImage.endsWith('.svg')).length;
  const photoAssetCount = Object.keys(PHOTO_ASSET_INFO).length;
  const localImagesBytes = photoAssetCount * 900 * 1024 + svgPlateCount * 4500;
  const appAssetsBytes = 380 * 1024;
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
