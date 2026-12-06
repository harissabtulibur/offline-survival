import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  FolderTree,
  Home,
  Info,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ActiveView, BrowserTab } from '../types/survival';

interface ChromeTabBarProps {
  tabs: BrowserTab[];
  activeTabId: string;
  maxTabs: number;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onNewTab: () => void;
  onBack: () => void;
  onForward: () => void;
  onRefresh: () => void;
  onGoHome: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  addressLabel: string;
  readingMode: boolean;
  onToggleReadingMode: () => void;
}

function getTabIcon(view: ActiveView) {
  switch (view) {
    case 'home':
      return <Home className="w-3.5 h-3.5 shrink-0" />;
    case 'intro':
      return <Compass className="w-3.5 h-3.5 shrink-0" />;
    case 'categories':
    case 'category-detail':
      return <FolderTree className="w-3.5 h-3.5 shrink-0" />;
    case 'search':
      return <Search className="w-3.5 h-3.5 shrink-0" />;
    case 'article':
    case 'editor':
      return <BookOpen className="w-3.5 h-3.5 shrink-0" />;
    case 'manage':
      return <ShieldCheck className="w-3.5 h-3.5 shrink-0" />;
    case 'settings':
      return <Settings className="w-3.5 h-3.5 shrink-0" />;
    case 'about':
      return <Info className="w-3.5 h-3.5 shrink-0" />;
    default:
      return <BookOpen className="w-3.5 h-3.5 shrink-0" />;
  }
}

export const ChromeTabBar: React.FC<ChromeTabBarProps> = ({
  tabs,
  activeTabId,
  maxTabs,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onBack,
  onForward,
  onRefresh,
  onGoHome,
  canGoBack,
  canGoForward,
  addressLabel,
  readingMode,
  onToggleReadingMode,
}) => {
  return (
    <div className="sticky top-0 z-30 border-b border-stone-200 dark:border-stone-800 bg-stone-200/80 dark:bg-stone-950 backdrop-blur-sm">
      {/* Row 1: Chrome-style Horizontal Tab Strip */}
      <div className="flex items-end gap-1 px-2 sm:px-3 pt-1.5 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const isActive = tab.tabId === activeTabId;
          return (
            <div
              key={tab.tabId}
              className={`group flex items-center gap-2 min-w-[130px] max-w-[220px] pl-3 pr-1.5 py-1.5 rounded-t-lg text-xs transition-colors cursor-pointer select-none shrink-0 border-t border-x ${
                isActive
                  ? 'bg-[#FBF9F5] dark:bg-[#0F1412] border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 font-medium shadow-xs'
                  : 'bg-stone-100/70 dark:bg-stone-900/70 border-transparent text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-900'
              }`}
              onClick={() => onSelectTab(tab.tabId)}
              onAuxClick={(e) => {
                if (e.button === 1 && tabs.length > 1) {
                  e.preventDefault();
                  onCloseTab(tab.tabId);
                }
              }}
              title={tab.title}
            >
              <span className="text-emerald-800 dark:text-emerald-400">
                {getTabIcon(tab.view)}
              </span>
              <span className="truncate flex-1">{tab.title}</span>
              {tab.hasUnsavedDraft && (
                <span
                  title="Ada draf belum disimpan"
                  className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                />
              )}
              {tabs.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.tabId);
                  }}
                  aria-label={`Tutup tab ${tab.title}`}
                  className="p-0.5 rounded hover:bg-stone-300/70 dark:hover:bg-stone-700 text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={onNewTab}
          disabled={tabs.length >= maxTabs}
          title={
            tabs.length >= maxTabs
              ? `Batas maksimum ${maxTabs} tab tercapai (ubah di Settings)`
              : 'Buka Tab Baru (+)'
          }
          aria-label="Tab Baru"
          className="mb-1 ml-1 p-1.5 rounded-lg text-stone-600 dark:text-stone-400 hover:bg-stone-300/60 dark:hover:bg-stone-800 disabled:opacity-35 shrink-0"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Row 2: Browser Controls + Address Breadcrumb */}
      <div className="bg-[#FBF9F5] dark:bg-[#0F1412] px-3 py-1.5 flex items-center gap-2 border-t border-stone-200/70 dark:border-stone-800/70">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={onBack}
            title="Kembali (Riwayat Tab)"
            aria-label="Kembali"
            className="p-1.5 rounded-md text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 disabled:opacity-30"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canGoForward}
            onClick={onForward}
            title="Maju (Riwayat Tab)"
            aria-label="Maju"
            className="p-1.5 rounded-md text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 disabled:opacity-30"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRefresh}
            title="Muat ulang tampilan tab"
            aria-label="Muat ulang"
            className="p-1.5 rounded-md text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onGoHome}
            title="Beranda Pencarian"
            aria-label="Beranda"
            className="p-1.5 rounded-md text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        {/* Read-only Address / Breadcrumb Bar */}
        <div className="flex-1 min-w-0 px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 text-xs font-mono text-stone-600 dark:text-stone-400 truncate">
          {addressLabel}
        </div>

        <button
          type="button"
          onClick={onToggleReadingMode}
          title="Aktifkan/nonaktifkan Mode Baca Fokus"
          className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors shrink-0 ${
            readingMode
              ? 'border-emerald-700 bg-emerald-900 text-white dark:bg-emerald-600'
              : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-900'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Mode Baca</span>
        </button>
      </div>
    </div>
  );
};
