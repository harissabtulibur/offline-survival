import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  Eye,
  HardDrive,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { ARTICLE_CATALOG, CATEGORY_STATS } from '../data/catalog';
import { CATEGORIES } from '../data/categories';
import { CATEGORY_OVERLAPS } from '../data/categoryNormalizer';
import { validateArticleContent } from '../services/articleEngine';
import {
  buildAuditQueueItems,
  computeProjectAuditSummary,
  getCatalogDuplicateGroups,
} from '../services/auditEngine';
import {
  exportBackupJson,
  exportStandaloneOfflineZip,
} from '../services/exporter';
import { calculateStorageReport } from '../services/storage';
import {
  ArticleAuditRecord,
  ArticleRevision,
  ArticleSectionContent,
  AuditLogEntry,
  BatchCheckpoint,
  VerificationStatus,
} from '../types/survival';

interface ManagementConsoleProps {
  generatedArticles: Map<string, ArticleSectionContent>;
  auditRecords: Map<string, ArticleAuditRecord>;
  revisions: ArticleRevision[];
  auditLogs: AuditLogEntry[];
  checkpoint: BatchCheckpoint;
  isBatchRunning: boolean;
  onRunNextBatch: () => Promise<void>;
  onRunBatchNumber: (batchNum: number) => Promise<void>;
  onRunAllBatches: () => Promise<void>;
  onPauseBatch: () => void;
  onResetLibrary: () => Promise<void>;
  onImportBackup: (
    articles: ArticleSectionContent[],
    checkpoint: BatchCheckpoint
  ) => Promise<void>;
  onOpenArticle: (id: string, openInNewTab?: boolean) => void;
  onEditArticle: (id: string) => void;
  onSetAuditStatus: (id: string, status: VerificationStatus, note?: string) => Promise<void>;
  onReauditArticle: (id: string) => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(3)} GB`;
}

export const ManagementConsole: React.FC<ManagementConsoleProps> = ({
  generatedArticles,
  auditRecords,
  revisions,
  auditLogs,
  checkpoint,
  isBatchRunning,
  onRunNextBatch,
  onRunBatchNumber,
  onRunAllBatches,
  onPauseBatch,
  onResetLibrary,
  onImportBackup,
  onOpenArticle,
  onEditArticle,
  onSetAuditStatus,
  onReauditArticle,
}) => {
  const [zipProgress, setZipProgress] = useState<{ pct: number; msg: string } | null>(null);
  const [validationSummary, setValidationSummary] = useState<{
    checked: number;
    passed: number;
    failedIds: string[];
  } | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [qcFilter, setQcFilter] = useState<
    VerificationStatus | 'ALL' | 'DUPLICATE_LATIN' | 'MANUAL_EDIT'
  >('IMAGE_MISSING');
  const [qcSearch, setQcSearch] = useState('');
  const [showOverlaps, setShowOverlaps] = useState(false);
  const [showDuplicates, setShowDuplicates] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const storage = useMemo(
    () => calculateStorageReport(generatedArticles),
    [generatedArticles]
  );

  const auditSummary = useMemo(
    () => computeProjectAuditSummary(generatedArticles, auditRecords, revisions.length),
    [generatedArticles, auditRecords, revisions.length]
  );

  const qcItems = useMemo(
    () => buildAuditQueueItems(generatedArticles, auditRecords, qcFilter, qcSearch, 60),
    [generatedArticles, auditRecords, qcFilter, qcSearch]
  );

  const duplicateGroups = useMemo(() => getCatalogDuplicateGroups().groups, []);

  const completedCount = generatedArticles.size;
  const remainingCount = ARTICLE_CATALOG.length - completedCount;
  const pctComplete = Math.round((completedCount / ARTICLE_CATALOG.length) * 100);
  const remainingBatchesCount = CATEGORIES.filter((cat) => {
    const items = CATEGORY_STATS.get(cat.id)?.items ?? [];
    return items.some((it) => !generatedArticles.has(it.id));
  }).length;

  const handleValidateAll = () => {
    let passed = 0;
    const failedIds: string[] = [];
    for (const art of generatedArticles.values()) {
      const res = validateArticleContent(art);
      if (res.isValid) passed++;
      else failedIds.push(art.id);
    }
    setValidationSummary({
      checked: generatedArticles.size,
      passed,
      failedIds,
    });
  };

  const handleExportZip = async () => {
    setZipProgress({ pct: 0, msg: 'Memulai pengemasan offline...' });
    try {
      await exportStandaloneOfflineZip(
        generatedArticles,
        checkpoint,
        (pct, msg) => setZipProgress({ pct, msg })
      );
    } finally {
      setTimeout(() => setZipProgress(null), 2000);
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.articles) || !parsed.checkpoint) {
        setImportMessage('Format berkas JSON cadangan tidak sesuai.');
        return;
      }
      await onImportBackup(parsed.articles, parsed.checkpoint);
      setImportMessage(
        `Berhasil memulihkan ${parsed.articles.length} artikel dari berkas cadangan.`
      );
    } catch {
      setImportMessage('Gagal membaca berkas JSON cadangan.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="pb-6 border-b border-stone-200 dark:border-stone-800">
        <p className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
          Audit Nyata Database, Quality Control Visual &amp; Ekspor Offline
        </p>
        <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-50">
          Pusat Pengelolaan, Audit Kualitas &amp; Arsip Offline
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
          Angka audit dihitung langsung dari isi database lokal tanpa angka buatan. Perbaiki artikel langsung melalui Editor, tandai status verifikasi, kelola batch, dan ekspor arsip statis offline.
        </p>
      </div>

      {/* Real Database Audit Summary (20-Point Transparent Metrics) */}
      <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
              Laporan Audit Database Nyata ({auditSummary.totalArticles.toLocaleString('id-ID')} Artikel)
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Pemeriksaan otomatis atas status gambar, kecocokan objek visual, tautan internal, duplikasi nama ilmiah, dan tumpang tindih kategori.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowOverlaps((v) => !v)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-900"
            >
              Tumpang Tindih Kategori ({auditSummary.redundantCategoryCount})
            </button>
            <button
              type="button"
              onClick={() => setShowDuplicates((v) => !v)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-900"
            >
              Grup Duplikat Ilmiah ({auditSummary.duplicateGroupsCount})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          <div className="p-3.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50">
            <div className="text-stone-500 dark:text-stone-400">Siap Offline</div>
            <div className="text-xl font-mono font-semibold mt-1 tabular-nums text-stone-900 dark:text-stone-100">
              {auditSummary.readyOfflineCount.toLocaleString('id-ID')}
            </div>
            <div className="text-[11px] text-stone-500 mt-0.5">
              Belum kompilasi: {auditSummary.incompleteArticles}
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/30">
            <div className="text-emerald-800 dark:text-emerald-300">Terverifikasi (VERIFIED)</div>
            <div className="text-xl font-mono font-semibold mt-1 tabular-nums text-emerald-900 dark:text-emerald-200">
              {auditSummary.verifiedArticles.toLocaleString('id-ID')}
            </div>
            <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
              Belum diperiksa: {auditSummary.notCheckedArticles.toLocaleString('id-ID')}
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/30">
            <div className="text-amber-800 dark:text-amber-300">IMAGE_MISSING</div>
            <div className="text-xl font-mono font-semibold mt-1 tabular-nums text-amber-900 dark:text-amber-200">
              {auditSummary.imageMissingCount.toLocaleString('id-ID')}
            </div>
            <div className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
              Mismatch: {auditSummary.imageMismatchCount} · Foto Valid: {auditSummary.verifiedImagesCount}
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50">
            <div className="text-stone-500 dark:text-stone-400">Asal Visual Valid</div>
            <div className="text-xl font-mono font-semibold mt-1 tabular-nums text-stone-900 dark:text-stone-100">
              {auditSummary.originalPhotosCount} Asli · {auditSummary.aiImagesCount} AI
            </div>
            <div className="text-[11px] text-stone-500 mt-0.5">
              Tautan kurasi: {auditSummary.curatedLinksValidCount}/{auditSummary.curatedLinksTotalCount} valid
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50">
            <div className="text-stone-500 dark:text-stone-400">Duplikat &amp; Revisi</div>
            <div className="text-xl font-mono font-semibold mt-1 tabular-nums text-stone-900 dark:text-stone-100">
              {auditSummary.duplicateArticleCount} Entri
            </div>
            <div className="text-[11px] text-stone-500 mt-0.5">
              Edit Manual: {auditSummary.manualEditsCount} · Revisi: {auditSummary.revisionsCount}
            </div>
          </div>
        </div>

        {/* Category Overlap Explorer */}
        {showOverlaps && (
          <div className="p-4 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/70 space-y-2 max-h-60 overflow-y-auto">
            <div className="text-xs font-semibold text-stone-900 dark:text-stone-100">
              Daftar Tumpang Tindih Kategori Terdeteksi ({CATEGORY_OVERLAPS.length} Pasang)
            </div>
            {CATEGORY_OVERLAPS.slice(0, 40).map((ov) => (
              <div key={ov.id} className="text-xs border-t border-stone-200 dark:border-stone-800 pt-2">
                <span className="font-mono font-semibold">
                  Kategori #{ov.categoryIds.join(' & #')}
                </span>{' '}
                — {ov.reason}. <span className="text-stone-500">{ov.recommendation}</span>
              </div>
            ))}
          </div>
        )}

        {/* Duplicate Species Explorer */}
        {showDuplicates && (
          <div className="p-4 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/70 space-y-2 max-h-60 overflow-y-auto">
            <div className="text-xs font-semibold text-stone-900 dark:text-stone-100">
              Grup Nama Ilmiah / Judul Ganda ({duplicateGroups.length} Grup)
            </div>
            {duplicateGroups.slice(0, 40).map((grp) => (
              <div key={grp.key} className="text-xs border-t border-stone-200 dark:border-stone-800 pt-2">
                <span className="font-mono italic font-semibold">{grp.key}</span>:{' '}
                {grp.items.map((x) => `#${x.id} ${x.title} (Kat ${x.categoryId})`).join(' · ')}
              </div>
            ))}
          </div>
        )}

        {/* Quality Control Worklist */}
        <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Antrean Audit &amp; Quality Control Artikel (Maks 60 per tampilan)
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={qcSearch}
                  onChange={(e) => setQcSearch(e.target.value)}
                  placeholder="Filter ID / judul / nama Latin..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                />
              </div>
              <select
                value={qcFilter}
                onChange={(e) =>
                  setQcFilter(
                    e.target.value as VerificationStatus | 'ALL' | 'DUPLICATE_LATIN' | 'MANUAL_EDIT'
                  )
                }
                aria-label="Filter status QC"
                className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
              >
                <option value="IMAGE_MISSING">Foto Belum Ada (IMAGE_MISSING)</option>
                <option value="NOT_CHECKED">Belum Diperiksa (NOT_CHECKED)</option>
                <option value="NEEDS_CORRECTION">Perlu Koreksi</option>
                <option value="NEEDS_SOURCE">Perlu Sumber</option>
                <option value="BROKEN_LINK">Tautan Rusak</option>
                <option value="DUPLICATE_LATIN">Duplikat Nama Latin</option>
                <option value="MANUAL_EDIT">Hasil Edit Manual</option>
                <option value="VERIFIED">Terverifikasi (VERIFIED)</option>
                <option value="ALL">Semua Artikel</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-stone-200 dark:border-stone-800">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-stone-50 dark:bg-stone-900 text-stone-500 dark:text-stone-400 font-mono">
                  <th className="p-2.5">ID</th>
                  <th className="p-2.5">Artikel &amp; Kategori</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5">Temuan Audit</th>
                  <th className="p-2.5 text-right">Aksi QC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70 dark:divide-stone-800/70">
                {qcItems.map((row) => (
                  <tr key={row.catalogItem.id} className="hover:bg-stone-50/70 dark:hover:bg-stone-900/40">
                    <td className="p-2.5 font-mono text-stone-500 align-top">
                      #{row.catalogItem.id}
                    </td>
                    <td className="p-2.5 align-top max-w-xs">
                      <div className="font-semibold text-stone-900 dark:text-stone-100">
                        {row.content?.title ?? row.catalogItem.title}
                      </div>
                      <div className="text-[11px] text-stone-500">
                        {row.catalogItem.categoryName} · v{row.content?.version ?? 1}
                      </div>
                    </td>
                    <td className="p-2.5 font-mono align-top whitespace-nowrap">
                      <span
                        className={
                          row.effectiveStatus === 'VERIFIED'
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : row.effectiveStatus === 'IMAGE_MISSING' || row.effectiveStatus === 'NEEDS_SOURCE'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-stone-700 dark:text-stone-300'
                        }
                      >
                        {row.effectiveStatus}
                      </span>
                      <div className="text-[10px] text-stone-400">
                        Foto: {row.imageStatus}
                      </div>
                    </td>
                    <td className="p-2.5 text-stone-600 dark:text-stone-400 align-top max-w-xs">
                      {row.issues.length > 0 ? row.issues[0] : 'Siap terindeks'}
                    </td>
                    <td className="p-2.5 text-right align-top">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onReauditArticle(row.catalogItem.id)}
                          title="Periksa Ulang"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Periksa Ulang
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditArticle(row.catalogItem.id)}
                          title="Perbaiki di Editor"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-900 text-white hover:bg-emerald-800"
                        >
                          <Edit3 className="w-3 h-3" />
                          Perbaiki
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onSetAuditStatus(
                              row.catalogItem.id,
                              'VERIFIED',
                              'Ditandai terverifikasi oleh pemeriksa lokal'
                            )
                          }
                          className="px-2 py-1 rounded border border-emerald-700 text-emerald-800 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                        >
                          Tandai Terverifikasi
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onSetAuditStatus(
                              row.catalogItem.id,
                              'NEEDS_SOURCE',
                              'Membutuhkan verifikasi sumber foto/referensi tambahan'
                            )
                          }
                          className="px-2 py-1 rounded border border-amber-600 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                        >
                          Perlu Sumber
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onSetAuditStatus(
                              row.catalogItem.id,
                              'DUPLICATE',
                              'Ditandai sebagai entri duplikat/tumpang tindih'
                            )
                          }
                          className="px-2 py-1 rounded border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
                        >
                          Duplikat
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenArticle(row.catalogItem.id, true)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800"
                        >
                          <Eye className="w-3 h-3" />
                          Lihat Artikel
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Audit Activity Logs */}
      {auditLogs.length > 0 && (
        <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-5 space-y-2">
          <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
            Log Aktivitas Audit &amp; Revisi Terbaru ({auditLogs.length})
          </h2>
          <div className="max-h-40 overflow-y-auto divide-y divide-stone-100 dark:divide-stone-900 text-xs">
            {auditLogs.slice(0, 15).map((log) => (
              <div key={log.logId} className="py-1.5 flex items-center justify-between gap-2">
                <span>
                  <strong className="font-mono">[{log.objectType}:{log.objectId}]</strong>{' '}
                  {log.action} — <span className="text-stone-500">{log.result}</span>
                </span>
                <span className="font-mono text-[11px] text-stone-400 shrink-0">
                  {new Date(log.timestamp).toLocaleTimeString('id-ID')}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Batch Progress Runner */}
      <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Database className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
              Generator Artikel Bertahap ({CATEGORIES.length} Batch)
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-0.5">
              Status: {completedCount.toLocaleString('id-ID')} / {ARTICLE_CATALOG.length.toLocaleString('id-ID')} ({pctComplete}%) · Kategori lengkap: {checkpoint.completedCategoryIds.length} / {CATEGORIES.length}
            </p>
          </div>
        </div>

        <div className="w-full h-3 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
          <div
            className="h-full bg-emerald-800 dark:bg-emerald-500 transition-all duration-300"
            style={{ width: `${pctComplete}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isBatchRunning || remainingCount === 0}
            onClick={onRunNextBatch}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-emerald-900 dark:bg-emerald-600 text-white hover:bg-emerald-800 disabled:opacity-45 whitespace-nowrap"
          >
            <Play className="w-4 h-4" />
            Jalankan 1 Batch Berikutnya
          </button>

          {!isBatchRunning ? (
            <button
              type="button"
              disabled={remainingCount === 0}
              onClick={onRunAllBatches}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-100 dark:bg-stone-900 text-stone-900 dark:text-stone-100 disabled:opacity-45 whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              Lanjutkan Semua Sisa Batch ({remainingBatchesCount})
            </button>
          ) : (
            <button
              type="button"
              onClick={onPauseBatch}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-amber-700 text-white hover:bg-amber-600 whitespace-nowrap"
            >
              <Pause className="w-4 h-4" />
              Jeda &amp; Simpan Checkpoint
            </button>
          )}

          <button
            type="button"
            disabled={isBatchRunning}
            onClick={handleValidateAll}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-900 disabled:opacity-45 whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4" />
            Validasi Struktur ({completedCount})
          </button>
        </div>

        {validationSummary && (
          <div className="p-4 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-sm text-emerald-950 dark:text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Hasil Validasi Struktur HTML: <strong>{validationSummary.passed}</strong> dari{' '}
              <strong>{validationSummary.checked}</strong> artikel lolos. Gagal: {validationSummary.failedIds.length}.
            </span>
          </div>
        )}

        <div className="pt-4 border-t border-stone-200 dark:border-stone-800">
          <h3 className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-3">
            Peta Status {CATEGORIES.length} Batch / Kategori
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2 max-h-72 overflow-y-auto">
            {CATEGORIES.map((cat) => {
              const catItems = CATEGORY_STATS.get(cat.id)?.items ?? [];
              const totalInBatch = catItems.length || 30;
              let doneInBatch = 0;
              for (const item of catItems) {
                if (generatedArticles.has(item.id)) doneInBatch++;
              }
              const isComplete = doneInBatch >= totalInBatch;
              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={isBatchRunning || isComplete}
                  onClick={() => onRunBatchNumber(cat.id)}
                  title={`Batch ${cat.id}: ${cat.name} (${doneInBatch}/${totalInBatch})`}
                  className={`p-2 rounded-lg border text-left transition-colors ${
                    isComplete
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200'
                      : 'border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 hover:border-stone-400 dark:hover:border-stone-600 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  <div className="text-[11px] font-mono tabular-nums font-semibold">
                    B{String(cat.id).padStart(2, '0')} · {doneInBatch}/{totalInBatch}
                  </div>
                  <div className="text-[11px] truncate mt-0.5">{cat.name}</div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Two-Column: Storage Capacity Report + Export/Import Offline Archive */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-6 space-y-4">
          <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
            Laporan Kapasitas Penyimpanan (Batas Maks 8 GB)
          </h2>
          <dl className="space-y-2.5 text-sm pt-2">
            <div className="flex justify-between py-2 border-b border-stone-200/80 dark:border-stone-800">
              <dt className="text-stone-500 dark:text-stone-400">
                Artikel HTML ({storage.articleCountGenerated} file)
              </dt>
              <dd className="font-mono tabular-nums font-medium text-stone-900 dark:text-stone-100">
                {formatBytes(storage.articlesHtmlBytes)}
              </dd>
            </div>
            <div className="flex justify-between py-2 border-b border-stone-200/80 dark:border-stone-800">
              <dt className="text-stone-500 dark:text-stone-400">
                Indeks JSON {ARTICLE_CATALOG.length.toLocaleString('id-ID')} Judul
              </dt>
              <dd className="font-mono tabular-nums font-medium text-stone-900 dark:text-stone-100">
                {formatBytes(storage.catalogJsonBytes)}
              </dd>
            </div>
            <div className="flex justify-between py-2 border-b border-stone-200/80 dark:border-stone-800">
              <dt className="text-stone-500 dark:text-stone-400">Gambar Lokal &amp; Diagram SVG</dt>
              <dd className="font-mono tabular-nums font-medium text-stone-900 dark:text-stone-100">
                {formatBytes(storage.localImagesBytes)}
              </dd>
            </div>
            <div className="flex justify-between py-2 border-b border-stone-200/80 dark:border-stone-800">
              <dt className="font-semibold text-stone-900 dark:text-stone-100">
                Total Terpakai Saat Ini
              </dt>
              <dd className="font-mono tabular-nums font-semibold text-emerald-800 dark:text-emerald-400">
                {formatBytes(storage.totalBytes)} ({storage.percentUsed.toFixed(4)}% dari 8 GB)
              </dd>
            </div>
            <div className="flex justify-between py-2">
              <dt className="text-stone-500 dark:text-stone-400">
                Proyeksi Ukuran Penuh
              </dt>
              <dd className="font-mono tabular-nums font-medium text-stone-900 dark:text-stone-100">
                ~{formatBytes(storage.estimatedFullBytes)} (&lt; 8 GB)
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-6 space-y-4">
          <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <Archive className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
            Ekspor Paket Offline &amp; Cadangan Checkpoint
          </h2>

          <div className="space-y-3 pt-2">
            <button
              type="button"
              disabled={zipProgress !== null}
              onClick={handleExportZip}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200 disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {zipProgress
                ? `${zipProgress.msg} (${zipProgress.pct}%)`
                : `Unduh Paket HTML Offline Lengkap (.zip · ${completedCount} Artikel)`}
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => exportBackupJson(generatedArticles, checkpoint)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-900"
              >
                <Download className="w-4 h-4" />
                Ekspor Checkpoint JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-900"
              >
                <Upload className="w-4 h-4" />
                Impor Checkpoint JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileImport}
                className="hidden"
              />
            </div>

            {importMessage && (
              <p className="text-xs text-emerald-800 dark:text-emerald-400 pt-1">
                {importMessage}
              </p>
            )}

            <div className="pt-4 mt-4 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-4">
              <span className="text-xs text-stone-500 dark:text-stone-400">
                Atur ulang ke kondisi awal (Batch 1)
              </span>
              <button
                type="button"
                disabled={isBatchRunning}
                onClick={onResetLibrary}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-300 dark:border-rose-900 text-rose-800 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-45"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset ke Batch 1
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
