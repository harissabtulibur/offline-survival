import { buildWikiCategoryGroup } from './wikiBuilders';
import { FAUNA_WIKI_336_342 } from './catalogWikiFauna336_342';
import { FAUNA_WIKI_343_349 } from './catalogWikiFauna343_349';
import { FAUNA_WIKI_350_356 } from './catalogWikiFauna350_356';
import { FAUNA_WIKI_357_363 } from './catalogWikiFauna357_363';
import { FAUNA_WIKI_364_370 } from './catalogWikiFauna364_370';

const BUILT_WIKI_FAUNA = buildWikiCategoryGroup(11101, [
  ...FAUNA_WIKI_336_342,
  ...FAUNA_WIKI_343_349,
  ...FAUNA_WIKI_350_356,
  ...FAUNA_WIKI_357_363,
  ...FAUNA_WIKI_364_370,
]);

export const CATALOG_WIKI_FAUNA = BUILT_WIKI_FAUNA.tuples;
export const WIKI_FAUNA_META = BUILT_WIKI_FAUNA.wikiMetaById;
