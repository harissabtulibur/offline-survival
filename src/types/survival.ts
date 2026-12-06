export type DifficultyLevel = 'Pemula' | 'Menengah' | 'Mahir';
export type RiskLevel = 'Rendah' | 'Sedang' | 'Tinggi';
export type PhotoOrigin = 'Gambar Asli' | 'Generate AI';

export type VerificationStatus =
  | 'NOT_CHECKED'
  | 'CHECKING'
  | 'VERIFIED'
  | 'NEEDS_CORRECTION'
  | 'NEEDS_SOURCE'
  | 'IMAGE_MISMATCH'
  | 'IMAGE_MISSING'
  | 'BROKEN_LINK'
  | 'DUPLICATE'
  | 'INCOMPLETE'
  | 'REJECTED';

export type DetailedImageType =
  | 'ORIGINAL_PHOTO'
  | 'HISTORICAL_PHOTO'
  | 'SCIENTIFIC_IMAGE'
  | 'OFFICIAL_MAP'
  | 'OFFICIAL_FLAG'
  | 'DIAGRAM'
  | 'ILLUSTRATION'
  | 'AI_GENERATED'
  | 'UNKNOWN';

export interface ImageMetadataRecord {
  imageId: string;
  articleId: string;
  filename: string;
  objectDepicted: string;
  caption: string;
  sourceName: string;
  sourcePageUrl: string;
  sourceFileUrl: string;
  creator: string;
  license: string;
  accessedAt: string;
  imageType: DetailedImageType;
  verificationStatus: VerificationStatus;
  usageNote: string;
  aiPrompt?: string;
  aiGeneratedAt?: string;
}

export type DiagramType =
  | 'water-filter'
  | 'solar-wiring'
  | 'shelter-frame'
  | 'first-aid'
  | 'rain-harvest'
  | 'radio-antenna'
  | 'compass-nav'
  | 'sanitation-pit'
  | 'food-dehydrator'
  | 'agro-contour'
  | 'fire-stove'
  | 'ecology-cycle';

export interface ReferenceSource {
  title: string;
  organization: string;
  licenseOrAccess: string;
  note: string;
  url?: string;
  accessedAt?: string;
  referenceType?: 'OFFICIAL' | 'ACADEMIC' | 'DATABASE' | 'FIELD_MANUAL' | 'WIKIMEDIA';
}

export interface WikiSpeciesMeta {
  commonName: string;
  latinName: string;
  kingdom: 'Plantae' | 'Animalia';
  divisionOrPhylum: string;
  className: string;
  order: string;
  family: string;
  genus: string;
  habitat: string;
  distribution: string;
  conservationStatus: string;
  identifyingTraits: string;
  ecologyAndRole: string;
}

export interface CategoryMeta {
  id: number;
  name: string;
  slug: string;
  group: string;
  description: string;
  localImage: string;
  imageSource: string;
  imageLicense: string;
  diagramType: DiagramType;
  requiresSafetyNotice: boolean;
  isWikiAtlas?: boolean;
}

export interface NormalizedCategory {
  id: number;
  name: string;
  normalizedName: string;
  domain: string;
  description: string;
  aliases: string[];
  overlappingCategoryIds: number[];
  articleCount: number;
  verifiedCount: number;
  needsCorrectionCount: number;
  needsSourceCount: number;
  duplicateCount: number;
  incompleteCount: number;
  isWikiAtlas?: boolean;
}

export interface ArticleTableData {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface ArticleCatalogItem {
  id: string; // "0001" .. "13200"
  numericId: number;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  title: string;
  slug: string;
  summary: string;
  difficulty: DifficultyLevel;
  riskLevel: RiskLevel;
  keywords: string[];
  batchNumber: number; // 1 .. 370 (matches categoryId)
  diagramType: DiagramType;
  localImage: string;
  svgImage?: string;
  photoImage?: string;
  photoOrigin?: PhotoOrigin;
  photoSource?: string;
  imageRecord?: ImageMetadataRecord;
  wikiMeta?: WikiSpeciesMeta;
}

export interface ArticleSectionContent {
  id: string;
  title: string;
  categoryId?: number;
  categoryName: string;
  categorySlug: string;
  shortDescription: string;
  learningObjectives: string[];
  toolsAndMaterials: string[];
  basicExplanation: string[];
  executionSteps: {
    stepNumber: number;
    heading: string;
    detail: string;
  }[];
  alternativeMethods: string[];
  realWorldExamples: string[];
  mistakesToAvoid: string[];
  risksAndSafety: {
    level: RiskLevel;
    warnings: string[];
    emergencyAction: string;
  };
  indonesiaTips: string[];
  tables?: ArticleTableData[];
  tags?: string[];
  customLinks?: { anchorText: string; targetArticleId: string }[];
  illustration: {
    imagePath: string;
    diagramType: DiagramType;
    caption: string;
    source: string;
    license: string;
  };
  photo?: {
    imagePath: string;
    origin: PhotoOrigin;
    source: string;
    license: string;
    caption: string;
    imageType?: DetailedImageType;
    creator?: string;
    sourcePageUrl?: string;
    verificationStatus?: VerificationStatus;
  };
  imageRecord?: ImageMetadataRecord;
  svgPlatePath?: string;
  wikiMeta?: WikiSpeciesMeta;
  references: ReferenceSource[];
  relatedArticleIds: string[];
  htmlBody: string;
  byteSize: number;
  generatedAt: string;
  updatedAt?: string;
  version?: number;
  verificationStatus?: VerificationStatus;
  editSource?: 'SYSTEM' | 'MANUAL_EDIT';
  generationMode: 'preloaded' | 'offline-engine' | 'ai-assisted' | 'manual-edit';
  validated: boolean;
  validationIssues: string[];
}

export interface ArticleRevision {
  revisionId: string;
  objectType: 'article' | 'category' | 'image';
  objectId: string;
  oldVersion: number;
  newVersion: number;
  changeType: 'INITIAL_BUILD' | 'MANUAL_EDIT' | 'RESTORE' | 'IMAGE_FIX' | 'AUDIT_UPDATE' | 'IMPORT';
  changeSummary: string;
  timestamp: string;
  source: 'SYSTEM' | 'MANUAL_EDIT';
  editor: string;
  verificationStatus: VerificationStatus;
  snapshot?: ArticleSectionContent;
}

export interface ArticleAuditRecord {
  articleId: string;
  status: VerificationStatus;
  imageStatus: VerificationStatus;
  linkStatus: 'VALID' | 'BROKEN' | 'WRONG_TARGET';
  duplicateOfId?: string;
  notes: string[];
  checkedAt: string;
  checkedBy: string;
}

export interface AuditLogEntry {
  logId: string;
  objectType: 'article' | 'image' | 'link' | 'category' | 'database';
  objectId: string;
  action: string;
  result: string;
  timestamp: string;
}

export interface InternalLinkRecord {
  linkId: string;
  sourceArticleId: string;
  targetArticleId: string;
  anchorText: string;
  linkStatus: 'VALID' | 'BROKEN' | 'WRONG_TARGET';
  reason?: string;
}

export type ActiveView =
  | 'home'
  | 'intro'
  | 'categories'
  | 'category-detail'
  | 'search'
  | 'article'
  | 'editor'
  | 'directory'
  | 'manage'
  | 'about'
  | 'settings';

export interface TabHistoryEntry {
  view: ActiveView;
  title: string;
  articleId?: string;
  categoryId?: number;
}

export interface BrowserTab {
  tabId: string;
  title: string;
  view: ActiveView;
  articleId?: string;
  categoryId?: number;
  hasUnsavedDraft?: boolean;
  history: TabHistoryEntry[];
  historyIndex: number;
}

export interface AppSettings {
  // Tampilan
  theme: 'light' | 'dark' | 'system';
  fontSize: 'sm' | 'md' | 'lg';
  fontFamily: 'serif-body' | 'sans-clean' | 'editorial';
  paragraphSpacing: 'compact' | 'normal' | 'relaxed';
  articleWidth: 'standard' | 'wide' | 'full';
  imageSize: 'compact' | 'medium' | 'large';
  directoryLayout: 'list' | 'grid';
  density: 'compact' | 'comfortable';
  language: 'id';

  // Tab Browser
  maxTabs: number;
  restoreTabsOnStartup: boolean;
  linkBehavior: 'active-tab' | 'new-tab';
  confirmTabCloseWithDraft: boolean;

  // Artikel & Editor
  showReferences: boolean;
  showRelatedAndBacklinks: boolean;
  showMetadataPanel: boolean;
  readingMode: boolean;
  autosaveDrafts: boolean;
  confirmUnsavedLeave: boolean;

  // Pencarian
  defaultSearchScope: 'all' | 'wiki-flora' | 'wiki-fauna' | 'survival';
  fuzzySearchEnabled: boolean;
  searchSortBy: 'relevance' | 'id' | 'title';
  searchResultLimit: number;

  // Gambar
  showImages: boolean;
  showImageSource: boolean;
  showImageLicense: boolean;
  thumbnailSize: 'sm' | 'md' | 'lg';

  // Database & Platform
  externalStoragePath: string;
  androidSafUri: string;
  storageWarningThresholdPct: number;
}

export interface BatchCheckpoint {
  totalArticles: number;
  completedIds: string[];
  failedIds: { id: string; reason: string }[];
  downloadedImagesCount: number;
  completedCategoryIds: number[];
  lastBatchNumber: number;
  status: 'idle' | 'running' | 'paused' | 'completed';
  updatedAt: string;
}

export interface ValidationResult {
  articleId: string;
  isValid: boolean;
  checks: {
    uniqueTitle: boolean;
    categoryMatch: boolean;
    hasReferences: boolean;
    hasOfflineMedia: boolean;
    noExternalRequiredLinks: boolean;
    validHtmlStructure: boolean;
    nonEmptySections: boolean;
    hasSafetyInfo: boolean;
  };
  issues: string[];
}

export interface StorageReport {
  totalBytes: number;
  maxBytes: number; // 8 GB = 8 * 1024 * 1024 * 1024
  percentUsed: number;
  articlesHtmlBytes: number;
  catalogJsonBytes: number;
  localImagesBytes: number;
  appAssetsBytes: number;
  articleCountGenerated: number;
  estimatedFullBytes: number;
}
