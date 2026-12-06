import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { ARTICLE_CATALOG, CATEGORY_STATS } from '../data/catalog';
import { CATEGORIES } from '../data/categories';
import { computeEffectiveArticleStatus } from '../services/auditEngine';
import { exportCatalogCsv } from '../services/exporter';
import { ArticleAuditRecord, ArticleSectionContent } from '../types/survival';

interface Directory1500Props {
  generatedArticles: Map<string, ArticleSectionContent>;
  auditRecords: Map<string, ArticleAuditRecord>;
  layout?: 'list' | 'grid';
  onSelectArticle: (id: string, openInNewTab?: boolean) => void;
}

export const Directory1500: React.FC<Directory1500Props> = ({
  generatedArticles,
  auditRecords,
  layout = 'list',
  onSelectArticle,
}) => {
  const [selectedCat, setSelectedCat] = useState<number | 'all'>('all');
  const [filterText, setFilterText] = useState('');
  const [showAllRows, setShowAllRows] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 60;

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return ARTICLE_CATALOG.filter((item) => {
      if (selectedCat !== 'all' && item.categoryId !== selectedCat) return false;
      if (!q) return true;
      return (
        item.id.includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q) ||
        (item.wikiMeta?.latinName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [selectedCat, filterText]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRows = showAllRows
    ? filtered
    : filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
            Katalog Master Lengkap
          </p>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-50">
            Direktori Lengkap {ARTICLE_CATALOG.length.toLocaleString('id-ID')} Judul Artikel ({CATEGORIES.length} Kategori)
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            Seluruh ID 0001–{String(ARTICLE_CATALOG.length).padStart(4, '0')}: 30 artikel per kategori Survival (0001–9000) &amp; 60 artikel per kategori Atlas Wikipedia Flora–Fauna (9001–13200).
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={exportCatalogCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Unduh CSV {ARTICLE_CATALOG.length.toLocaleString('id-ID')} Judul
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 my-6">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => {
              setFilterText(e.target.value);
              setPage(1);
            }}
            placeholder="Saring ID, judul, atau nama Latin..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </div>

        <div className="md:col-span-4">
          <select
            value={selectedCat}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedCat(val === 'all' ? 'all' : Number(val));
              setPage(1);
            }}
            aria-label="Filter Kategori"
            className="w-full px-3 py-2.5 text-sm rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          >
            <option value="all">
              Semua {CATEGORIES.length} Kategori ({ARTICLE_CATALOG.length.toLocaleString('id-ID')} Artikel)
            </option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id}. {c.name} ({CATEGORY_STATS.get(c.id)?.count ?? 30})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setShowAllRows((v) => !v)}
            className="w-full px-3 py-2.5 text-sm font-medium rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
          >
            {showAllRows
              ? 'Gunakan Halaman (60/hal)'
              : `Tampilkan Semua (${filtered.length})`}
          </button>
        </div>
      </div>

      {/* Summary bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400 mb-3 tabular-nums">
        <span>
          Menampilkan {visibleRows.length} dari {filtered.length} judul terindeks
        </span>
        <span>
          Tersimpan offline: {generatedArticles.size} / {ARTICLE_CATALOG.length.toLocaleString('id-ID')} artikel
        </span>
      </div>

      {layout === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleRows.map((item) => {
            const art = generatedArticles.get(item.id);
            const effStatus = computeEffectiveArticleStatus(item, art, auditRecords.get(item.id));
            return (
              <button
                key={item.id}
                type="button"
                onClick={(e) => onSelectArticle(item.id, e.ctrlKey || e.metaKey || e.shiftKey)}
                className="text-left p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 hover:border-emerald-700 dark:hover:border-emerald-500 transition-colors space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-stone-500">
                  <span>#{item.id} · {item.categoryName}</span>
                  <span>{effStatus}</span>
                </div>
                <div className="font-semibold text-stone-900 dark:text-stone-100">
                  {art?.title ?? item.title}
                </div>
                <div className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2">
                  {art?.shortDescription ?? item.summary}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/70 text-xs font-mono text-stone-500 dark:text-stone-400">
                <th className="py-3 px-4 w-20">ID</th>
                <th className="py-3 px-4 w-48">Kategori</th>
                <th className="py-3 px-4">Judul &amp; Deskripsi Singkat</th>
                <th className="py-3 px-4 w-40 text-right">Status Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/70 dark:divide-stone-800/70 text-sm">
              {visibleRows.map((item) => {
                const art = generatedArticles.get(item.id);
                const effStatus = computeEffectiveArticleStatus(
                  item,
                  art,
                  auditRecords.get(item.id)
                );
                return (
                  <tr
                    key={item.id}
                    onClick={(e) => onSelectArticle(item.id, e.ctrlKey || e.metaKey || e.shiftKey)}
                    className="hover:bg-stone-50 dark:hover:bg-stone-900/50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs text-stone-500 dark:text-stone-400 align-top tabular-nums">
                      {item.id}
                    </td>
                    <td className="py-3 px-4 text-xs text-stone-700 dark:text-stone-300 align-top">
                      {item.categoryId}. {item.categoryName}
                    </td>
                    <td className="py-3 px-4 align-top">
                      <div className="font-semibold text-stone-900 dark:text-stone-100">
                        {art?.title ?? item.title}
                        {item.wikiMeta && (
                          <span className="ml-2 text-xs italic font-normal text-emerald-800 dark:text-emerald-400">
                            ({item.wikiMeta.latinName})
                          </span>
                        )}
                        {art?.editSource === 'MANUAL_EDIT' && (
                          <span className="ml-2 text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                            [v{art.version ?? 1} · Edit]
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-stone-600 dark:text-stone-400 mt-0.5 line-clamp-2">
                        {art?.shortDescription ?? item.summary}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right align-top text-xs font-mono whitespace-nowrap">
                      <span
                        className={
                          effStatus === 'VERIFIED'
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : effStatus === 'IMAGE_MISSING' || effStatus === 'NEEDS_SOURCE'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-stone-500 dark:text-stone-400'
                        }
                      >
                        {effStatus}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!showAllRows && totalPages > 1 && (
        <div className="flex items-center justify-between gap-4 mt-5 text-sm">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3.5 py-2 rounded-lg border border-stone-200 dark:border-stone-800 disabled:opacity-40 hover:bg-stone-100 dark:hover:bg-stone-900 text-stone-800 dark:text-stone-200"
          >
            Sebelumnya
          </button>
          <span className="font-mono text-xs text-stone-500 dark:text-stone-400 tabular-nums">
            Halaman {safePage} dari {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3.5 py-2 rounded-lg border border-stone-200 dark:border-stone-800 disabled:opacity-40 hover:bg-stone-100 dark:hover:bg-stone-900 text-stone-800 dark:text-stone-200"
          >
            Berikutnya
          </button>
        </div>
      )}
    </div>
  );
};
