import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Download,
  FolderTree,
  HardDrive,
  History,
  Info,
  Monitor,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  Shuffle,
  Smartphone,
  Sun,
  Tag,
  Trash2,
  User,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { ArticleReader } from './components/ArticleReader';
import { Directory1500 } from './components/Directory1500';
import { ManagementConsole } from './components/ManagementConsole';
import { APP_INFO } from './config/appInfo';
import {
  ARTICLE_BY_ID,
  ARTICLE_CATALOG,
  CATEGORY_STATS,
  POPULAR_ARTICLE_IDS,
  RECOMMENDED_ARTICLE_IDS,
} from './data/catalog';
import { CATEGORIES, LOCAL_IMAGES } from './data/categories';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { compileArticleContent } from './services/articleEngine';
import { searchArticles, SearchScope } from './services/searchEngine';
import {
  buildCheckpointFromArticles,
  clearAllGeneratedArticles,
  initializeLibraryStorage,
  saveArticlesBatch,
  saveCheckpoint,
} from './services/storage';
import {
  ArticleCatalogItem,
  ArticleSectionContent,
  BatchCheckpoint,
  DifficultyLevel,
  RiskLevel,
} from './types/survival';

type ActiveView =
  | 'home'
  | 'intro'
  | 'categories'
  | 'category-detail'
  | 'search'
  | 'article'
  | 'directory'
  | 'manage'
  | 'about';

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

const DOMAIN_GROUPS = [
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

export default function App() {
  const [generatedArticles, setGeneratedArticles] = useState<Map<string, ArticleSectionContent>>(
    () => new Map()
  );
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

  // Navigation state
  const [view, setView] = useState<ActiveView>('home');
  const [prevView, setPrevView] = useState<ActiveView>('home');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(1);
  const [selectedArticleId, setSelectedArticleId] = useState<string>('0001');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('Semua');

  // Search state
  const [heroQuery, setHeroQuery] = useState('');
  const [heroCatFilter, setHeroCatFilter] = useState<number | 'all'>('all');
  const [homeScope, setHomeScope] = useState<SearchScope>('all');
  const [showHomeAutocomplete, setShowHomeAutocomplete] = useState(false);
  const homeSearchContainerRef = useRef<HTMLDivElement>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchCatFilter, setSearchCatFilter] = useState<number | 'all'>('all');
  const [searchScope, setSearchScope] = useState<SearchScope>('all');
  const [searchDifficulty, setSearchDifficulty] = useState<DifficultyLevel | 'all'>('all');
  const [searchRisk, setSearchRisk] = useState<RiskLevel | 'all'>('all');
  const [onlyGenerated, setOnlyGenerated] = useState(false);

  // Persisted Google-style Search & Visit History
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

  // Theme & PWA state
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('osi_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [heroImgError, setHeroImgError] = useState(false);
  const [showIOSInstallModal, setShowIOSInstallModal] = useState(false);
  const [showPlatformInstallModal, setShowPlatformInstallModal] = useState(false);

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, isAndroid, isWindows, install } = usePWAInstall();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('osi_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage failure
    }
  }, [isDark]);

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
    initializeLibraryStorage()
      .then(({ articles, checkpoint: cp }) => {
        if (!active) return;
        setGeneratedArticles(articles);
        setCheckpoint(cp);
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
        // ignore storage quota errors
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

  const navigateTo = useCallback(
    (nextView: ActiveView) => {
      setPrevView(view);
      setView(nextView);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [view]
  );

  const openArticle = useCallback(
    (id: string) => {
      const item = ARTICLE_BY_ID.get(id);
      if (!item) return;
      recordVisitHistory(item);
      setShowHomeAutocomplete(false);
      if (view !== 'article') {
        setPrevView(view);
      }
      setSelectedArticleId(id);
      setView('article');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [view, recordVisitHistory]
  );

  const openCategory = useCallback(
    (categoryId: number) => {
      setPrevView(view);
      setSelectedCategoryId(categoryId);
      setView('category-detail');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [view]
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

  // Specific 30-article batch generation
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

        // Yield to UI event loop so Pause & live progress render smoothly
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

  // Derived collections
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
        limit: 120,
      }),
    [searchQuery, searchCatFilter, searchScope, searchDifficulty, searchRisk, onlyGenerated, generatedArticles]
  );

  const activeCategory = useMemo(
    () => CATEGORIES.find((c) => c.id === selectedCategoryId) ?? CATEGORIES[0],
    [selectedCategoryId]
  );

  const activeCategoryArticles = useMemo(
    () => ARTICLE_CATALOG.filter((a) => a.categoryId === activeCategory.id),
    [activeCategory.id]
  );

  const filteredCategories = useMemo(() => {
    if (selectedGroupFilter === 'Semua') return CATEGORIES;
    return CATEGORIES.filter((c) => c.group === selectedGroupFilter);
  }, [selectedGroupFilter]);

  const activeArticleItem = ARTICLE_BY_ID.get(selectedArticleId) ?? ARTICLE_CATALOG[0];
  const activeArticleContent = generatedArticles.get(activeArticleItem.id);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917] dark:bg-[#0F1412] dark:text-[#F3F1EC] transition-colors">
      {/* Sticky Top Header: 3 zones cleanly separated */}
      <header className="sticky top-0 z-30 border-b border-stone-200 dark:border-stone-800 bg-[#FBF9F5]/95 dark:bg-[#0F1412]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex items-center gap-2.5 text-left shrink-0 whitespace-nowrap group"
          >
            <span className="w-8 h-8 rounded-lg bg-emerald-900 dark:bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4" />
            </span>
            <span className="font-serif font-bold tracking-tight text-sm sm:text-base text-stone-900 dark:text-stone-50">
              OFFLINE SURVIVAL INTERNET
            </span>
          </button>

          {/* Zone 2: Primary Navigation */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-5 text-sm font-medium"
          >
            {[
              { id: 'home', label: 'Beranda' },
              { id: 'intro', label: 'Intro' },
              { id: 'categories', label: 'Kategori' },
              { id: 'search', label: 'Pencarian' },
              { id: 'directory', label: `Direktori ${ARTICLE_CATALOG.length.toLocaleString('id-ID')}` },
              { id: 'manage', label: 'Pengelolaan' },
              { id: 'about', label: 'Tentang' },
            ].map((navItem) => {
              const isActive =
                view === navItem.id ||
                (navItem.id === 'categories' && view === 'category-detail');
              return (
                <button
                  key={navItem.id}
                  type="button"
                  onClick={() => navigateTo(navItem.id as ActiveView)}
                  className={`whitespace-nowrap py-1 border-b-2 transition-colors ${
                    isActive
                      ? 'border-emerald-800 dark:border-emerald-400 text-emerald-900 dark:text-emerald-300 font-semibold'
                      : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  {navItem.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Right Action (Theme Toggle) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              <span className="hidden sm:inline">{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Compact Nav */}
        <div className="md:hidden border-t border-stone-200/80 dark:border-stone-800/80 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium">
          {[
            { id: 'home', label: 'Beranda' },
            { id: 'intro', label: 'Intro' },
            { id: 'categories', label: `${CATEGORIES.length} Kategori` },
            { id: 'search', label: 'Pencarian' },
            { id: 'directory', label: `Direktori ${ARTICLE_CATALOG.length.toLocaleString('id-ID')}` },
            { id: 'manage', label: 'Pengelolaan' },
            { id: 'about', label: 'Tentang' },
          ].map((navItem) => (
            <button
              key={navItem.id}
              type="button"
              onClick={() => navigateTo(navItem.id as ActiveView)}
              className={`whitespace-nowrap shrink-0 py-1 ${
                view === navItem.id
                  ? 'text-emerald-800 dark:text-emerald-400 font-semibold underline underline-offset-4'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {navItem.label}
            </button>
          ))}
        </div>
      </header>

      {/* Operational Status & Counter Ribbon */}
      <div className="border-b border-stone-200/80 dark:border-stone-800/80 bg-stone-100/70 dark:bg-stone-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600 dark:text-stone-400">
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
            <span className="text-stone-900 dark:text-stone-100 font-semibold">
              {ARTICLE_CATALOG.length.toLocaleString('id-ID')} Artikel Terindeks
            </span>
            <span aria-hidden="true">·</span>
            <span>{CATEGORIES.length} Kategori</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-800 dark:text-emerald-400 font-medium">
              {isInitializing
                ? 'Memuat Arsip...'
                : `${generatedArticles.size.toLocaleString('id-ID')} / ${ARTICLE_CATALOG.length.toLocaleString('id-ID')} Siap Offline`}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-stone-700 dark:text-stone-300">
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Online · Arsip Lokal Aktif</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                  <span>Mode Offline Lokal Aktif</span>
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

            {!isInstalled && !isInstallable && !isIOS && (
              <button
                type="button"
                onClick={() => setShowPlatformInstallModal(true)}
                className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-400 font-semibold hover:underline whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Aplikasi Windows &amp; Android
              </button>
            )}

            {isIOS && !isInstalled && !isInstallable && (
              <button
                type="button"
                onClick={() => setShowIOSInstallModal(true)}
                className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-400 font-semibold hover:underline whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Panduan Pasang iOS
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
      <main className="flex-1">
        {/* GOOGLE SEARCH-STYLE HOME VIEW (BERANDA) */}
        {view === 'home' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-14">
            {/* Centered Wordmark + Search Box */}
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

              {/* Rounded Google-style Search Bar + Autocomplete Dropdown */}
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
                      placeholder="Telusuri ensiklopedia offline (mis. burung bangau, anggrek hitam, saringan air)..."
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

                  {/* Live Autocomplete Dropdown */}
                  {showHomeAutocomplete && heroQuery.trim().length > 0 && (
                    <div className="absolute left-0 right-0 mt-2 rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 shadow-xl z-20 overflow-hidden">
                      {homeSuggestions.length === 0 ? (
                        <div className="px-5 py-4 text-sm text-stone-500 dark:text-stone-400">
                          Tidak ada kecocokan langsung untuk &ldquo;{heroQuery}&rdquo;. Tekan Enter untuk pencarian toleran salah ketik.
                        </div>
                      ) : (
                        <ul className="divide-y divide-stone-100 dark:divide-stone-800 max-h-96 overflow-y-auto">
                          {homeSuggestions.map(({ article }) => (
                            <li key={article.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  recordSearchHistory(heroQuery, homeScope);
                                  openArticle(article.id);
                                }}
                                className="w-full text-left px-5 py-3 hover:bg-stone-50 dark:hover:bg-stone-800/80 transition-colors flex items-start justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <div className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                                    {article.title}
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
                          Menampilkan pratinjau instan ({SCOPE_LABELS[homeScope]})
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

                {/* Google-like Dual Action Buttons */}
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
                Ingin melihat pengantar, artikel populer, dan daftar sorotan?{' '}
                <button
                  type="button"
                  onClick={() => navigateTo('intro')}
                  className="text-emerald-800 dark:text-emerald-400 font-semibold hover:underline"
                >
                  Buka Halaman Intro &rarr;
                </button>
              </div>
            </div>

            {/* History Panel Directly Below Google Search Area */}
            <section
              aria-label="Riwayat Pencarian dan Kunjungan"
              className="mt-12 pt-8 border-t border-stone-200/80 dark:border-stone-800 grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              {/* Search History Card */}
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
                        { label: 'Rafflesia', scope: 'wiki-flora' as SearchScope },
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
                          {entry.scope !== 'all' && (
                            <span className="text-[11px] font-mono text-stone-400 shrink-0">
                              [{entry.scope === 'wiki-flora' ? 'Flora' : entry.scope === 'wiki-fauna' ? 'Fauna' : 'Survival'}]
                            </span>
                          )}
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

              {/* Visit History Card */}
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
                      Artikel yang Anda buka akan tercatat di sini secara lokal agar mudah dibaca ulang. Contoh entri unggulan:
                    </p>
                    <div className="space-y-2">
                      {['11101', '11881', '9181', '0002']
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
                            {entry.latinName && (
                              <span className="ml-1.5 text-xs italic font-normal text-stone-500 dark:text-stone-400">
                                ({entry.latinName})
                              </span>
                            )}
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

        {/* INTRO VIEW (Original Encyclopedia Showcase) */}
        {view === 'intro' && (
          <div>
            {/* Hero Search Engine & Encyclopedia Gateway */}
            <section className="border-b border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#0F1412]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                  {/* Left Search Column */}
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
                      Basis pengetahuan darurat, air bersih, pangan, pengobatan dasar, energi surya, serta Atlas Wikipedia Flora (2.100 spesies) &amp; Fauna (2.100 spesies) berbahasa Indonesia dengan tautan silang internal dan dukungan 100% offline.
                    </p>

                    {/* Large Prominent Search Form */}
                    <form
                      onSubmit={handleHeroSearchSubmit}
                      className="pt-2 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <div className="relative flex-1">
                          <Search className="w-5 h-5 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={heroQuery}
                            onChange={(e) => setHeroQuery(e.target.value)}
                            placeholder="Cari topik survival atau spesies (mis. burung bangau, pemurnian air, kompor roket)..."
                            aria-label="Kolom pencarian pengetahuan offline"
                            className="w-full pl-12 pr-4 py-3.5 text-sm sm:text-base rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-800 dark:focus:ring-emerald-500 shadow-xs"
                          />
                        </div>
                        <select
                          value={heroCatFilter}
                          onChange={(e) => {
                            const val = e.target.value;
                            setHeroCatFilter(val === 'all' ? 'all' : Number(val));
                          }}
                          aria-label="Pilih Kategori Pencarian"
                          className="sm:w-52 px-3.5 py-3.5 text-sm rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-800"
                        >
                          <option value="all">Semua {CATEGORIES.length} Kategori</option>
                          {CATEGORIES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.id}. {c.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="submit"
                          className="px-6 py-3.5 text-sm font-semibold rounded-xl bg-emerald-900 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0"
                        >
                          Cari Pengetahuan
                        </button>
                      </div>

                      {/* Quick Search Suggestions */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
                        <span>Pencarian cepat:</span>
                        {['Burung Bangau', 'Pemurnian Air', 'Kompor Roket', 'Anggrek Hitam', 'Oralit', 'Komodo'].map(
                          (term) => (
                            <button
                              key={term}
                              type="button"
                              onClick={() => quickSearch(term)}
                              className="text-emerald-800 dark:text-emerald-400 hover:underline underline-offset-4 font-medium"
                            >
                              {term}
                            </button>
                          )
                        )}
                      </div>
                    </form>
                  </div>

                  {/* Right Hero Image Column */}
                  <div className="lg:col-span-5 flex flex-col">
                    <div className="flex-1 min-h-[260px] rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-200 dark:bg-stone-900 relative">
                      {!heroImgError ? (
                        <img
                          src={LOCAL_IMAGES.hero}
                          alt="Meja riset ensiklopedia survival offline lengkap dengan buku lapangan, saringan air, peta, dan panel surya"
                          referrerPolicy="no-referrer"
                          onError={() => setHeroImgError(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                          <Compass className="w-12 h-12 text-emerald-800 dark:text-emerald-400 mb-3" />
                          <p className="font-serif font-semibold text-stone-900 dark:text-stone-100">
                            Arsip Pengetahuan Lapangan
                          </p>
                          <p className="text-xs text-stone-500 mt-1">
                            {CATEGORIES.length} Kategori · {ARTICLE_CATALOG.length.toLocaleString('id-ID')} Artikel Teknis Offline
                          </p>
                        </div>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                      Foto Studio Lokal OSI (Gambar Asli) · Berjalan 100% tanpa internet
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Curated Sections: Populer, Terbaru, Direkomendasikan */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
              {/* Artikel Populer */}
              <div>
                <div className="flex items-end justify-between gap-4 pb-3 border-b border-stone-200 dark:border-stone-800 mb-6">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-serif font-semibold text-stone-900 dark:text-stone-50">
                      Artikel Populer &amp; Paling Dicari
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
                      Topik paling krusial saat pemadaman listrik, gangguan pasokan air, dan keadaan darurat.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('search')}
                    className="text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-400 hover:underline whitespace-nowrap"
                  >
                    Jelajahi Semua
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {popularArticles.map((art) => (
                    <ArticleCard
                      key={art.id}
                      item={art}
                      isGenerated={generatedArticles.has(art.id)}
                      onOpen={openArticle}
                    />
                  ))}
                </div>
              </div>

              {/* Artikel Terbaru (Terakhir Digenerasi) */}
              <div>
                <div className="flex items-end justify-between gap-4 pb-3 border-b border-stone-200 dark:border-stone-800 mb-6">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-serif font-semibold text-stone-900 dark:text-stone-50">
                      Artikel Terbaru Siap Offline
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
                      Artikel yang baru saja disusun dan tervalidasi di penyimpanan lokal Anda ({generatedArticles.size.toLocaleString('id-ID')} / {ARTICLE_CATALOG.length.toLocaleString('id-ID')} siap).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('manage')}
                    className="text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-400 hover:underline whitespace-nowrap"
                  >
                    Kelola Batch ({checkpoint.lastBatchNumber}/{CATEGORIES.length})
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {latestGeneratedArticles.map((art) => (
                    <ArticleCard
                      key={art.id}
                      item={art}
                      isGenerated={true}
                      onOpen={openArticle}
                    />
                  ))}
                </div>
              </div>

              {/* Artikel yang Direkomendasikan */}
              <div>
                <div className="flex items-end justify-between gap-4 pb-3 border-b border-stone-200 dark:border-stone-800 mb-6">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-serif font-semibold text-stone-900 dark:text-stone-50">
                      Artikel yang Direkomendasikan untuk Pemula
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
                      Panduan dasar prioritas untuk membangun ketahanan air, pangan, pertolongan pertama, dan rumah tangga.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('directory')}
                    className="text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-400 hover:underline whitespace-nowrap"
                  >
                    Buka Direktori {ARTICLE_CATALOG.length.toLocaleString('id-ID')}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {recommendedArticles.map((art) => (
                    <ArticleCard
                      key={art.id}
                      item={art}
                      isGenerated={generatedArticles.has(art.id)}
                      onOpen={openArticle}
                    />
                  ))}
                </div>
              </div>

              {/* Pratinjau Kategori Pengetahuan (Survival + Atlas Wikipedia Flora & Fauna) */}
              <div className="pt-4">
                <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-stone-200 dark:border-stone-800 mb-6">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-serif font-semibold text-stone-900 dark:text-stone-50">
                      Sorotan {CATEGORIES.length} Kategori (Survival &amp; Atlas Wikipedia Flora–Fauna)
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
                      300 kategori panduan survival (30 artikel/kategori) ditambah 70 kategori Wikipedia Flora &amp; Fauna (60 artikel/kategori).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('categories')}
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-400 hover:underline whitespace-nowrap"
                  >
                    Lihat Semua {CATEGORIES.length} Kategori
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {[
                    ...CATEGORIES.slice(0, 12),
                    ...CATEGORIES.filter((c) => c.id >= 301 && c.id <= 306),
                    ...CATEGORIES.filter((c) => c.id >= 336 && c.id <= 341),
                  ].map((cat) => {
                    const stats = CATEGORY_STATS.get(cat.id);
                    const totalCount = stats?.count ?? 30;
                    let readyCount = 0;
                    for (const it of stats?.items ?? []) {
                      if (generatedArticles.has(it.id)) readyCount++;
                    }
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => openCategory(cat.id)}
                        className="text-left p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 hover:border-emerald-700 dark:hover:border-emerald-500 transition-colors group"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums">
                          <span>#{String(cat.id).padStart(2, '0')}</span>
                          <span>
                            {readyCount > 0 ? (
                              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                                {readyCount}/{totalCount} siap
                              </span>
                            ) : (
                              `${totalCount} artikel`
                            )}
                          </span>
                        </div>
                        <div className="font-semibold text-sm text-stone-900 dark:text-stone-100 mt-1 group-hover:text-emerald-800 dark:group-hover:text-emerald-400">
                          {cat.name}
                        </div>
                        <div className="text-xs text-stone-500 dark:text-stone-400 mt-1 line-clamp-1">
                          {cat.group} {cat.isWikiAtlas ? '· Wikipedia Atlas' : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* CATEGORIES VIEW */}
        {view === 'categories' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <div className="pb-6 border-b border-stone-200 dark:border-stone-800">
              <p className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
                Klasifikasi Ensiklopedia
              </p>
              <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-50">
                {CATEGORIES.length} Kategori Pengetahuan &amp; Atlas Flora–Fauna Offline
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
                Memuat 300 kategori survival (30 artikel/kategori) dan 70 kategori Wikipedia Flora &amp; Fauna (60 artikel/kategori) — total {ARTICLE_CATALOG.length.toLocaleString('id-ID')} artikel unik.
              </p>

              {/* Group Filter Tabs */}
              <div className="flex flex-wrap gap-2 mt-5">
                {DOMAIN_GROUPS.map((grp) => (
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
              {filteredCategories.map((cat) => {
                const stats = CATEGORY_STATS.get(cat.id);
                const totalCount = stats?.count ?? 30;
                let readyCount = 0;
                for (const it of stats?.items ?? []) {
                  if (generatedArticles.has(it.id)) readyCount++;
                }
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => openCategory(cat.id)}
                    className="text-left rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-5 hover:border-emerald-700 dark:hover:border-emerald-500 transition-colors flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums">
                        <span>Kategori #{String(cat.id).padStart(2, '0')}</span>
                        <span>
                          {cat.group}
                          {cat.isWikiAtlas ? ' · Wikipedia' : ''}
                        </span>
                      </div>
                      <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100 mt-1.5">
                        {cat.name}
                      </h2>
                      <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 mt-1.5 line-clamp-2 leading-relaxed">
                        {cat.description}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-stone-100 dark:border-stone-900 flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-stone-500 dark:text-stone-400">
                        ID {stats?.startId ?? '0001'}–{stats?.endId ?? '0030'}
                      </span>
                      <span
                        className={
                          readyCount >= totalCount
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : 'text-stone-700 dark:text-stone-300'
                        }
                      >
                        {readyCount} / {totalCount} siap offline
                      </span>
                    </div>
                  </button>
                );
              })}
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
                  {activeCategory.isWikiAtlas ? ' · Atlas Wikipedia (60 Spesies)' : ''}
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
                className="px-4 py-2.5 text-sm font-medium rounded-lg bg-emerald-900 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                Buat &amp; Validasi {activeCategoryArticles.length} Artikel Kategori Ini
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeCategoryArticles.map((item) => (
                <ArticleCard
                  key={item.id}
                  item={item}
                  isGenerated={generatedArticles.has(item.id)}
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

              {/* Scope Filter Pills */}
              <div className="flex flex-wrap gap-2">
                {(Object.keys(SCOPE_LABELS) as SearchScope[]).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setSearchScope(sc)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                      searchScope === sc
                        ? 'border-emerald-800 bg-emerald-900 text-white dark:bg-emerald-600 dark:border-emerald-500'
                        : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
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
                    placeholder="Ketik kata kunci, nama Latin, ID artikel (mis. 11101), atau topik..."
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-800"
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
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100"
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
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100"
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
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100"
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
                    className="rounded border-stone-300 text-emerald-800 focus:ring-emerald-700"
                  />
                  <span>Hanya tampilkan artikel yang sudah terindeks penuh di penyimpanan lokal</span>
                </label>

                <span className="font-mono tabular-nums">
                  Ditemukan {searchResults.length} hasil relevan
                </span>
              </div>
            </div>

            {searchResults.length === 0 ? (
              <div className="p-10 text-center rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950">
                <p className="text-base font-medium text-stone-800 dark:text-stone-200">
                  Tidak ada artikel yang cocok dengan kata kunci &ldquo;{searchQuery}&rdquo;.
                </p>
                <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
                  Coba gunakan kata dasar bahasa Indonesia atau nama Latin yang lebih umum, atau ubah filter cakupan.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {searchResults.map(({ article, isGenerated, matchedFields }) => (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => openArticle(article.id)}
                    className="w-full text-left p-5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 hover:border-emerald-700 dark:hover:border-emerald-500 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums">
                      <span>
                        Artikel #{article.id} · {article.categoryName} · Tingkat {article.difficulty} · Risiko {article.riskLevel}
                      </span>
                      <span
                        className={
                          isGenerated
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : 'text-stone-500 dark:text-stone-400'
                        }
                      >
                        {isGenerated ? 'Siap Offline' : `Katalog (Batch ${article.batchNumber})`}
                      </span>
                    </div>
                    <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100 mt-1">
                      {article.title}
                      {article.wikiMeta && (
                        <span className="ml-2 text-sm italic font-normal text-emerald-800 dark:text-emerald-400">
                          ({article.wikiMeta.latinName})
                        </span>
                      )}
                    </h2>
                    <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 line-clamp-2">
                      {article.summary}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 dark:text-stone-400 mt-2">
                      {matchedFields.length > 0 && (
                        <span>Kecocokan: {matchedFields.join(', ')}</span>
                      )}
                      {article.photoImage && (
                        <span className="font-mono text-emerald-800 dark:text-emerald-400">
                          · {article.photoOrigin ?? 'Gambar Asli'}
                          {article.svgImage ? ' + SVG' : ''}
                        </span>
                      )}
                      {article.wikiMeta && (
                        <span>· Habitat: {article.wikiMeta.habitat}</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ARTICLE READER VIEW */}
        {view === 'article' && (
          <ArticleReader
            catalogItem={activeArticleItem}
            content={activeArticleContent}
            onBack={() => setView(prevView === 'article' ? 'home' : prevView)}
            onSelectArticle={openArticle}
            onSelectCategory={openCategory}
            onGenerateSingle={handleGenerateSingle}
            onGenerateBatch={handleGenerateBatchNumber}
          />
        )}

        {/* DIRECTORY 1500 VIEW */}
        {view === 'directory' && (
          <Directory1500
            generatedArticles={generatedArticles}
            onSelectArticle={openArticle}
          />
        )}

        {/* MANAGEMENT CONSOLE VIEW */}
        {view === 'manage' && (
          <ManagementConsole
            generatedArticles={generatedArticles}
            checkpoint={checkpoint}
            isBatchRunning={isBatchRunning}
            onRunNextBatch={handleRunNextBatch}
            onRunBatchNumber={handleGenerateBatchNumber}
            onRunAllBatches={handleRunAllBatches}
            onPauseBatch={handlePauseBatch}
            onResetLibrary={handleResetLibrary}
            onImportBackup={handleImportBackup}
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
                Perpustakaan digital offline berisi {CATEGORIES.length} kategori dan {ARTICLE_CATALOG.length.toLocaleString('id-ID')} judul artikel teknis berbahasa Indonesia yang dirancang agar masyarakat dapat belajar, mencari, dan mempraktikkan keterampilan bertahan hidup meski jaringan internet dan listrik terputus total.
              </p>
            </div>

            {/* Identitas Aplikasi, Versi & Author */}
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

                {isInstallable && !isInstalled ? (
                  <button
                    type="button"
                    onClick={() => void install()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-emerald-900 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Pasang Aplikasi Sekarang
                  </button>
                ) : !isInstalled ? (
                  <button
                    type="button"
                    onClick={() =>
                      isIOS ? setShowIOSInstallModal(true) : setShowPlatformInstallModal(true)
                    }
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-emerald-800 dark:border-emerald-500 text-emerald-900 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Panduan Windows &amp; Android
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-emerald-800 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    Terpasang sebagai Aplikasi
                  </span>
                )}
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

            {/* Aplikasi Windows & Android + Mekanisme Update In-Place */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <section className="p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 space-y-3">
                <div className="flex items-center gap-2 font-serif font-semibold text-stone-900 dark:text-stone-100">
                  <Monitor className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
                  <h2>Aplikasi Windows (Desktop &amp; Installer .exe)</h2>
                </div>
                <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  Dapat langsung dipasang dari Chrome/Edge Windows melalui menu <strong>Pasang Aplikasi</strong> atau dibangun menjadi installer <code>.exe</code> (Electron + NSIS) di folder <code>electron/</code> lengkap dengan ikon aplikasi dan pintasan Desktop.
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                  <strong>Update Tanpa Hapus Data:</strong> Menggunakan <code>appId</code> dan <code>windowsGuid</code> tetap sehingga saat versi baru dijalankan, instalasi menimpa versi lama secara langsung (in-place upgrade).
                </p>
              </section>

              <section className="p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 space-y-3">
                <div className="flex items-center gap-2 font-serif font-semibold text-stone-900 dark:text-stone-100">
                  <Smartphone className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
                  <h2>Aplikasi Android (APK Native &amp; PWA)</h2>
                </div>
                <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  Proyek Android Gradle di folder <code>android/</code> telah dikonfigurasi dengan nama aplikasi <strong>{APP_INFO.appName}</strong>, ikon launcher standar &amp; Adaptive Icon, serta dukungan penuh offline melalui WebView Asset Loader.
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                  <strong>Update APK Tanpa Install Ulang:</strong> <code>applicationId</code> tetap (<code>{APP_INFO.appId}</code>), <code>versionCode</code> otomatis naik di setiap revisi build, dan penandatanganan keystore konsisten agar APK baru langsung memperbarui versi lama tanpa menghapus aplikasi.
                </p>
              </section>
            </div>

            {/* Riwayat Versi */}
            <section className="p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 space-y-4">
              <div className="flex items-center gap-2 font-serif font-semibold text-stone-900 dark:text-stone-100">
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
                <div className="flex items-center gap-2 font-serif font-semibold text-stone-900 dark:text-stone-100">
                  <ShieldCheck className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
                  <h2>Referensi Tepercaya &amp; Etika Keselamatan</h2>
                </div>
                <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  Topik air minum, kesehatan, pertolongan pertama, kelistrikan, kimia dasar, dan bencana merujuk pada panduan resmi WHO, UNICEF, IFRC, FAO, Kemenkes RI, BNPB, BMKG, dan BRIN. Setiap artikel menyertakan risiko kesalahan dan tindakan darurat tanpa klaim pengobatan tanpa dasar.
                </p>
              </section>

              <section className="p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 space-y-2">
                <div className="flex items-center gap-2 font-serif font-semibold text-stone-900 dark:text-stone-100">
                  <HardDrive className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
                  <h2>Efisiensi Kapasitas di Bawah 8 GB</h2>
                </div>
                <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  Seluruh {ARTICLE_CATALOG.length.toLocaleString('id-ID')} artikel HTML, foto lokal terkompresi, dan skema teknik SVG diproyeksikan hanya memakan ruang di bawah 45 MB untuk teks &amp; diagram dasar, sehingga mudah disimpan di ponsel lama, kartu microSD, atau flashdisk darurat.
                </p>
              </section>
            </div>

            <section className="p-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 space-y-3">
              <div className="flex items-center gap-2 font-serif font-semibold text-stone-900 dark:text-stone-100">
                <FolderTree className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
                <h2>Struktur Ekspor Paket Statis Offline</h2>
              </div>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Melalui tab Pengelolaan, Anda dapat mengekspor arsip <code>OFFLINE_SURVIVAL_INTERNET.zip</code> yang seluruh tautan dan asetnya menggunakan path relatif agar dapat dibuka langsung dari berkas lokal tanpa server internet:
              </p>
              <pre className="p-4 rounded-lg bg-stone-100 dark:bg-stone-900 text-xs font-mono text-stone-800 dark:text-stone-200 overflow-x-auto leading-relaxed">
{`OFFLINE_SURVIVAL_INTERNET/
├── index.html
├── categories.html
├── search.html
├── about.html
├── categories/          (${CATEGORIES.length} subfolder kategori)
├── articles/            (article-0001.html .. article-${String(ARTICLE_CATALOG.length).padStart(4, '0')}.html)
├── assets/
│   ├── css/style.css
│   ├── js/search.js
│   ├── images/          (foto lokal CC0 + diagram SVG)
│   └── icons/
├── data/                (manifest.json, categories.json, articles.json, image-sources.json)
└── progress/            (generation-progress.json, completed-articles.json)`}
              </pre>
            </section>
          </div>
        )}
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-stone-200 dark:border-stone-800 bg-stone-100/60 dark:bg-stone-950 py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-500 dark:text-stone-400">
          <div>
            <div className="font-serif font-semibold text-stone-800 dark:text-stone-200">
              {APP_INFO.appName} — &ldquo;{APP_INFO.tagline}&rdquo;
            </div>
            <p className="mt-1">
              Versi {APP_INFO.version} (Build {APP_INFO.buildNumber}) · Author: <strong className="text-stone-700 dark:text-stone-300">{APP_INFO.author}</strong> · {CATEGORIES.length} Kategori · {ARTICLE_CATALOG.length.toLocaleString('id-ID')} Artikel Offline.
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
              Pengelolaan &amp; Ekspor
            </button>
            <button
              type="button"
              onClick={() => navigateTo('about')}
              className="hover:text-stone-900 dark:hover:text-stone-100"
            >
              Tentang (v{APP_INFO.version})
            </button>
          </div>
        </div>
      </footer>

      {/* Windows & Android Install Guide Modal */}
      {showPlatformInstallModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Panduan Pasang Aplikasi Windows dan Android"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="max-w-lg w-full rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-50">
                  Pasang di Windows &amp; Android
                </h2>
                <p className="text-xs font-mono text-stone-500 dark:text-stone-400 mt-0.5">
                  {APP_INFO.appName} v{APP_INFO.version} (Build {APP_INFO.buildNumber}) · {APP_INFO.author}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPlatformInstallModal(false)}
                aria-label="Tutup panduan"
                className="p-1 text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-stone-700 dark:text-stone-300">
              <div className={`p-3.5 rounded-xl border ${isWindows ? 'border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/20' : 'border-stone-200 dark:border-stone-800'}`}>
                <div className="font-semibold flex items-center gap-2 text-stone-900 dark:text-stone-100">
                  <Monitor className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
                  Windows (Chrome / Edge / Installer .exe)
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">
                  Buka halaman utama di tab baru browser Chrome atau Microsoft Edge, lalu klik ikon <strong>Install / Pasang</strong> di bilah alamat (atau jalankan <code>npm run build:windows</code> untuk membangun file installer <code>.exe</code>).
                </p>
              </div>

              <div className={`p-3.5 rounded-xl border ${isAndroid ? 'border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/20' : 'border-stone-200 dark:border-stone-800'}`}>
                <div className="font-semibold flex items-center gap-2 text-stone-900 dark:text-stone-100">
                  <Smartphone className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
                  Android (Chrome PWA / Proyek APK Gradle)
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">
                  Di Chrome Android, ketuk menu <strong>&#8942; &rarr; Tambahkan ke layar utama / Instal aplikasi</strong>. Untuk file <code>.apk</code> native lengkap dengan ikon &amp; pembaruan tanpa install ulang, build folder <code>android/</code> atau gunakan workflow GitHub Actions yang telah disediakan.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowPlatformInstallModal(false)}
              className="w-full py-2.5 text-sm font-medium rounded-lg bg-emerald-900 dark:bg-emerald-600 text-white"
            >
              Mengerti
            </button>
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
                Pasang untuk Akses Offline di iPhone / iPad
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
              <li>Ketuk tombol <strong>Bagikan (Share)</strong> di bilah bawah Safari.</li>
              <li>Gulir ke bawah dan pilih <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.</li>
              <li>Ketuk <strong>Tambah</strong> agar perpustakaan ini tersimpan sebagai aplikasi offline lokal.</li>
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
  isGenerated: boolean;
  onOpen: (id: string) => void;
}

const ArticleCard: React.FC<ArticleCardProps> = ({ item, isGenerated, onOpen }) => {
  return (
    <button
      type="button"
      onClick={() => onOpen(item.id)}
      className="text-left rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-5 hover:border-emerald-700 dark:hover:border-emerald-500 transition-colors flex flex-col justify-between gap-4 group"
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums">
          <span>
            #{item.id} · {item.categoryName}
          </span>
          {isGenerated ? (
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Siap
            </span>
          ) : (
            <span>Batch {item.batchNumber}</span>
          )}
        </div>
        <h3 className="text-base font-serif font-semibold text-stone-900 dark:text-stone-100 mt-2 group-hover:text-emerald-800 dark:group-hover:text-emerald-400 leading-snug">
          {item.title}
          {item.wikiMeta && (
            <span className="block text-xs italic font-normal text-emerald-800 dark:text-emerald-400 mt-0.5">
              {item.wikiMeta.latinName}
            </span>
          )}
        </h3>
        <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 mt-1.5 line-clamp-2 leading-relaxed">
          {item.summary}
        </p>
      </div>
      <div className="flex items-center justify-between pt-3 border-t border-stone-100 dark:border-stone-900 text-xs text-stone-500 dark:text-stone-400">
        <span>
          {item.difficulty} · {item.photoImage && item.svgImage ? 'Foto + SVG' : item.photoImage ? 'Foto' : 'SVG'}
        </span>
        <span className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-400 font-medium">
          <BookOpen className="w-3.5 h-3.5" />
          Baca
        </span>
      </div>
    </button>
  );
};
