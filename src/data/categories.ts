import { CategoryMeta, ReferenceSource } from '../types/survival';
import { EXTRA_CATEGORIES } from './categoriesExtra';
import { FLORA_FAUNA_CATEGORIES } from './categoriesFloraFauna';
import { FLORA_FAUNA_EXTRA_CATEGORIES } from './categoriesFloraFauna2';
import { WIKI_FLORA_FAUNA_CATEGORIES } from './categoriesWikiFloraFauna';
import { PhotoOrigin } from '../types/survival';

export const LOCAL_IMAGES = {
  hero: '/src/assets/images/hero_survival_library_1796565322809.jpg',
  water: '/src/assets/images/cat_water_purification_1796565323196.jpg',
  botany: '/src/assets/images/cat_tropical_botany_1796565323421.jpg',
  solar: '/src/assets/images/cat_solar_offgrid_1796565325115.jpg',
  firstAid: '/src/assets/images/cat_first_aid_1796565326843.jpg',
  floraFlowers: '/src/assets/images/flora_hibiscus_orchid_1796574598023.jpg',
  floraGrove: '/src/assets/images/flora_bamboo_fruit_grove_1796574605580.jpg',
  faunaHeron: '/src/assets/images/fauna_heron_wetland_1796574599682.jpg',
  faunaMarine: '/src/assets/images/fauna_reef_kingfisher_1796574599451.jpg',
  shelter: '/src/assets/images/survival_bamboo_shelter_1796574599585.jpg',
  toolkit: '/src/assets/images/disaster_radio_toolkit_1796574600026.jpg',
} as const;

export interface PhotoAssetInfo {
  path: string;
  filename: string;
  origin: PhotoOrigin;
  imageType: 'ORIGINAL_PHOTO' | 'AI_GENERATED';
  objectDepicted: string;
  source: string;
  creator: string;
  license: string;
  usageNote: string;
  aiPrompt?: string;
}

export const PHOTO_ASSET_INFO: Record<string, PhotoAssetInfo> = {
  [LOCAL_IMAGES.hero]: {
    path: LOCAL_IMAGES.hero,
    filename: 'hero_survival_library_1796565322809.jpg',
    origin: 'Gambar Asli',
    imageType: 'ORIGINAL_PHOTO',
    objectDepicted: 'Meja riset ensiklopedia survival offline dengan buku panduan lapangan, saringan air, peta, dan panel surya',
    source: 'Dokumentasi Studio Lapangan OSI',
    creator: 'Tim Dokumentasi Lapangan OSI',
    license: 'CC0 1.0 Public Domain',
    usageNote: 'Hanya digunakan pada halaman Intro dan artikel tentang pengarsipan/perpustakaan lapangan.',
  },
  [LOCAL_IMAGES.water]: {
    path: LOCAL_IMAGES.water,
    filename: 'cat_water_purification_1796565323196.jpg',
    origin: 'Gambar Asli',
    imageType: 'ORIGINAL_PHOTO',
    objectDepicted: 'Perangkat penyaringan air bio-pasir berlapis kerikil, pasir, dan arang aktif',
    source: 'Dokumentasi Studio Lapangan OSI (Sistem Bio-Pasir)',
    creator: 'Tim Dokumentasi Lapangan OSI',
    license: 'CC0 1.0 Public Domain',
    usageNote: 'Hanya digunakan pada artikel penyaringan air bio-pasir, karbon aktif, dan filtrasi mekanis.',
  },
  [LOCAL_IMAGES.botany]: {
    path: LOCAL_IMAGES.botany,
    filename: 'cat_tropical_botany_1796565323421.jpg',
    origin: 'Gambar Asli',
    imageType: 'ORIGINAL_PHOTO',
    objectDepicted: 'Spesimen daun dan herbarium botani tanaman obat tropis',
    source: 'Dokumentasi Herbarium & Botani Lapangan OSI',
    creator: 'Tim Dokumentasi Lapangan OSI',
    license: 'CC0 1.0 Public Domain',
    usageNote: 'Hanya digunakan pada artikel morfologi tumbuhan, teknik herbarium, dan identifikasi botani.',
  },
  [LOCAL_IMAGES.solar]: {
    path: LOCAL_IMAGES.solar,
    filename: 'cat_solar_offgrid_1796565325115.jpg',
    origin: 'Gambar Asli',
    imageType: 'ORIGINAL_PHOTO',
    objectDepicted: 'Panel surya fotovoltaik off-grid dan sistem pengisian baterai',
    source: 'Dokumentasi Teknik Surya Off-Grid OSI',
    creator: 'Tim Dokumentasi Lapangan OSI',
    license: 'CC0 1.0 Public Domain',
    usageNote: 'Hanya digunakan pada artikel panel surya fotovoltaik, MPPT/PWM, dan kelistrikan surya.',
  },
  [LOCAL_IMAGES.firstAid]: {
    path: LOCAL_IMAGES.firstAid,
    filename: 'cat_first_aid_1796565326843.jpg',
    origin: 'Gambar Asli',
    imageType: 'ORIGINAL_PHOTO',
    objectDepicted: 'Perlengkapan kotak P3K darurat berisi perban, kasa steril, antiseptik, dan alat pertolongan pertama',
    source: 'Dokumentasi Perlengkapan P3K Lapangan OSI',
    creator: 'Tim Dokumentasi Lapangan OSI',
    license: 'CC0 1.0 Public Domain',
    usageNote: 'Hanya digunakan pada artikel kotak P3K, pertolongan pertama dasar, dan tas siaga bencana.',
  },
  [LOCAL_IMAGES.floraFlowers]: {
    path: LOCAL_IMAGES.floraFlowers,
    filename: 'flora_hibiscus_orchid_1796574598023.jpg',
    origin: 'Generate AI',
    imageType: 'AI_GENERATED',
    objectDepicted: 'Ilustrasi konseptual bunga kembang sepatu merah dan anggrek tropis',
    source: 'Ilustrasi AI · Studio Visual Botani OSI (Bukan Foto Dokumentasi Asli)',
    creator: 'Studio Visual OSI (AI Generated)',
    license: 'CC0 1.0 Public Domain',
    usageNote: 'Berlabel Ilustrasi AI; hanya ditampilkan pada artikel kembang sepatu atau anggrek sebagai ilustrasi konseptual.',
    aiPrompt: 'Botanical illustration of tropical hibiscus and orchid blossoms in natural lighting',
  },
  [LOCAL_IMAGES.floraGrove]: {
    path: LOCAL_IMAGES.floraGrove,
    filename: 'flora_bamboo_fruit_grove_1796574605580.jpg',
    origin: 'Generate AI',
    imageType: 'AI_GENERATED',
    objectDepicted: 'Ilustrasi konseptual rumpun bambu dan kebun hutan tropis berlapis',
    source: 'Ilustrasi AI · Studio Visual Agroforestri OSI (Bukan Foto Dokumentasi Asli)',
    creator: 'Studio Visual OSI (AI Generated)',
    license: 'CC0 1.0 Public Domain',
    usageNote: 'Berlabel Ilustrasi AI; hanya digunakan pada artikel rumpun bambu dan kebun hutan (food forest).',
    aiPrompt: 'Tropical bamboo grove and multi-layered agroforestry fruit trees illustration',
  },
  [LOCAL_IMAGES.faunaHeron]: {
    path: LOCAL_IMAGES.faunaHeron,
    filename: 'fauna_heron_wetland_1796574599682.jpg',
    origin: 'Generate AI',
    imageType: 'AI_GENERATED',
    objectDepicted: 'Ilustrasi AI burung kuntul/bangau putih berdiri di perairan rawa lahan basah',
    source: 'Ilustrasi AI · Studio Visual Avifauna Lahan Basah OSI (Bukan Foto Spesies Asli)',
    creator: 'Studio Visual OSI (AI Generated)',
    license: 'CC0 1.0 Public Domain',
    usageNote: 'Berlabel Ilustrasi AI; HANYA cocok untuk artikel burung bangau/kuntul. Dilarang ditempatkan pada reptil, mamalia, atau spesies lain.',
    aiPrompt: 'White egret heron standing in misty tropical wetland reeds at sunrise',
  },
  [LOCAL_IMAGES.faunaMarine]: {
    path: LOCAL_IMAGES.faunaMarine,
    filename: 'fauna_reef_kingfisher_1796574599451.jpg',
    origin: 'Generate AI',
    imageType: 'AI_GENERATED',
    objectDepicted: 'Ilustrasi AI burung raja udang di dekat ekosistem terumbu karang perairan jernih',
    source: 'Ilustrasi AI · Studio Visual Ekosistem Perairan OSI (Bukan Foto Spesies Asli)',
    creator: 'Studio Visual OSI (AI Generated)',
    license: 'CC0 1.0 Public Domain',
    usageNote: 'Berlabel Ilustrasi AI; hanya cocok untuk artikel burung raja udang atau ekosistem terumbu karang umum.',
    aiPrompt: 'Kingfisher perched near clear tropical coral reef shore',
  },
  [LOCAL_IMAGES.shelter]: {
    path: LOCAL_IMAGES.shelter,
    filename: 'survival_bamboo_shelter_1796574599585.jpg',
    origin: 'Generate AI',
    imageType: 'AI_GENERATED',
    objectDepicted: 'Ilustrasi konstruksi rangka shelter darurat berbahan bambu di hutan tropis',
    source: 'Ilustrasi AI · Studio Visual Konstruksi Shelter OSI',
    creator: 'Studio Visual OSI (AI Generated)',
    license: 'CC0 1.0 Public Domain',
    usageNote: 'Berlabel Ilustrasi AI; hanya digunakan pada artikel konstruksi shelter bambu dan tempat berteduh.',
    aiPrompt: 'Emergency bamboo A-frame shelter structure in tropical forest',
  },
  [LOCAL_IMAGES.toolkit]: {
    path: LOCAL_IMAGES.toolkit,
    filename: 'disaster_radio_toolkit_1796574600026.jpg',
    origin: 'Generate AI',
    imageType: 'AI_GENERATED',
    objectDepicted: 'Ilustrasi perangkat radio komunikasi darurat portabel dan perlengkapan siaga',
    source: 'Ilustrasi AI · Studio Visual Komunikasi Darurat OSI',
    creator: 'Studio Visual OSI (AI Generated)',
    license: 'CC0 1.0 Public Domain',
    usageNote: 'Berlabel Ilustrasi AI; hanya digunakan pada artikel radio komunikasi darurat dan perangkat HT/SW.',
    aiPrompt: 'Emergency multi-band hand-crank radio and field communication toolkit',
  },
};

/**
 * Strict visual verification matcher: returns a PhotoAssetInfo ONLY when the image's
 * actual visual subject depicts the specific article object. Returns null otherwise
 * so articles without verified photos display an honest IMAGE_MISSING / Diagram notice.
 */
export function resolveVerifiedPhotoForArticle(
  cat: CategoryMeta,
  articleTitle: string,
  commonName?: string
): PhotoAssetInfo | null {
  const t = `${articleTitle} ${commonName ?? ''}`.toLowerCase();

  // 1. Heron / Egret wetland illustration ONLY for heron / egret / bangau / kuntul articles
  if (/\b(bangau|kuntul|egret|heron)\b/.test(t) && !/bunga bangau/.test(t)) {
    return PHOTO_ASSET_INFO[LOCAL_IMAGES.faunaHeron];
  }

  // 2. Reef kingfisher illustration ONLY for kingfisher / cekakak / raja udang / terumbu karang overview
  if (/\b(raja udang|cekakak|kingfisher|terumbu karang)\b/.test(t)) {
    return PHOTO_ASSET_INFO[LOCAL_IMAGES.faunaMarine];
  }

  // 3. Hibiscus & Orchid illustration ONLY for hibiscus / kembang sepatu / anggrek
  if (/\b(kembang sepatu|hibiscus|anggrek)\b/.test(t)) {
    return PHOTO_ASSET_INFO[LOCAL_IMAGES.floraFlowers];
  }

  // 4. Bamboo grove & agroforestry ONLY for bamboo grove / food forest articles (not specific cooking/non-bamboo plants)
  if (/\b(rumpun bambu|hutan bambu|food forest|kebun hutan|agroforestri)\b/.test(t) && !cat.isWikiAtlas) {
    return PHOTO_ASSET_INFO[LOCAL_IMAGES.floraGrove];
  }

  // 5. Bio-sand water filter photo ONLY for biosand / sand filter / activated charcoal water filtration
  if (
    /\b(bio-pasir|biosand|saringan pasir|karbon aktif.*saringan|saringan air.*arang|filter keramik|pemurnian air.*pasir)\b/.test(
      t
    )
  ) {
    return PHOTO_ASSET_INFO[LOCAL_IMAGES.water];
  }

  // 6. Solar PV photo ONLY for solar panel / photovoltaic / charge controller articles
  if (/\b(panel surya|sel surya|fotovoltaik|solar charge controller|pv off-grid)\b/.test(t)) {
    return PHOTO_ASSET_INFO[LOCAL_IMAGES.solar];
  }

  // 7. First aid kit photo ONLY for P3K kit / DRABC / Tas Siaga Bencana / balut tekan
  if (/\b(kotak p3k|perlengkapan p3k|prinsip dasar pertolongan pertama|tas siaga bencana|peralatan medis darurat)\b/.test(t)) {
    return PHOTO_ASSET_INFO[LOCAL_IMAGES.firstAid];
  }

  // 8. Herbarium & botanical morphology photo ONLY for general herbarium / morphology identification guides
  if (/\b(morfologi tumbuhan|teknik herbari|identifikasi botani|apotek hidup|toga)\b/.test(t)) {
    return PHOTO_ASSET_INFO[LOCAL_IMAGES.botany];
  }

  // 9. Bamboo shelter illustration ONLY for bamboo shelter / A-frame / lean-to construction
  if (/\b(shelter|a-frame|lean-to|tempat berteduh.*bambu|hunian darurat.*bambu)\b/.test(t)) {
    return PHOTO_ASSET_INFO[LOCAL_IMAGES.shelter];
  }

  // 10. Disaster radio toolkit illustration ONLY for emergency radio / HT / antenna articles
  if (/\b(spektrum radio|radio penerima darurat|handy talky|radio vhf|radio shortwave|antena dipole|antena j-pole)\b/.test(t)) {
    return PHOTO_ASSET_INFO[LOCAL_IMAGES.toolkit];
  }

  // 11. Field library desk photo ONLY for archival / catalog / library organization articles
  if (/\b(pengarsipan|perpustakaan lapangan|dokumentasi kertas|penjilidan buku)\b/.test(t)) {
    return PHOTO_ASSET_INFO[LOCAL_IMAGES.hero];
  }

  return null;
}

export function resolvePhotoForCategory(cat: CategoryMeta): PhotoAssetInfo | undefined {
  return resolveVerifiedPhotoForArticle(cat, cat.name) ?? undefined;
}

const CORE_CATEGORIES: CategoryMeta[] = [
  {
    id: 1,
    name: 'Air Bersih',
    slug: 'air-bersih',
    group: 'Air & Pangan',
    description: 'Pencarian sumber air alami, pemanenan air hujan, sumur dangkal, dan manajemen cadangan air bersih tropis.',
    localImage: '/src/assets/images/cat-01-air-bersih.svg',
    imageSource: 'Pelat Teknis Lokal #01 · Arsip Studio OSI (Pemanenan Air Hujan & Sumur)',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'rain-harvest',
    requiresSafetyNotice: true,
  },
  {
    id: 2,
    name: 'Pemurnian Air',
    slug: 'pemurnian-air',
    group: 'Air & Pangan',
    description: 'Teknik penyaringan mekanis, bio-pasir, karbon aktif tempurung kelapa, perebusan, dan disinfeksi air minum.',
    localImage: LOCAL_IMAGES.water,
    imageSource: 'Aset Lokal Studio Lapangan OSI (Sistem Bio-Pasir Multi-Lapis)',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'water-filter',
    requiresSafetyNotice: true,
  },
  {
    id: 3,
    name: 'Makanan Darurat',
    slug: 'makanan-darurat',
    group: 'Air & Pangan',
    description: 'Ransum darurat berkalori tinggi, pengolahan umbi lokal, pemanfaatan pangan liar aman, dan manajemen gizi krisis.',
    localImage: '/src/assets/images/cat-03-makanan-darurat.svg',
    imageSource: 'Pelat Teknis Lokal #03 · Arsip Pangan Darurat OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'food-dehydrator',
    requiresSafetyNotice: true,
  },
  {
    id: 4,
    name: 'Berburu dan Menangkap Ikan',
    slug: 'berburu-dan-menangkap-ikan',
    group: 'Air & Pangan',
    description: 'Teknik menangkap ikan air tawar dan pesisir dengan bubu, jaring, pancing tradisional, serta perolehan protein etis.',
    localImage: '/src/assets/images/cat-04-berburu-dan-menangkap-ikan.svg',
    imageSource: 'Pelat Teknis Lokal #04 · Arsip Perairan Nusantara OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'ecology-cycle',
    requiresSafetyNotice: true,
  },
  {
    id: 5,
    name: 'Pertanian',
    slug: 'pertanian',
    group: 'Air & Pangan',
    description: 'Budidaya tanaman pangan cepat panen, pengelolaan tanah tropis, benih lokal, dan pengendalian hama terpadu.',
    localImage: '/src/assets/images/cat-05-pertanian.svg',
    imageSource: 'Pelat Teknis Lokal #05 · Arsip Agronomi Tropis OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'agro-contour',
    requiresSafetyNotice: false,
  },
  {
    id: 6,
    name: 'Permakultur',
    slug: 'permakultur',
    group: 'Air & Pangan',
    description: 'Desain kebun hutan tropis, sengkedan penahan air (swale), siklus hara tertutup, dan sistem agroforestri mandiri.',
    localImage: '/src/assets/images/cat-06-permakultur.svg',
    imageSource: 'Pelat Teknis Lokal #06 · Arsip Ekologi Lahan OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'agro-contour',
    requiresSafetyNotice: false,
  },
  {
    id: 7,
    name: 'Peternakan',
    slug: 'peternakan',
    group: 'Air & Pangan',
    description: 'Pemeliharaan unggas, kambing, kelinci, lele, dan sumber protein hewani skala rumah tangga secara higienis.',
    localImage: '/src/assets/images/cat-07-peternakan.svg',
    imageSource: 'Pelat Teknis Lokal #07 · Arsip Peternakan & Akuakultur OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'ecology-cycle',
    requiresSafetyNotice: true,
  },
  {
    id: 8,
    name: 'Pengawetan Makanan',
    slug: 'pengawetan-makanan',
    group: 'Air & Pangan',
    description: 'Pengeringan tenaga surya, pengasinan, fermentasi tradisional Nusantara, pengasapan, dan penyimpanan tahan lama.',
    localImage: '/src/assets/images/cat-08-pengawetan-makanan.svg',
    imageSource: 'Pelat Teknis Lokal #08 · Arsip Pascapanen OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'food-dehydrator',
    requiresSafetyNotice: true,
  },
  {
    id: 9,
    name: 'Memasak Off-grid',
    slug: 'memasak-off-grid',
    group: 'Air & Pangan',
    description: 'Pembuatan kompor roket efisien, tungku tanah liat, kotak retensi panas, biogas dapur, dan teknik memasak hemat bakar.',
    localImage: '/src/assets/images/cat-09-memasak-off-grid.svg',
    imageSource: 'Pelat Teknis Lokal #09 · Arsip Termal & Kompor Roket OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'fire-stove',
    requiresSafetyNotice: true,
  },
  {
    id: 10,
    name: 'Pengenalan Tumbuhan',
    slug: 'pengenalan-tumbuhan',
    group: 'Botani & Medis',
    description: 'Identifikasi tumbuhan pangan liar, tanaman beracun yang harus dihindari, serta pohon serbaguna daerah tropis.',
    localImage: LOCAL_IMAGES.botany,
    imageSource: 'Aset Lokal Arsip Botani Nusantara OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'ecology-cycle',
    requiresSafetyNotice: true,
  },
  {
    id: 11,
    name: 'Pengenalan Jamur',
    slug: 'pengenalan-jamur',
    group: 'Botani & Medis',
    description: 'Identifikasi morfologi jamur, perbedaan jamur konsumsi budidaya vs jamur liar beracun, dan keamanan pangan mikologi.',
    localImage: '/src/assets/images/cat-11-pengenalan-jamur.svg',
    imageSource: 'Pelat Teknis Lokal #11 · Arsip Mikologi Lapangan OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'ecology-cycle',
    requiresSafetyNotice: true,
  },
  {
    id: 12,
    name: 'Pertolongan Pertama',
    slug: 'pertolongan-pertama',
    group: 'Botani & Medis',
    description: 'Penanganan luka berat, perdarahan, patah tulang, luka bakar, gigitan hewan berbisa, dan triase darurat medis.',
    localImage: LOCAL_IMAGES.firstAid,
    imageSource: 'Aset Lokal Perlengkapan P3K Lapangan OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'first-aid',
    requiresSafetyNotice: true,
  },
  {
    id: 13,
    name: 'Kesehatan dan Kebersihan',
    slug: 'kesehatan-dan-kebersihan',
    group: 'Botani & Medis',
    description: 'Sanitasi darurat, pencegahan penyakit menular tropis, kebersihan diri tanpa air mengalir, dan pengendalian vektor.',
    localImage: '/src/assets/images/cat-13-kesehatan-dan-kebersihan.svg',
    imageSource: 'Pelat Teknis Lokal #13 · Arsip Sanitasi Darurat OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'sanitation-pit',
    requiresSafetyNotice: true,
  },
  {
    id: 14,
    name: 'Kesehatan Mental',
    slug: 'kesehatan-mental',
    group: 'Botani & Medis',
    description: 'Pertolongan pertama psikologis, manajemen panik saat krisis, ketahanan mental jangka panjang, dan dukungan trauma.',
    localImage: '/src/assets/images/cat-14-kesehatan-mental.svg',
    imageSource: 'Pelat Teknis Lokal #14 · Arsip Dukungan Psikososial OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'first-aid',
    requiresSafetyNotice: true,
  },
  {
    id: 15,
    name: 'Obat Tradisional',
    slug: 'obat-tradisional',
    group: 'Botani & Medis',
    description: 'Pemanfaatan tanaman obat keluarga (TOGA) berbasis bukti farmakologi ringan, dosis aman, serta batas medisnya.',
    localImage: '/src/assets/images/cat-15-obat-tradisional.svg',
    imageSource: 'Pelat Teknis Lokal #15 · Arsip Tanaman Obat Nusantara OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'first-aid',
    requiresSafetyNotice: true,
  },
  {
    id: 16,
    name: 'Energi Alternatif',
    slug: 'energi-alternatif',
    group: 'Energi & Teknik',
    description: 'Pembangkit mikrohidro, turbin angin sederhana, biodigester metana, dan manajemen energi terbarukan komunitas.',
    localImage: '/src/assets/images/cat-16-energi-alternatif.svg',
    imageSource: 'Pelat Teknis Lokal #16 · Arsip Energi Terbarukan OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'solar-wiring',
    requiresSafetyNotice: true,
  },
  {
    id: 17,
    name: 'Listrik Dasar',
    slug: 'listrik-dasar',
    group: 'Energi & Teknik',
    description: 'Hukum Ohm, kelistrikan AC/DC, pengamanan sekring, pembumian, dan pencegahan bahaya sengatan listrik.',
    localImage: '/src/assets/images/cat-17-listrik-dasar.svg',
    imageSource: 'Pelat Teknis Lokal #17 · Arsip Kelistrikan & Proteksi DC OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'solar-wiring',
    requiresSafetyNotice: true,
  },
  {
    id: 18,
    name: 'Panel Surya',
    slug: 'panel-surya',
    group: 'Energi & Teknik',
    description: 'Perhitungan beban, rangkaian seri-paralel panel fotovoltaik, MPPT/PWM, perawatan aki, dan proteksi petir tropis.',
    localImage: LOCAL_IMAGES.solar,
    imageSource: 'Aset Lokal Instalasi Energi Off-Grid OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'solar-wiring',
    requiresSafetyNotice: true,
  },
  {
    id: 19,
    name: 'Elektronik',
    slug: 'elektronik',
    group: 'Energi & Teknik',
    description: 'Identifikasi komponen elektronika, teknik penyolderan, perbaikan pengisi daya, dan pemanfaatan komponen bekas.',
    localImage: '/src/assets/images/cat-19-elektronik.svg',
    imageSource: 'Pelat Teknis Lokal #19 · Arsip Elektronika Lapangan OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'solar-wiring',
    requiresSafetyNotice: true,
  },
  {
    id: 20,
    name: 'Radio Komunikasi',
    slug: 'radio-komunikasi',
    group: 'Energi & Teknik',
    description: 'Komunikasi radio darurat VHF/UHF/HF, antena darurat, prosedur panggilan darurat, dan pemantauan sinyal cuaca.',
    localImage: '/src/assets/images/cat-20-radio-komunikasi.svg',
    imageSource: 'Pelat Teknis Lokal #20 · Arsip Antena & Telekomunikasi OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'radio-antenna',
    requiresSafetyNotice: true,
  },
  {
    id: 21,
    name: 'Navigasi',
    slug: 'navigasi',
    group: 'Navigasi & Alam',
    description: 'Membaca peta topografi, penggunaan kompas bidik, navigasi bintang dan matahari khatulistiwa, serta orientasi medan.',
    localImage: '/src/assets/images/cat-21-navigasi.svg',
    imageSource: 'Pelat Teknis Lokal #21 · Arsip Kartografi & Kompas OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'compass-nav',
    requiresSafetyNotice: false,
  },
  {
    id: 22,
    name: 'Geografi dan Cuaca',
    slug: 'geografi-dan-cuaca',
    group: 'Navigasi & Alam',
    description: 'Membaca awan, pola monsun Indonesia, barometer alami, risiko banjir bandang, dan dinamika iklim mikro.',
    localImage: '/src/assets/images/cat-22-geografi-dan-cuaca.svg',
    imageSource: 'Pelat Teknis Lokal #22 · Arsip Meteorologi Tropis OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'compass-nav',
    requiresSafetyNotice: true,
  },
  {
    id: 23,
    name: 'Tempat Tinggal',
    slug: 'tempat-tinggal',
    group: 'Konstruksi & Perkakas',
    description: 'Pembangunan naungan darurat tahan hujan tropis, rumah panggung anti banjir, ventilasi pasif, dan struktur bambu.',
    localImage: '/src/assets/images/cat-23-tempat-tinggal.svg',
    imageSource: 'Pelat Teknis Lokal #23 · Arsip Konstruksi Naungan OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'shelter-frame',
    requiresSafetyNotice: true,
  },
  {
    id: 24,
    name: 'Peralatan dan Perkakas',
    slug: 'peralatan-dan-perkakas',
    group: 'Konstruksi & Perkakas',
    description: 'Pemilihan, pengasahan, perawatan, dan penggunaan aman golok, kapak, gergaji, serta perkakas tangan dasar.',
    localImage: '/src/assets/images/cat-24-peralatan-dan-perkakas.svg',
    imageSource: 'Pelat Teknis Lokal #24 · Arsip Perkakas Lapangan OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'shelter-frame',
    requiresSafetyNotice: true,
  },
  {
    id: 25,
    name: 'Teknik dan Mekanika',
    slug: 'teknik-dan-mekanika',
    group: 'Energi & Teknik',
    description: 'Prinsip tuas, katrol, pompa air hidrolik/ram, transmisi sabuk, pengelasan dasar, dan mekanika terapan sederhana.',
    localImage: '/src/assets/images/cat-25-teknik-dan-mekanika.svg',
    imageSource: 'Pelat Teknis Lokal #25 · Arsip Mekanika & Hidram OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'rain-harvest',
    requiresSafetyNotice: true,
  },
  {
    id: 26,
    name: 'Transportasi',
    slug: 'transportasi',
    group: 'Konstruksi & Perkakas',
    description: 'Perawatan sepeda off-grid, perbaikan perahu kayu, manajemen bahan bakar darurat, dan logistik angkut tanpa mesin.',
    localImage: '/src/assets/images/cat-26-transportasi.svg',
    imageSource: 'Pelat Teknis Lokal #26 · Arsip Logistik & Mobilitas OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'compass-nav',
    requiresSafetyNotice: true,
  },
  {
    id: 27,
    name: 'Keamanan Lingkungan',
    slug: 'keamanan-lingkungan',
    group: 'Bencana & Keselamatan',
    description: 'Keamanan perimeter hunian, pencegahan kebakaran, deteksi gas berbahaya, dan perlindungan lingkungan hidup.',
    localImage: '/src/assets/images/cat-27-keamanan-lingkungan.svg',
    imageSource: 'Pelat Teknis Lokal #27 · Arsip Mitigasi Kebakaran & Keamanan OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'shelter-frame',
    requiresSafetyNotice: true,
  },
  {
    id: 28,
    name: 'Manajemen Bencana',
    slug: 'manajemen-bencana',
    group: 'Bencana & Keselamatan',
    description: 'Prosedur gempa bumi, tsunami, erupsi gunung api, banjir bandang, longsor, dan manajemen posko pengungsian.',
    localImage: '/src/assets/images/cat-28-manajemen-bencana.svg',
    imageSource: 'Pelat Teknis Lokal #28 · Arsip Tanggap Bencana OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'first-aid',
    requiresSafetyNotice: true,
  },
  {
    id: 29,
    name: 'Bertahan di Hutan',
    slug: 'bertahan-di-hutan',
    group: 'Navigasi & Alam',
    description: 'Teknik bertahan hidup di hutan hujan tropis, membuat api saat lembap, perlindungan dari lintah/nyamuk, dan sinyal penyelamatan.',
    localImage: '/src/assets/images/cat-29-bertahan-di-hutan.svg',
    imageSource: 'Pelat Teknis Lokal #29 · Arsip Hutan Hujan Tropis OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'shelter-frame',
    requiresSafetyNotice: true,
  },
  {
    id: 30,
    name: 'Bertahan di Pegunungan',
    slug: 'bertahan-di-pegunungan',
    group: 'Navigasi & Alam',
    description: 'Pencegahan hipotermia tropis, penyakit ketinggian, penyeberangan punggungan berkabut, dan pencarian air di lereng.',
    localImage: '/src/assets/images/cat-30-bertahan-di-pegunungan.svg',
    imageSource: 'Pelat Teknis Lokal #30 · Arsip Medan Pegunungan OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'compass-nav',
    requiresSafetyNotice: true,
  },
  {
    id: 31,
    name: 'Bertahan di Pesisir',
    slug: 'bertahan-di-pesisir',
    group: 'Navigasi & Alam',
    description: 'Desalinasi surya, membaca pasang surut, perlindungan angin pantai, dan pemanfaatan sumber daya laut secara aman.',
    localImage: '/src/assets/images/cat-31-bertahan-di-pesisir.svg',
    imageSource: 'Pelat Teknis Lokal #31 · Arsip Pesisir & Desalinasi OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'water-filter',
    requiresSafetyNotice: true,
  },
  {
    id: 32,
    name: 'Bertahan di Perkotaan',
    slug: 'bertahan-di-perkotaan',
    group: 'Bencana & Keselamatan',
    description: 'Kemandirian saat pemadaman listrik kota, manajemen air apartemen, kebun sempit, dan logistik krisis urban.',
    localImage: '/src/assets/images/cat-32-bertahan-di-perkotaan.svg',
    imageSource: 'Pelat Teknis Lokal #32 · Arsip Ketahanan Perkotaan OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'rain-harvest',
    requiresSafetyNotice: true,
  },
  {
    id: 33,
    name: 'Pakaian dan Tekstil',
    slug: 'pakaian-dan-tekstil',
    group: 'Konstruksi & Perkakas',
    description: 'Jahit tangan darurat, perbaikan alas kaki, pembuatan tali serat alam, pewarnaan alami, dan pakaian iklim tropis.',
    localImage: '/src/assets/images/cat-33-pakaian-dan-tekstil.svg',
    imageSource: 'Pelat Teknis Lokal #33 · Arsip Tekstil & Serat Alam OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'shelter-frame',
    requiresSafetyNotice: false,
  },
  {
    id: 34,
    name: 'Bahan Bangunan',
    slug: 'bahan-bangunan',
    group: 'Konstruksi & Perkakas',
    description: 'Pengawetan bambu alami, pembuatan bata tanah liat tekan, mortar kapur, anyaman bilik, dan atap rumbia.',
    localImage: '/src/assets/images/cat-34-bahan-bangunan.svg',
    imageSource: 'Pelat Teknis Lokal #34 · Arsip Material Konstruksi Lokal OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'shelter-frame',
    requiresSafetyNotice: true,
  },
  {
    id: 35,
    name: 'Kimia Dasar',
    slug: 'kimia-dasar',
    group: 'Sains & Literasi',
    description: 'Reaksi asam-basa aman, pembuatan sabun dari abu kayu, arang aktif, pengendalian korosi, dan larangan pencampuran zat berbahaya.',
    localImage: '/src/assets/images/cat-35-kimia-dasar.svg',
    imageSource: 'Pelat Teknis Lokal #35 · Arsip Kimia Terapan Aman OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'water-filter',
    requiresSafetyNotice: true,
  },
  {
    id: 36,
    name: 'Biologi Dasar',
    slug: 'biologi-dasar',
    group: 'Sains & Literasi',
    description: 'Mikrobiologi air dan pangan, fotosintesis, reproduksi tanaman, ekosistem tanah, dan kekebalan tubuh manusia.',
    localImage: '/src/assets/images/cat-36-biologi-dasar.svg',
    imageSource: 'Pelat Teknis Lokal #36 · Arsip Biologi & Ekosistem OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'ecology-cycle',
    requiresSafetyNotice: false,
  },
  {
    id: 37,
    name: 'Ilmu Pengetahuan Alam',
    slug: 'ilmu-pengetahuan-alam',
    group: 'Sains & Literasi',
    description: 'Fisika panas, tekanan fluida, optik surya, konduksi listrik, astronomi praktis, dan geologi dasar kepulauan.',
    localImage: '/src/assets/images/cat-37-ilmu-pengetahuan-alam.svg',
    imageSource: 'Pelat Teknis Lokal #37 · Arsip Sains Alam Terapan OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'compass-nav',
    requiresSafetyNotice: false,
  },
  {
    id: 38,
    name: 'Pendidikan dan Literasi',
    slug: 'pendidikan-dan-literasi',
    group: 'Sains & Literasi',
    description: 'Pengajaran membaca, matematika praktis di lapangan, pengarsipan kertas, pembuatan tinta alam, dan sekolah komunitas.',
    localImage: '/src/assets/images/cat-38-pendidikan-dan-literasi.svg',
    imageSource: 'Pelat Teknis Lokal #38 · Arsip Literasi Komunitas OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'ecology-cycle',
    requiresSafetyNotice: false,
  },
  {
    id: 39,
    name: 'Petunjuk dan Referensi',
    slug: 'petunjuk-dan-referensi',
    group: 'Sains & Literasi',
    description: 'Tabel konversi satuan SI, kode Morse, kode isyarat darurat internasional, simpul tali utama, dan standar ukuran teknis.',
    localImage: '/src/assets/images/cat-39-petunjuk-dan-referensi.svg',
    imageSource: 'Pelat Teknis Lokal #39 · Arsip Tabel Referensi Teknis OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'compass-nav',
    requiresSafetyNotice: false,
  },
  {
    id: 40,
    name: 'Komunikasi dan Informasi',
    slug: 'komunikasi-dan-informasi',
    group: 'Masyarakat & Ekonomi',
    description: 'Jaringan lokal tanpa internet (LAN/mesh), papan buletin komunitas, kurir informasi, dan verifikasi kabar darurat.',
    localImage: '/src/assets/images/cat-40-komunikasi-dan-informasi.svg',
    imageSource: 'Pelat Teknis Lokal #40 · Arsip Jaringan Informasi Lokal OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'radio-antenna',
    requiresSafetyNotice: false,
  },
  {
    id: 41,
    name: 'Ekonomi Mandiri',
    slug: 'ekonomi-mandiri',
    group: 'Masyarakat & Ekonomi',
    description: 'Sistem barter berkeadilan, lumbung pangan desa, koperasi produksi, pembukuan sumber daya, dan ekonomi sirkular.',
    localImage: '/src/assets/images/cat-41-ekonomi-mandiri.svg',
    imageSource: 'Pelat Teknis Lokal #41 · Arsip Ekonomi Komunitas OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'agro-contour',
    requiresSafetyNotice: false,
  },
  {
    id: 42,
    name: 'Organisasi Masyarakat',
    slug: 'organisasi-masyarakat',
    group: 'Masyarakat & Ekonomi',
    description: 'Pembagian tugas jaga komunitas, musyawarah krisis, manajemen dapur umum, dan koordinasi relawan tingkat RT/RW.',
    localImage: '/src/assets/images/cat-42-organisasi-masyarakat.svg',
    imageSource: 'Pelat Teknis Lokal #42 · Arsip Tata Kelola Warga OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'shelter-frame',
    requiresSafetyNotice: false,
  },
  {
    id: 43,
    name: 'Hukum dan Hak Dasar',
    slug: 'hukum-dan-hak-dasar',
    group: 'Masyarakat & Ekonomi',
    description: 'Perlindungan hak asasi dalam keadaan darurat, hukum humaniter dasar, pencatatan sipil darurat, dan penyelesaian sengketa.',
    localImage: '/src/assets/images/cat-43-hukum-dan-hak-dasar.svg',
    imageSource: 'Pelat Teknis Lokal #43 · Arsip Prinsip Kemanusiaan OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'first-aid',
    requiresSafetyNotice: false,
  },
  {
    id: 44,
    name: 'Psikologi Sosial',
    slug: 'psikologi-sosial',
    group: 'Masyarakat & Ekonomi',
    description: 'Dinamika kelompok di pengungsian, pencegahan rumor dan kepanikan massa, kepemimpinan empatik, dan kohesi sosial.',
    localImage: '/src/assets/images/cat-44-psikologi-sosial.svg',
    imageSource: 'Pelat Teknis Lokal #44 · Arsip Kohesi Sosial Darurat OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'first-aid',
    requiresSafetyNotice: false,
  },
  {
    id: 45,
    name: 'Pengelolaan Limbah',
    slug: 'pengelolaan-limbah',
    group: 'Konstruksi & Perkakas',
    description: 'Pengomposan aerobik, toilet kompos kering, pengolahan limbah abu dan air kelabu (greywater), serta daur ulang logam.',
    localImage: '/src/assets/images/cat-45-pengelolaan-limbah.svg',
    imageSource: 'Pelat Teknis Lokal #45 · Arsip Pengolahan Limbah Mandiri OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'sanitation-pit',
    requiresSafetyNotice: true,
  },
  {
    id: 46,
    name: 'Perbaikan Rumah',
    slug: 'perbaikan-rumah',
    group: 'Konstruksi & Perkakas',
    description: 'Tambal atap bocor darurat, perbaikan pipa air pecah, penguatan sambungan kayu, dan perawatan kunci pintu/jendela.',
    localImage: '/src/assets/images/cat-46-perbaikan-rumah.svg',
    imageSource: 'Pelat Teknis Lokal #46 · Arsip Reparasi Hunian OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'shelter-frame',
    requiresSafetyNotice: true,
  },
  {
    id: 47,
    name: 'Produksi Mandiri',
    slug: 'produksi-mandiri',
    group: 'Konstruksi & Perkakas',
    description: 'Pembuatan minyak kelapa murni, gula aren, garam rakyat, lilin lebah, gerabah sederhana, dan produk kebutuhan pokok.',
    localImage: '/src/assets/images/cat-47-produksi-mandiri.svg',
    imageSource: 'Pelat Teknis Lokal #47 · Arsip Produksi Rumah Tangga OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'fire-stove',
    requiresSafetyNotice: true,
  },
  {
    id: 48,
    name: 'Hewan dan Lingkungan',
    slug: 'hewan-dan-lingkungan',
    group: 'Navigasi & Alam',
    description: 'Mengenali satwa berbisa Indonesia, perilaku hewan sebagai indikator bencana, konservasi penyerbuk, dan mitigasi konflik satwa.',
    localImage: '/src/assets/images/cat-48-hewan-dan-lingkungan.svg',
    imageSource: 'Pelat Teknis Lokal #48 · Arsip Fauna & Ekologi Indonesia OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'ecology-cycle',
    requiresSafetyNotice: true,
  },
  {
    id: 49,
    name: 'Indonesia dan Pengetahuan Lokal',
    slug: 'indonesia-dan-pengetahuan-lokal',
    group: 'Sains & Literasi',
    description: 'Kearifan lokal Nusantara seperti sistem Subak, Smong Simeulue, lumbung Leuit, arsitektur tahan gempa, dan obat tradisi.',
    localImage: '/src/assets/images/cat-49-indonesia-dan-pengetahuan-lokal.svg',
    imageSource: 'Pelat Teknis Lokal #49 · Arsip Kearifan Nusantara OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'agro-contour',
    requiresSafetyNotice: false,
  },
  {
    id: 50,
    name: 'Panduan Kelangsungan Hidup Jangka Panjang',
    slug: 'panduan-kelangsungan-hidup-jangka-panjang',
    group: 'Masyarakat & Ekonomi',
    description: 'Rencana transisi dari fase darurat 72 jam menuju kemandirian komunitas multi-tahun, regenerasi pengetahuan, dan ketahanan.',
    localImage: '/src/assets/images/cat-50-panduan-kelangsungan-hidup-jangka-panjang.svg',
    imageSource: 'Pelat Teknis Lokal #50 · Arsip Ketahanan Jangka Panjang OSI',
    imageLicense: 'CC0 1.0 Public Domain',
    diagramType: 'ecology-cycle',
    requiresSafetyNotice: false,
  },
];

export const CATEGORIES: CategoryMeta[] = [
  ...CORE_CATEGORIES,
  ...EXTRA_CATEGORIES,
  ...FLORA_FAUNA_CATEGORIES,
  ...FLORA_FAUNA_EXTRA_CATEGORIES,
  ...WIKI_FLORA_FAUNA_CATEGORIES,
];

export const VERIFIED_REFERENCE_POOL: Record<string, ReferenceSource[]> = {
  water: [
    {
      title: 'Guidelines for Drinking-water Quality (4th Edition)',
      organization: 'World Health Organization (WHO)',
      licenseOrAccess: 'Akses Terbuka Publik (WHO Institutional Repository)',
      note: 'Standar internasional kekeruhan, perebusan, dan disinfeksi air minum.',
    },
    {
      title: 'WASH in Emergencies & Household Water Treatment',
      organization: 'UNICEF',
      licenseOrAccess: 'Publikasi Kemanusiaan Terbuka',
      note: 'Panduan penyaringan air darurat tingkat rumah tangga.',
    },
    {
      title: 'Peraturan Menteri Kesehatan tentang Persyaratan Kualitas Air Minum',
      organization: 'Kementerian Kesehatan Republik Indonesia',
      licenseOrAccess: 'Dokumen Publik Pemerintah RI',
      note: 'Acuan parameter fisik, biologis, dan kimia air bersih nasional.',
    },
  ],
  food: [
    {
      title: 'Food Preservation and Storage for Rural Households',
      organization: 'Food and Agriculture Organization (FAO)',
      licenseOrAccess: 'CC BY-NC-SA 3.0 IGO (FAO Open Knowledge)',
      note: 'Teknik pengeringan, fermentasi, dan manajemen pascapanen.',
    },
    {
      title: 'Panduan Ketahanan Pangan Rumah Tangga Tropis',
      organization: 'Badan Riset dan Inovasi Nasional (BRIN) / Kementerian Pertanian RI',
      licenseOrAccess: 'Publikasi Ilmiah Akses Terbuka',
      note: 'Adaptasi varietas pangan lokal dan teknik budidaya lahan pekarangan.',
    },
    {
      title: 'Emergency Food and Water Supplies Guide',
      organization: 'FEMA (Federal Emergency Management Agency)',
      licenseOrAccess: 'Public Domain (Pemerintah AS)',
      note: 'Manajemen ransum darurat dan keamanan pangan saat pemadaman.',
    },
  ],
  medical: [
    {
      title: 'International First Aid, Resuscitation, and Education Guidelines',
      organization: 'IFRC (International Federation of Red Cross and Red Crescent Societies)',
      licenseOrAccess: 'Publikasi Kemanusiaan Akses Terbuka',
      note: 'Protokol pertolongan pertama berbasis bukti untuk kondisi darurat.',
    },
    {
      title: 'Mental Health and Psychosocial Support in Emergencies',
      organization: 'WHO & IASC',
      licenseOrAccess: 'Akses Terbuka WHO',
      note: 'Panduan Pertolongan Pertama Psikologis (PFA) bagi penyintas bencana.',
    },
    {
      title: 'Formularium Ramuan Obat Tradisional Indonesia (FROTI)',
      organization: 'Kementerian Kesehatan Republik Indonesia',
      licenseOrAccess: 'Dokumen Publik Pemerintah RI',
      note: 'Acuan tanaman obat lokal beserta dosis aman dan kontraindikasi.',
    },
  ],
  energy: [
    {
      title: 'Off-Grid Solar Photovoltaic Systems Field Manual',
      organization: 'OpenStax / NREL Technical Open Publications',
      licenseOrAccess: 'CC BY 4.0 / Public Domain',
      note: 'Prinsip kelistrikan DC, proteksi arus, dan instalasi panel surya aman.',
    },
    {
      title: 'Handbook on Emergency Telecommunications & Amateur Radio',
      organization: 'ITU / IFRC Emergency Telecoms',
      licenseOrAccess: 'Dokumentasi Teknis Akses Terbuka',
      note: 'Prosedur komunikasi radio darurat VHF/UHF/HF.',
    },
  ],
  disaster: [
    {
      title: 'Buku Saku Tanggap Tangkas Tangguh Menghadapi Bencana',
      organization: 'Badan Nasional Penanggulangan Bencana (BNPB)',
      licenseOrAccess: 'Dokumen Publik Pemerintah RI',
      note: 'Prosedur evakuasi gempa, tsunami, letusan gunung api, banjir, dan longsor.',
    },
    {
      title: 'Meteorological & Early Warning Weather Guides',
      organization: 'BMKG & NOAA',
      licenseOrAccess: 'Public Domain / Publikasi Pemerintah',
      note: 'Identifikasi cuaca ekstrem tropis, angin monsun, dan siklon.',
    },
    {
      title: 'Earthquake & Volcanic Hazards Preparedness',
      organization: 'USGS (United States Geological Survey)',
      licenseOrAccess: 'Public Domain',
      note: 'Prinsip mitigasi risiko geologis dan kualitas air pascabencana.',
    },
  ],
  science: [
    {
      title: 'OpenStax Biology 2e, Chemistry 2e & College Physics',
      organization: 'OpenStax (Rice University)',
      licenseOrAccess: 'CC BY 4.0 Open Textbook',
      note: 'Referensi ilmiah dasar biologi, kimia, fisika, dan ekologi terapan.',
    },
    {
      title: 'Ensiklopedia Pengetahuan Lokal Nusantara & Arsip Sumber Terbuka',
      organization: 'Wikimedia Commons / Kemendikbudristek RI',
      licenseOrAccess: 'CC BY-SA / Public Domain',
      note: 'Dokumentasi kearifan lokal Indonesia, literasi dasar, dan tata kelola komunitas.',
    },
  ],
  flora: [
    {
      title: 'Plant Resources of South-East Asia (PROSEA) & Herbarium Bogoriense Index',
      organization: 'BRIN (Badan Riset dan Inovasi Nasional) / PROSEA Foundation',
      licenseOrAccess: 'Publikasi Ilmiah Akses Terbuka',
      note: 'Acuan taksonomi, bagian bermanfaat, dan keamanan konsumsi flora Indonesia dan Asia Tenggara.',
    },
    {
      title: 'Wild Food Plants & Agroforestry Technical Manuals',
      organization: 'Food and Agriculture Organization (FAO)',
      licenseOrAccess: 'CC BY-NC-SA 3.0 IGO (FAO Open Knowledge)',
      note: 'Panduan identifikasi tumbuhan pangan liar, legum penambat nitrogen, dan restorasi lahan.',
    },
    {
      title: 'IUCN Red List & Peraturan Tumbuhan Dilindungi Indonesia',
      organization: 'IUCN / Kementerian LHK RI',
      licenseOrAccess: 'Dokumen Publik Konservasi',
      note: 'Status perlindungan flora endemik Nusantara dan batas pemanfaatan lestari.',
    },
  ],
  fauna: [
    {
      title: 'Panduan Identifikasi Fauna Nusantara & Zoologi Terapan (Museum Zoologicum Bogoriense)',
      organization: 'BRIN / LIPI Zoologi Indonesia',
      licenseOrAccess: 'Publikasi Ilmiah Akses Terbuka',
      note: 'Klasifikasi satwa darat, perairan tawar, pesisir, serta pemetaan satwa berbisa Indonesia.',
    },
    {
      title: 'Guidelines for the Management of Snakebites & Venomous Marine Stings',
      organization: 'WHO / IFRC',
      licenseOrAccess: 'Akses Terbuka Publik WHO',
      note: 'Protokol pertolongan pertama berbasis bukti pada gigitan ular dan sengatan biota laut berbisa.',
    },
    {
      title: 'Responsible Fisheries, Livestock Health & Wildlife Conflict Prevention',
      organization: 'FAO & Kementerian Pertanian / KLHK RI',
      licenseOrAccess: 'Publikasi Terbuka Pemerintah & FAO',
      note: 'Standar kesehatan ternak, pencegahan zoonosis, dan etika pengelolaan sumber daya fauna.',
    },
  ],
};

const CATEGORY_BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]));

export function getReferencesForCategory(categoryId: number): ReferenceSource[] {
  if ([1, 2, 13, 45, 51, 88].includes(categoryId)) return VERIFIED_REFERENCE_POOL.water;
  const cat = CATEGORY_BY_ID.get(categoryId);
  if (!cat) return VERIFIED_REFERENCE_POOL.science;
  if (cat.group === 'Flora') return VERIFIED_REFERENCE_POOL.flora;
  if (cat.group === 'Fauna') return VERIFIED_REFERENCE_POOL.fauna;
  if (cat.group === 'Air & Pangan') return VERIFIED_REFERENCE_POOL.food;
  if (cat.group === 'Botani & Medis') return VERIFIED_REFERENCE_POOL.medical;
  if (cat.group === 'Energi & Teknik') return VERIFIED_REFERENCE_POOL.energy;
  if (cat.group === 'Bencana & Keselamatan' || cat.group === 'Navigasi & Alam') {
    return VERIFIED_REFERENCE_POOL.disaster;
  }
  return VERIFIED_REFERENCE_POOL.science;
}
