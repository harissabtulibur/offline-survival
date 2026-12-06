import {
  DifficultyLevel,
  RiskLevel,
  WikiSpeciesMeta,
} from '../types/survival';
import { RawCatalogTuple } from './catalogQ1';

/**
 * Full or compact species definition:
 * [commonName, latinName, family, order, className, divisionOrPhylum, habitat, distribution, conservationStatus, traits, summaryDetail, keywords, optionalRisk]
 */
export type WikiSpeciesTuple = [
  string, // 0: commonName (unique Wikipedia title)
  string, // 1: latinName
  string, // 2: family
  string, // 3: order
  string, // 4: className
  string, // 5: divisionOrPhylum
  string, // 6: habitat
  string, // 7: distribution
  string, // 8: conservationStatus
  string, // 9: identifyingTraits
  string, // 10: summaryDetail
  string[], // 11: keywords
  RiskLevel? // 12: optional riskLevel
];

export type CompactWikiSpeciesTuple = [
  string, // 0: commonName
  string, // 1: latinName
  string, // 2: family
  string, // 3: order
  string, // 4: habitat
  string, // 5: distribution
  string, // 6: conservationStatus
  string, // 7: traits
  string, // 8: summaryDetail
  string[]?, // 9: extra keywords
  RiskLevel? // 10: optional risk
];

export interface WikiBuiltData {
  tuples: RawCatalogTuple[];
  wikiMetaById: Map<string, WikiSpeciesMeta>;
}

export function normalizeCompactSpecies(
  defaultClassName: string,
  defaultDivision: string,
  items: CompactWikiSpeciesTuple[]
): WikiSpeciesTuple[] {
  return items.map(([commonName, latinName, family, order, habitat, distribution, status, traits, summary, kw = [], risk]) => [
    commonName,
    latinName,
    family,
    order,
    defaultClassName,
    defaultDivision,
    habitat,
    distribution,
    status,
    traits,
    summary,
    kw,
    risk,
  ]);
}

export function buildWikiCategoryGroup(
  startNumericId: number,
  categoriesSpecies: {
    categoryId: number;
    kingdom: 'Plantae' | 'Animalia';
    defaultRisk?: RiskLevel;
    species: WikiSpeciesTuple[];
  }[]
): WikiBuiltData {
  const tuples: RawCatalogTuple[] = [];
  const wikiMetaById = new Map<string, WikiSpeciesMeta>();
  let currentId = startNumericId;

  for (const catGroup of categoriesSpecies) {
    const { categoryId, kingdom, defaultRisk = 'Rendah', species } = catGroup;
    for (const sp of species) {
      const [
        commonName,
        latinName,
        family,
        order,
        className,
        divisionOrPhylum,
        habitat,
        distribution,
        conservationStatus,
        identifyingTraits,
        summaryDetail,
        keywords,
        spRisk,
      ] = sp;

      const risk: RiskLevel = spRisk ?? defaultRisk;
      const genus = latinName.split(' ')[0] || family;

      const meta: WikiSpeciesMeta = {
        commonName,
        latinName,
        kingdom,
        divisionOrPhylum,
        className,
        order,
        family,
        genus,
        habitat,
        distribution,
        conservationStatus,
        identifyingTraits,
        ecologyAndRole: summaryDetail,
      };

      // Article 1: Main Wikipedia Encyclopedia Entry (exact common name, e.g. "Burung Bangau")
      const id1 = String(currentId++).padStart(4, '0');
      const kwBase = Array.from(
        new Set([
          commonName.toLowerCase(),
          latinName.toLowerCase(),
          family.toLowerCase(),
          ...keywords.map((k) => k.toLowerCase()),
        ])
      );
      tuples.push([
        id1,
        categoryId,
        commonName,
        `${commonName} (${latinName}) adalah anggota famili ${family} yang hidup di ${habitat}; ${summaryDetail}.`,
        'Pemula' as DifficultyLevel,
        risk,
        kwBase,
      ]);
      wikiMetaById.set(id1, meta);

      // Article 2: Companion Ecology, Habitat & Conservation Entry
      const id2 = String(currentId++).padStart(4, '0');
      const companionTitle =
        kingdom === 'Plantae'
          ? `Ekologi, Persebaran, dan Pemanfaatan ${commonName}`
          : `Habitat, Perilaku, dan Konservasi ${commonName}`;
      tuples.push([
        id2,
        categoryId,
        companionTitle,
        `Kajian ekologi dan sebaran ${commonName} (${latinName}) di ${distribution}, meliputi ciri morfologi (${identifyingTraits}) dan status ${conservationStatus}.`,
        'Menengah' as DifficultyLevel,
        risk,
        Array.from(new Set([...kwBase, 'habitat', 'konservasi', 'persebaran'])),
      ]);
      wikiMetaById.set(id2, meta);
    }
  }

  return { tuples, wikiMetaById };
}
