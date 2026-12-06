export type DifficultyLevel = 'Pemula' | 'Menengah' | 'Mahir';
export type RiskLevel = 'Rendah' | 'Sedang' | 'Tinggi';
export type PhotoOrigin = 'Gambar Asli' | 'Generate AI';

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
  wikiMeta?: WikiSpeciesMeta;
}

export interface ArticleSectionContent {
  id: string;
  title: string;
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
  };
  svgPlatePath?: string;
  wikiMeta?: WikiSpeciesMeta;
  references: ReferenceSource[];
  relatedArticleIds: string[];
  htmlBody: string;
  byteSize: number;
  generatedAt: string;
  generationMode: 'preloaded' | 'offline-engine' | 'ai-assisted';
  validated: boolean;
  validationIssues: string[];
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
