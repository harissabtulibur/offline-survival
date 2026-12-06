import { ARTICLE_BY_ID, ARTICLE_CATALOG } from '../data/catalog';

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
]);

const CURATED_SURVIVAL_TERMS: [string, string][] = [
  ['biosand', '0002'],
  ['bio-pasir', '0002'],
  ['oralit', '0334'],
  ['panel surya', '0511'],
  ['solar charge controller', '0513'],
  ['hipotermia', '0338'],
  ['gempa bumi', '0811'],
  ['tsunami', '0812'],
  ['banjir bandang', '0814'],
  ['tanah longsor', '0815'],
  ['gunung berapi', '0816'],
  ['kompos', '0122'],
  ['vermikompos', '0122'],
  ['permakultur', '0151'],
  ['agroforestri', '0154'],
  ['roket stove', '0242'],
  ['kompor roket', '0242'],
  ['fermentasi', '0212'],
  ['dehidrasi', '0334'],
  ['leptospirosis', '0365'],
  ['antivenom', '0345'],
  ['bantuan hidup dasar', '0331'],
  ['pemurnian air', '0001'],
  ['air hujan', '0031'],
  ['radiasi uv', '0004'],
  ['sodis', '0004'],
  ['biji kelor', '0005'],
  ['moringa oleifera', '0005'],
  ['arang aktif', '0003'],
  ['simpul tali', '0691'],
  ['radio vhf', '0571'],
  ['first-flush', '0031'],
  ['kalsium oksalat', '9041'],
  ['glikosida sianogenik', '9031'],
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
    // Skip 1-word phrases shorter than 6 characters unless curated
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

  // 1. Register curated survival concepts first so they resolve to dedicated core guides
  for (const [term, targetId] of CURATED_SURVIVAL_TERMS) {
    const art = ARTICLE_BY_ID.get(targetId);
    if (art) {
      registerPhrase(term, art.id, art.title, art.categoryName);
    }
  }

  // 2. Register primary Wikipedia Flora & Fauna species entries (common name + binomial Latin name)
  for (const item of ARTICLE_CATALOG) {
    if (!item.wikiMeta) continue;
    // Only register primary species article (not the companion "Ekologi, Persebaran..." / "Habitat, Perilaku...")
    if (
      item.title.startsWith('Ekologi, Persebaran') ||
      item.title.startsWith('Habitat, Perilaku')
    ) {
      continue;
    }

    const common = cleanCommonPhrase(item.wikiMeta.commonName);
    registerPhrase(common, item.id, item.title, item.categoryName);

    // Also link clean binomial Latin names (2 words, e.g. "Oryza sativa", "Varanus komodoensis")
    const latinFirstPart = item.wikiMeta.latinName.split('/')[0].split('&')[0].trim();
    const latinWords = latinFirstPart.split(/\s+/);
    if (latinWords.length === 2 && /^[A-Z][a-z]+\s[a-z]+$/.test(latinFirstPart)) {
      registerPhrase(latinFirstPart, item.id, item.title, item.categoryName);
    }
  }

  // Sort every bucket longest-first so "Bangau Tongtong" matches before "Bangau", etc.
  for (const [, list] of buckets) {
    list.sort((a, b) => b.words.length - a.words.length || b.phraseLower.length - a.phraseLower.length);
  }

  cachedBuckets = buckets;
  return buckets;
}

/**
 * Splits plain prose into text + internal Wikipedia hyperlink segments.
 * Fast single-pass token scanner with per-paragraph deduplication and no self-links.
 */
export function findWikiSegments(
  text: string,
  currentArticleId?: string,
  maxLinks = 5
): WikiTextSegment[] {
  if (!text || text.length < 6) {
    return [{ type: 'text', text }];
  }

  const buckets = getBuckets();
  // Tokenize into alternating non-word and word spans preserving exact original punctuation/spacing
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
    const candidates = buckets.get(token.lower);
    let matched: { target: WikiLinkTarget; endWordIdx: number } | null = null;

    if (candidates) {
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
          // Ensure words are separated only by simple whitespace (no punctuation break mid-phrase)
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

/**
 * Generates HTML prose with internal relative article-XXXX.html Wikipedia links for offline ZIP export.
 */
export function injectWikiLinksHtml(
  text: string,
  currentArticleId?: string,
  maxLinks = 5
): string {
  const segs = findWikiSegments(text, currentArticleId, maxLinks);
  return segs
    .map((s) => {
      if (s.type === 'text') return escapeAttrAndHtml(s.text);
      return `<a href="article-${s.articleId}.html" title="${escapeAttrAndHtml(s.title)} (${escapeAttrAndHtml(s.categoryName)})" class="osi-wiki-link">${escapeAttrAndHtml(s.text)}</a>`;
    })
    .join('');
}
