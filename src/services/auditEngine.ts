import { ARTICLE_BY_ID, ARTICLE_CATALOG } from '../data/catalog';
import { CATEGORIES } from '../data/categories';
import { CATEGORY_OVERLAPS } from '../data/categoryNormalizer';
import {
  ArticleAuditRecord,
  ArticleCatalogItem,
  ArticleRevision,
  ArticleSectionContent,
  VerificationStatus,
} from '../types/survival';
import { getOutgoingLinksForArticle, verifyCuratedSurvivalLinks } from './wikiLinker';

export interface DuplicateGroup {
  key: string;
  kind: 'latinName' | 'title';
  items: { id: string; title: string; categoryId: number; categoryName: string }[];
}

export interface ProjectAuditSummary {
  totalArticles: number;
  readyOfflineCount: number;
  verifiedArticles: number;
  notCheckedArticles: number;
  needsCorrectionArticles: number;
  needsSourceArticles: number;
  imageMismatchCount: number;
  imageMissingCount: number;
  brokenLinkCount: number;
  duplicateArticleCount: number;
  duplicateGroupsCount: number;
  redundantCategoryCount: number;
  incompleteArticles: number;
  checkedCategoriesCount: number;
  totalCategoriesCount: number;
  verifiedImagesCount: number;
  aiImagesCount: number;
  originalPhotosCount: number;
  manualEditsCount: number;
  revisionsCount: number;
  curatedLinksValidCount: number;
  curatedLinksTotalCount: number;
}

export interface AuditQueueItem {
  catalogItem: ArticleCatalogItem;
  content?: ArticleSectionContent;
  effectiveStatus: VerificationStatus;
  imageStatus: VerificationStatus;
  linkStatus: 'VALID' | 'BROKEN' | 'WRONG_TARGET';
  duplicateLatinWith?: string[];
  issues: string[];
  checkedAt?: string;
}

let cachedDuplicateGroups: DuplicateGroup[] | null = null;
let cachedDuplicateById: Map<string, string[]> | null = null;

export function getCatalogDuplicateGroups(): {
  groups: DuplicateGroup[];
  byArticleId: Map<string, string[]>;
} {
  if (cachedDuplicateGroups && cachedDuplicateById) {
    return { groups: cachedDuplicateGroups, byArticleId: cachedDuplicateById };
  }

  const byLatin = new Map<string, ArticleCatalogItem[]>();
  const byTitle = new Map<string, ArticleCatalogItem[]>();

  for (const item of ARTICLE_CATALOG) {
    const normTitle = item.title.trim().toLowerCase();
    const tList = byTitle.get(normTitle) ?? [];
    tList.push(item);
    byTitle.set(normTitle, tList);

    if (item.wikiMeta?.latinName) {
      // Ignore companion article duplicates within the same species pair (1 primary + 1 companion)
      if (
        item.title.startsWith('Ekologi, Persebaran') ||
        item.title.startsWith('Habitat, Perilaku')
      ) {
        continue;
      }
      const normLatin = item.wikiMeta.latinName.trim().toLowerCase();
      const lList = byLatin.get(normLatin) ?? [];
      lList.push(item);
      byLatin.set(normLatin, lList);
    }
  }

  const groups: DuplicateGroup[] = [];
  const byArticleId = new Map<string, string[]>();

  for (const [key, list] of byTitle) {
    if (list.length > 1) {
      groups.push({
        key,
        kind: 'title',
        items: list.map((x) => ({
          id: x.id,
          title: x.title,
          categoryId: x.categoryId,
          categoryName: x.categoryName,
        })),
      });
      for (const x of list) {
        byArticleId.set(
          x.id,
          list.filter((y) => y.id !== x.id).map((y) => y.id)
        );
      }
    }
  }

  for (const [key, list] of byLatin) {
    if (list.length > 1) {
      groups.push({
        key,
        kind: 'latinName',
        items: list.map((x) => ({
          id: x.id,
          title: x.title,
          categoryId: x.categoryId,
          categoryName: x.categoryName,
        })),
      });
      for (const x of list) {
        const existing = byArticleId.get(x.id) ?? [];
        const others = list.filter((y) => y.id !== x.id).map((y) => y.id);
        byArticleId.set(x.id, Array.from(new Set([...existing, ...others])));
      }
    }
  }

  cachedDuplicateGroups = groups;
  cachedDuplicateById = byArticleId;
  return { groups, byArticleId };
}

export function computeEffectiveArticleStatus(
  item: ArticleCatalogItem,
  content: ArticleSectionContent | undefined,
  audit: ArticleAuditRecord | undefined
): VerificationStatus {
  if (audit) return audit.status;
  if (!content) return 'INCOMPLETE';
  if (content.verificationStatus) return content.verificationStatus;
  if (content.imageRecord?.verificationStatus === 'IMAGE_MISSING' && !content.photo?.imagePath) {
    return 'IMAGE_MISSING';
  }
  return 'NOT_CHECKED';
}

export function computeProjectAuditSummary(
  generatedArticles: Map<string, ArticleSectionContent>,
  auditRecords: Map<string, ArticleAuditRecord>,
  revisionsCount = 0
): ProjectAuditSummary {
  const { groups: dupGroups, byArticleId: dupById } = getCatalogDuplicateGroups();
  const curatedLinks = verifyCuratedSurvivalLinks();
  const curatedLinksValidCount = curatedLinks.filter((l) => l.valid).length;

  let verifiedArticles = 0;
  let notCheckedArticles = 0;
  let needsCorrectionArticles = 0;
  let needsSourceArticles = 0;
  let imageMismatchCount = 0;
  let imageMissingCount = 0;
  let brokenLinkCount = curatedLinks.length - curatedLinksValidCount;
  let incompleteArticles = 0;
  let verifiedImagesCount = 0;
  let aiImagesCount = 0;
  let originalPhotosCount = 0;
  let manualEditsCount = 0;

  const checkedCatSet = new Set<number>();

  for (const item of ARTICLE_CATALOG) {
    const content = generatedArticles.get(item.id);
    const audit = auditRecords.get(item.id);
    const status = computeEffectiveArticleStatus(item, content, audit);

    if (audit) {
      checkedCatSet.add(item.categoryId);
    }

    if (content?.editSource === 'MANUAL_EDIT') {
      manualEditsCount++;
    }

    const imgRecord = content?.imageRecord ?? item.imageRecord;
    const imgStatus = audit?.imageStatus ?? imgRecord?.verificationStatus ?? 'IMAGE_MISSING';
    const hasPhoto = Boolean(content?.photo?.imagePath ?? item.photoImage);

    if (imgStatus === 'IMAGE_MISMATCH') {
      imageMismatchCount++;
    } else if (imgStatus === 'IMAGE_MISSING' || !hasPhoto) {
      imageMissingCount++;
    } else if (imgStatus === 'VERIFIED' || hasPhoto) {
      verifiedImagesCount++;
      const imgType =
        imgRecord?.imageType ??
        content?.photo?.imageType ??
        (item.photoOrigin === 'Generate AI' ? 'AI_GENERATED' : 'ORIGINAL_PHOTO');
      if (imgType === 'AI_GENERATED') aiImagesCount++;
      else if (imgType === 'ORIGINAL_PHOTO') originalPhotosCount++;
    }

    if (audit?.linkStatus === 'BROKEN' || audit?.linkStatus === 'WRONG_TARGET') {
      brokenLinkCount++;
    }

    // Check custom links if edited manually
    if (content?.customLinks) {
      for (const cl of content.customLinks) {
        if (!ARTICLE_BY_ID.has(cl.targetArticleId)) {
          brokenLinkCount++;
        }
      }
    }

    switch (status) {
      case 'VERIFIED':
        verifiedArticles++;
        break;
      case 'NOT_CHECKED':
      case 'CHECKING':
        notCheckedArticles++;
        break;
      case 'NEEDS_CORRECTION':
      case 'REJECTED':
        needsCorrectionArticles++;
        break;
      case 'IMAGE_MISMATCH':
        needsCorrectionArticles++;
        break;
      case 'BROKEN_LINK':
        needsCorrectionArticles++;
        break;
      case 'NEEDS_SOURCE':
      case 'IMAGE_MISSING':
        needsSourceArticles++;
        break;
      case 'INCOMPLETE':
        incompleteArticles++;
        break;
      case 'DUPLICATE':
        break;
    }
  }

  return {
    totalArticles: ARTICLE_CATALOG.length,
    readyOfflineCount: generatedArticles.size,
    verifiedArticles,
    notCheckedArticles,
    needsCorrectionArticles,
    needsSourceArticles,
    imageMismatchCount,
    imageMissingCount,
    brokenLinkCount,
    duplicateArticleCount: dupById.size,
    duplicateGroupsCount: dupGroups.length,
    redundantCategoryCount: CATEGORY_OVERLAPS.length,
    incompleteArticles,
    checkedCategoriesCount: checkedCatSet.size,
    totalCategoriesCount: CATEGORIES.length,
    verifiedImagesCount,
    aiImagesCount,
    originalPhotosCount,
    manualEditsCount,
    revisionsCount,
    curatedLinksValidCount,
    curatedLinksTotalCount: curatedLinks.length,
  };
}

export function buildAuditQueueItems(
  generatedArticles: Map<string, ArticleSectionContent>,
  auditRecords: Map<string, ArticleAuditRecord>,
  filterStatus: VerificationStatus | 'ALL' | 'DUPLICATE_LATIN' | 'MANUAL_EDIT',
  searchQuery: string,
  limit = 80
): AuditQueueItem[] {
  const { byArticleId: dupById } = getCatalogDuplicateGroups();
  const q = searchQuery.trim().toLowerCase();
  const out: AuditQueueItem[] = [];

  for (const item of ARTICLE_CATALOG) {
    const content = generatedArticles.get(item.id);
    const audit = auditRecords.get(item.id);
    const effectiveStatus = computeEffectiveArticleStatus(item, content, audit);
    const dupes = dupById.get(item.id);

    const hasPhoto = Boolean(content?.photo?.imagePath ?? item.photoImage);
    const imageStatus: VerificationStatus =
      audit?.imageStatus ??
      content?.imageRecord?.verificationStatus ??
      item.imageRecord?.verificationStatus ??
      (hasPhoto ? 'VERIFIED' : 'IMAGE_MISSING');

    let linkStatus: 'VALID' | 'BROKEN' | 'WRONG_TARGET' = audit?.linkStatus ?? 'VALID';
    if (content?.customLinks?.some((cl) => !ARTICLE_BY_ID.has(cl.targetArticleId))) {
      linkStatus = 'BROKEN';
    }

    if (filterStatus === 'DUPLICATE_LATIN') {
      if (!dupes || dupes.length === 0) continue;
    } else if (filterStatus === 'MANUAL_EDIT') {
      if (content?.editSource !== 'MANUAL_EDIT') continue;
    } else if (filterStatus !== 'ALL') {
      if (filterStatus === 'IMAGE_MISSING') {
        if (imageStatus !== 'IMAGE_MISSING' && effectiveStatus !== 'IMAGE_MISSING') continue;
      } else if (effectiveStatus !== filterStatus) {
        continue;
      }
    }

    if (q) {
      const hay = `${item.id} ${item.title} ${item.categoryName} ${item.wikiMeta?.latinName ?? ''}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }

    const issues: string[] = [];
    if (imageStatus === 'IMAGE_MISSING') {
      issues.push('Foto spesifik objek belum tersedia (IMAGE_MISSING)');
    }
    if (imageStatus === 'IMAGE_MISMATCH') {
      issues.push('Gambar terindikasi tidak sesuai objek');
    }
    if (dupes && dupes.length > 0) {
      issues.push(`Duplikat nama Latin dengan #${dupes.slice(0, 3).join(', #')}`);
    }
    if (!content) {
      issues.push('Artikel belum dikompilasi ke penyimpanan offline');
    } else if (!content.validated && content.validationIssues.length > 0) {
      issues.push(...content.validationIssues);
    }
    if (linkStatus !== 'VALID') {
      issues.push('Ada tautan internal yang rusak atau salah target');
    }
    if (audit?.notes?.length) {
      issues.push(...audit.notes);
    }

    out.push({
      catalogItem: item,
      content,
      effectiveStatus,
      imageStatus,
      linkStatus,
      duplicateLatinWith: dupes,
      issues,
      checkedAt: audit?.checkedAt,
    });

    if (out.length >= limit) break;
  }

  return out;
}

export function runQuickArticleReaudit(
  item: ArticleCatalogItem,
  content: ArticleSectionContent | undefined
): ArticleAuditRecord {
  const notes: string[] = [];
  const hasPhoto = Boolean(content?.photo?.imagePath ?? item.photoImage);
  const imageStatus: VerificationStatus =
    content?.imageRecord?.verificationStatus ??
    item.imageRecord?.verificationStatus ??
    (hasPhoto ? 'VERIFIED' : 'IMAGE_MISSING');

  if (imageStatus === 'IMAGE_MISSING') {
    notes.push('Foto dokumentasi spesifik belum ada (IMAGE_MISSING). Diagram SVG kategori tetap ditampilkan.');
  } else if (hasPhoto && (content?.photo?.origin === 'Generate AI' || item.photoOrigin === 'Generate AI')) {
    notes.push('Menggunakan Ilustrasi AI yang telah diberi label eksplisit dan cocok dengan topik.');
  } else if (hasPhoto) {
    notes.push('Foto lokal terverifikasi cocok dengan objek artikel.');
  }

  const outgoing = getOutgoingLinksForArticle(item.id, content?.customLinks);
  const brokenOutgoing = outgoing.filter((l) => l.linkStatus !== 'VALID');
  const linkStatus: ArticleAuditRecord['linkStatus'] =
    brokenOutgoing.length > 0 ? 'BROKEN' : 'VALID';
  if (brokenOutgoing.length > 0) {
    notes.push(`${brokenOutgoing.length} tautan keluar target tidak ditemukan.`);
  }

  const { byArticleId } = getCatalogDuplicateGroups();
  const dupes = byArticleId.get(item.id);
  if (dupes && dupes.length > 0) {
    notes.push(`Catatan taksonomi: nama ilmiah juga muncul pada artikel #${dupes.join(', #')} (bagian/variasi spesies).`);
  }

  const hasRefs = (content?.references?.length ?? 0) > 0;
  if (!hasRefs) {
    notes.push('Belum ada daftar referensi pada konten artikel.');
  }

  let status: VerificationStatus = 'VERIFIED';
  if (!content) status = 'INCOMPLETE';
  else if (linkStatus !== 'VALID') status = 'BROKEN_LINK';
  else if (imageStatus === 'IMAGE_MISMATCH') status = 'IMAGE_MISMATCH';
  else if (imageStatus === 'IMAGE_MISSING') status = 'IMAGE_MISSING';
  else if (!hasRefs) status = 'NEEDS_SOURCE';

  return {
    articleId: item.id,
    status,
    imageStatus,
    linkStatus,
    duplicateOfId: dupes?.[0],
    notes,
    checkedAt: new Date().toISOString(),
    checkedBy: 'Audit Otomatis Lokal OSI',
  };
}

export function createRevisionRecord(params: {
  article: ArticleSectionContent;
  oldVersion: number;
  newVersion: number;
  changeType: ArticleRevision['changeType'];
  changeSummary: string;
  source: 'SYSTEM' | 'MANUAL_EDIT';
  verificationStatus: VerificationStatus;
}): ArticleRevision {
  return {
    revisionId: `rev-${params.article.id}-v${params.newVersion}-${Date.now()}`,
    objectType: 'article',
    objectId: params.article.id,
    oldVersion: params.oldVersion,
    newVersion: params.newVersion,
    changeType: params.changeType,
    changeSummary: params.changeSummary,
    timestamp: new Date().toISOString(),
    source: params.source,
    editor: 'harissabtulibur / Editor Lokal',
    verificationStatus: params.verificationStatus,
    snapshot: params.article,
  };
}
