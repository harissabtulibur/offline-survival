import { ARTICLE_BY_ID, ARTICLE_CATALOG } from '../data/catalog';
import { InternalLinkRecord } from '../types/survival';

export interface WikiLinkTarget {
  phrase: string;
  phraseLower: string;
  words: string[];
  articleId: string;
  title: string;
  categoryName: string;
}

export type WikiTextSegment =
  | { type: 'text'; text: string }
  | { type: 'link'; text: string; articleId: string; title: string; categoryName: string };

const GENERIC_BLACKLIST = new Set([
  'tanaman',
  'tumbuhan',
  'hewan',
  'satwa',
  'burung',
  'ikan',
  'pohon',
  'bunga',
  'hutan',
  'sungai',
  'danau',
  'pantai',
  'gunung',
  'daun',
  'buah',
  'akar',
  'batang',
  'biji',
  'air',
  'tanah',
  'api',
  'kayu',
  'bambu',
  'rumput',
  'jamur',
  'kacang',
  'pisang',
  'kelapa',
  'padi',
  'jagung',
  'ular',
  'katak',
  'kodok',
  'semut',
  'lebah',
  'kumbang',
  'kepiting',
  'udang',
  'siput',
  'kerang',
  'monyet',
  'kucing',
  'tikus',
  'rusa',
  'buaya',
  'penyu',
  'hiu',
  'pari',
  'habitat',
  'ekologi',
  'konservasi',
  'persebaran',
  'indonesia',
  'nusantara',
  'sumatra',
  'jawa',
  'kalimantan',
  'sulawesi',
  'papua',
  'maluku',
  'bali',
  'risiko',
  'rendah',
  'sedang',
  'tinggi',
  'darurat',
  'alam',
  'desa',
  'kota',
  'rumah',
  'kebun',
  'sawah',
  'rawa',
  'laut',
  'tropis',
  'banjir',
  'fermentasi',
]);

// Verified 1:1 target IDs matched strictly to actual article titles in ARTICLE_CATALOG
const CURATED_SURVIVAL_TERMS: [string, string][] = [
  ['air hujan', '0002'],
  ['first-flush', '0002'],
  ['perebusan air', '0031'],
  ['biosand', '0032'],
  ['bio-pasir', '0032'],
  ['karbon aktif', '0033'],
  ['arang aktif', '0033'],
  ['radiasi uv', '0034'],
  ['sodis', '0034'],
  ['biji kelor', '0035'],
  ['moringa oleifera', '0281'],
  ['oralit', '0073'],
  ['kompos', '0122'],
  ['permakultur', '0151'],
  ['food forest', '0154'],
  ['lakto-fermentasi', '0215'],
  ['kompor roket', '0241'],
  ['rocket stove', '0241'],
  ['cocos nucifera', '0272'],
  ['pohon aren', '0277'],
  ['arenga pinnata', '0277'],
  ['pohon sagu', '0280'],
  ['metroxylon sagu', '0280'],
  ['drabc', '0331'],
  ['gigitan ular berbisa', '0338'],
  ['hipotermia', '0342'],
  ['leptospirosis', '0362'],
  ['panel surya', '0511'],
  ['solar charge controller', '0513'],
  ['radio vhf', '0571'],
  ['tas siaga bencana', '0811'],
  ['gempa bumi', '0812'],
  ['tsunami', '0813'],
  ['erupsi gunung api', '0814'],
  ['evakuasi banjir', '0815'],
  ['tanah longsor', '0817'],
  ['simpul tali', '1142'],
  ['manihot esculenta', '9061'],
];

let cachedBuckets: Map<string, WikiLinkTarget[]> | null = null;

function cleanCommonPhrase(rawTitle: string): string {
  return rawTitle
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getBuckets(): Map<string, WikiLinkTarget[]> {
  if (cachedBuckets) return cachedBuckets;

  const buckets = new Map<string, WikiLinkTarget[]>();
  const seenPhrases = new Set<string>();

  const registerPhrase = (phraseRaw: string, articleId: string, title: string, categoryName: string) => {
    const phrase = phraseRaw.trim();
    const phraseLower = phrase.toLowerCase();
    if (phraseLower.length < 5) return;
    if (GENERIC_BLACKLIST.has(phraseLower)) return;
    if (seenPhrases.has(phraseLower)) return;
    if (!/^[a-z0-9\s\-]+$/i.test(phraseLower)) return;

    const words = phraseLower.split(/\s+/).filter(Boolean);
    if (words.length === 0 || words.length > 5) return;
    if (words.length === 1 && phraseLower.length < 6) return;

    seenPhrases.add(phraseLower);
    const firstWord = words[0];
    const list = buckets.get(firstWord) ?? [];
    list.push({
      phrase,
      phraseLower,
      words,
      articleId,
      title,
      categoryName,
    });
    buckets.set(firstWord, list);
  };

  // 1. Register curated survival concepts verified against ARTICLE_BY_ID
  for (const [term, targetId] of CURATED_SURVIVAL_TERMS) {
    const art = ARTICLE_BY_ID.get(targetId);
    if (art) {
      registerPhrase(term, art.id, art.title, art.categoryName);
    }
  }

  // 2. Register primary Wikipedia Flora & Fauna species entries (common name + binomial Latin name)
  for (const item of ARTICLE_CATALOG) {
    if (!item.wikiMeta) continue;
    if (
      item.title.startsWith('Ekologi, Persebaran') ||
      item.title.startsWith('Habitat, Perilaku')
    ) {
      continue;
    }

    const common = cleanCommonPhrase(item.wikiMeta.commonName);
    registerPhrase(common, item.id, item.title, item.categoryName);

    const latinFirstPart = item.wikiMeta.latinName.split('/')[0].split('&')[0].trim();
    const latinWords = latinFirstPart.split(/\s+/);
    if (latinWords.length === 2 && /^[A-Z][a-z]+\s[a-z]+$/.test(latinFirstPart)) {
      registerPhrase(latinFirstPart, item.id, item.title, item.categoryName);
    }
  }

  for (const [, list] of buckets) {
    list.sort((a, b) => b.words.length - a.words.length || b.phraseLower.length - a.phraseLower.length);
  }

  cachedBuckets = buckets;
  return buckets;
}

export function findWikiSegments(
  text: string,
  currentArticleId?: string,
  maxLinks = 5,
  customLinks?: { anchorText: string; targetArticleId: string }[]
): WikiTextSegment[] {
  if (!text || text.length < 6) {
    return [{ type: 'text', text }];
  }

  const buckets = getBuckets();
  const customMap = new Map<string, WikiLinkTarget[]>();
  if (customLinks && customLinks.length > 0) {
    for (const cl of customLinks) {
      const targetArt = ARTICLE_BY_ID.get(cl.targetArticleId);
      if (!targetArt || targetArt.id === currentArticleId) continue;
      const lower = cl.anchorText.trim().toLowerCase();
      const words = lower.split(/\s+/).filter(Boolean);
      if (words.length === 0) continue;
      const list = customMap.get(words[0]) ?? [];
      list.push({
        phrase: cl.anchorText.trim(),
        phraseLower: lower,
        words,
        articleId: targetArt.id,
        title: targetArt.title,
        categoryName: targetArt.categoryName,
      });
      customMap.set(words[0], list);
    }
  }

  const wordMatches: { word: string; lower: string; start: number; end: number }[] = [];
  const wordRegex = /[A-Za-z0-9\u00C0-\u024F-]+/g;
  let m: RegExpExecArray | null;
  while ((m = wordRegex.exec(text)) !== null) {
    wordMatches.push({
      word: m[0],
      lower: m[0].toLowerCase(),
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  if (wordMatches.length === 0) {
    return [{ type: 'text', text }];
  }

  const segments: WikiTextSegment[] = [];
  const usedTargetIds = new Set<string>();
  let cursorChar = 0;
  let wi = 0;
  let linkCount = 0;

  while (wi < wordMatches.length && linkCount < maxLinks) {
    const token = wordMatches[wi];
    const customCands = customMap.get(token.lower) ?? [];
    const globalCands = buckets.get(token.lower) ?? [];
    const candidates = customCands.length > 0 ? [...customCands, ...globalCands] : globalCands;

    let matched: { target: WikiLinkTarget; endWordIdx: number } | null = null;

    for (const cand of candidates) {
      if (cand.articleId === currentArticleId) continue;
      if (usedTargetIds.has(cand.articleId)) continue;
      const needCount = cand.words.length;
      if (wi + needCount > wordMatches.length) continue;

      let allWordsMatch = true;
      for (let k = 0; k < needCount; k++) {
        if (wordMatches[wi + k].lower !== cand.words[k]) {
          allWordsMatch = false;
          break;
        }
        if (k > 0) {
          const gap = text.slice(wordMatches[wi + k - 1].end, wordMatches[wi + k].start);
          if (!/^\s+$/.test(gap)) {
            allWordsMatch = false;
            break;
          }
        }
      }

      if (allWordsMatch) {
        matched = { target: cand, endWordIdx: wi + needCount - 1 };
        break;
      }
    }

    if (matched) {
      const startPos = token.start;
      const endPos = wordMatches[matched.endWordIdx].end;
      if (startPos > cursorChar) {
        segments.push({ type: 'text', text: text.slice(cursorChar, startPos) });
      }
      segments.push({
        type: 'link',
        text: text.slice(startPos, endPos),
        articleId: matched.target.articleId,
        title: matched.target.title,
        categoryName: matched.target.categoryName,
      });
      usedTargetIds.add(matched.target.articleId);
      cursorChar = endPos;
      wi = matched.endWordIdx + 1;
      linkCount++;
    } else {
      wi++;
    }
  }

  if (cursorChar < text.length) {
    segments.push({ type: 'text', text: text.slice(cursorChar) });
  }

  return segments.length > 0 ? segments : [{ type: 'text', text }];
}

function escapeAttrAndHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function injectWikiLinksHtml(
  text: string,
  currentArticleId?: string,
  maxLinks = 5,
  customLinks?: { anchorText: string; targetArticleId: string }[]
): string {
  const segs = findWikiSegments(text, currentArticleId, maxLinks, customLinks);
  return segs
    .map((s) => {
      if (s.type === 'text') return escapeAttrAndHtml(s.text);
      return `<a href="article-${s.articleId}.html" title="${escapeAttrAndHtml(s.title)} (${escapeAttrAndHtml(s.categoryName)})" class="osi-wiki-link">${escapeAttrAndHtml(s.text)}</a>`;
    })
    .join('');
}

export function getOutgoingLinksForArticle(
  articleId: string,
  customLinks?: { anchorText: string; targetArticleId: string }[]
): InternalLinkRecord[] {
  const item = ARTICLE_BY_ID.get(articleId);
  if (!item) return [];
  const textToScan = `${item.summary} ${item.wikiMeta?.ecologyAndRole ?? ''} ${item.wikiMeta?.identifyingTraits ?? ''}`;
  const segs = findWikiSegments(textToScan, articleId, 12, customLinks);
  const seen = new Set<string>();
  const out: InternalLinkRecord[] = [];
  for (const seg of segs) {
    if (seg.type !== 'link' || seen.has(seg.articleId)) continue;
    seen.add(seg.articleId);
    const exists = ARTICLE_BY_ID.has(seg.articleId);
    out.push({
      linkId: `${articleId}->${seg.articleId}`,
      sourceArticleId: articleId,
      targetArticleId: seg.articleId,
      anchorText: seg.text,
      linkStatus: exists ? 'VALID' : 'BROKEN',
    });
  }
  return out;
}

export function getBacklinksForArticle(targetId: string, limit = 12): InternalLinkRecord[] {
  const target = ARTICLE_BY_ID.get(targetId);
  if (!target) return [];
  const cleanName = cleanCommonPhrase(target.wikiMeta?.commonName ?? target.title).toLowerCase();
  if (cleanName.length < 5) return [];

  const results: InternalLinkRecord[] = [];
  for (const candidate of ARTICLE_CATALOG) {
    if (candidate.id === targetId) continue;
    if (candidate.summary.toLowerCase().includes(cleanName)) {
      const segs = findWikiSegments(candidate.summary, candidate.id, 6);
      const hit = segs.find((s) => s.type === 'link' && s.articleId === targetId);
      if (hit && hit.type === 'link') {
        results.push({
          linkId: `${candidate.id}->${targetId}`,
          sourceArticleId: candidate.id,
          targetArticleId: targetId,
          anchorText: hit.text,
          linkStatus: 'VALID',
        });
        if (results.length >= limit) break;
      }
    }
  }
  return results;
}

export function verifyCuratedSurvivalLinks(): { term: string; targetId: string; targetTitle: string; valid: boolean }[] {
  return CURATED_SURVIVAL_TERMS.map(([term, targetId]) => {
    const art = ARTICLE_BY_ID.get(targetId);
    return {
      term,
      targetId,
      targetTitle: art?.title ?? 'NOT_FOUND',
      valid: Boolean(art),
    };
  });
}
