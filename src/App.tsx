import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Download,
  ExternalLink,
  FolderTree,
  HardDrive,
  History,
  Info,
  Monitor,
  RefreshCw,
  Search,
  ShieldCheck,
  Shuffle,
  Smartphone,
  Tag,
  Trash2,
  User,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { ArticleEditor } from './components/ArticleEditor';
import { ArticleReader } from './components/ArticleReader';
import { ChromeTabBar } from './components/ChromeTabBar';
import { CollapsibleSidebar } from './components/CollapsibleSidebar';
import { Directory1500 } from './components/Directory1500';
import { ManagementConsole } from './components/ManagementConsole';
import { SettingsView } from './components/SettingsView';
import { APP_INFO } from './config/appInfo';
import {
  ARTICLE_BY_ID,
  ARTICLE_CATALOG,
  CATEGORY_STATS,
  POPULAR_ARTICLE_IDS,
  RECOMMENDED_ARTICLE_IDS,
} from './data/catalog';
import { CATEGORIES, LOCAL_IMAGES } from './data/categories';
import {
  ALL_NORMALIZED_DOMAINS,
  buildNormalizedCategories,
} from './data/categoryNormalizer';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { compileArticleContent } from './services/articleEngine';
import {
  computeEffectiveArticleStatus,
  computeProjectAuditSummary,
  createRevisionRecord,
  runQuickArticleReaudit,
} from './services/auditEngine';
import { searchArticles, SearchScope } from './services/searchEngine';
import {
  appendAuditLog,
  buildCheckpointFromArticles,
  clearAllGeneratedArticles,
  getAllAuditRecords,
  getArticleRevisions,
  getAuditLogs,
  initializeLibraryStorage,
  loadAppSettings,
  loadTabsSession,
  saveAppSettings,
  saveArticleRevision,
  saveArticlesBatch,
  saveAuditRecord,
  saveCheckpoint,
  saveSingleArticle,
  saveTabsSession,
} from './services/storage';
import {
  ActiveView,
  AppSettings,
  ArticleAuditRecord,
  ArticleCatalogItem,
  ArticleRevision,
  ArticleSectionContent,
  AuditLogEntry,
  BatchCheckpoint,
  BrowserTab,
  DifficultyLevel,
  RiskLevel,
  TabHistoryEntry,
  VerificationStatus,
} from './types/survival';

interface SearchHistoryEntry {
  query: string;
  scope: SearchScope;
  timestamp: string;
}

interface VisitHistoryEntry {
  id: string;
  title: string;
  categoryName: string;
  latinName?: string;
  timestamp: string;
}

interface PendingConfirmAction {
  title: string;
  message: string;
  onConfirm: () => void;
}

const SEARCH_HISTORY_KEY = 'osi_search_history_v1';
const VISIT_HISTORY_KEY = 'osi_visit_history_v1';

const SCOPE_LABELS: Record<SearchScope, string> = {
  all: 'Semua (13.200)',
  'wiki-flora': 'Flora Wikipedia (2.100)',
  'wiki-fauna': 'Fauna Wikipedia (2.100)',
  survival: 'Survival & Teknis (9.000)',
};

function formatHistoryTime(iso: string): string {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Baru saja';
    if (mins < 60) return `${mins} mnt lalu`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} jam lalu`;
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
    });
  } catch {
    return '';
  }
}

function getEntryTitle(entry: TabHistoryEntry): string {
  if (entry.title) return entry.title;
  switch (entry.view) {
    case 'home':
      return 'Beranda';
    case 'intro':
      return 'Intro Ensiklopedia';
    case 'categories':
      return `${CATEGORIES.length} Kategori`;
    case 'search':
      return 'Pencarian';
    case 'directory':
      return `Direktori ${ARTICLE_CATALOG.length.toLocaleString('id-ID')}`;
    case 'manage':
      return 'Pengelolaan & Audit';
    case 'about':
      return 'Tentang';
    case 'settings':
      return 'Settings';
    default:
      return 'Ensiklopedia';
  }
}

function createInitialTab(view: ActiveView = 'home'): BrowserTab {
  const entry: TabHistoryEntry = { view, title: getEntryTitle({ view, title: '' }) };
  return {
    tabId: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: entry.title,
    view,
    history: [entry],
    historyIndex: 0,
  };
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadAppSettings());
  const [generatedArticles, setGeneratedArticles] = useState<Map<string, ArticleSectionContent>>(
    () => new Map()
  );
  const [auditRecords, setAuditRecords] = useState<Map<string, ArticleAuditRecord>>(
    () => new Map()
  );
  const [revisions, setRevisions] = useState<ArticleRevision[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [checkpoint, setCheckpoint] = useState<BatchCheckpoint>({
    totalArticles: ARTICLE_CATALOG.length,
    completedIds: [],
    failedIds: [],
    downloadedImagesCount: new Set([
      LOCAL_IMAGES.hero,
      ...CATEGORIES.map((c) => c.localImage),
    ]).size,
    completedCategoryIds: [],
    lastBatchNumber: 0,
    status: 'paused',
    updatedAt: new Date().toISOString(),
  });
  const [isInitializing, setIsInitializing] = useState(true);
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const pauseRequestedRef = useRef(false);

  // Collapsible Sidebar state
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Chrome-style Tabs & Active Tab State
  const initialTabState = useMemo(() => {
    if (settings.restoreTabsOnStartup) {
      const saved = loadTabsSession();
      if (saved && saved.tabs.length > 0) return saved;
    }
    const first = createInitialTab('home');
    return { tabs: [first], activeTabId: first.tabId };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [tabs, setTabs] = useState<BrowserTab[]>(initialTabState.tabs);
  const [activeTabId, setActiveTabId] = useState<string>(initialTabState.activeTabId);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);

  const activeTab = useMemo(
    () => tabs.find((t) => t.tabId === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  const view = activeTab.view;
  const selectedCategoryId = activeTab.categoryId ?? 1;
  const selectedArticleId = activeTab.articleId ?? '0001';

  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('Semua');

  // Search state
  const [heroQuery, setHeroQuery] = useState('');
  const [heroCatFilter, setHeroCatFilter] = useState<number | 'all'>('all');
  const [homeScope, setHomeScope] = useState<SearchScope>(settings.defaultSearchScope);
  const [showHomeAutocomplete, setShowHomeAutocomplete] = useState(false);
  const homeSearchContainerRef = useRef<HTMLDivElement>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchCatFilter, setSearchCatFilter] = useState<number | 'all'>('all');
  const [searchScope, setSearchScope] = useState<SearchScope>(settings.defaultSearchScope);
  const [searchDifficulty, setSearchDifficulty] = useState<DifficultyLevel | 'all'>('all');
  const [searchRisk, setSearchRisk] = useState<RiskLevel | 'all'>('all');
  const [onlyGenerated, setOnlyGenerated] = useState(false);

  // Persisted Search & Visit History
  const [searchHistory, setSearchHistory] = useState<SearchHistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 15) : [];
    } catch {
      return [];
    }
  });

  const [visitHistory, setVisitHistory] = useState<VisitHistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(VISIT_HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
    } catch {
      return [];
    }
  });

  const [heroImgError, setHeroImgError] = useState(false);
  const [showIOSInstallModal, setShowIOSInstallModal] = useState(false);

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  // Resolve effective dark/light theme from settings
  const isDark = useMemo(() => {
    if (settings.theme === 'dark') return true;
    if (settings.theme === 'light') return false;
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const handleUpdateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    saveAppSettings(next);
  }, []);

  useEffect(() => {
    saveTabsSession(tabs, activeTabId);
  }, [tabs, activeTabId]);

  useEffect(() => {
    const handleOutsideClick = (ev: MouseEvent) => {
      if (
        homeSearchContainerRef.current &&
        !homeSearchContainerRef.current.contains(ev.target as Node)
      ) {
        setShowHomeAutocomplete(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      initializeLibraryStorage(),
      getAllAuditRecords(),
      getArticleRevisions(),
      getAuditLogs(100),
    ])
      .then(([{ articles, checkpoint: cp }, audits, revs, logs]) => {
        if (!active) return;
        setGeneratedArticles(articles);
        setCheckpoint(cp);
        setAuditRecords(audits);
        setRevisions(revs);
        setAuditLogs(logs);
      })
      .finally(() => {
        if (active) setIsInitializing(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const recordSearchHistory = useCallback((query: string, scope: SearchScope) => {
    const cleaned = query.trim();
    if (!cleaned) return;
    setSearchHistory((prev) => {
      const next: SearchHistoryEntry[] = [
        { query: cleaned, scope, timestamp: new Date().toISOString() },
        ...prev.filter((h) => h.query.toLowerCase() !== cleaned.toLowerCase()),
      ].slice(0, 15);
      try {
        localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const removeSearchHistoryItem = useCallback((queryToRemove: string) => {
    setSearchHistory((prev) => {
      const next = prev.filter((h) => h.query !== queryToRemove);
      try {
        localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearSearchHistory = useCallback(() => {
    setSearchHistory([]);
    try {
      localStorage.removeItem(SEARCH_HISTORY_KEY);
    } catch {
      // ignore
    }
  }, []);

  const recordVisitHistory = useCallback((item: ArticleCatalogItem) => {
    setVisitHistory((prev) => {
      const next: VisitHistoryEntry[] = [
        {
          id: item.id,
          title: item.title,
          categoryName: item.categoryName,
          latinName: item.wikiMeta?.latinName,
          timestamp: new Date().toISOString(),
        },
        ...prev.filter((v) => v.id !== item.id),
      ].slice(0, 12);
      try {
        localStorage.setItem(VISIT_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const removeVisitHistoryItem = useCallback((idToRemove: string) => {
    setVisitHistory((prev) => {
      const next = prev.filter((v) => v.id !== idToRemove);
      try {
        localStorage.setItem(VISIT_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearVisitHistory = useCallback(() => {
    setVisitHistory([]);
    try {
      localStorage.removeItem(VISIT_HISTORY_KEY);
    } catch {
      // ignore
    }
  }, []);

  // Guarded navigation helper
  const runWithUnsavedGuard = useCallback(
    (action: () => void) => {
      if (
        settings.confirmUnsavedLeave &&
        activeTab.view === 'editor' &&
        activeTab.hasUnsavedDraft
      ) {
        setPendingConfirm({
          title: 'Draf Editan Belum Disimpan',
          message:
            'Anda memiliki perubahan di Editor Artikel yang belum disimpan sebagai revisi permanen (draf tersimpan otomatis secara lokal). Lanjutkan berpindah halaman?',
          onConfirm: () => {
            setTabs((prev) =>
              prev.map((t) =>
                t.tabId === activeTab.tabId ? { ...t, hasUnsavedDraft: false } : t
              )
            );
            setPendingConfirm(null);
            action();
          },
        });
        return;
      }
      action();
    },
    [settings.confirmUnsavedLeave, activeTab.view, activeTab.hasUnsavedDraft, activeTab.tabId]
  );

  // Push history entry to active tab OR open a new tab
  const pushTabEntry = useCallback(
    (entry: TabHistoryEntry, openInNewTab = false) => {
      if (openInNewTab && tabs.length < settings.maxTabs) {
        const newTab: BrowserTab = {
          tabId: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: entry.title,
          view: entry.view,
          articleId: entry.articleId,
          categoryId: entry.categoryId,
          history: [entry],
          historyIndex: 0,
        };
        setTabs((prev) => [...prev, newTab]);
        setActiveTabId(newTab.tabId);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setTabs((prev) =>
        prev.map((tab) => {
          if (tab.tabId !== activeTabId) return tab;
          const sliced = tab.history.slice(0, tab.historyIndex + 1);
          const nextHistory = [...sliced, entry];
          return {
            ...tab,
            title: entry.title,
            view: entry.view,
            articleId: entry.articleId,
            categoryId: entry.categoryId,
            hasUnsavedDraft: entry.view === 'editor' ? tab.hasUnsavedDraft : false,
            history: nextHistory,
            historyIndex: nextHistory.length - 1,
          };
        })
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [tabs.length, settings.maxTabs, activeTabId]
  );

  const navigateTo = useCallback(
    (nextView: ActiveView, openInNewTab = false) => {
      const perform = () =>
        pushTabEntry(
          { view: nextView, title: getEntryTitle({ view: nextView, title: '' }) },
          openInNewTab
        );
      if (openInNewTab) perform();
      else runWithUnsavedGuard(perform);
    },
    [pushTabEntry, runWithUnsavedGuard]
  );

  const openArticle = useCallback(
    (id: string, openInNewTab = false) => {
      const item = ARTICLE_BY_ID.get(id);
      if (!item) return;
      const customTitle = generatedArticles.get(id)?.title ?? item.title;
      const perform = () => {
        recordVisitHistory(item);
        setShowHomeAutocomplete(false);
        pushTabEntry(
          {
            view: 'article',
            articleId: id,
            title: `#${id} ${customTitle}`,
          },
          openInNewTab
        );
      };
      if (openInNewTab) perform();
      else runWithUnsavedGuard(perform);
    },
    [generatedArticles, recordVisitHistory, pushTabEntry, runWithUnsavedGuard]
  );

  const openCategory = useCallback(
    (categoryId: number, openInNewTab = false) => {
      const cat = CATEGORIES.find((c) => c.id === categoryId);
      const perform = () =>
        pushTabEntry(
          {
            view: 'category-detail',
            categoryId,
            title: cat ? `${cat.id}. ${cat.name}` : `Kategori ${categoryId}`,
          },
          openInNewTab
        );
      if (openInNewTab) perform();
      else runWithUnsavedGuard(perform);
    },
    [pushTabEntry, runWithUnsavedGuard]
  );

  const openEditorForArticle = useCallback(
    async (id: string) => {
      const item = ARTICLE_BY_ID.get(id);
      if (!item) return;
      if (!generatedArticles.has(id)) {
        const compiled = compileArticleContent(item, 'offline-engine');
        await saveSingleArticle(compiled);
        setGeneratedArticles((prev) => {
          const next = new Map(prev);
          next.set(compiled.id, compiled);
          return next;
        });
      }
      const artTitle = generatedArticles.get(id)?.title ?? item.title;
      pushTabEntry({
        view: 'editor',
        articleId: id,
        title: `Edit #${id} ${artTitle}`,
      });
    },
    [generatedArticles, pushTabEntry]
  );

  const handleTabBack = useCallback(() => {
    runWithUnsavedGuard(() => {
      setTabs((prev) =>
        prev.map((tab) => {
          if (tab.tabId !== activeTabId || tab.historyIndex <= 0) return tab;
          const idx = tab.historyIndex - 1;
          const target = tab.history[idx];
          return {
            ...tab,
            title: target.title,
            view: target.view,
            articleId: target.articleId,
            categoryId: target.categoryId,
            hasUnsavedDraft: false,
            historyIndex: idx,
          };
        })
      );
    });
  }, [activeTabId, runWithUnsavedGuard]);

  const handleTabForward = useCallback(() => {
    runWithUnsavedGuard(() => {
      setTabs((prev) =>
        prev.map((tab) => {
          if (tab.tabId !== activeTabId || tab.historyIndex >= tab.history.length - 1) return tab;
          const idx = tab.historyIndex + 1;
          const target = tab.history[idx];
          return {
            ...tab,
            title: target.title,
            view: target.view,
            articleId: target.articleId,
            categoryId: target.categoryId,
            hasUnsavedDraft: false,
            historyIndex: idx,
          };
        })
      );
    });
  }, [activeTabId, runWithUnsavedGuard]);

  const handleNewTab = useCallback(() => {
    if (tabs.length >= settings.maxTabs) return;
    const nt = createInitialTab('home');
    setTabs((prev) => [...prev, nt]);
    setActiveTabId(nt.tabId);
  }, [tabs.length, settings.maxTabs]);

  const handleCloseTab = useCallback(
    (tabIdToClose: string) => {
      if (tabs.length <= 1) return;
      const targetTab = tabs.find((t) => t.tabId === tabIdToClose);
      const executeClose = () => {
        setTabs((prev) => {
          const idx = prev.findIndex((t) => t.tabId === tabIdToClose);
          const next = prev.filter((t) => t.tabId !== tabIdToClose);
          if (activeTabId === tabIdToClose && next.length > 0) {
            const fallback = next[Math.max(0, idx - 1)];
            setActiveTabId(fallback.tabId);
          }
          return next;
        });
      };
      if (settings.confirmTabCloseWithDraft && targetTab?.hasUnsavedDraft) {
        setPendingConfirm({
          title: 'Tutup Tab dengan Draf Belum Disimpan?',
          message: `Tab "${targetTab.title}" masih memiliki perubahan editor yang belum disimpan menjadi revisi. Tetap tutup tab ini?`,
          onConfirm: () => {
            setPendingConfirm(null);
            executeClose();
          },
        });
        return;
      }
      executeClose();
    },
    [tabs, activeTabId, settings.confirmTabCloseWithDraft]
  );

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroQuery.trim()) {
      recordSearchHistory(heroQuery, homeScope);
    }
    setShowHomeAutocomplete(false);
    setSearchQuery(heroQuery);
    setSearchCatFilter(heroCatFilter);
    setSearchScope(homeScope);
    navigateTo('search');
  };

  const handleRandomArticle = () => {
    const pool = ARTICLE_CATALOG.filter((item) => {
      if (homeScope === 'wiki-flora') return item.categoryId >= 301 && item.categoryId <= 335;
      if (homeScope === 'wiki-fauna') return item.categoryId >= 336 && item.categoryId <= 370;
      if (homeScope === 'survival') return item.categoryId <= 300;
      return true;
    });
    const list = pool.length > 0 ? pool : ARTICLE_CATALOG;
    const picked = list[Math.floor(Math.random() * list.length)];
    if (picked) {
      openArticle(picked.id);
    }
  };

  const quickSearch = (term: string, scope: SearchScope = 'all') => {
    recordSearchHistory(term, scope);
    setShowHomeAutocomplete(false);
    setHeroQuery(term);
    setHomeScope(scope);
    setSearchQuery(term);
    setSearchScope(scope);
    setSearchCatFilter('all');
    navigateTo('search');
  };

  // Single article generation
  const handleGenerateSingle = useCallback(
    async (item: ArticleCatalogItem) => {
      const compiled = compileArticleContent(item, 'offline-engine');
      await saveArticlesBatch([compiled]);
      setGeneratedArticles((prev) => {
        const next = new Map(prev);
        next.set(compiled.id, compiled);
        const nextCp = buildCheckpointFromArticles(next, checkpoint.failedIds, 'paused', item.batchNumber);
        setCheckpoint(nextCp);
        void saveCheckpoint(nextCp);
        return next;
      });
    },
    [checkpoint.failedIds]
  );

  // Batch generation
  const handleGenerateBatchNumber = useCallback(
    async (batchNumber: number) => {
      const batchItems = ARTICLE_CATALOG.filter((a) => a.batchNumber === batchNumber);
      const compiledBatch = batchItems.map((item) =>
        compileArticleContent(item, 'offline-engine')
      );
      await saveArticlesBatch(compiledBatch);

      setGeneratedArticles((prev) => {
        const next = new Map(prev);
        for (const art of compiledBatch) {
          next.set(art.id, art);
        }
        const nextCp = buildCheckpointFromArticles(
          next,
          checkpoint.failedIds,
          next.size >= ARTICLE_CATALOG.length ? 'completed' : 'paused',
          batchNumber
        );
        setCheckpoint(nextCp);
        void saveCheckpoint(nextCp);
        return next;
      });
    },
    [checkpoint.failedIds]
  );

  const handleRunNextBatch = useCallback(async () => {
    setIsBatchRunning(true);
    try {
      let targetBatch = 1;
      for (const cat of CATEGORIES) {
        const items = CATEGORY_STATS.get(cat.id)?.items ?? [];
        if (items.some((it) => !generatedArticles.has(it.id))) {
          targetBatch = cat.id;
          break;
        }
      }
      await handleGenerateBatchNumber(targetBatch);
    } finally {
      setIsBatchRunning(false);
    }
  }, [generatedArticles, handleGenerateBatchNumber]);

  const handleRunAllBatches = useCallback(async () => {
    pauseRequestedRef.current = false;
    setIsBatchRunning(true);

    const workingMap = new Map(generatedArticles);
    try {
      for (let b = 1; b <= CATEGORIES.length; b++) {
        if (pauseRequestedRef.current) break;

        const batchItems = ARTICLE_CATALOG.filter(
          (a) => a.batchNumber === b && !workingMap.has(a.id)
        );
        if (batchItems.length === 0) continue;

        const compiledBatch = batchItems.map((item) =>
          compileArticleContent(item, 'offline-engine')
        );
        await saveArticlesBatch(compiledBatch);
        for (const art of compiledBatch) {
          workingMap.set(art.id, art);
        }

        const runningStatus: BatchCheckpoint['status'] =
          workingMap.size >= ARTICLE_CATALOG.length
            ? 'completed'
            : pauseRequestedRef.current
              ? 'paused'
              : 'running';

        const nextCp = buildCheckpointFromArticles(
          workingMap,
          checkpoint.failedIds,
          runningStatus,
          b
        );
        await saveCheckpoint(nextCp);
        setGeneratedArticles(new Map(workingMap));
        setCheckpoint(nextCp);

        await new Promise((resolve) => setTimeout(resolve, 25));
      }

      if (pauseRequestedRef.current && workingMap.size < ARTICLE_CATALOG.length) {
        const pausedCp = buildCheckpointFromArticles(
          workingMap,
          checkpoint.failedIds,
          'paused',
          checkpoint.lastBatchNumber
        );
        await saveCheckpoint(pausedCp);
        setCheckpoint(pausedCp);
      }
    } finally {
      setIsBatchRunning(false);
    }
  }, [generatedArticles, checkpoint.failedIds, checkpoint.lastBatchNumber]);

  const handlePauseBatch = useCallback(() => {
    pauseRequestedRef.current = true;
  }, []);

  const handleResetLibrary = useCallback(async () => {
    await clearAllGeneratedArticles();
    const { articles, checkpoint: cp } = await initializeLibraryStorage('batch1');
    setGeneratedArticles(articles);
    setCheckpoint(cp);
  }, []);

  const handleImportBackup = useCallback(
    async (articles: ArticleSectionContent[], importedCheckpoint: BatchCheckpoint) => {
      await clearAllGeneratedArticles();
      await saveArticlesBatch(articles);
      const map = new Map(articles.map((a) => [a.id, a]));
      const cleanCp = buildCheckpointFromArticles(
        map,
        importedCheckpoint.failedIds ?? [],
        map.size >= ARTICLE_CATALOG.length ? 'completed' : 'paused',
        importedCheckpoint.lastBatchNumber
      );
      await saveCheckpoint(cleanCp);
      setGeneratedArticles(map);
      setCheckpoint(cleanCp);
    },
    []
  );

  // Save manual edit revision + audit record + audit log
  const handleSaveEditorRevision = useCallback(
    async (
      updated: ArticleSectionContent,
      changeSummary: string,
      changeType: ArticleRevision['changeType']
    ) => {
      const oldArticle = generatedArticles.get(updated.id);
      const oldVersion = oldArticle?.version ?? 1;

      // Save snapshot of old version if this is the first revision
      if (oldArticle && !revisions.some((r) => r.objectId === updated.id && r.newVersion === oldVersion)) {
        const baselineRev = createRevisionRecord({
          article: oldArticle,
          oldVersion: Math.max(1, oldVersion - 1),
          newVersion: oldVersion,
          changeType: 'INITIAL_BUILD',
          changeSummary: 'Snapshot awal sebelum pengeditan manual',
          source: oldArticle.editSource ?? 'SYSTEM',
          verificationStatus: oldArticle.verificationStatus ?? 'NOT_CHECKED',
        });
        await saveArticleRevision(baselineRev);
      }

      const newRev = createRevisionRecord({
        article: updated,
        oldVersion,
        newVersion: updated.version ?? oldVersion + 1,
        changeType,
        changeSummary,
        source: 'MANUAL_EDIT',
        verificationStatus: updated.verificationStatus ?? 'NEEDS_CORRECTION',
      });

      const auditRec: ArticleAuditRecord = {
        articleId: updated.id,
        status: updated.verificationStatus ?? 'NEEDS_CORRECTION',
        imageStatus: updated.imageRecord?.verificationStatus ?? (updated.photo ? 'VERIFIED' : 'IMAGE_MISSING'),
        linkStatus: 'VALID',
        notes: [changeSummary],
        checkedAt: new Date().toISOString(),
        checkedBy: 'Editor Manual Lokal',
      };

      const logEntry: AuditLogEntry = {
        logId: `log-${Date.now()}`,
        objectType: 'article',
        objectId: updated.id,
        action: `Simpan Revisi v${updated.version}`,
        result: `${changeSummary} (Status: ${auditRec.status})`,
        timestamp: new Date().toISOString(),
      };

      await Promise.all([
        saveSingleArticle(updated),
        saveArticleRevision(newRev),
        saveAuditRecord(auditRec),
        appendAuditLog(logEntry),
      ]);

      setGeneratedArticles((prev) => {
        const next = new Map(prev);
        next.set(updated.id, updated);
        return next;
      });
      setAuditRecords((prev) => {
        const next = new Map(prev);
        next.set(updated.id, auditRec);
        return next;
      });
      setRevisions(await getArticleRevisions());
      setAuditLogs((prev) => [logEntry, ...prev].slice(0, 100));
    },
    [generatedArticles, revisions]
  );

  const handleRestoreRevision = useCallback(
    async (rev: ArticleRevision) => {
      if (!rev.snapshot) return;
      const current = generatedArticles.get(rev.objectId);
      const currentVersion = current?.version ?? 1;
      const restored: ArticleSectionContent = {
        ...rev.snapshot,
        version: currentVersion + 1,
        updatedAt: new Date().toISOString(),
        editSource: 'MANUAL_EDIT',
        generationMode: 'manual-edit',
      };
      await handleSaveEditorRevision(
        restored,
        `Memulihkan isi dari revisi v${rev.newVersion}`,
        'RESTORE'
      );
      openArticle(rev.objectId);
    },
    [generatedArticles, handleSaveEditorRevision, openArticle]
  );

  const handleSetAuditStatus = useCallback(
    async (articleId: string, status: VerificationStatus, note?: string) => {
      const item = ARTICLE_BY_ID.get(articleId);
      const existing = generatedArticles.get(articleId);
      const record: ArticleAuditRecord = {
        articleId,
        status,
        imageStatus:
          existing?.imageRecord?.verificationStatus ??
          item?.imageRecord?.verificationStatus ??
          'IMAGE_MISSING',
        linkStatus: 'VALID',
        notes: note ? [note] : [],
        checkedAt: new Date().toISOString(),
        checkedBy: 'Pemeriksa QC Lokal',
      };
      const logEntry: AuditLogEntry = {
        logId: `log-${Date.now()}-${articleId}`,
        objectType: 'article',
        objectId: articleId,
        action: `Ubah Status -> ${status}`,
        result: note ?? status,
        timestamp: new Date().toISOString(),
      };
      await Promise.all([saveAuditRecord(record), appendAuditLog(logEntry)]);
      setAuditRecords((prev) => {
        const next = new Map(prev);
        next.set(articleId, record);
        return next;
      });
      if (existing) {
        const updatedArt = { ...existing, verificationStatus: status };
        await saveSingleArticle(updatedArt);
        setGeneratedArticles((prev) => {
          const next = new Map(prev);
          next.set(articleId, updatedArt);
          return next;
        });
      }
      setAuditLogs((prev) => [logEntry, ...prev].slice(0, 100));
    },
    [generatedArticles]
  );

  const handleReauditArticle = useCallback(
    async (articleId: string) => {
      const item = ARTICLE_BY_ID.get(articleId);
      if (!item) return;
      const content = generatedArticles.get(articleId);
      const record = runQuickArticleReaudit(item, content);
      const logEntry: AuditLogEntry = {
        logId: `log-${Date.now()}-${articleId}`,
        objectType: 'article',
        objectId: articleId,
        action: 'Periksa Ulang Otomatis',
        result: `Status: ${record.status} (Foto: ${record.imageStatus})`,
        timestamp: new Date().toISOString(),
      };
      await Promise.all([saveAuditRecord(record), appendAuditLog(logEntry)]);
      setAuditRecords((prev) => {
        const next = new Map(prev);
        next.set(articleId, record);
        return next;
      });
      setAuditLogs((prev) => [logEntry, ...prev].slice(0, 100));
    },
    [generatedArticles]
  );

  // Derived data
  const normalizedCategories = useMemo(
    () => buildNormalizedCategories(generatedArticles, auditRecords),
    [generatedArticles, auditRecords]
  );

  const auditSummary = useMemo(
    () => computeProjectAuditSummary(generatedArticles, auditRecords, revisions.length),
    [generatedArticles, auditRecords, revisions.length]
  );

  const popularArticles = useMemo(
    () => POPULAR_ARTICLE_IDS.map((id) => ARTICLE_BY_ID.get(id)!).filter(Boolean),
    []
  );

  const recommendedArticles = useMemo(
    () => RECOMMENDED_ARTICLE_IDS.map((id) => ARTICLE_BY_ID.get(id)!).filter(Boolean),
    []
  );

  const latestGeneratedArticles = useMemo(() => {
    const arr = Array.from(generatedArticles.values());
    arr.sort((a, b) => b.generatedAt.localeCompare(a.generatedAt) || b.id.localeCompare(a.id));
    return arr
      .slice(0, 6)
      .map((a) => ARTICLE_BY_ID.get(a.id)!)
      .filter(Boolean);
  }, [generatedArticles]);

  const homeSuggestions = useMemo(() => {
    if (!heroQuery.trim()) return [];
    return searchArticles({
      query: heroQuery,
      categoryId: heroCatFilter,
      scope: homeScope,
      generatedMap: generatedArticles,
      limit: 8,
    });
  }, [heroQuery, heroCatFilter, homeScope, generatedArticles]);

  const searchResults = useMemo(
    () =>
      searchArticles({
        query: searchQuery,
        categoryId: searchCatFilter,
        scope: searchScope,
        difficulty: searchDifficulty,
        riskLevel: searchRisk,
        onlyGenerated,
        generatedMap: generatedArticles,
        limit: settings.searchResultLimit,
      }),
    [
      searchQuery,
      searchCatFilter,
      searchScope,
      searchDifficulty,
      searchRisk,
      onlyGenerated,
      generatedArticles,
      settings.searchResultLimit,
    ]
  );

  const activeCategory = useMemo(
    () => CATEGORIES.find((c) => c.id === selectedCategoryId) ?? CATEGORIES[0],
    [selectedCategoryId]
  );

  const activeCategoryArticles = useMemo(
    () => ARTICLE_CATALOG.filter((a) => a.categoryId === activeCategory.id),
    [activeCategory.id]
  );

  const filteredNormalizedCategories = useMemo(() => {
    if (selectedGroupFilter === 'Semua') return normalizedCategories;
    return normalizedCategories.filter((c) => c.domain === selectedGroupFilter);
  }, [selectedGroupFilter, normalizedCategories]);

  const activeArticleItem = ARTICLE_BY_ID.get(selectedArticleId) ?? ARTICLE_CATALOG[0];
  const activeArticleContent = generatedArticles.get(activeArticleItem.id);
  const activeArticleStatus = computeEffectiveArticleStatus(
    activeArticleItem,
    activeArticleContent,
    auditRecords.get(activeArticleItem.id)
  );
  const activeArticleRevisions = useMemo(
    () => revisions.filter((r) => r.objectId === activeArticleItem.id),
    [revisions, activeArticleItem.id]
  );

  const addressLabel = useMemo(() => {
    switch (view) {
      case 'home':
        return 'osi://beranda-pencarian';
      case 'intro':
        return 'osi://intro-ensiklopedia';
      case 'categories':
        return `osi://kategori (${CATEGORIES.length} kategori ternormalisasi)`;
      case 'category-detail':
        return `osi://kategori/${activeCategory.id}-${activeCategory.slug}`;
      case 'search':
        return `osi://pencarian?q=${encodeURIComponent(searchQuery || '*')}`;
      case 'article':
        return `osi://artikel/${activeArticleItem.id}-${activeArticleItem.slug}`;
      case 'editor':
        return `osi://editor/artikel-${activeArticleItem.id} (v${activeArticleContent?.version ?? 1})`;
      case 'directory':
        return `osi://direktori/${ARTICLE_CATALOG.length}`;
      case 'manage':
        return 'osi://pengelolaan-audit-qc';
      case 'about':
        return `osi://tentang/v${APP_INFO.version}`;
      case 'settings':
        return 'osi://settings';
    }
  }, [view, activeCategory, searchQuery, activeArticleItem, activeArticleContent]);

  return (
    <div className="min-h-screen flex bg-[#FBF9F5] text-[#1C1917] dark:bg-[#0F1412] dark:text-[#F3F1EC] transition-colors">
      {/* Collapsible Left Navigation Sidebar (7 exact clean menu items) */}
      <CollapsibleSidebar
        activeView={view}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        isDark={isDark}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onOpenMobile={() => setMobileSidebarOpen(true)}
        onNavigate={(v) => navigateTo(v)}
        onToggleTheme={() =>
          handleUpdateSettings({
            ...settings,
            theme: isDark ? 'light' : 'dark',
          })
        }
      />

      {/* Right Main Browser Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Google Chrome-Style Horizontal Tab Bar + Browser Controls */}
        <ChromeTabBar
          tabs={tabs}
          activeTabId={activeTab.tabId}
          maxTabs={settings.maxTabs}
          onSelectTab={(tid) => runWithUnsavedGuard(() => setActiveTabId(tid))}
          onCloseTab={handleCloseTab}
          onNewTab={handleNewTab}
          onBack={handleTabBack}
          onForward={handleTabForward}
          onRefresh={() => setRefreshNonce((n) => n + 1)}
          onGoHome={() => navigateTo('home')}
          canGoBack={activeTab.historyIndex > 0}
          canGoForward={activeTab.historyIndex < activeTab.history.length - 1}
          addressLabel={addressLabel}
          readingMode={settings.readingMode}
          onToggleReadingMode={() =>
            handleUpdateSettings({ ...settings, readingMode: !settings.readingMode })
          }
        />

        {/* Operational Counter & Honest Audit Ribbon */}
        <div className="border-b border-stone-200/80 dark:border-stone-800/80 bg-stone-100/70 dark:bg-stone-900/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600 dark:text-stone-400">
            <div className="flex flex-wrap items-center gap-2.5 font-mono tabular-nums">
              <span className="text-stone-900 dark:text-stone-100 font-semibold">
                {ARTICLE_CATALOG.length.toLocaleString('id-ID')} Artikel
              </span>
              <span aria-hidden="true">·</span>
              <span>{CATEGORIES.length} Kategori</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-800 dark:text-emerald-400">
                {isInitializing
                  ? 'Memuat...'
                  : `${generatedArticles.size.toLocaleString('id-ID')} Siap Offline`}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                VERIFIED: {auditSummary.verifiedArticles} · IMAGE_MISSING: {auditSummary.imageMissingCount.toLocaleString('id-ID')}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-medium text-stone-700 dark:text-stone-300">
                {isOnline ? (
                  <>
                    <Wifi className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>Online · Lokal Aktif</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                    <span>Offline Lokal Aktif</span>
                  </>
                )}
              </span>

              {isInstallable && !isInstalled && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-400 font-semibold hover:underline whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Pasang Aplikasi
                </button>
              )}

              {isIOS && !isInstalled && !isInstallable && (
                <button
                  type="button"
                  onClick={() => setShowIOSInstallModal(true)}
                  className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-400 font-semibold hover:underline whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Pasang iOS
                </button>
              )}

              <button
                type="button"
                onClick={() => navigateTo('about')}
                className="hidden sm:inline-flex items-center gap-1 hover:text-stone-900 dark:hover:text-stone-100 whitespace-nowrap font-mono"
              >
                <Info className="w-3.5 h-3.5" />
                v{APP_INFO.version}
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Workspace */}
        <main key={refreshNonce} className="flex-1">
          {/* GOOGLE SEARCH-STYLE HOME VIEW (BERANDA) */}
          {view === 'home' && (
            <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-14">
              <div className="max-w-2xl mx-auto text-center space-y-6">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-900 dark:bg-emerald-700 text-white shadow-sm">
                  <Compass className="w-7 h-7" />
                </div>

                <div>
                  <h1 className="text-3xl sm:text-5xl font-serif font-bold tracking-tight text-stone-900 dark:text-stone-50">
                    OFFLINE SURVIVAL
                  </h1>
                  <p className="text-xs sm:text-sm font-mono text-stone-500 dark:text-stone-400 mt-2">
                    {ARTICLE_CATALOG.length.toLocaleString('id-ID')} Artikel · {CATEGORIES.length} Kategori · Atlas Wikipedia Flora &amp; Fauna Nusantara
                  </p>
                </div>

                <form onSubmit={handleHeroSearchSubmit} className="space-y-4">
                  <div ref={homeSearchContainerRef} className="relative text-left">
                    <div className="flex items-center rounded-full border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 shadow-sm hover:shadow-md focus-within:shadow-md focus-within:ring-2 focus-within:ring-emerald-700/40 transition-shadow px-4 sm:px-5 py-1.5">
                      <Search className="w-5 h-5 text-stone-400 shrink-0 mr-3" />
                      <input
                        type="text"
                        value={heroQuery}
                        onFocus={() => setShowHomeAutocomplete(true)}
                        onChange={(e) => {
                          setHeroQuery(e.target.value);
                          setShowHomeAutocomplete(true);
                        }}
                        placeholder="Telusuri ensiklopedia offline (mis. burung bangau, komodo, saringan air)..."
                        aria-label="Telusuri ensiklopedia offline"
                        className="w-full py-2.5 text-sm sm:text-base bg-transparent text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none"
                      />
                      {heroQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setHeroQuery('');
                            setShowHomeAutocomplete(false);
                          }}
                          aria-label="Hapus teks pencarian"
                          className="p-1.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {showHomeAutocomplete && heroQuery.trim().length > 0 && (
                      <div className="absolute left-0 right-0 mt-2 rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 shadow-xl z-20 overflow-hidden">
                        {homeSuggestions.length === 0 ? (
                          <div className="px-5 py-4 text-sm text-stone-500 dark:text-stone-400">
                            Tidak ada kecocokan langsung untuk &ldquo;{heroQuery}&rdquo;. Tekan Enter untuk pencarian lengkap.
                          </div>
                        ) : (
                          <ul className="divide-y divide-stone-100 dark:divide-stone-800 max-h-96 overflow-y-auto">
                            {homeSuggestions.map(({ article }) => (
                              <li key={article.id}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    recordSearchHistory(heroQuery, homeScope);
                                    openArticle(
                                      article.id,
                                      settings.linkBehavior === 'new-tab' || e.ctrlKey || e.shiftKey
                                    );
                                  }}
                                  className="w-full text-left px-5 py-3 hover:bg-stone-50 dark:hover:bg-stone-800/80 transition-colors flex items-start justify-between gap-3"
                                >
                                  <div className="min-w-0">
                                    <div className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                                      {generatedArticles.get(article.id)?.title ?? article.title}
                                      {article.wikiMeta && (
                                        <span className="ml-2 text-xs italic font-normal text-emerald-800 dark:text-emerald-400">
                                          ({article.wikiMeta.latinName})
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5">
                                      #{article.id} · {article.categoryName}
                                    </div>
                                  </div>
                                  <span className="shrink-0 text-[11px] font-mono text-stone-400 dark:text-stone-500 pt-0.5">
                                    {article.wikiMeta ? 'Wikipedia' : 'Panduan'}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                        <div className="bg-stone-50 dark:bg-stone-950 px-5 py-2.5 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-xs">
                          <span className="text-stone-500 dark:text-stone-400">
                            Cakupan: {SCOPE_LABELS[homeScope]}
                          </span>
                          <button
                            type="submit"
                            className="font-semibold text-emerald-800 dark:text-emerald-400 hover:underline"
                          >
                            Lihat semua hasil &rarr;
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Scope Selector */}
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {(Object.keys(SCOPE_LABELS) as SearchScope[]).map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => setHomeScope(sc)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                          homeScope === sc
                            ? 'border-emerald-800 bg-emerald-900 text-white dark:bg-emerald-600 dark:border-emerald-500'
                            : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                        }`}
                      >
                        {SCOPE_LABELS[sc]}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    <button
                      type="submit"
                      className="px-6 py-2.5 text-sm font-medium rounded-lg bg-emerald-900 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 transition-colors"
                    >
                      Cari di Ensiklopedia
                    </button>
                    <button
                      type="button"
                      onClick={handleRandomArticle}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                    >
                      <Shuffle className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
                      Artikel Acak
                    </button>
                  </div>
                </form>

                <div className="text-xs text-stone-500 dark:text-stone-400">
                  Ingin melihat pengantar dan sorotan?{' '}
                  <button
                    type="button"
                    onClick={() => navigateTo('intro')}
                    className="text-emerald-800 dark:text-emerald-400 font-semibold hover:underline"
                  >
                    Buka Halaman Intro &rarr;
                  </button>
                </div>
              </div>

              {/* History Panel Below Search */}
              <section
                aria-label="Riwayat Pencarian dan Kunjungan"
                className="mt-12 pt-8 border-t border-stone-200/80 dark:border-stone-800 grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                      <History className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
                      Riwayat Pencarian
                    </h2>
                    {searchHistory.length > 0 && (
                      <button
                        type="button"
                        onClick={clearSearchHistory}
                        className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-rose-700 dark:hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus Semua
                      </button>
                    )}
                  </div>

                  {searchHistory.length === 0 ? (
                    <div className="space-y-3">
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        Belum ada riwayat pencarian. Coba telusuri topik populer di bawah ini:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { label: 'Burung Bangau', scope: 'wiki-fauna' as SearchScope },
                          { label: 'Komodo', scope: 'wiki-fauna' as SearchScope },
                          { label: 'Anggrek Hitam', scope: 'wiki-flora' as SearchScope },
                          { label: 'Pemurnian Air', scope: 'survival' as SearchScope },
                          { label: 'Oralit', scope: 'survival' as SearchScope },
                        ].map((chip) => (
                          <button
                            key={chip.label}
                            type="button"
                            onClick={() => quickSearch(chip.label, chip.scope)}
                            className="px-3 py-1.5 text-xs rounded-full border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 text-stone-700 dark:text-stone-300 hover:border-emerald-700 dark:hover:border-emerald-500 transition-colors"
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <ul className="divide-y divide-stone-100 dark:divide-stone-900">
                      {searchHistory.slice(0, 8).map((entry) => (
                        <li
                          key={`${entry.query}-${entry.timestamp}`}
                          className="py-2 flex items-center justify-between gap-2 group"
                        >
                          <button
                            type="button"
                            onClick={() => quickSearch(entry.query, entry.scope)}
                            className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                          >
                            <Clock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                            <span className="text-sm text-stone-800 dark:text-stone-200 group-hover:text-emerald-800 dark:group-hover:text-emerald-400 truncate">
                              {entry.query}
                            </span>
                          </button>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] font-mono text-stone-400">
                              {formatHistoryTime(entry.timestamp)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeSearchHistoryItem(entry.query)}
                              aria-label={`Hapus riwayat ${entry.query}`}
                              className="p-1 text-stone-400 hover:text-rose-600 dark:hover:text-rose-400"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
                      Artikel Terakhir Dibaca
                    </h2>
                    {visitHistory.length > 0 && (
                      <button
                        type="button"
                        onClick={clearVisitHistory}
                        className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-rose-700 dark:hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Bersihkan
                      </button>
                    )}
                  </div>

                  {visitHistory.length === 0 ? (
                    <div className="space-y-2.5">
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        Artikel yang Anda buka akan tercatat di sini secara lokal. Entri contoh:
                      </p>
                      <div className="space-y-2">
                        {['11101', '11881', '9181', '0032']
                          .map((id) => ARTICLE_BY_ID.get(id))
                          .filter((x): x is ArticleCatalogItem => Boolean(x))
                          .map((sample) => (
                            <button
                              key={sample.id}
                              type="button"
                              onClick={() => openArticle(sample.id)}
                              className="w-full text-left px-3.5 py-2.5 rounded-xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/60 hover:border-emerald-700 dark:hover:border-emerald-500 transition-colors"
                            >
                              <div className="text-sm font-medium text-stone-900 dark:text-stone-100">
                                {sample.title}
                                {sample.wikiMeta && (
                                  <span className="ml-2 text-xs italic font-normal text-emerald-800 dark:text-emerald-400">
                                    ({sample.wikiMeta.latinName})
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 truncate">
                                #{sample.id} · {sample.categoryName}
                              </div>
                            </button>
                          ))}
                      </div>
                    </div>
                  ) : (
                    <ul className="divide-y divide-stone-100 dark:divide-stone-900">
                      {visitHistory.slice(0, 7).map((entry) => (
                        <li
                          key={`${entry.id}-${entry.timestamp}`}
                          className="py-2 flex items-center justify-between gap-2 group"
                        >
                          <button
                            type="button"
                            onClick={() => openArticle(entry.id)}
                            className="text-left min-w-0 flex-1"
                          >
                            <div className="text-sm font-medium text-stone-800 dark:text-stone-200 group-hover:text-emerald-800 dark:group-hover:text-emerald-400 truncate">
                              {entry.title}
                            </div>
                            <div className="text-xs text-stone-500 dark:text-stone-400 truncate">
                              #{entry.id} · {entry.categoryName}
                            </div>
                          </button>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] font-mono text-stone-400">
                              {formatHistoryTime(entry.timestamp)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeVisitHistoryItem(entry.id)}
                              aria-label={`Hapus riwayat ${entry.title}`}
                              className="p-1 text-stone-400 hover:text-rose-600 dark:hover:text-rose-400"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* INTRO VIEW */}
          {view === 'intro' && (
            <div>
              <section className="border-b border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#0F1412]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                    <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
                      <p className="text-xs font-mono uppercase tracking-widest text-emerald-800 dark:text-emerald-400 font-semibold">
                        Ensiklopedia Pengetahuan Offline · Indonesia &amp; Tropis
                      </p>
                      <div>
                        <h1
                          className="text-3xl sm:text-5xl font-serif font-bold tracking-tight text-stone-900 dark:text-stone-50 leading-tight"
                          style={{ textWrap: 'balance' }}
                        >
                          OFFLINE SURVIVAL INTERNET
                        </h1>
                        <p className="text-lg sm:text-xl font-serif italic text-stone-700 dark:text-stone-300 mt-2">
                          &ldquo;Your Knowledge. Always Available.&rdquo;
                        </p>
                      </div>
                      <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 max-w-2xl leading-relaxed">
                        Basis pengetahuan darurat, air bersih, pangan, medis lapangan, energi surya, serta Atlas Wikipedia Flora (2.100 entri) &amp; Fauna (2.100 entri) berbahasa Indonesia dengan verifikasi visual jujur, editor revisi lokal, dan dukungan 100% offline.
                      </p>

                      <form onSubmit={handleHeroSearchSubmit} className="pt-2 space-y-3">
                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <div className="relative flex-1">
                            <Search className="w-5 h-5 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={heroQuery}
                              onChange={(e) => setHeroQuery(e.target.value)}
                              placeholder="Cari topik survival atau spesies..."
                              className="w-full pl-12 pr-4 py-3 text-sm rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                            />
                          </div>
                          <button
                            type="submit"
                            className="px-6 py-3 text-sm font-semibold rounded-xl bg-emerald-900 dark:bg-emerald-600 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap"
                          >
                            Cari Pengetahuan
                          </button>
                        </div>
                      </form>
                    </div>

                    <div className="lg:col-span-5 flex flex-col">
                      <div className="flex-1 min-h-[260px] rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-200 dark:bg-stone-900 relative">
                        {!heroImgError ? (
                          <img
                            src={LOCAL_IMAGES.hero}
                            alt="Meja riset ensiklopedia survival offline"
                            referrerPolicy="no-referrer"
                            onError={() => setHeroImgError(true)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                            <Compass className="w-12 h-12 text-emerald-800 dark:text-emerald-400 mb-3" />
                            <p className="font-serif font-semibold">Arsip Pengetahuan Lapangan</p>
                          </div>
                        )}
                      </div>
                      <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                        Foto Studio Lokal OSI (Gambar Asli · CC0)
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
                <div>
                  <div className="flex items-end justify-between gap-4 pb-3 border-b border-stone-200 dark:border-stone-800 mb-6">
                    <h2 className="text-xl sm:text-2xl font-serif font-semibold">
                      Artikel Populer &amp; Paling Dicari
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigateTo('search')}
                      className="text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-400 hover:underline"
                    >
                      Jelajahi Semua
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {popularArticles.map((art) => (
                      <ArticleCard
                        key={art.id}
                        item={art}
                        content={generatedArticles.get(art.id)}
                        status={computeEffectiveArticleStatus(
                          art,
                          generatedArticles.get(art.id),
                          auditRecords.get(art.id)
                        )}
                        onOpen={openArticle}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-end justify-between gap-4 pb-3 border-b border-stone-200 dark:border-stone-800 mb-6">
                    <h2 className="text-xl sm:text-2xl font-serif font-semibold">
                      Artikel Terbaru Siap Offline
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigateTo('manage')}
                      className="text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-400 hover:underline"
                    >
                      Audit &amp; Pengelolaan
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {latestGeneratedArticles.map((art) => (
                      <ArticleCard
                        key={art.id}
                        item={art}
                        content={generatedArticles.get(art.id)}
                        status={computeEffectiveArticleStatus(
                          art,
                          generatedArticles.get(art.id),
                          auditRecords.get(art.id)
                        )}
                        onOpen={openArticle}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-end justify-between gap-4 pb-3 border-b border-stone-200 dark:border-stone-800 mb-6">
                    <h2 className="text-xl sm:text-2xl font-serif font-semibold">
                      Direkomendasikan untuk Pemula
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigateTo('directory')}
                      className="text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-400 hover:underline"
                    >
                      Buka Direktori
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {recommendedArticles.map((art) => (
                      <ArticleCard
                        key={art.id}
                        item={art}
                        content={generatedArticles.get(art.id)}
                        status={computeEffectiveArticleStatus(
                          art,
                          generatedArticles.get(art.id),
                          auditRecords.get(art.id)
                        )}
                        onOpen={openArticle}
                      />
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* NORMALIZED CATEGORIES VIEW */}
          {view === 'categories' && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
              <div className="pb-6 border-b border-stone-200 dark:border-stone-800">
                <p className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
                  Klasifikasi Ternormalisasi Tanpa Pengelompokan Buatan A–F
                </p>
                <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-50">
                  {CATEGORIES.length} Kategori Pengetahuan &amp; Atlas Flora–Fauna
                </h1>
                <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
                  Menampilkan relasi kategori tumpang tindih ({auditSummary.redundantCategoryCount} pasang) serta jumlah artikel siap, perlu sumber, dan terverifikasi pada setiap kategori.
                </p>

                <div className="flex flex-wrap gap-2 mt-5">
                  {ALL_NORMALIZED_DOMAINS.map((grp) => (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => setSelectedGroupFilter(grp)}
                      className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        selectedGroupFilter === grp
                          ? 'border-emerald-800 bg-emerald-900 text-white dark:bg-emerald-600 dark:border-emerald-500'
                          : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                      }`}
                    >
                      {grp}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredNormalizedCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={(e) =>
                      openCategory(cat.id, settings.linkBehavior === 'new-tab' || e.ctrlKey || e.shiftKey)
                    }
                    className="text-left rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-5 hover:border-emerald-700 dark:hover:border-emerald-500 transition-colors flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums">
                        <span>Kategori #{String(cat.id).padStart(2, '0')}</span>
                        <span>
                          {cat.domain}
                          {cat.isWikiAtlas ? ' · Wikipedia' : ''}
                        </span>
                      </div>
                      <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100 mt-1.5">
                        {cat.name}
                      </h2>
                      <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 mt-1.5 line-clamp-2 leading-relaxed">
                        {cat.description}
                      </p>
                      {cat.overlappingCategoryIds.length > 0 && (
                        <p className="text-[11px] font-mono text-amber-700 dark:text-amber-400 mt-2">
                          Relasi tumpang tindih: #{cat.overlappingCategoryIds.slice(0, 4).join(', #')}
                        </p>
                      )}
                    </div>
                    <div className="pt-3 border-t border-stone-100 dark:border-stone-900 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                      <span className="text-stone-600 dark:text-stone-400">
                        {cat.articleCount} artikel
                      </span>
                      <span className="text-emerald-700 dark:text-emerald-400">
                        VERIFIED: {cat.verifiedCount} · Perlu Sumber: {cat.needsSourceCount}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* CATEGORY DETAIL VIEW */}
          {view === 'category-detail' && (
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
                <div>
                  <button
                    type="button"
                    onClick={() => navigateTo('categories')}
                    className="text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline mb-2 inline-block"
                  >
                    &larr; Kembali ke {CATEGORIES.length} Kategori
                  </button>
                  <div className="text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums">
                    Kategori #{String(activeCategory.id).padStart(2, '0')} · {activeCategory.group}
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-50 mt-1">
                    {activeCategory.name}
                  </h1>
                  <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 max-w-2xl">
                    {activeCategory.description}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isBatchRunning}
                  onClick={async () => {
                    setIsBatchRunning(true);
                    try {
                      await handleGenerateBatchNumber(activeCategory.id);
                    } finally {
                      setIsBatchRunning(false);
                    }
                  }}
                  className="px-4 py-2.5 text-sm font-medium rounded-lg bg-emerald-900 dark:bg-emerald-600 text-white hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap"
                >
                  Kompilasi Ulang {activeCategoryArticles.length} Artikel Kategori Ini
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeCategoryArticles.map((item) => (
                  <ArticleCard
                    key={item.id}
                    item={item}
                    content={generatedArticles.get(item.id)}
                    status={computeEffectiveArticleStatus(
                      item,
                      generatedArticles.get(item.id),
                      auditRecords.get(item.id)
                    )}
                    onOpen={openArticle}
                  />
                ))}
              </div>
            </div>
          )}

          {/* SEARCH VIEW */}
          {view === 'search' && (
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
              <div className="pb-6 border-b border-stone-200 dark:border-stone-800 space-y-4">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
                    Mesin Pencari Lokal Cepat &amp; Toleran Salah Ketik
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-50">
                    Pencarian Pengetahuan Offline
                  </h1>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(Object.keys(SCOPE_LABELS) as SearchScope[]).map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setSearchScope(sc)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                        searchScope === sc
                          ? 'border-emerald-800 bg-emerald-900 text-white dark:bg-emerald-600 dark:border-emerald-500'
                          : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {SCOPE_LABELS[sc]}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-5 relative">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && searchQuery.trim()) {
                          recordSearchHistory(searchQuery, searchScope);
                        }
                      }}
                      placeholder="Ketik kata kunci, nama Latin, atau ID artikel..."
                      className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <select
                      value={searchCatFilter}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSearchCatFilter(val === 'all' ? 'all' : Number(val));
                      }}
                      aria-label="Filter Kategori"
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    >
                      <option value="all">Semua {CATEGORIES.length} Kategori</option>
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.id}. {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <select
                      value={searchDifficulty}
                      onChange={(e) => setSearchDifficulty(e.target.value as DifficultyLevel | 'all')}
                      aria-label="Tingkat Kesulitan"
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    >
                      <option value="all">Semua Tingkat</option>
                      <option value="Pemula">Pemula</option>
                      <option value="Menengah">Menengah</option>
                      <option value="Mahir">Mahir</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <select
                      value={searchRisk}
                      onChange={(e) => setSearchRisk(e.target.value as RiskLevel | 'all')}
                      aria-label="Tingkat Risiko"
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    >
                      <option value="all">Semua Risiko</option>
                      <option value="Rendah">Risiko Rendah</option>
                      <option value="Sedang">Risiko Sedang</option>
                      <option value="Tinggi">Risiko Tinggi</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600 dark:text-stone-400">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={onlyGenerated}
                      onChange={(e) => setOnlyGenerated(e.target.checked)}
                      className="rounded border-stone-300 text-emerald-800"
                    />
                    <span>Hanya artikel yang sudah tersimpan penuh offline</span>
                  </label>
                  <span className="font-mono tabular-nums">
                    Ditemukan {searchResults.length} hasil relevan
                  </span>
                </div>
              </div>

              {searchResults.length === 0 ? (
                <div className="p-10 text-center rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950">
                  <p className="text-base font-medium">
                    Tidak ada artikel yang cocok dengan kata kunci &ldquo;{searchQuery}&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {searchResults.map(({ article, matchedFields }) => {
                    const art = generatedArticles.get(article.id);
                    const effStatus = computeEffectiveArticleStatus(
                      article,
                      art,
                      auditRecords.get(article.id)
                    );
                    const hasPhoto = Boolean(art?.photo?.imagePath ?? article.photoImage);
                    return (
                      <div
                        key={article.id}
                        className="p-5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 hover:border-emerald-700 dark:hover:border-emerald-500 transition-colors flex items-start justify-between gap-4"
                      >
                        <button
                          type="button"
                          onClick={(e) =>
                            openArticle(
                              article.id,
                              settings.linkBehavior === 'new-tab' || e.ctrlKey || e.shiftKey
                            )
                          }
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums">
                            <span>
                              #{article.id} · {article.categoryName} · {effStatus}
                            </span>
                          </div>
                          <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100 mt-1">
                            {art?.title ?? article.title}
                            {article.wikiMeta && (
                              <span className="ml-2 text-sm italic font-normal text-emerald-800 dark:text-emerald-400">
                                ({article.wikiMeta.latinName})
                              </span>
                            )}
                          </h2>
                          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 line-clamp-2">
                            {art?.shortDescription ?? article.summary}
                          </p>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 dark:text-stone-400 mt-2">
                            {matchedFields.length > 0 && (
                              <span>Kecocokan: {matchedFields.join(', ')}</span>
                            )}
                            <span className="font-mono">
                              · {hasPhoto ? article.photoOrigin ?? 'Foto' : 'IMAGE_MISSING (Diagram SVG)'}
                            </span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => openArticle(article.id, true)}
                          title="Buka di Tab Baru"
                          className="p-2 rounded-lg border border-stone-200 dark:border-stone-800 text-stone-500 hover:text-emerald-800 dark:hover:text-emerald-400 shrink-0"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ARTICLE READER VIEW */}
          {view === 'article' && (
            <ArticleReader
              catalogItem={activeArticleItem}
              content={activeArticleContent}
              effectiveStatus={activeArticleStatus}
              settings={settings}
              onBack={handleTabBack}
              onSelectArticle={(id, newTab) =>
                openArticle(id, newTab ?? settings.linkBehavior === 'new-tab')
              }
              onSelectCategory={(cid) => openCategory(cid)}
              onEditArticle={() => void openEditorForArticle(activeArticleItem.id)}
              onGenerateSingle={handleGenerateSingle}
              onGenerateBatch={handleGenerateBatchNumber}
            />
          )}

          {/* ARTICLE EDITOR VIEW */}
          {view === 'editor' && activeArticleContent && (
            <ArticleEditor
              catalogItem={activeArticleItem}
              content={activeArticleContent}
              revisions={activeArticleRevisions}
              autosaveDrafts={settings.autosaveDrafts}
              onDirtyChange={(dirty) => {
                setTabs((prev) =>
                  prev.map((t) =>
                    t.tabId === activeTab.tabId ? { ...t, hasUnsavedDraft: dirty } : t
                  )
                );
              }}
              onCancel={() => openArticle(activeArticleItem.id)}
              onSaveRevision={handleSaveEditorRevision}
              onRestoreRevision={handleRestoreRevision}
            />
          )}

          {/* DIRECTORY VIEW */}
          {view === 'directory' && (
            <Directory1500
              generatedArticles={generatedArticles}
              auditRecords={auditRecords}
              layout={settings.directoryLayout}
              onSelectArticle={(id, newTab) =>
                openArticle(id, newTab ?? settings.linkBehavior === 'new-tab')
              }
            />
          )}

          {/* MANAGEMENT & QUALITY CONTROL VIEW */}
          {view === 'manage' && (
            <ManagementConsole
              generatedArticles={generatedArticles}
              auditRecords={auditRecords}
              revisions={revisions}
              auditLogs={auditLogs}
              checkpoint={checkpoint}
              isBatchRunning={isBatchRunning}
              onRunNextBatch={handleRunNextBatch}
              onRunBatchNumber={handleGenerateBatchNumber}
              onRunAllBatches={handleRunAllBatches}
              onPauseBatch={handlePauseBatch}
              onResetLibrary={handleResetLibrary}
              onImportBackup={handleImportBackup}
              onOpenArticle={(id, newTab) => openArticle(id, newTab)}
              onEditArticle={(id) => void openEditorForArticle(id)}
              onSetAuditStatus={handleSetAuditStatus}
              onReauditArticle={handleReauditArticle}
            />
          )}

          {/* SETTINGS VIEW */}
          {view === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              generatedArticles={generatedArticles}
              isInstallable={isInstallable}
              isInstalled={isInstalled}
              onInstallPwa={install}
              onOpenManageTab={() => navigateTo('manage', true)}
              onRunQuickIntegrityCheck={() => navigateTo('manage')}
            />
          )}

          {/* ABOUT VIEW */}
          {view === 'about' && (
            <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
              <div className="pb-6 border-b border-stone-200 dark:border-stone-800">
                <p className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
                  Tentang Aplikasi · Versi &amp; Pengembang
                </p>
                <h1 className="text-3xl font-serif font-semibold text-stone-900 dark:text-stone-50">
                  Tentang {APP_INFO.appName}
                </h1>
                <p className="text-base text-stone-600 dark:text-stone-400 mt-2 leading-relaxed">
                  Perpustakaan digital offline berisi {CATEGORIES.length} kategori dan {ARTICLE_CATALOG.length.toLocaleString('id-ID')} judul artikel berbahasa Indonesia yang dirancang untuk akses mandiri tanpa koneksi internet, dilengkapi audit kualitas nyata, verifikasi foto ketat, dan editor revisi lokal.
                </p>
              </div>

              <section className="p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img
                      src="/pwa-192x192.png"
                      alt={`Ikon ${APP_INFO.appName}`}
                      className="w-14 h-14 rounded-xl border border-stone-200 dark:border-stone-800 shrink-0"
                    />
                    <div>
                      <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100">
                        {APP_INFO.appName}
                      </h2>
                      <p className="text-xs sm:text-sm italic text-stone-500 dark:text-stone-400">
                        &ldquo;{APP_INFO.tagline}&rdquo;
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigateTo('settings')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border border-emerald-800 dark:border-emerald-500 text-emerald-900 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                  >
                    Buka Settings Windows &amp; Android
                  </button>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-stone-200/80 dark:border-stone-800 text-sm">
                  <div className="flex items-start gap-3">
                    <Tag className="w-4 h-4 text-emerald-800 dark:text-emerald-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-xs text-stone-500 dark:text-stone-400">Versi &amp; Revisi Build</dt>
                      <dd className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                        v{APP_INFO.version} (Build / versionCode: {APP_INFO.buildNumber})
                      </dd>
                      <dd className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                        Tanggal Rilis: {APP_INFO.releaseDate}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <User className="w-4 h-4 text-emerald-800 dark:text-emerald-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-xs text-stone-500 dark:text-stone-400">Author / Pengembang</dt>
                      <dd className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                        {APP_INFO.author}
                      </dd>
                      <dd className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                        ID Paket: <code>{APP_INFO.appId}</code>
                      </dd>
                    </div>
                  </div>
                </dl>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <section className="p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 space-y-3">
                  <div className="flex items-center gap-2 font-serif font-semibold">
                    <Monitor className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
                    <h2>Aplikasi Windows (Electron NSIS &amp; Portable)</h2>
                  </div>
                  <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                    Menggunakan <code>appId</code> dan <code>windowsGuid</code> tetap sehingga pembaruan versi memperbarui instalasi secara in-place tanpa menghapus database offline pengguna.
                  </p>
                </section>

                <section className="p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 space-y-3">
                  <div className="flex items-center gap-2 font-serif font-semibold">
                    <Smartphone className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
                    <h2>Aplikasi Android (APK &amp; Update In-Place)</h2>
                  </div>
                  <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                    <code>applicationId</code> tetap (<code>{APP_INFO.appId}</code>), ikon launcher Adaptive Icon &amp; nama aplikasi terkonfigurasi, serta <code>versionCode</code> meningkat per build agar pembaruan APK berjalan mulus tanpa install ulang.
                  </p>
                </section>
              </div>

              <section className="p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 space-y-4">
                <div className="flex items-center gap-2 font-serif font-semibold">
                  <RefreshCw className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
                  <h2>Riwayat Versi &amp; Catatan Rilis</h2>
                </div>
                <div className="space-y-4">
                  {APP_INFO.changelog.map((entry) => (
                    <div
                      key={`${entry.version}-${entry.buildNumber}`}
                      className="p-4 rounded-lg bg-stone-50 dark:bg-stone-900/70 border border-stone-200/80 dark:border-stone-800"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                        <span className="font-semibold text-emerald-800 dark:text-emerald-400">
                          v{entry.version} (Build {entry.buildNumber})
                        </span>
                        <span className="text-stone-500 dark:text-stone-400">{entry.date}</span>
                      </div>
                      <ul className="mt-2 list-disc pl-5 space-y-1 text-sm text-stone-700 dark:text-stone-300">
                        {entry.notes.map((note, idx) => (
                          <li key={idx}>{note}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <section className="p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 space-y-2">
                  <div className="flex items-center gap-2 font-serif font-semibold">
                    <ShieldCheck className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
                    <h2>Verifikasi Visual &amp; Sumber Tepercaya</h2>
                  </div>
                  <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                    Artikel tanpa foto spesies spesifik yang cocok menampilkan status jujur <code>IMAGE_MISSING</code>, sementara ilustrasi AI dan diagram skematis kategori selalu dilabeli secara eksplisit.
                  </p>
                </section>

                <section className="p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 space-y-2">
                  <div className="flex items-center gap-2 font-serif font-semibold">
                    <HardDrive className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
                    <h2>Efisiensi Kapasitas di Bawah 8 GB</h2>
                  </div>
                  <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                    Seluruh {ARTICLE_CATALOG.length.toLocaleString('id-ID')} artikel HTML, aset terkompresi, dan riwayat revisi dirancang efisien di bawah batas penyimpanan 8 GB.
                  </p>
                </section>
              </div>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="border-t border-stone-200 dark:border-stone-800 bg-stone-100/60 dark:bg-stone-950 py-6 mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-500 dark:text-stone-400">
            <div>
              <div className="font-serif font-semibold text-stone-800 dark:text-stone-200">
                {APP_INFO.appName} — &ldquo;{APP_INFO.tagline}&rdquo;
              </div>
              <p className="mt-1">
                Versi {APP_INFO.version} (Build {APP_INFO.buildNumber}) · Author:{' '}
                <strong className="text-stone-700 dark:text-stone-300">{APP_INFO.author}</strong> · {CATEGORIES.length} Kategori · {ARTICLE_CATALOG.length.toLocaleString('id-ID')} Artikel Offline.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => navigateTo('categories')}
                className="hover:text-stone-900 dark:hover:text-stone-100"
              >
                {CATEGORIES.length} Kategori
              </button>
              <button
                type="button"
                onClick={() => navigateTo('directory')}
                className="hover:text-stone-900 dark:hover:text-stone-100"
              >
                Direktori {ARTICLE_CATALOG.length.toLocaleString('id-ID')}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('manage')}
                className="hover:text-stone-900 dark:hover:text-stone-100"
              >
                Pengelolaan &amp; Audit
              </button>
              <button
                type="button"
                onClick={() => navigateTo('settings')}
                className="hover:text-stone-900 dark:hover:text-stone-100"
              >
                Settings
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* In-App Unsaved Draft Confirmation Dialog */}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-6 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base font-serif font-semibold text-stone-900 dark:text-stone-50">
                  {pendingConfirm.title}
                </h2>
                <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
                  {pendingConfirm.message}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={pendingConfirm.onConfirm}
                className="px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-amber-700 text-white hover:bg-amber-600"
              >
                Tetap Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* iOS Manual Add-to-Home-Screen Guidance Modal */}
      {showIOSInstallModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Panduan Pasang di iOS Safari"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-50">
                Pasang di iPhone / iPad
              </h2>
              <button
                type="button"
                onClick={() => setShowIOSInstallModal(false)}
                aria-label="Tutup panduan"
                className="p-1 text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ol className="list-decimal pl-5 space-y-2 text-sm text-stone-700 dark:text-stone-300">
              <li>Ketuk tombol <strong>Bagikan (Share)</strong> di Safari.</li>
              <li>Pilih <strong>Tambah ke Layar Utama</strong>.</li>
              <li>Ketuk <strong>Tambah</strong>.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSInstallModal(false)}
              className="w-full py-2.5 text-sm font-medium rounded-lg bg-emerald-900 dark:bg-emerald-600 text-white"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface ArticleCardProps {
  item: ArticleCatalogItem;
  content?: ArticleSectionContent;
  status: VerificationStatus;
  onOpen: (id: string, openInNewTab?: boolean) => void;
}

const ArticleCard: React.FC<ArticleCardProps> = ({ item, content, status, onOpen }) => {
  const hasPhoto = Boolean(content?.photo?.imagePath ?? item.photoImage);
  return (
    <button
      type="button"
      onClick={(e) => onOpen(item.id, e.ctrlKey || e.metaKey || e.shiftKey)}
      className="text-left rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-5 hover:border-emerald-700 dark:hover:border-emerald-500 transition-colors flex flex-col justify-between gap-4 group"
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums">
          <span>
            #{item.id} · {item.categoryName}
          </span>
          {status === 'VERIFIED' ? (
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              VERIFIED
            </span>
          ) : (
            <span className="text-[11px]">{status}</span>
          )}
        </div>
        <h3 className="text-base font-serif font-semibold text-stone-900 dark:text-stone-100 mt-2 group-hover:text-emerald-800 dark:group-hover:text-emerald-400 leading-snug">
          {content?.title ?? item.title}
          {item.wikiMeta && (
            <span className="block text-xs italic font-normal text-emerald-800 dark:text-emerald-400 mt-0.5">
              {item.wikiMeta.latinName}
            </span>
          )}
        </h3>
        <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 mt-1.5 line-clamp-2 leading-relaxed">
          {content?.shortDescription ?? item.summary}
        </p>
      </div>
      <div className="flex items-center justify-between pt-3 border-t border-stone-100 dark:border-stone-900 text-xs text-stone-500 dark:text-stone-400">
        <span>
          {item.difficulty} · {hasPhoto ? (item.photoOrigin ?? 'Foto') : 'IMAGE_MISSING · SVG'}
        </span>
        <span className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-400 font-medium">
          <BookOpen className="w-3.5 h-3.5" />
          Baca
        </span>
      </div>
    </button>
  );
};
