import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FilePlus2,
  ImageOff,
  Link2,
  Printer,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ARTICLE_BY_ID, ARTICLE_CATALOG, CATEGORY_STATS } from '../data/catalog';
import { CATEGORIES } from '../data/categories';
import { getRelatedRecommendations } from '../services/searchEngine';
import {
  findWikiSegments,
  getBacklinksForArticle,
  getOutgoingLinksForArticle,
} from '../services/wikiLinker';
import {
  AppSettings,
  ArticleCatalogItem,
  ArticleSectionContent,
  VerificationStatus,
} from '../types/survival';
import { TechnicalDiagram } from './TechnicalDiagram';

interface WikiLinkedTextProps {
  text: string;
  currentArticleId: string;
  customLinks?: { anchorText: string; targetArticleId: string }[];
  onSelectArticle: (id: string, openInNewTab?: boolean) => void;
  defaultOpenNewTab?: boolean;
  maxLinks?: number;
}

const WikiLinkedText: React.FC<WikiLinkedTextProps> = ({
  text,
  currentArticleId,
  customLinks,
  onSelectArticle,
  defaultOpenNewTab = false,
  maxLinks = 5,
}) => {
  const segments = useMemo(
    () => findWikiSegments(text, currentArticleId, maxLinks, customLinks),
    [text, currentArticleId, maxLinks, customLinks]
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
            onClick={(e) => {
              const newTab = defaultOpenNewTab || e.ctrlKey || e.metaKey || e.shiftKey;
              onSelectArticle(seg.articleId, newTab);
            }}
            onAuxClick={(e) => {
              if (e.button === 1) {
                e.preventDefault();
                onSelectArticle(seg.articleId, true);
              }
            }}
            title={`Buka artikel #${seg.articleId}: ${seg.title} (${seg.categoryName}) · Ctrl/Shift+Klik untuk tab baru`}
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
  effectiveStatus: VerificationStatus;
  settings: AppSettings;
  onBack: () => void;
  onSelectArticle: (id: string, openInNewTab?: boolean) => void;
  onSelectCategory: (categoryId: number) => void;
  onEditArticle: () => void;
  onGenerateSingle: (item: ArticleCatalogItem) => Promise<void>;
  onGenerateBatch: (batchNumber: number) => Promise<void>;
}

const STATUS_DISPLAY: Record<VerificationStatus, string> = {
  NOT_CHECKED: 'Belum Diperiksa (NOT_CHECKED)',
  CHECKING: 'Sedang Diperiksa',
  VERIFIED: 'Terverifikasi (VERIFIED)',
  NEEDS_CORRECTION: 'Perlu Koreksi',
  NEEDS_SOURCE: 'Perlu Sumber',
  IMAGE_MISMATCH: 'Gambar Tidak Cocok',
  IMAGE_MISSING: 'Foto Objek Belum Tersedia (IMAGE_MISSING)',
  BROKEN_LINK: 'Tautan Rusak',
  DUPLICATE: 'Duplikat',
  INCOMPLETE: 'Belum Lengkap',
  REJECTED: 'Ditolak',
};

export const ArticleReader: React.FC<ArticleReaderProps> = ({
  catalogItem,
  content,
  effectiveStatus,
  settings,
  onBack,
  onSelectArticle,
  onSelectCategory,
  onEditArticle,
  onGenerateSingle,
  onGenerateBatch,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [svgFailed, setSvgFailed] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    setSvgFailed(false);
  }, [catalogItem.id, catalogItem.localImage, catalogItem.photoImage, catalogItem.svgImage, content?.photo?.imagePath]);

  const category = CATEGORIES.find((c) => c.id === (content?.categoryId ?? catalogItem.categoryId))!;
  const related = useMemo(() => getRelatedRecommendations(catalogItem, 5), [catalogItem]);
  const outgoingLinks = useMemo(
    () => getOutgoingLinksForArticle(catalogItem.id, content?.customLinks),
    [catalogItem.id, content?.customLinks]
  );
  const backlinks = useMemo(() => getBacklinksForArticle(catalogItem.id, 10), [catalogItem.id]);

  const batchArticleCount = CATEGORY_STATS.get(catalogItem.categoryId)?.count ?? 30;
  const wiki = content?.wikiMeta ?? catalogItem.wikiMeta;
  const photoPath = content?.photo?.imagePath ?? (content ? undefined : catalogItem.photoImage);
  const photoOrigin = content?.photo?.origin ?? catalogItem.photoOrigin;
  const photoSource = content?.photo?.source ?? catalogItem.photoSource;
  const imageRecord = content?.imageRecord ?? catalogItem.imageRecord;
  const svgPlatePath = content?.svgPlatePath ?? catalogItem.svgImage;
  const isAiImage =
    imageRecord?.imageType === 'AI_GENERATED' ||
    content?.photo?.imageType === 'AI_GENERATED' ||
    photoOrigin === 'Generate AI';
  const defaultNewTab = settings.linkBehavior === 'new-tab';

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
    ...(settings.showReferences ? [{ id: 'referensi', label: '11. Sumber Referensi' }] : []),
    ...(settings.showRelatedAndBacklinks ? [{ id: 'terkait', label: '12. Terkait & Backlinks' }] : []),
  ];

  // Dynamic styling derived from user Settings
  const containerWidthClass =
    settings.articleWidth === 'full'
      ? 'max-w-none'
      : settings.articleWidth === 'wide'
        ? 'max-w-7xl'
        : 'max-w-6xl';
  const fontSizeClass =
    settings.fontSize === 'sm' ? 'text-sm' : settings.fontSize === 'lg' ? 'text-lg' : 'text-[15px] sm:text-base';
  const fontFamilyClass =
    settings.fontFamily === 'sans-clean'
      ? 'font-sans'
      : settings.fontFamily === 'editorial'
        ? 'font-serif'
        : '';
  const spacingClass =
    settings.paragraphSpacing === 'compact'
      ? 'space-y-2.5'
      : settings.paragraphSpacing === 'relaxed'
        ? 'space-y-6'
        : 'space-y-4';
  const imageHeightClass =
    settings.imageSize === 'compact'
      ? 'h-44'
      : settings.imageSize === 'large'
        ? 'h-80'
        : 'h-56';

  return (
    <div className={`${containerWidthClass} mx-auto px-4 sm:px-6 py-8`}>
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

        <div className="flex flex-wrap items-center gap-2.5">
          {content && (
            <button
              type="button"
              onClick={onEditArticle}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg bg-emerald-900 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-4 h-4" />
              Edit Artikel
            </button>
          )}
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

      {/* Main Reading Canvas */}
      <div className={`grid grid-cols-1 ${settings.readingMode || !settings.showMetadataPanel ? '' : 'lg:grid-cols-12'} gap-10 pt-8 items-start`}>
        <article className={`${settings.readingMode || !settings.showMetadataPanel ? 'max-w-3xl mx-auto w-full' : 'lg:col-span-8 max-w-prose'} ${fontFamilyClass}`}>
          {/* Unboxed Metadata Line */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-stone-500 dark:text-stone-400 mb-3 tabular-nums">
            <span>Artikel #{catalogItem.id}</span>
            <span aria-hidden="true">·</span>
            <span>{category.name}</span>
            <span aria-hidden="true">·</span>
            <span>Versi {content?.version ?? 1}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                effectiveStatus === 'VERIFIED'
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : effectiveStatus === 'IMAGE_MISSING' || effectiveStatus === 'NEEDS_SOURCE'
                    ? 'text-amber-700 dark:text-amber-400 font-semibold'
                    : ''
              }
            >
              {STATUS_DISPLAY[effectiveStatus]}
            </span>
          </div>

          <h1
            className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900 dark:text-stone-50 leading-tight mb-4"
            style={{ textWrap: 'balance' }}
          >
            {content?.title ?? catalogItem.title}
          </h1>

          <p className={`text-stone-700 dark:text-stone-300 leading-relaxed mb-6 ${fontSizeClass}`}>
            <WikiLinkedText
              text={content?.shortDescription ?? catalogItem.summary}
              currentArticleId={catalogItem.id}
              customLinks={content?.customLinks}
              onSelectArticle={onSelectArticle}
              defaultOpenNewTab={defaultNewTab}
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
                {settings.showImages && photoPath ? (
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium ${
                      !isAiImage
                        ? 'bg-emerald-900 text-white dark:bg-emerald-600'
                        : 'bg-amber-800 text-white dark:bg-amber-700'
                    }`}
                  >
                    {!isAiImage ? <Camera className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                    {isAiImage ? 'Ilustrasi AI' : 'Gambar Asli'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                    <ImageOff className="w-3.5 h-3.5" />
                    IMAGE_MISSING
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12">
                {settings.showImages && (
                  <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-950 flex items-center justify-center">
                    {photoPath && !imgFailed ? (
                      <img
                        src={photoPath}
                        alt={wiki.commonName}
                        referrerPolicy="no-referrer"
                        onError={() => setImgFailed(true)}
                        className={`w-full ${imageHeightClass} md:h-full object-cover`}
                      />
                    ) : (
                      <div className="p-6 text-center space-y-2">
                        <ImageOff className="w-8 h-8 text-stone-400 mx-auto" />
                        <div className="text-xs font-mono font-semibold text-stone-700 dark:text-stone-300">
                          IMAGE_MISSING
                        </div>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                          Foto dokumentasi asli <em>{wiki.latinName}</em> belum tersedia. Sistem tidak memasang foto spesies lain agar identifikasi tetap akurat.
                        </p>
                      </div>
                    )}
                  </div>
                )}
                <div className={settings.showImages ? 'md:col-span-7 p-4' : 'md:col-span-12 p-4'}>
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
              {(settings.showImageSource || settings.showImageLicense) && (
                <div className="px-4 py-2 text-[11px] text-stone-500 dark:text-stone-400 border-t border-stone-200 dark:border-stone-800 bg-stone-100/70 dark:bg-stone-950/60">
                  {photoPath && photoSource ? (
                    <>
                      {settings.showImageSource && (
                        <span>
                          Sumber Visual: {photoSource} · Pembuat: {imageRecord?.creator ?? 'Tim OSI'}
                        </span>
                      )}
                      {settings.showImageLicense && (
                        <span> · Lisensi: {imageRecord?.license ?? 'CC0 1.0 Public Domain'}</span>
                      )}
                    </>
                  ) : (
                    <span>
                      Status Metadata Visual: IMAGE_MISSING — Membutuhkan foto spesies terverifikasi (Wikimedia Commons / GBIF / iNaturalist).
                    </span>
                  )}
                </div>
              )}
            </aside>
          )}

          {/* Media Documentation for non-wiki & SVG diagram */}
          {settings.showImages && (
            <div className={`mb-8 grid gap-4 ${photoPath && svgPlatePath && !wiki ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
              {!wiki && (
                <figure>
                  <div className="overflow-hidden rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 aspect-[16/9] relative">
                    {photoPath && !imgFailed ? (
                      <img
                        src={photoPath}
                        alt={content?.title ?? catalogItem.title}
                        referrerPolicy="no-referrer"
                        onError={() => setImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-stone-100 dark:bg-stone-900">
                        <ImageOff className="w-8 h-8 text-stone-400 mb-2" />
                        <p className="text-xs font-mono font-semibold text-stone-700 dark:text-stone-300">
                          Status Visual: IMAGE_MISSING
                        </p>
                        <p className="text-xs text-stone-500 mt-1 max-w-sm">
                          Foto dokumentasi objek spesifik belum tersedia. Gunakan diagram skematis kategori atau unggah foto melalui Editor Artikel.
                        </p>
                      </div>
                    )}
                    {photoPath && photoOrigin && (
                      <span
                        className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium shadow-xs ${
                          !isAiImage ? 'bg-emerald-900/95 text-white' : 'bg-amber-800/95 text-white'
                        }`}
                      >
                        {!isAiImage ? <Camera className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
                        {isAiImage ? 'Ilustrasi AI' : 'Gambar Asli'}
                      </span>
                    )}
                  </div>
                  {(settings.showImageSource || settings.showImageLicense) && (
                    <figcaption className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                      {photoPath && photoSource
                        ? `Sumber: ${photoSource} · Pembuat: ${imageRecord?.creator ?? 'Tim OSI'}${settings.showImageLicense ? ` · Lisensi: ${imageRecord?.license ?? 'CC0 1.0'}` : ''}`
                        : 'Status Foto Objek: IMAGE_MISSING (Menunggu dokumentasi foto terverifikasi)'}
                    </figcaption>
                  )}
                </figure>
              )}

              {/* Preserved SVG Plate labeled clearly as Category Schematic Diagram */}
              {svgPlatePath && !svgFailed && (
                <figure>
                  <div className="overflow-hidden rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 aspect-[16/9] relative">
                    <img
                      src={svgPlatePath}
                      alt={`Diagram Skematis ${category.name}`}
                      onError={() => setSvgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-stone-900/85 text-stone-100">
                      Diagram Skematis Kategori (Bukan Foto Spesies)
                    </span>
                  </div>
                  {settings.showImageSource && (
                    <figcaption className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                      Pelat Vektor SVG: {category.imageSource}
                      {settings.showImageLicense ? ` · Lisensi: ${category.imageLicense}` : ''}
                    </figcaption>
                  )}
                </figure>
              )}
            </div>
          )}

          {!content ? (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100/70 dark:bg-stone-900 p-6 sm:p-8 my-6">
              <div className="flex items-start gap-3 mb-4">
                <FilePlus2 className="w-6 h-6 text-emerald-800 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100">
                    Artikel Ini Terdaftar di Katalog Master (Batch {catalogItem.batchNumber})
                  </h2>
                  <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">
                    Klik tombol di bawah untuk mengompilasi bagian lengkap artikel ini ke penyimpanan offline lokal Anda.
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
                  {isGenerating ? 'Menyusun...' : `Buat & Validasi Artikel #${catalogItem.id}`}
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
            <div className={`space-y-8 text-stone-800 dark:text-stone-200 leading-relaxed ${fontSizeClass}`}>
              {content.risksAndSafety.level !== 'Rendah' && (
                <section
                  id="peringatan-awal"
                  className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 p-5"
                >
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 text-amber-800 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                        Peringatan Keselamatan Penting (Tingkat Risiko: {content.risksAndSafety.level})
                      </h2>
                      <p className="text-sm text-amber-900 dark:text-amber-300 mt-1">
                        {content.risksAndSafety.warnings[0]}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              <section id="tujuan" className="pt-2 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  {wiki ? '01. Ringkasan Spesies & Tujuan Kajian' : '01. Tujuan Pembelajaran'}
                </h2>
                <ul className="list-disc pl-5 space-y-2">
                  {content.learningObjectives.map((obj, idx) => (
                    <li key={idx}>
                      <WikiLinkedText
                        text={obj}
                        currentArticleId={catalogItem.id}
                        customLinks={content.customLinks}
                        onSelectArticle={onSelectArticle}
                        defaultOpenNewTab={defaultNewTab}
                        maxLinks={3}
                      />
                    </li>
                  ))}
                </ul>
              </section>

              <section id="peralatan" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  {wiki ? '02. Taksonomi, Habitat, dan Data Lapangan' : '02. Daftar Peralatan dan Bahan yang Dibutuhkan'}
                </h2>
                <ul className="list-disc pl-5 space-y-2">
                  {content.toolsAndMaterials.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </section>

              <section id="dasar" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  {wiki ? '03. Deskripsi Ilmiah, Morfologi, dan Ekologi' : '03. Penjelasan Dasar'}
                </h2>
                <div className={spacingClass}>
                  {content.basicExplanation.map((para, idx) => (
                    <p key={idx}>
                      <WikiLinkedText
                        text={para}
                        currentArticleId={catalogItem.id}
                        customLinks={content.customLinks}
                        onSelectArticle={onSelectArticle}
                        defaultOpenNewTab={defaultNewTab}
                        maxLinks={5}
                      />
                    </p>
                  ))}
                </div>
              </section>

              {/* Structured Tables */}
              {content.tables && content.tables.length > 0 && (
                <section className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-4">
                  {content.tables.map((tbl, idx) => (
                    <div key={idx} className="overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-800">
                      <div className="px-4 py-2.5 bg-stone-100/80 dark:bg-stone-900 text-sm font-serif font-semibold text-stone-900 dark:text-stone-100 border-b border-stone-200 dark:border-stone-800">
                        {tbl.title}
                      </div>
                      <table className="w-full text-left text-xs sm:text-sm border-collapse">
                        <thead>
                          <tr className="bg-stone-50 dark:bg-stone-900/50 text-stone-600 dark:text-stone-400">
                            {tbl.headers.map((h, hi) => (
                              <th key={hi} className="px-4 py-2 font-medium border-b border-stone-200 dark:border-stone-800">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-200/70 dark:divide-stone-800/70">
                          {tbl.rows.map((row, ri) => (
                            <tr key={ri}>
                              {row.map((cell, ci) => (
                                <td key={ci} className="px-4 py-2 text-stone-800 dark:text-stone-200">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </section>
              )}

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
                          customLinks={content.customLinks}
                          onSelectArticle={onSelectArticle}
                          defaultOpenNewTab={defaultNewTab}
                          maxLinks={3}
                        />
                      </p>
                    </li>
                  ))}
                </ol>
              </section>

              <section id="alternatif" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  05. Teknik dan Metode Alternatif
                </h2>
                <ul className="list-disc pl-5 space-y-2">
                  {content.alternativeMethods.map((m, idx) => (
                    <li key={idx}>
                      <WikiLinkedText
                        text={m}
                        currentArticleId={catalogItem.id}
                        customLinks={content.customLinks}
                        onSelectArticle={onSelectArticle}
                        defaultOpenNewTab={defaultNewTab}
                        maxLinks={3}
                      />
                    </li>
                  ))}
                </ul>
              </section>

              <section id="contoh" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  06. Contoh Penerapan di Kehidupan Nyata
                </h2>
                <ul className="list-disc pl-5 space-y-2">
                  {content.realWorldExamples.map((ex, idx) => (
                    <li key={idx}>
                      <WikiLinkedText
                        text={ex}
                        currentArticleId={catalogItem.id}
                        customLinks={content.customLinks}
                        onSelectArticle={onSelectArticle}
                        defaultOpenNewTab={defaultNewTab}
                        maxLinks={3}
                      />
                    </li>
                  ))}
                </ul>
              </section>

              <section id="kesalahan" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  07. Kesalahan yang Harus Dihindari
                </h2>
                <ul className="list-disc pl-5 space-y-2">
                  {content.mistakesToAvoid.map((m, idx) => (
                    <li key={idx}>{m}</li>
                  ))}
                </ul>
              </section>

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

              <section id="indonesia" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  09. Tips untuk Kondisi Indonesia &amp; Daerah Tropis
                </h2>
                <ul className="list-disc pl-5 space-y-2">
                  {content.indonesiaTips.map((tip, idx) => (
                    <li key={idx}>
                      <WikiLinkedText
                        text={tip}
                        currentArticleId={catalogItem.id}
                        customLinks={content.customLinks}
                        onSelectArticle={onSelectArticle}
                        defaultOpenNewTab={defaultNewTab}
                        maxLinks={3}
                      />
                    </li>
                  ))}
                </ul>
              </section>

              <section id="ilustrasi" className="pt-4 border-t border-stone-200 dark:border-stone-800">
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-3">
                  10. Diagram Konsep Offline
                </h2>
                <TechnicalDiagram
                  type={content.illustration.diagramType}
                  title={content.title}
                />
              </section>

              {settings.showReferences && (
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
                          {ref.accessedAt ? ` · Diakses: ${ref.accessedAt}` : ''}
                        </div>
                        <p className="text-stone-600 dark:text-stone-300 mt-1">{ref.note}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}

          {/* 12. Artikel Terkait & Backlinks */}
          {settings.showRelatedAndBacklinks && (
            <section id="terkait" className="mt-10 pt-6 border-t border-stone-200 dark:border-stone-800 space-y-6">
              <div>
                <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-50 mb-4">
                  12. Artikel Terkait
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {related.map((rel) => (
                    <div
                      key={rel.id}
                      className="p-4 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/50 hover:border-emerald-700 dark:hover:border-emerald-500 transition-colors flex items-start justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectArticle(rel.id, defaultNewTab)}
                        className="text-left flex-1 min-w-0"
                      >
                        <div className="text-xs font-mono text-stone-500 dark:text-stone-400 mb-1 tabular-nums">
                          #{rel.id} · {rel.categoryName}
                        </div>
                        <div className="text-sm font-semibold text-stone-900 dark:text-stone-100 line-clamp-2">
                          {rel.title}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectArticle(rel.id, true)}
                        title="Buka di tab baru"
                        className="p-1.5 text-stone-400 hover:text-emerald-800 dark:hover:text-emerald-400 shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Outgoing Links + Backlinks Verification */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-900/40 space-y-2">
                  <div className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5" />
                    Tautan Keluar Terverifikasi ({outgoingLinks.length})
                  </div>
                  {outgoingLinks.length === 0 ? (
                    <p className="text-xs text-stone-500">Tidak ada tautan internal otomatis pada ringkasan.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs">
                      {outgoingLinks.map((lnk) => {
                        const t = ARTICLE_BY_ID.get(lnk.targetArticleId);
                        return (
                          <li key={lnk.linkId} className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectArticle(lnk.targetArticleId, defaultNewTab)}
                              className="text-left text-emerald-800 dark:text-emerald-400 hover:underline truncate"
                            >
                              &ldquo;{lnk.anchorText}&rdquo; &rarr; #{lnk.targetArticleId} {t?.title}
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectArticle(lnk.targetArticleId, true)}
                              title="Buka di tab baru"
                              className="text-stone-400 hover:text-emerald-700 shrink-0"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-900/40 space-y-2">
                  <div className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    Backlinks dari Artikel Lain ({backlinks.length})
                  </div>
                  {backlinks.length === 0 ? (
                    <p className="text-xs text-stone-500">Belum ada artikel lain yang menaut ke entri ini pada ringkasan.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs">
                      {backlinks.map((bl) => {
                        const s = ARTICLE_BY_ID.get(bl.sourceArticleId);
                        return (
                          <li key={bl.linkId} className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectArticle(bl.sourceArticleId, defaultNewTab)}
                              className="text-left text-emerald-800 dark:text-emerald-400 hover:underline truncate"
                            >
                              #{bl.sourceArticleId} {s?.title}
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectArticle(bl.sourceArticleId, true)}
                              title="Buka di tab baru"
                              className="text-stone-400 hover:text-emerald-700 shrink-0"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Bottom Prev/Next Article Navigation */}
          <nav
            aria-label="Navigasi Artikel"
            className="mt-10 pt-6 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-4"
          >
            {prevId && ARTICLE_BY_ID.has(prevId) ? (
              <button
                type="button"
                onClick={() => onSelectArticle(prevId, false)}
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
                onClick={() => onSelectArticle(nextId, false)}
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

        {/* Right Sticky Margin Rail */}
        {!settings.readingMode && settings.showMetadataPanel && (
          <aside className="lg:col-span-4 lg:sticky lg:top-6 space-y-6">
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900/60 p-5">
              <h3 className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-3">
                Informasi &amp; Verifikasi Artikel
              </h3>
              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between gap-4 pb-2 border-b border-stone-200/80 dark:border-stone-800">
                  <dt className="text-stone-500 dark:text-stone-400">Nomor ID</dt>
                  <dd className="font-mono font-semibold tabular-nums text-stone-900 dark:text-stone-100">
                    {catalogItem.id} / {ARTICLE_CATALOG.length}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 pb-2 border-b border-stone-200/80 dark:border-stone-800">
                  <dt className="text-stone-500 dark:text-stone-400">Versi / Sumber</dt>
                  <dd className="font-mono text-xs text-stone-900 dark:text-stone-100">
                    v{content?.version ?? 1} · {content?.editSource ?? 'SYSTEM'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 pb-2 border-b border-stone-200/80 dark:border-stone-800">
                  <dt className="text-stone-500 dark:text-stone-400">Status Audit</dt>
                  <dd className="font-medium flex items-center gap-1.5 text-xs text-stone-900 dark:text-stone-100 text-right">
                    {effectiveStatus === 'VERIFIED' ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        <span>Terverifikasi</span>
                      </>
                    ) : (
                      <span>{STATUS_DISPLAY[effectiveStatus]}</span>
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 pb-2 border-b border-stone-200/80 dark:border-stone-800">
                  <dt className="text-stone-500 dark:text-stone-400">Status Foto</dt>
                  <dd className="font-mono text-xs text-stone-900 dark:text-stone-100">
                    {photoPath ? (isAiImage ? 'AI_GENERATED' : 'ORIGINAL_PHOTO') : 'IMAGE_MISSING'}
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
        )}
      </div>
    </div>
  );
};
