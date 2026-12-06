import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  FilePlus2,
  Printer,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ARTICLE_BY_ID, ARTICLE_CATALOG, CATEGORY_STATS } from '../data/catalog';
import { CATEGORIES } from '../data/categories';
import { getRelatedRecommendations } from '../services/searchEngine';
import { findWikiSegments } from '../services/wikiLinker';
import { ArticleCatalogItem, ArticleSectionContent } from '../types/survival';
import { TechnicalDiagram } from './TechnicalDiagram';

interface WikiLinkedTextProps {
  text: string;
  currentArticleId: string;
  onSelectArticle: (id: string) => void;
  maxLinks?: number;
}

const WikiLinkedText: React.FC<WikiLinkedTextProps> = ({
  text,
  currentArticleId,
  onSelectArticle,
  maxLinks = 5,
}) => {
  const segments = useMemo(
    () => findWikiSegments(text, currentArticleId, maxLinks),
    [text, currentArticleId, maxLinks]
  );

  return (
    <>
      {segments.map((seg, idx) =>
        seg.type === 'text' ? (
          <React.Fragment key={idx}>{seg.text}</React.Fragment>
        ) : (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectArticle(seg.articleId)}
            title={`Buka artikel #${seg.articleId}: ${seg.title} (${seg.categoryName})`}
            className="inline text-left font-medium text-emerald-800 dark:text-emerald-400 underline decoration-dotted decoration-emerald-600/70 dark:decoration-emerald-400/70 underline-offset-4 hover:decoration-solid hover:text-emerald-950 dark:hover:text-emerald-300 transition-colors cursor-pointer"
          >
            {seg.text}
          </button>
        )
      )}
    </>
  );
};

interface ArticleReaderProps {
  catalogItem: ArticleCatalogItem;
  content?: ArticleSectionContent;
  onBack: () => void;
  onSelectArticle: (id: string) => void;
  onSelectCategory: (categoryId: number) => void;
  onGenerateSingle: (item: ArticleCatalogItem) => Promise<void>;
  onGenerateBatch: (batchNumber: number) => Promise<void>;
}

export const ArticleReader: React.FC<ArticleReaderProps> = ({
  catalogItem,
  content,
  onBack,
  onSelectArticle,
  onSelectCategory,
  onGenerateSingle,
  onGenerateBatch,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [svgFailed, setSvgFailed] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    setSvgFailed(false);
  }, [catalogItem.id, catalogItem.localImage, catalogItem.photoImage, catalogItem.svgImage]);

  const category = CATEGORIES.find((c) => c.id === catalogItem.categoryId)!;
  const related = getRelatedRecommendations(catalogItem, 5);
  const batchArticleCount = CATEGORY_STATS.get(catalogItem.categoryId)?.count ?? 30;
  const wiki = content?.wikiMeta ?? catalogItem.wikiMeta;
  const photoPath = content?.photo?.imagePath ?? catalogItem.photoImage;
  const photoOrigin = content?.photo?.origin ?? catalogItem.photoOrigin;
  const photoSource = content?.photo?.source ?? catalogItem.photoSource;
  const svgPlatePath = content?.svgPlatePath ?? catalogItem.svgImage;
  const primaryImage = photoPath ?? catalogItem.localImage;
  const hasDualImages = Boolean(photoPath && svgPlatePath);

  const prevId =
    catalogItem.numericId > 1
      ? String(catalogItem.numericId - 1).padStart(4, '0')
      : null;
  const nextId =
    catalogItem.numericId < ARTICLE_CATALOG.length
      ? String(catalogItem.numericId + 1).padStart(4, '0')
      : null;

  const handleGenerateOne = async () => {
    setIsGenerating(true);
    try {
      await onGenerateSingle(catalogItem);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateThisBatch = async () => {
    setIsGenerating(true);
    try {
      await onGenerateBatch(catalogItem.batchNumber);
    } finally {
      setIsGenerating(false);
    }
  };

  const tocSections = [
    { id: 'tujuan', label: '01. Tujuan Pembelajaran' },
    { id: 'peralatan', label: '02. Peralatan & Bahan' },
    { id: 'dasar', label: '03. Penjelasan Dasar' },
    { id: 'langkah', label: '04. Langkah Pelaksanaan' },
    { id: 'alternatif', label: '05. Metode Alternatif' },
    { id: 'contoh', label: '06. Contoh Nyata' },
    { id: 'kesalahan', label: '07. Kesalahan Dihindari' },
    { id: 'keselamatan', label: '08. Risiko & Keselamatan' },
    { id: 'indonesia', label: '09. Tips Kondisi Indonesia' },
    { id: 'ilustrasi', label: '10. Ilustrasi Pendukung' },
    { id: 'referensi', label: '11. Sumber Referensi' },
    { id: 'terkait', label: '12. Artikel Terkait' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-100/70 dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
          <button
            type="button"
            onClick={() => onSelectCategory(category.id)}
            className="text-sm text-stone-600 dark:text-stone-400 hover:text-emerald-800 dark:hover:text-emerald-400 transition-colors underline-offset-4 hover:underline truncate max-w-[260px]"
          >
            {category.id}. {category.name}
          </button>
        </div>

        <div className="flex items-center gap-3">
          {content && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-900 transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              Cetak Panduan
            </button>
          )}
        </div>
      </div>

      {/* Main Asymmetric Reading Canvas (70% Body / 30% Sticky TOC & Metadata) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-8 items-start">
        <article className="lg:col-span-8 max-w-prose">
          {/* Unboxed Metadata Line */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-stone-500 dark:text-stone-400 mb-3 tabular-nums">
            <span>Artikel #{catalogItem.id}</span>
            <span aria-hidden="true">·</span>
            <span>{category.name}</span>
            <span aria-hidden="true">·</span>
            <span>Tingkat {catalogItem.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span>Risiko {catalogItem.riskLevel}</span>
            <span aria-hidden="true">·</span>
            <span>Batch {catalogItem.batchNumber}</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900 dark:text-stone-50 leading-tight mb-4"
            style={{ textWrap: 'balance' }}
          >
            {catalogItem.title}
          </h1>

          <p className="text-base sm:text-lg text-stone-700 dark:text-stone-300 leading-relaxed mb-6">
            <WikiLinkedText
              text={catalogItem.summary}
              currentArticleId={catalogItem.id}
              onSelectArticle={onSelectArticle}
              maxLinks={3}
            />
          </p>

          {/* Wikipedia-Style Infobox for Flora & Fauna Species */}
          {wiki && (
            <aside className="mb-8 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900/90 overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 bg-emerald-900/10 dark:bg-emerald-950/60 border-b border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                    Ensiklopedia {wiki.kingdom === 'Plantae' ? 'Botani Nusantara' : 'Zoologi Nusantara'}
                  </div>
                  <h2 className="text-lg sm:text-xl font-serif font-semibold text-stone-900 dark:text-stone-50">
                    {wiki.commonName}
                  </h2>
                  <p className="text-sm italic text-stone-600 dark:text-stone-400 font-serif">
                    {wiki.latinName}
                  </p>
                </div>
                {photoOrigin && (
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium ${
                      photoOrigin === 'Gambar Asli'
                        ? 'bg-emerald-900 text-white dark:bg-emerald-600'
                        : 'bg-amber-800 text-white dark:bg-amber-700'
                    }`}
                  >
                    {photoOrigin === 'Gambar Asli' ? (
                      <Camera className="w-3.5 h-3.5" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    {photoOrigin}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12">
                {photoPath && !imgFailed && (
                  <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-950">
                    <img
                      src={photoPath}
                      alt={wiki.commonName}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-full h-56 md:h-full object-cover"
                    />
                  </div>
                )}
                <div className={photoPath && !imgFailed ? 'md:col-span-7 p-4' : 'md:col-span-12 p-4'}>
                  <dl className="divide-y divide-stone-200/80 dark:divide-stone-800 text-xs sm:text-sm">
                    <div className="py-1.5 grid grid-cols-3 gap-2">
                      <dt className="font-medium text-stone-500 dark:text-stone-400">Kerajaan</dt>
                      <dd className="col-span-2 text-stone-900 dark:text-stone-100">{wiki.kingdom}</dd>
                    </div>
                    <div className="py-1.5 grid grid-cols-3 gap-2">
                      <dt className="font-medium text-stone-500 dark:text-stone-400">Divisi / Filum</dt>
                      <dd className="col-span-2 text-stone-900 dark:text-stone-100">{wiki.divisionOrPhylum}</dd>
                    </div>
                    <div className="py-1.5 grid grid-cols-3 gap-2">
                      <dt className="font-medium text-stone-500 dark:text-stone-400">Kelas / Ordo</dt>
                      <dd className="col-span-2 text-stone-900 dark:text-stone-100">
                        {wiki.className} · {wiki.order}
                      </dd>
                    </div>
                    <div className="py-1.5 grid grid-cols-3 gap-2">
                      <dt className="font-medium text-stone-500 dark:text-stone-400">Famili · Genus</dt>
                      <dd className="col-span-2 text-stone-900 dark:text-stone-100">
                        {wiki.family} · <em>{wiki.genus}</em>
                      </dd>
                    </div>
                    <div className="py-1.5 grid grid-cols-3 gap-2">
                      <dt className="font-medium text-stone-500 dark:text-stone-400">Habitat</dt>
                      <dd className="col-span-2 text-stone-900 dark:text-stone-100">{wiki.habitat}</dd>
                    </div>
                    <div className="py-1.5 grid grid-cols-3 gap-2">
                      <dt className="font-medium text-stone-500 dark:text-stone-400">Sebaran</dt>
                      <dd className="col-span-2 text-stone-900 dark:text-stone-100">{wiki.distribution}</dd>
                    </div>
                    <div className="py-1.5 grid grid-cols-3 gap-2">
                      <dt className="font-medium text-stone-500 dark:text-stone-400">Ciri Utama</dt>
                      <dd className="col-span-2 text-stone-900 dark:text-stone-100">{wiki.identifyingTraits}</dd>
                    </div>
                    <div className="pt-1.5 grid grid-cols-3 gap-2">
                      <dt className="font-medium text-stone-500 dark:text-stone-400">Konservasi</dt>
                      <dd className="col-span-2 font-medium text-emerald-900 dark:text-emerald-400">
                        {wiki.conservationStatus}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
              {photoSource && (
                <div className="px-4 py-2 text-[11px] text-stone-500 dark:text-stone-400 border-t border-stone-200 dark:border-stone-800 bg-stone-100/70 dark:bg-stone-950/60">
                  Sumber Visual: {photoSource} · Lisensi: CC0 1.0 Public Domain
                </div>
              )}
            </aside>
          )}

          {/* Dual Media Documentation (Photo/AI Image + Preserved SVG Plate) */}
          <div className={`mb-8 grid gap-4 ${hasDualImages && !wiki ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
            {!wiki && (
              <figure>
                <div className="overflow-hidden rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 aspect-[16/9] relative">
                  {!imgFailed ? (
                    <img
                      src={primaryImage}
                      alt={catalogItem.title}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-stone-100 dark:bg-stone-900">
                      <BookOpen className="w-10 h-10 text-stone-400 mb-2" />
                      <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                        {catalogItem.title}
                      </p>
                      <p className="text-xs text-stone-500 mt-1">
                        Ilustrasi Arsip Lokal · {category.name}
                      </p>
                    </div>
                  )}
                  {photoOrigin && (
                    <span
                      className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium shadow-xs ${
                        photoOrigin === 'Gambar Asli'
                          ? 'bg-emerald-900/95 text-white'
                          : 'bg-amber-800/95 text-white'
                      }`}
                    >
                      {photoOrigin === 'Gambar Asli' ? (
                        <Camera className="w-3 h-3" />
                      ) : (
                        <Sparkles className="w-3 h-3" />
                      )}
                      {photoOrigin}
                    </span>
                  )}
                </div>
                <figcaption className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                  {photoSource
                    ? `Sumber Gambar: ${photoSource} · Lisensi: CC0 1.0 Public Domain`
                    : `Pelat Ilustrasi: ${category.imageSource} · Lisensi: ${category.imageLicense}`}
                </figcaption>
              </figure>
            )}

            {/* Preserved SVG Plate whenever an article has both Photo + SVG (or Wiki + SVG) */}
            {svgPlatePath && (photoPath || wiki) && !svgFailed && (
              <figure>
                <div className="overflow-hidden rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 aspect-[16/9] relative">
                  <img
                    src={svgPlatePath}
                    alt={`Pelat Ilustrasi SVG ${catalogItem.title}`}
                    onError={() => setSvgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-stone-900/85 text-stone-100">
                    Ilustrasi Vektor SVG
                  </span>
                </div>
                <figcaption className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                  Gambar 2 (Pelat SVG Offline): {category.imageSource} · Lisensi: {category.imageLicense}
                </figcaption>
              </figure>
            )}
          </div>

          {/* If not yet generated in batch storage, show transparent status & 1-click generation */}
          {!content ? (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100/70 dark:bg-stone-900 p-6 sm:p-8 my-6">
              <div className="flex items-start gap-3 mb-4">
                <FilePlus2 className="w-6 h-6 text-emerald-800 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100">
                    Artikel Ini Terdaftar di Katalog Master (Batch {catalogItem.batchNumber})
                  </h2>
                  <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">
                    Judul dan deskripsi lengkap telah terindeks pada basis data {ARTICLE_CATALOG.length.toLocaleString('id-ID')} artikel. Klik tombol di bawah untuk mengompilasi 12 bagian lengkap artikel ini ke penyimpanan offline lokal Anda.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 mt-5">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={handleGenerateOne}
                  className="px-4 py-2.5 text-sm font-medium rounded-lg bg-emerald-900 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {isGenerating ? 'Menyusun & Memvalidasi...' : `Buat & Validasi Artikel #${catalogItem.id}`}
                </button>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={handleGenerateThisBatch}
                  className="px-4 py-2.5 text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  Buat Sekaligus Batch {catalogItem.batchNumber} ({batchArticleCount} Artikel)
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-8 text-stone-800 dark:text-stone-200 leading-relaxed">
              {/* High-visibility Safety Banner for Sedang/Tinggi topics */}
              {catalogItem.riskLevel !== 'Rendah' && (
                <section
                  id="peringatan-awal"
                  className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 p-5"
                >
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 text-amber-800 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                        Peringatan Keselamatan Penting (Tingkat Risiko: {catalogItem.riskLevel})
                      </h2>
                      <p className="text-sm text-amber-900 dark:text-amber-300 mt-1">
                        {content.risksAndSafety.warnings[0]}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* 1. Tujuan Pembelajaran */}
              <section id="tujuan" className="pt-2 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  {wiki ? '01. Ringkasan Spesies & Tujuan Kajian' : '01. Tujuan Pembelajaran'}
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-[15px]">
                  {content.learningObjectives.map((obj, idx) => (
                    <li key={idx}>
                      <WikiLinkedText
                        text={obj}
                        currentArticleId={catalogItem.id}
                        onSelectArticle={onSelectArticle}
                        maxLinks={3}
                      />
                    </li>
                  ))}
                </ul>
              </section>

              {/* 2. Peralatan & Bahan */}
              <section id="peralatan" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  {wiki ? '02. Taksonomi, Habitat, dan Data Lapangan' : '02. Daftar Peralatan dan Bahan yang Dibutuhkan'}
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-[15px]">
                  {content.toolsAndMaterials.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </section>

              {/* 3. Penjelasan Dasar */}
              <section id="dasar" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  {wiki ? '03. Deskripsi Ilmiah, Morfologi, dan Ekologi' : '03. Penjelasan Dasar'}
                </h2>
                <div className="space-y-4 text-[15px] sm:text-base">
                  {content.basicExplanation.map((para, idx) => (
                    <p key={idx}>
                      <WikiLinkedText
                        text={para}
                        currentArticleId={catalogItem.id}
                        onSelectArticle={onSelectArticle}
                        maxLinks={5}
                      />
                    </p>
                  ))}
                </div>
              </section>

              {/* 4. Langkah-Langkah Pelaksanaan */}
              <section id="langkah" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-4">
                  {wiki ? '04. Panduan Identifikasi & Pengamatan Lapangan' : '04. Langkah-Langkah Pelaksanaan'}
                </h2>
                <ol className="space-y-4">
                  {content.executionSteps.map((step) => (
                    <li
                      key={step.stepNumber}
                      className="rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50 p-4"
                    >
                      <div className="text-xs font-mono text-emerald-800 dark:text-emerald-400 mb-1 tabular-nums">
                        Langkah {String(step.stepNumber).padStart(2, '0')}
                      </div>
                      <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100 mb-1">
                        {step.heading}
                      </h3>
                      <p className="text-sm sm:text-[15px] text-stone-700 dark:text-stone-300">
                        <WikiLinkedText
                          text={step.detail}
                          currentArticleId={catalogItem.id}
                          onSelectArticle={onSelectArticle}
                          maxLinks={3}
                        />
                      </p>
                    </li>
                  ))}
                </ol>
              </section>

              {/* 5. Teknik dan Metode Alternatif */}
              <section id="alternatif" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  05. Teknik dan Metode Alternatif
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-[15px]">
                  {content.alternativeMethods.map((m, idx) => (
                    <li key={idx}>
                      <WikiLinkedText
                        text={m}
                        currentArticleId={catalogItem.id}
                        onSelectArticle={onSelectArticle}
                        maxLinks={3}
                      />
                    </li>
                  ))}
                </ul>
              </section>

              {/* 6. Contoh Penerapan */}
              <section id="contoh" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  06. Contoh Penerapan di Kehidupan Nyata
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-[15px]">
                  {content.realWorldExamples.map((ex, idx) => (
                    <li key={idx}>
                      <WikiLinkedText
                        text={ex}
                        currentArticleId={catalogItem.id}
                        onSelectArticle={onSelectArticle}
                        maxLinks={3}
                      />
                    </li>
                  ))}
                </ul>
              </section>

              {/* 7. Kesalahan yang Harus Dihindari */}
              <section id="kesalahan" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  07. Kesalahan yang Harus Dihindari
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-[15px]">
                  {content.mistakesToAvoid.map((m, idx) => (
                    <li key={idx}>{m}</li>
                  ))}
                </ul>
              </section>

              {/* 8. Risiko & Tindakan Keselamatan */}
              <section
                id="keselamatan"
                className="rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/30 p-5"
              >
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-5 h-5 text-rose-700 dark:text-rose-400" />
                  <h2 className="text-lg font-serif font-semibold text-rose-950 dark:text-rose-200">
                    08. Risiko dan Tindakan Keselamatan
                  </h2>
                </div>
                <ul className="list-disc pl-5 space-y-2 text-sm sm:text-[15px] text-rose-950 dark:text-rose-200 mb-3">
                  {content.risksAndSafety.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
                <p className="text-sm font-medium text-rose-950 dark:text-rose-100 pt-3 border-t border-rose-200 dark:border-rose-900/60">
                  Tindakan Darurat: {content.risksAndSafety.emergencyAction}
                </p>
              </section>

              {/* 9. Tips untuk Kondisi Indonesia */}
              <section id="indonesia" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  09. Tips untuk Kondisi Indonesia &amp; Daerah Tropis
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-[15px]">
                  {content.indonesiaTips.map((tip, idx) => (
                    <li key={idx}>
                      <WikiLinkedText
                        text={tip}
                        currentArticleId={catalogItem.id}
                        onSelectArticle={onSelectArticle}
                        maxLinks={3}
                      />
                    </li>
                  ))}
                </ul>
              </section>

              {/* 10. Ilustrasi & Skema Teknis Lokal */}
              <section id="ilustrasi" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  10. Ilustrasi dan Diagram Pendukung Offline
                </h2>
                <TechnicalDiagram
                  type={content.illustration.diagramType}
                  title={catalogItem.title}
                />
              </section>

              {/* 11. Sumber Referensi */}
              <section id="referensi" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  11. Sumber Referensi Terpercaya
                </h2>
                <ul className="space-y-3 text-sm">
                  {content.references.map((ref, idx) => (
                    <li
                      key={idx}
                      className="pb-3 border-b border-stone-200/70 dark:border-stone-800/70 last:border-b-0"
                    >
                      <div className="font-semibold text-stone-900 dark:text-stone-100">
                        {ref.organization} — {ref.title}
                      </div>
                      <div className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                        Akses/Lisensi: {ref.licenseOrAccess}
                      </div>
                      <p className="text-stone-600 dark:text-stone-300 mt-1">{ref.note}</p>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}

          {/* 12. Artikel Terkait (Always shown from catalog) */}
          <section id="terkait" className="mt-10 pt-6 border-t border-stone-200 dark:border-stone-800">
            <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-4">
              12. Artikel Terkait
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {related.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onSelectArticle(rel.id)}
                  className="text-left p-4 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50 hover:border-emerald-700 dark:hover:border-emerald-500 transition-colors"
                >
                  <div className="text-xs font-mono text-stone-500 dark:text-stone-400 mb-1 tabular-nums">
                    #{rel.id} · {rel.categoryName}
                  </div>
                  <div className="text-sm font-semibold text-stone-900 dark:text-stone-100 line-clamp-2">
                    {rel.title}
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Bottom Prev/Next Article Navigation */}
          <nav
            aria-label="Navigasi Artikel"
            className="mt-10 pt-6 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-4"
          >
            {prevId && ARTICLE_BY_ID.has(prevId) ? (
              <button
                type="button"
                onClick={() => onSelectArticle(prevId)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-900 text-stone-800 dark:text-stone-200 transition-colors max-w-[48%] truncate"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  #{prevId} {ARTICLE_BY_ID.get(prevId)!.title}
                </span>
              </button>
            ) : (
              <span />
            )}

            {nextId && ARTICLE_BY_ID.has(nextId) && (
              <button
                type="button"
                onClick={() => onSelectArticle(nextId)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-900 text-stone-800 dark:text-stone-200 transition-colors max-w-[48%] truncate"
              >
                <span className="truncate">
                  #{nextId} {ARTICLE_BY_ID.get(nextId)!.title}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            )}
          </nav>
        </article>

        {/* Right Sticky Margin Rail: Daftar Isi & Accession Metadata */}
        <aside className="lg:col-span-4 lg:sticky lg:top-6 space-y-6">
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900/60 p-5">
            <h3 className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-3">
              Informasi Arsip Artikel
            </h3>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-4 pb-2 border-b border-stone-200/80 dark:border-stone-800">
                <dt className="text-stone-500 dark:text-stone-400">Nomor ID</dt>
                <dd className="font-mono font-semibold tabular-nums text-stone-900 dark:text-stone-100">
                  {catalogItem.id} / {ARTICLE_CATALOG.length}
                </dd>
              </div>
              <div className="flex justify-between gap-4 pb-2 border-b border-stone-200/80 dark:border-stone-800">
                <dt className="text-stone-500 dark:text-stone-400">Status Offline</dt>
                <dd className="font-medium flex items-center gap-1.5 text-stone-900 dark:text-stone-100">
                  {content ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      <span>Tervalidasi</span>
                    </>
                  ) : (
                    <span className="text-amber-700 dark:text-amber-400">Katalog (Siap Buat)</span>
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-4 pb-2 border-b border-stone-200/80 dark:border-stone-800">
                <dt className="text-stone-500 dark:text-stone-400">Batch</dt>
                <dd className="font-mono tabular-nums text-stone-900 dark:text-stone-100">
                  Batch {catalogItem.batchNumber} / {CATEGORIES.length}
                </dd>
              </div>
              {content && (
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500 dark:text-stone-400">Ukuran HTML</dt>
                  <dd className="font-mono tabular-nums text-stone-900 dark:text-stone-100">
                    {(content.byteSize / 1024).toFixed(1)} KB
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {content && (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900/60 p-5">
              <h3 className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-3">
                Daftar Isi Artikel
              </h3>
              <nav className="space-y-1.5">
                {tocSections.map((sec) => (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    className="block text-sm text-stone-600 dark:text-stone-300 hover:text-emerald-800 dark:hover:text-emerald-400 py-0.5 transition-colors"
                  >
                    {sec.label}
                  </a>
                ))}
              </nav>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
