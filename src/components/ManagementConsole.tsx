import React, { useRef, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { ARTICLE_CATALOG, CATEGORY_STATS } from '../data/catalog';
import { CATEGORIES } from '../data/categories';
import { validateArticleContent } from '../services/articleEngine';
import {
  exportBackupJson,
  exportStandaloneOfflineZip,
} from '../services/exporter';
import { calculateStorageReport } from '../services/storage';
import { ArticleSectionContent, BatchCheckpoint } from '../types/survival';

interface ManagementConsoleProps {
  generatedArticles: Map<string, ArticleSectionContent>;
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
  checkpoint,
  isBatchRunning,
  onRunNextBatch,
  onRunBatchNumber,
  onRunAllBatches,
  onPauseBatch,
  onResetLibrary,
  onImportBackup,
}) => {
  const [zipProgress, setZipProgress] = useState<{ pct: number; msg: string } | null>(null);
  const [validationSummary, setValidationSummary] = useState<{
    checked: number;
    passed: number;
    failedIds: string[];
  } | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const storage = calculateStorageReport(generatedArticles);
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
          Sistem Pengelolaan Database, Checkpoint &amp; Ekspor Offline
        </p>
        <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-50">
          Pusat Generasi Bertahap, Validasi &amp; Arsip Offline
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
          Kelola generasi {CATEGORIES.length} batch (30 artikel/kategori Survival &amp; 60 artikel/kategori Atlas Wikipedia Flora–Fauna), pantau checkpoint penyimpanan lokal, validasi isi keselamatan, dan ekspor paket HTML siap pakai tanpa internet.
        </p>
      </div>

      {/* Checkpoint Overview Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950">
          <div className="text-xs text-stone-500 dark:text-stone-400">Artikel Selesai</div>
          <div className="text-2xl font-mono font-semibold text-stone-900 dark:text-stone-50 mt-1 tabular-nums">
            {completedCount.toLocaleString('id-ID')} / {ARTICLE_CATALOG.length.toLocaleString('id-ID')}
          </div>
          <div className="text-xs text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
            {pctComplete}% tervalidasi
          </div>
        </div>

        <div className="p-5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950">
          <div className="text-xs text-stone-500 dark:text-stone-400">Belum Selesai</div>
          <div className="text-2xl font-mono font-semibold text-stone-900 dark:text-stone-50 mt-1 tabular-nums">
            {remainingCount}
          </div>
          <div className="text-xs text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
            Gagal: {checkpoint.failedIds.length} artikel
          </div>
        </div>

        <div className="p-5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950">
          <div className="text-xs text-stone-500 dark:text-stone-400">Kategori Lengkap</div>
          <div className="text-2xl font-mono font-semibold text-stone-900 dark:text-stone-50 mt-1 tabular-nums">
            {checkpoint.completedCategoryIds.length} / {CATEGORIES.length}
          </div>
          <div className="text-xs text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
            Batch terakhir: #{checkpoint.lastBatchNumber}
          </div>
        </div>

        <div className="p-5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950">
          <div className="text-xs text-stone-500 dark:text-stone-400">Aset Visual Lokal</div>
          <div className="text-2xl font-mono font-semibold text-stone-900 dark:text-stone-50 mt-1 tabular-nums">
            {checkpoint.downloadedImagesCount} Aset Foto &amp; SVG
          </div>
          <div className="text-xs text-stone-500 dark:text-stone-400 mt-1">
            Status: {checkpoint.status === 'completed' ? 'Selesai Total' : isBatchRunning ? 'Sedang Berjalan' : 'Checkpoint Tersimpan'}
          </div>
        </div>
      </div>

      {/* Progress Bar + Batch Runner Controls */}
      <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Database className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
              Generator Artikel Bertahap (Per Kategori / Batch)
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-0.5">
              Menggunakan mesin kompilasi lokal 100% offline. Jika dijeda atau browser ditutup, proses dapat dilanjutkan tepat dari checkpoint terakhir tanpa mengulang artikel yang sudah selesai.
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
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-emerald-900 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4" />
            Jalankan 1 Batch Berikutnya
          </button>

          {!isBatchRunning ? (
            <button
              type="button"
              disabled={remainingCount === 0}
              onClick={onRunAllBatches}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-100 dark:bg-stone-900 text-stone-900 dark:text-stone-100 hover:bg-stone-200/70 dark:hover:bg-stone-800 disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              Lanjutkan Semua Sisa Batch ({remainingBatchesCount} Batch)
            </button>
          ) : (
            <button
              type="button"
              onClick={onPauseBatch}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-amber-700 text-white hover:bg-amber-600 transition-colors whitespace-nowrap"
            >
              <Pause className="w-4 h-4" />
              Jeda &amp; Simpan Checkpoint
            </button>
          )}

          <button
            type="button"
            disabled={isBatchRunning}
            onClick={handleValidateAll}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-900 disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4" />
            Validasi Kualitas ({completedCount} Artikel)
          </button>
        </div>

        {validationSummary && (
          <div className="p-4 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-sm text-emerald-950 dark:text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Hasil Validasi: <strong>{validationSummary.passed}</strong> dari{' '}
              <strong>{validationSummary.checked}</strong> artikel lolos seluruh 8 kriteria (judul unik, 15 bagian lengkap, referensi resmi, media lokal, bebas link internet wajib, info keselamatan). Gagal: {validationSummary.failedIds.length}.
            </span>
          </div>
        )}

        {/* Batch Matrix */}
        <div className="pt-4 border-t border-stone-200 dark:border-stone-800">
          <h3 className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-3">
            Peta Status {CATEGORIES.length} Batch / Kategori (Klik Batch Kosong untuk Membuat Artikelnya)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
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
        {/* Storage Report */}
        <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-6 space-y-4">
          <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
            Laporan Kapasitas Penyimpanan (Batas Maks 8 GB)
          </h2>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Seluruh artikel HTML dirancang sangat ringkas dengan gambar terkompresi dan diagram SVG lokal agar muat pada flashdisk atau kartu SD standar.
          </p>

          <dl className="space-y-2.5 text-sm pt-2">
            <div className="flex justify-between py-2 border-b border-stone-200/80 dark:border-stone-800">
              <dt className="text-stone-500 dark:text-stone-400">
                Artikel HTML Tervalidasi ({storage.articleCountGenerated} file)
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
              <dt className="text-stone-500 dark:text-stone-400">Aset Aplikasi Viewer (CSS/JS)</dt>
              <dd className="font-mono tabular-nums font-medium text-stone-900 dark:text-stone-100">
                {formatBytes(storage.appAssetsBytes)}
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
                Proyeksi Ukuran Penuh {ARTICLE_CATALOG.length.toLocaleString('id-ID')} Artikel
              </dt>
              <dd className="font-mono tabular-nums font-medium text-stone-900 dark:text-stone-100">
                ~{formatBytes(storage.estimatedFullBytes)} (Sangat Efisien &lt; 8 GB)
              </dd>
            </div>
          </dl>
        </section>

        {/* Export & Import */}
        <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-6 space-y-4">
          <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <Archive className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
            Ekspor Paket Offline &amp; Cadangan Checkpoint
          </h2>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Unduh seluruh struktur direktori statis <code>OFFLINE_SURVIVAL_INTERNET/</code> (lengkap dengan <code>index.html</code>, {CATEGORIES.length} folder kategori, artikel HTML, aset lokal, dan mesin pencari JavaScript) untuk dibuka langsung dari flashdisk tanpa server.
          </p>

          <div className="space-y-3 pt-2">
            <button
              type="button"
              disabled={zipProgress !== null}
              onClick={handleExportZip}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200 disabled:opacity-50 transition-colors"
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
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-900 transition-colors"
              >
                <Download className="w-4 h-4" />
                Ekspor Checkpoint JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-900 transition-colors"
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
                Atur ulang ke kondisi awal (hanya Batch 1)
              </span>
              <button
                type="button"
                disabled={isBatchRunning}
                onClick={onResetLibrary}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-300 dark:border-rose-900 text-rose-800 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-45 transition-colors"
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
