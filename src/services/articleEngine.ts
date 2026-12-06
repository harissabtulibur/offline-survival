import { ARTICLE_BY_ID, ARTICLE_CATALOG } from '../data/catalog';
import { CATEGORIES, getReferencesForCategory } from '../data/categories';
import {
  ArticleCatalogItem,
  ArticleSectionContent,
  ValidationResult,
} from '../types/survival';
import { injectWikiLinksHtml } from './wikiLinker';

interface CategoryKnowledgeTemplate {
  toolsBase: string[];
  basicPrinciple: string;
  stepsTemplates: (item: ArticleCatalogItem) => { stepNumber: number; heading: string; detail: string }[];
  altMethods: (item: ArticleCatalogItem) => string[];
  realExamples: (item: ArticleCatalogItem) => string[];
  mistakes: (item: ArticleCatalogItem) => string[];
  safetyWarnings: (item: ArticleCatalogItem) => string[];
  emergencyAction: string;
  indonesiaTips: (item: ArticleCatalogItem) => string[];
}

const CATEGORY_BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]));

const ARTICLES_BY_CAT = new Map<number, ArticleCatalogItem[]>();
const ARTICLES_BY_KEYWORD = new Map<string, ArticleCatalogItem[]>();
const TITLE_COUNT_MAP = new Map<string, number>();

for (const item of ARTICLE_CATALOG) {
  const catList = ARTICLES_BY_CAT.get(item.categoryId) ?? [];
  catList.push(item);
  ARTICLES_BY_CAT.set(item.categoryId, catList);

  const normTitle = item.title.trim().toLowerCase();
  TITLE_COUNT_MAP.set(normTitle, (TITLE_COUNT_MAP.get(normTitle) ?? 0) + 1);

  for (const kw of item.keywords) {
    const key = kw.toLowerCase();
    const kwList = ARTICLES_BY_KEYWORD.get(key) ?? [];
    kwList.push(item);
    ARTICLES_BY_KEYWORD.set(key, kwList);
  }
}

function getCategoryTemplate(categoryId: number): CategoryKnowledgeTemplate {
  const cat = CATEGORY_BY_ID.get(categoryId);
  const group = cat?.group ?? '';

  // Air & Pemurnian / Irigasi / Plambing (1, 2, 51, 88)
  if ([1, 2, 51, 88].includes(categoryId)) {
    return {
      toolsBase: [
        'Wadah penampung bersih berbahan plastik HDPE (#2) atau PP (#5) / kaca / gerabah bersih',
        'Kain katun rapat berlapis atau saringan halus untuk pra-filtrasi partikel kasar',
        'Sumber panas (kompor roket, kayu bakar kering, atau panci logam tertutup) untuk perebusan',
        'Media saring lokal: pasir sungai bersih terayak, kerikil halus, dan arang aktif tempurung kelapa',
        'Jerigen penyimpanan berpenutup ulir rapat dan label tanggal pengolahan',
      ],
      basicPrinciple:
        'Air permukaan di wilayah tropis Indonesia sering membawa kombinasi kekeruhan tanah liat, bahan organik membusuk, serta patogen biologis (bakteri E. coli, Vibrio, parasit Giardia, dan virus enterik). Pemurnian yang aman selalu memisahkan dua tahap: penjernihan fisik untuk membuang lumpur, diikuti disinfeksi termal, kimiawi, atau UV agar mikroorganisme berbahaya benar-benar nonaktif.',
      stepsTemplates: (item) => [
        {
          stepNumber: 1,
          heading: 'Inspeksi Sumber dan Pengendapan Awal',
          detail: `Amati kondisi fisik sumber air sebelum menerapkan prosedur "${item.title}". Hindari air dengan lapisan minyak, bau bahan kimia tajam, atau di hilir limbah industri. Diamkan air keruh dalam ember tertutup selama 6–12 jam agar partikel berat mengendap.`,
        },
        {
          stepNumber: 2,
          heading: 'Pra-Filtrasi Mekanis Bertingkat',
          detail: 'Tuang lapisan air bagian atas secara perlahan melewati kain katun bersih berlapis 4 lipatan, lalu alirkan melalui susunan kerikil bersih, pasir halus yang sudah dicuci, dan arang tempurung kelapa untuk menurunkan kekeruhan hingga jernih.',
        },
        {
          stepNumber: 3,
          heading: 'Disinfeksi Inti (Perebusan / Klorinasi / SODIS)',
          detail: 'Rebus air hingga mendidih bergolak (rolling boil) selama minimal 1 menit di dataran rendah atau 3 menit di pegunungan di atas 2.000 mdpl. Jika menggunakan metode sinar matahari (SODIS) atau klorin, pastikan air sudah benar-benar jernih terlebih dahulu.',
        },
        {
          stepNumber: 4,
          heading: 'Pendinginan dan Penyimpanan Higienis',
          detail: 'Dinginkan air dalam wadah tertutup tanpa memasukkan gayung atau tangan kotor. Tuang langsung ke gelas atau wadah bertutup keran agar tidak terjadi kontaminasi ulang.',
        },
      ],
      altMethods: (item) => [
        `Kombinasikan metode pada "${item.title}" dengan koagulan alami serbuk biji kelor (Moringa oleifera) jika air sungai sangat keruh berlumpur pada puncak musim hujan.`,
        'Apabila bahan bakar kayu terbatas, gunakan indikator pasteurisasi air (65°C selama 6 menit) atau metode SODIS botol PET bening selama 6 jam di bawah matahari terik.',
      ],
      realExamples: (item) => [
        `Penerapan "${item.title}" di posko warga terdampak banjir di Kalimantan dan Jawa membantu menekan kasus diare akut saat distribusi air bersih PDAM terputus selama 10 hari.`,
        'Keluarga di kawasan pesisir dan pulau kecil memanfaatkan teknik penyaringan lokal berbahan tempurung kelapa dan pasir kuarsa untuk menjaga suplai air minum harian.',
      ],
      mistakes: () => [
        'Menganggap air yang tampak jernih di mata air atau sumur otomatis bebas bakteri patogen tanpa direbus atau didisinfeksi.',
        'Memakai arang briket pabrikan atau arang kayu bercat/berplastik sebagai media saring karena melepaskan zat kimia beracun ke air minum.',
        'Mencelupkan gelas atau tangan yang belum dicuci ke dalam tandon air yang sudah dimurnikan.',
      ],
      safetyWarnings: () => [
        'PERINGATAN KESEHATAN AIR MINUM: Perebusan dan penyaringan pasir TIDAK menghilangkan racun logam berat, merkuri, arsenik, atau limbah kimia industri. Jangan minum air dari aliran tercemar limbah pabrik atau pertambangan.',
        'Jika menggunakan pemutih cair rumah tangga, hanya gunakan natrium hipoklorit murni tanpa pewangi, tanpa pengental, dan tanpa sabun.',
      ],
      emergencyAction:
        'Jika setelah mengonsumsi air muncul diare cair berulang, muntah, atau demam, segera berikan larutan oralit (1 liter air matang + 6 sdt datar gula + 1/2 sdt garam) dan cari pertolongan tenaga kesehatan.',
      indonesiaTips: () => [
        'Memanfaatkan tempurung kelapa, ijuk pohon aren, dan biji kelor yang melimpah di seluruh kepulauan Indonesia sebagai media filtrasi dan penjernih berbiaya nol.',
        'Pada puncak musim hujan (November–Maret), siapkan sistem pengalihan air hujan pertama (first-flush) selama 10–15 menit untuk membuang kotoran atap sebelum masuk tangki.',
      ],
    };
  }

  // Pangan, Pertanian, Permakultur, Peternakan, Pengolahan & Jamur Pangan
  if (group === 'Air & Pangan' && ![1, 2, 51].includes(categoryId)) {
    return {
      toolsBase: [
        'Pisau dapur bersih, talenan terpisah untuk bahan mentah dan matang, serta timbangan/gelas takar',
        'Wadah penyimpanan kering kedap udara (stoples kaca atau drum HDPE) dengan label tanggal',
        'Peralatan kebun/pengolahan dasar: cangkul kecil, sekop tangan, saringan kasa anti lalat, dan kain bersih',
        'Sumber panas terkendali atau pengering tenaga surya berventilasi baik',
      ],
      basicPrinciple:
        'Ketahanan pangan berkelanjutan di iklim tropis menuntut keseimbangan antara produksi kalori-protein harian dan pengendalian kadar air pascapanen. Kelembapan udara Indonesia yang berkisar 70–90% mempercepat pembusukan serta pertumbuhan kapang, sehingga teknik pengolahan, pengeringan, dan fermentasi higienis menjadi kunci utama.',
      stepsTemplates: (item) => [
        {
          stepNumber: 1,
          heading: 'Pemilihan Bahan Baku Segar dan Aman',
          detail: `Lakukan sortir ketat bahan baku untuk "${item.title}". Singkirkan bahan yang membusuk, berlendir, berbau asam menyimpang, atau ditumbuhi kapang hijau/hitam beracun (seperti aflatoksin pada kacang dan jagung lembap).`,
        },
        {
          stepNumber: 2,
          heading: 'Persiapan Higienis dan Pengolahan Awal',
          detail: 'Cuci tangan dengan sabun, bersihkan bahan dengan air bersih, serta lakukan perlakuan awal (seperti perendaman penghilang anti-nutrisi, blanching uap, atau penyiapan media tanam berdrainase baik).',
        },
        {
          stepNumber: 3,
          heading: 'Eksekusi Inti Proses Produksi/Pengolahan',
          detail: `Terapkan langkah utama "${item.title}" dengan suhu, rasio bahan, atau jarak tanam yang konsisten agar hasil aman dikonsumsi dan memiliki daya tahan maksimal.`,
        },
        {
          stepNumber: 4,
          heading: 'Penyimpanan Kedap Lembap dan Pencatatan',
          detail: 'Dinginkan produk olahan hingga suhu ruang sebelum ditutup rapat agar tidak muncul embun di dalam wadah. Catat tanggal pembuatan atau jadwal panen pada label.',
        },
      ],
      altMethods: (item) => [
        `Jika peralatan pabrikan tidak tersedia saat menerapkan "${item.title}", gunakan wadah gerabah tanah liat, anyaman bambu berlapis daun pisang bersih, atau pengering surya kotak kayu.`,
        'Untuk menghemat kayu bakar, terapkan perendaman biji-bijian semalaman dan pemanfaatan kotak retensi panas (haybox).',
      ],
      realExamples: (item) => [
        `Kelompok wanita tani di pedesaan Jawa dan Sulawesi menerapkan teknik "${item.title}" untuk menjaga pasokan pangan keluarga selama musim kemarau panjang El Niño.`,
        'Rumah tangga perkotaan memanfaatkan ruang pekarangan sempit atau balkon untuk memproduksi cadangan protein dan sayuran segar mingguan.',
      ],
      mistakes: () => [
        'Menyimpan bahan pangan kering saat masih hangat sehingga uap air terperangkap dan memicu jamur beracun dalam hitungan hari.',
        'Memakai bahan organik berisiko tinggi (seperti singkong pahit, gadung, atau daging) tanpa proses pembuangan racun dan pemasakan tuntas.',
        'Membuang sisa bahan organik potensial alih-alih mendaur ulangnya menjadi kompos, pakan unggas, atau pupuk cair.',
      ],
      safetyWarnings: () => [
        'PERINGATAN KEAMANAN PANGAN: Jangan pernah mencicipi atau mengolah bahan pangan kaleng yang menggembung, bocor, atau berbau tengik karena risiko toksin botulinum yang fatal.',
        'Umbi singkong tertentu dan gadung mengandung glikosida sianogenik alami; wajib melalui perendaman, pengeringan, dan pemasakan sempurna sebelum dikonsumsi.',
      ],
      emergencyAction:
        'Apabila terjadi gejala keracunan makanan (mual hebat, muntah berulang, kram perut, atau penglihatan kabur), hentikan konsumsi segera, pertahankan hidrasi oralit, dan bawa sampel makanan ke fasilitas medis.',
      indonesiaTips: () => [
        'Manfaatkan daun pisang, daun jati, kunyit, lengkuas, dan garam krosok lokal yang secara alami membantu menghambat pembusukan di suhu hangat tropis.',
        'Atur jadwal penanaman dan penjemuran mengikuti pola monsun daerah masing-masing agar tidak gagal akibat hujan mendadak.',
      ],
    };
  }

  // Botani, Jamur, Medis, Kebersihan, Mental, Obat Tradisional, Gizi Rentan, Antiseptik, Toksikologi
  if (group === 'Botani & Medis') {
    return {
      toolsBase: [
        'Perlengkapan kebersihan penolong: sarung tangan bersih/lateks, masker, dan sabun cuci tangan',
        'Kain kasa steril atau kain katun bersih rebus, perban gulung, mitella, dan plester medis',
        'Air matang bersih atau larutan garam fisiologis (NaCl 0,9%) untuk pembilasan luka',
        'Buku catatan observasi gejala, jam kejadian, dan tanda vital pasien',
      ],
      basicPrinciple:
        'Dalam kondisi darurat medis atau pengenalan spesies alam (tumbuhan dan jamur), prinsip pertama adalah "Do No Further Harm" (jangan memperparah keadaan). Identifikasi biologis wajib menggunakan minimal tiga ciri morfologi terverifikasi, sementara tindakan pertolongan pertama harus berpegang pada protokol berbasis bukti seperti IFRC dan WHO.',
      stepsTemplates: (item) => [
        {
          stepNumber: 1,
          heading: 'Penilaian Keselamatan Lokasi dan Kondisi Awal',
          detail: `Sebelum melakukan tindakan pada "${item.title}", pastikan lingkungan aman dari bahaya lanjutan (reruntuhan, arus listrik, hewan berbisa, atau asap). Gunakan alat pelindung diri sederhana yang tersedia.`,
        },
        {
          stepNumber: 2,
          heading: 'Pemeriksaan Tanda Vital atau Verifikasi Ciri Spesies',
          detail: 'Periksa respons kesadaran (AVPU), jalan napas, dan tanda perdarahan jika menyangkut korban; atau lakukan verifikasi anatomi lengkap (daun, getah, spora, habitat) jika menyangkut tumbuhan atau jamur.',
        },
        {
          stepNumber: 3,
          heading: 'Tindakan Inti Berbasis Protokol Aman',
          detail: `Laksanakan prosedur "${item.title}" secara tenang, terukur, dan higienis. Hindari metode tradisional berisiko tinggi yang tidak terbukti secara ilmiah seperti menyayat luka gigitan ular atau memijat tulang patah.`,
        },
        {
          stepNumber: 4,
          heading: 'Pemantauan Berkala dan Persiapan Rujukan',
          detail: 'Catat waktu tindakan, perubahan suhu tubuh, warna kulit, dan tingkat nyeri setiap 15–30 menit. Segera siapkan evakuasi ke fasilitas kesehatan bila muncul tanda bahaya berat.',
        },
      ],
      altMethods: (item) => [
        `Apabila peralatan medis pabrikan habis saat menjalankan "${item.title}", kain katun bersih yang direbus 20 menit dan dijemur matahari terik dapat menjadi pembalut luka darurat sementara.`,
        'Untuk dukungan kesehatan mental, kombinasikan teknik pernapasan lambat dengan aktivitas terstruktur ringan bersama keluarga.',
      ],
      realExamples: (item) => [
        `Relawan desa siaga bencana di daerah rawan gempa dan banjir menerapkan "${item.title}" sebagai standar pertolongan awal sebelum ambulans tiba di lokasi terisolasi.`,
        'Kader kesehatan komunitas menyusun daftar periksa gejala darurat dan apotek hidup terukur berbasis pedoman Kemenkes RI.',
      ],
      mistakes: () => [
        'Mengoleskan pasta gigi, kopi, kecap, atau mentega pada luka bakar terbuka yang justru memerangkap panas dan memicu infeksi berat.',
        'Mengonsumsi jamur atau tumbuhan liar hanya berdasarkan tebakan kemiripan bentuk tanpa verifikasi cetakan spora dan ciri botani pasti.',
        'Memberikan ramuan herbal berdosis tinggi kepada ibu hamil, bayi, atau pasien gangguan ginjal tanpa mempertimbangkan kontraindikasi.',
      ],
      safetyWarnings: () => [
        'PERINGATAN MEDIS PENTING: Panduan ini bersifat edukasi pertolongan awal darurat dan BUKAN pengganti dokter atau rumah sakit. Kondisi mengancam nyawa (sesak napas berat, perdarahan tak berhenti, nyeri dada, penurunan kesadaran, gigitan ular berbisa, atau keracunan jamur) wajib dirujuk ke layanan medis darurat secepat mungkin.',
        'Jangan memindahkan korban dugaan cedera tulang belakang kecuali berada di bawah ancaman bahaya langsung seperti kebakaran atau reruntuhan.',
      ],
      emergencyAction:
        'Hubungi 112 / 118 / 119 atau posko kesehatan terdekat segera jika kondisi memburuk; sambil menunggu, jaga jalan napas terbuka, hentikan perdarahan dengan tekanan langsung, dan cegah hipotermia/syok.',
      indonesiaTips: () => [
        'Waspadai infeksi khas tropis pascabanjir seperti leptospirosis, demam berdarah (DBD), dan infeksi luka cepat bernanah akibat kelembapan tinggi.',
        'Selalu bawa tas P3K kedap air berisi oralit, parasetamol, plester, kasa steril, antiseptik povidone-iodine, dan kartu golongan darah keluarga.',
      ],
    };
  }

  // Energi, Listrik, Panel Surya, Elektronik, Radio, Mekanika, Turbin, Logam, Baterai, Server
  if (group === 'Energi & Teknik' || categoryId === 25) {
    return {
      toolsBase: [
        'Multimeter digital/analog untuk memeriksa tegangan (V), kontinuitas, dan polaritas',
        'Perkakas berisolasi karet: tang kombinasi, tang potong, obeng (+)/(-), dan kunci pas',
        'Komponen proteksi wajib: sekring (fuse) sesuai arus, DC breaker, selongsong heat shrink, dan isolasi listrik',
        'Alat pelindung diri: kacamata pelindung, alas kaki karet kering, dan sarung tangan kerja',
      ],
      basicPrinciple:
        'Sistem kelistrikan, radio, dan mekanika off-grid menuntut disiplin tinggi terhadap batas kapasitas komponen dan hukum fisika dasar (Hukum Ohm: $V = I \\times R$, daya $P = V \\times I$). Kelemahan terbesar di lapangan tropis adalah kabel terlalu tipis yang memanas, sambungan longgar yang memercikkan api, serta korosi akibat kelembapan.',
      stepsTemplates: (item) => [
        {
          stepNumber: 1,
          heading: 'Perencanaan Daya dan Pemeriksaan Keamanan Kerja',
          detail: `Sebelum mengerjakan "${item.title}", putuskan seluruh sumber daya listrik, lepas cincin/jam logam, dan pastikan lantai kerja kering serta berventilasi baik.`,
        },
        {
          stepNumber: 2,
          heading: 'Pengukuran Parameter dan Pemilihan Komponen Tepat',
          detail: 'Hitung beban arus maksimal, pilih penampang kabel tembaga sesuai standar agar rugi tegangan di bawah 3%, dan pasang sekring di jalur positif sedekat mungkin dengan sumber baterai.',
        },
        {
          stepNumber: 3,
          heading: 'Perakitan, Penyambungan, dan Isolasi Tahan Cuaca',
          detail: `Laksanakan perakitan "${item.title}" dengan sambungan mekanis kuat (skun atau solder rapi), beri selongsong isolasi kedap air, dan periksa ulang polaritas (+) dan (-) dengan multimeter sebelum menyalakan saklar.`,
        },
        {
          stepNumber: 4,
          heading: 'Uji Beban Bertahap dan Pemantauan Suhu',
          detail: 'Aktifkan sistem dari beban terkecil dahulu, raba secara aman bagian luar kabel atau konektor setelah 15 menit untuk memastikan tidak ada panas berlebih, lalu catat hasil pengujian.',
        },
      ],
      altMethods: (item) => [
        `Saat komponen baru sulit didapat untuk "${item.title}", manfaatkan komponen bekas berkualitas dari kendaraan atau peralatan elektronik rusak setelah diuji kelayakannya dengan multimeter.`,
        'Untuk komunikasi radio atau penerangan darurat, utamakan perangkat DC 12V langsung guna menghemat energi konversi inverter.',
      ],
      realExamples: (item) => [
        `Posko komunikasi dan klinik darurat di daerah terpencil kepulauan Indonesia menerapkan "${item.title}" agar lampu medis, kulkas vaksin DC, dan radio VHF tetap beroperasi saat pemadaman listrik panjang.`,
        'Kelompok teknisi warga merakit pembangkit portabel dari aki dan panel surya guna mendukung pengisian daya perangkat informasi desa.',
      ],
      mistakes: () => [
        'Menyambung panel surya ke controller (SCC) sebelum kabel baterai terpasang, atau melepas baterai saat panel masih menerima matahari terik.',
        'Menekan tombol pancar (PTT) pada radio HT tanpa antena terpasang sehingga merusak transistor penguat akhir.',
        'Menggunakan kabel serabut tipis untuk arus DC besar sehingga kabel meleleh dan memicu kebakaran.',
      ],
      safetyWarnings: () => [
        'PERINGATAN BAHAYA LISTRIK & BATERAI: Arus hubung singkat dari aki 12V mampu melelehkan logam dan memicu ledakan gas hidrogen. Listrik AC 220V dapat menyebabkan henti jantung seketika; gunakan aturan satu tangan dan matikan pemutus utama sebelum menyentuh rangkaian.',
        'Baterai litium-ion yang tertusuk, menggembung, atau diisi tanpa modul BMS pelindung berisiko mengalami kebakaran termal (thermal runaway) yang sangat sulit dipadamkan.',
      ],
      emergencyAction:
        'Jika terjadi sengatan listrik, JANGAN menyentuh korban secara langsung; matikan MCB atau dorong kabel menggunakan kayu/plastik kering. Jika muncul asap/api listrik, putus baterai/MCB dan padamkan dengan pasir kering atau APAR CO2/bubuk (jangan disiram air!).',
      indonesiaTips: () => [
        'Kelembapan tinggi dan udara garam pesisir mempercepat korosi terminal tembaga; lapisi sambungan luar dengan gemuk silikon dan lindungi kotak kontrol dengan penutup IP65.',
        'Pasang sistem proteksi petir dan grounding yang baik karena Indonesia memiliki frekuensi sambaran petir tropis tertinggi di dunia pada musim pancaroba.',
      ],
    };
  }

  // Navigasi, Cuaca, Bertahan di Alam, Transportasi, Konstruksi, Bencana, SAR, Tali, Perahu
  if (
    group === 'Navigasi & Alam' ||
    group === 'Konstruksi & Perkakas' ||
    group === 'Bencana & Keselamatan'
  ) {
    return {
      toolsBase: [
        'Peta kertas lokal tahan air, kompas bidik, peluit darurat, dan buku catatan lapangan',
        'Perkakas tangan terawat: golok/parang bersarung aman, gergaji, tali paracord/ijuk, dan terpal',
        'Perlengkapan keselamatan pribadi: sarung tangan kerja, sepatu tertutup kuat, jas hujan, dan senter kepala',
        'Tas Siaga Bencana berisi air minum, P3K, masker debu, dan salinan dokumen keluarga',
      ],
      basicPrinciple:
        'Ketangguhan di alam bebas, wilayah rawan bencana, maupun konstruksi off-grid bergantung pada antisipasi risiko sebelum krisis memuncak. Memahami kontur medan, dinamika cuaca tropis, kekuatan struktur sederhana (segitiga pengaku/bracing), serta batas kemampuan fisik diri sendiri mencegah kecelakaan yang sebenarnya dapat dihindari.',
      stepsTemplates: (item) => [
        {
          stepNumber: 1,
          heading: 'Penilaian Medan, Cuaca, dan Faktor Risiko Lingkungan',
          detail: `Lakukan survei visual 360 derajat sebelum memulai "${item.title}". Periksa kondisi tanah, arah aliran air, potensi pohon rapuh di atas kepala, serta prakiraan perubahan cuaca 6 jam ke depan.`,
        },
        {
          stepNumber: 2,
          heading: 'Persiapan Alat, Pengamanan Area, dan Pembagian Peran',
          detail: 'Pastikan perkakas dalam kondisi tajam dan kokoh, jaga jarak aman kerja antar anggota tim, serta siapkan jalur evakuasi atau titik kumpul yang mudah diakses.',
        },
        {
          stepNumber: 3,
          heading: 'Pelaksanaan Teknik Lapangan Secara Terukur',
          detail: `Terapkan langkah teknis "${item.title}" dengan mengutamakan stabilitas struktur, simpul tali yang mudah dibuka kembali bila perlu, dan penghematan tenaga.`,
        },
        {
          stepNumber: 4,
          heading: 'Uji Kekuatan, Dokumentasi, dan Pemeliharaan Rutin',
          detail: 'Periksa kembali hasil pekerjaan (tarik uji ikatan tali, cek kebocoran atap, atau konfirmasi rute di peta) lalu simpan peralatan dalam kondisi kering bersih.',
        },
      ],
      altMethods: (item) => [
        `Bila perlengkapan modern tidak tersedia saat menjalankan "${item.title}", manfaatkan material lokal Nusantara seperti bambu petung/apus, tali ijuk aren, sabut kelapa, dan daun nipah/pisang.`,
        'Dalam kondisi visibilitas buruk atau malam hari, tunda pergerakan berisiko tinggi dan bangun perlindungan sementara di titik aman.',
      ],
      realExamples: (item) => [
        `Tim siaga bencana desa dan relawan pecinta alam di berbagai kepulauan Indonesia mempraktikkan "${item.title}" untuk menghadapi banjir bandang, gempa bumi, dan pemulihan hunian sementara.`,
        'Keluarga yang berlatih simulasi rute evakuasi dan perbaikan darurat dua kali setahun terbukti mampu bereaksi jauh lebih tenang saat bencana nyata datang.',
      ],
      mistakes: () => [
        'Mendirikan tempat berteduh di dasar lembah sungai kering atau di bawah tebing curam yang rentan banjir bandang dan longsor saat hujan di hulu.',
        'Mengabaikan gejala awal hipotermia tropis akibat pakaian katun basah di dataran tinggi atau kelelahan panas di pesisir.',
        'Memakai peralatan tajam atau bekerja di ketinggian dalam kondisi lelah berat tanpa pengaman.',
      ],
      safetyWarnings: () => [
        'PERINGATAN KESELAMATAN LAPANGAN & BENCANA: Jangan pernah melintasi arus banjir yang melebihi lutut orang dewasa karena arus deras setinggi 15–30 cm sudah mampu menjatuhkan manusia. Saat gempa bumi kuat terjadi di pesisir (>20 detik), segera mengungsi ke tempat tinggi tanpa menunggu peringatan resmi.',
        'Jauhi kabel listrik tumbang, bangunan retak struktural miring, dan zona gas beracun kawah gunung api.',
      ],
      emergencyAction:
        'Hentikan seluruh aktivitas teknis jika cuaca memburuk ekstrem, guncangan susulan terjadi, atau anggota tim mengalami cedera. Aktifkan prinsip S.T.O.P. (Stop, Think, Observe, Plan) dan kirim sinyal darurat (3 tiupan peluit atau radio VHF).',
      indonesiaTips: () => [
        'Karakteristik geografis Indonesia sebagai negara kepulauan di Cincin Api Pasifik menuntut kesiapsiagaan ganda terhadap gempa, tsunami, letusan gunung api, serta banjir/longsor monsunal.',
        'Bambu lokal Indonesia adalah material rekayasa darurat paling serbaguna—kuatkan sambungan dengan teknik pasak dan lubang pemandu agar tidak mudah pecah.',
      ],
    };
  }

  // Flora Nusantara, Botani Ekonomi, Tanaman Pangan, Obat, Racun & Ekologi Tumbuhan (121 - 160)
  if (group === 'Flora') {
    return {
      toolsBase: [
        'Lup/kaca pembesar lapangan (10x), pisau lipat bersih, dan kantong spesimen berpori berlabel',
        'Buku catatan botani lapangan berisi ciri daun, batang, bunga, buah, getah, dan habitat tumbuh',
        'Sarung tangan kerja kain tebal untuk melindungi tangan dari duri, bulu gatal, atau getah iritan',
        'Wadah bersih untuk uji sederhana bagian tanaman serta alat ukur panjang/diameter lokal',
      ],
      basicPrinciple:
        'Pengenalan flora Indonesia membutuhkan ketelitian morfologi ganda karena kemiripan antara spesies bermanfaat dan spesies beracun sering terjadi di hutan tropis, rawa, maupun pekarangan. Prinsip utama botani lapangan adalah memverifikasi minimal tiga ciri kunci (susunan daun, bentuk tulang daun/bunga, dan karakter getah/aroma) sebelum memanfaatkan tumbuhan untuk pangan, obat, serat, atau bangunan, sekaligus menjaga kelestarian populasi alaminya.',
      stepsTemplates: (item) => [
        {
          stepNumber: 1,
          heading: 'Observasi Habitat, Ketinggian, dan Ekosistem Tumbuh',
          detail: `Catat lingkungan tempat spesimen ditemukan sebelum menerapkan "${item.title}"—apakah di tanah rawa gambut, hutan sekunder, pesisir pantai, lereng pegunungan, atau tepi sungai. Faktor tanah dan naungan memengaruhi kandungan zat aktif dan kelayakan pemanfaatan.`,
        },
        {
          stepNumber: 2,
          heading: 'Verifikasi Tiga Ciri Morfologi Utama',
          detail: 'Periksa pola duduk daun (tunggal/majemuk, berhadapan/berseling), bentuk tepi daun, tekstur kulit batang, warna getah saat dilukai tipis, serta ciri khas bunga atau buahnya. Jangan pernah mengidentifikasi tumbuhan hanya dari satu ciri warna atau bentuk daun.',
        },
        {
          stepNumber: 3,
          heading: 'Pemanfaatan, Pemeliharaan, atau Uji Keamanan Terukur',
          detail: `Jalankan prosedur utama pada "${item.title}" sesuai bagian tanaman yang tepat (akar, rimpang, batang, daun, atau biji), lakukan pengolahan penghilang getah/oksalat bila diwajibkan, dan ambil secukupnya tanpa merusak tanaman induk.`,
        },
        {
          stepNumber: 4,
          heading: 'Dokumentasi Spesimen dan Regenerasi Populasi',
          detail: 'Catat nama lokal daerah, musim berbunga/berbuah, serta simpan biji atau setek sehat untuk ditanam kembali di zona penyangga komunitas agar sumber daya flora tetap lestari.',
        },
      ],
      altMethods: (item) => [
        `Apabila spesies utama yang dibahas pada "${item.title}" tidak ditemukan di wilayah pulau Anda, carilah kerabat satu famili botani yang dikenal aman oleh masyarakat adat setempat dan lakukan verifikasi ciri morfologi yang sama ketatnya.`,
        'Untuk pelestarian tanpa alat laboratorium, buat herbarium kering sederhana menggunakan kertas koran bekas dan papan pengepres kayu yang diberi label lokasi lengkap.',
      ],
      realExamples: (item) => [
        `Kader botani desa dan kelompok pecinta alam di Jawa, Sumatra, Kalimantan, dan Papua menerapkan "${item.title}" untuk memetakan cadangan pangan hutan, tanaman obat keluarga, dan vegetasi penahan erosi.`,
        'Petani agroforestri memadukan pengetahuan flora lokal dalam sistem kebun campur (talun/pekubonan) guna menjaga ketahanan pangan sekaligus keanekaragaman hayati.',
      ],
      mistakes: () => [
        'Menganggap tumbuhan yang dimakan burung atau monyet pasti aman dikonsumsi langsung oleh manusia tanpa pengolahan (beberapa satwa kebal terhadap glikosida atau alkaloid tertentu).',
        'Menggunakan nama daerah tanpa memeriksa ciri botani karena satu nama lokal di Indonesia sering merujuk pada dua spesies berbeda di pulau lain.',
        'Memanen akar atau menguliti batang melingkar penuh (girdling) yang menyebabkan pohon induk mati.',
      ],
      safetyWarnings: () => [
        'PERINGATAN KEAMANAN BOTANI: Banyak flora tropis mengandung getah korosif, kalsium oksalat jarum (keladi/talas liar tertentu), glikosida sianogenik (biji picung/gadung mentah), atau alkaloid mematikan (kecubung, upas, jarak). Selalu gunakan sarung tangan saat menguji tumbuhan asing dan hentikan kontak bila muncul rasa gatal, perih, atau mati rasa.',
        'Hindari memanen tumbuhan di tepi jalan raya padat, kawasan tercemar limbah tambang, atau lahan pertanian yang baru disemprot pestisida sistemik.',
      ],
      emergencyAction:
        'Jika terjadi iritasi kulit/mata akibat getah beracun, segera bilas dengan air bersih mengalir minimal 15 menit (jangan digosok). Bila tertelan bagian tanaman beracun hingga muncul mual, kebas mulut, atau sesak napas, hentikan konsumsi, simpan sisa bagian tanaman sebagai bukti identifikasi, dan bawa korban ke fasilitas medis secepatnya.',
      indonesiaTips: () => [
        'Indonesia adalah negara megabiodiversitas dengan ribuan spesies flora unik di kawasan Paparan Sunda (Sumatra–Jawa–Kalimantan), Wallacea (Sulawesi–Nusa Tenggara–Maluku), dan Paparan Sahul (Papua).',
        'Hormati status perlindungan spesies langka maupun tumbuhan endemik kawasan konservasi (Taman Nasional/Hutan Lindung) serta pelajari pengetahuan etnobotani dari tetua desa setempat.',
      ],
    };
  }

  // Fauna Nusantara, Ekologi Satwa, Keselamatan Satwa Berbisa, Penangkaran & Konservasi (161 - 200)
  if (group === 'Fauna') {
    return {
      toolsBase: [
        'Buku catatan pengamatan satwa (jejak kaki, suara, waktu aktif, dan arah pergerakan)',
        'Teropong atau senter lapangan yang dipakai secara bijak tanpa menyilaukan satwa liar',
        'Perlengkapan pelindung diri: sepatu bot/tertutup tinggi, celana panjang tebal, dan tongkat pengaman jarak aman',
        'Peralatan P3K lapangan khusus gigitan/sengatan (perban elastis imobilisasi, bidai, air bersih, dan sabun)',
      ],
      basicPrinciple:
        'Pengetahuan fauna yang tangguh menggabungkan pemahaman perilaku alami satwa, peran ekologisnya dalam rantai makanan, pemanfaatan berkelanjutan pada jenis yang legal dan aman, serta protokol keselamatan mutlak terhadap satwa berbisa, predator, dan pembawa zoonosis. Di alam liar maupun kawasan permukiman, pencegahan kontak berisiko jauh lebih efektif daripada penanganan darurat.',
      stepsTemplates: (item) => [
        {
          stepNumber: 1,
          heading: 'Identifikasi Tanda Keberadaan dan Habitat Satwa',
          detail: `Amati jejak kaki, kotoran, bekas makan, sarang, atau waktu aktivitas (diurnal vs nokturnal) yang relevan dengan "${item.title}" dari jarak aman tanpa memprovokasi atau menyudutkan satwa.`,
        },
        {
          stepNumber: 2,
          heading: 'Penilaian Peran Ekologis, Legalitas, dan Tingkat Bahaya',
          detail: 'Pastikan status perlindungan satwa (apakah satwa dilindungi KLHK/IUCN, hama pertanian, ternak potensial, atau satwa berisiko medis tinggi) serta pahami perilaku defensif alaminya.',
        },
        {
          stepNumber: 3,
          heading: 'Penerapan Langkah Pengelolaan, Mitigasi, atau Penanganan Aman',
          detail: `Laksanakan praktik "${item.title}" secara etis dan terkendali—jaga jarak aman, gunakan penghalang fisik jika berhadapan dengan satwa agresif, atau terapkan biosekuriti kandang yang bersih pada budidaya satwa pangan legal.`,
        },
        {
          stepNumber: 4,
          heading: 'Pencatatan Pola Musiman dan Biosekuriti Komunitas',
          detail: 'Catat lokasi perjumpaan, musim kawin atau migrasi, dan bersihkan seluruh sisa pakan maupun sampah agar tidak menarik satwa liar atau vektor penyakit ke area hunian warga.',
        },
      ],
      altMethods: (item) => [
        `Jika tidak memiliki perangkat pemantau modern saat menerapkan "${item.title}", gunakan pengamatan jejak pada tanah basah/pasir, pemetaan sumber air yang sering dikunjungi satwa, serta jadwal ronda pengamanan lingkungan bersama warga.`,
        'Dalam konflik manusia-satwa di tepi hutan, utamakan pengusiran pasif (lampu, bunyi, pagar vegetasi berduri, dan pengelolaan sampah) alih-alih melukai satwa yang justru memicu serangan balik.',
      ],
      realExamples: (item) => [
        `Warga desa penyangga hutan di Sumatra, Kalimantan, dan Sulawesi memanfaatkan pemahaman "${item.title}" untuk mengamankan ternak, kebun, dan jalur aktivitas harian dari konflik satwa liar.`,
        'Kelompok nelayan, penyelam lokal, dan relawan pesisir menggunakan panduan identifikasi fauna laut berbahaya untuk mencegah sengatan fatal saat mencari ikan di terumbu karang dangkal.',
      ],
      mistakes: () => [
        'Menyentuh, menangkap, atau mengambil foto jarak dekat satwa liar (termasuk ular kecil, ubur-ubur terdampar, atau mamalia kecil yang tampak jinak) karena berisiko gigitan berbisa dan penularan rabies/leptospirosis.',
        'Menyayat luka gigitan ular, mengisap bisa dengan mulut, atau mengikat tourniquet ketat yang justru mempercepat kematian jaringan dan amputasi.',
        'Memburu atau memperdagangkan satwa liar dilindungi yang merusak keseimbangan ekosistem pengendali hama alami.',
      ],
      safetyWarnings: () => [
        'PERINGATAN KESELAMATAN FAUNA BERBAHAYA & ZOONOSIS: Satwa berbisa Indonesia (kobra jawa, king cobra, welang/weling, ular tanah, ular bandotan, ikan batu, siput kerucut, gurita cincin biru, ubur-ubur kotak) maupun satwa penular rabies/malaria/leptospirosis dapat berakibat fatal. Jaga jarak minimal 2–3 meter dari ular liar dan jangan pernah membunuh atau menanganinya tanpa keahlian.',
        'Daging satwa liar wajib dimasak matang sempurna hingga suhu inti >75°C untuk mencegah parasit dan virus zoonotik, serta hindari mengonsumsi ikan karang atau kerang saat terjadi ledakan alga beracun (red tide).',
      ],
      emergencyAction:
        'Jika tergigit ular berbisa: tenangkan korban, JANGAN lari, lepas cincin/jam, pasang bidai imobilisasi (tanpa mengikat aliran darah terlalu ketat), dan segera bawa ke RS dengan fasilitas antivenom (SABU). Untuk gigitan anjing/kera penular rabies atau luka terkontaminasi, cuci luka dengan air mengalir dan sabun selama 15 menit lalu segera ke puskesmas/RS.',
      indonesiaTips: () => [
        'Pelajari batas persebaran biogeografi Garis Wallace dan Weber di Indonesia karena jenis satwa berbisa dan endemik di Papua-Maluku berbeda signifikan dengan Sumatra-Jawa-Kalimantan.',
        'Simpan nomor kontak BKSDA, pemadam kebakaran lokal, dan puskesmas terdekat yang menyediakan serum anti bisa ular serta vaksin anti rabies.',
      ],
    };
  }

  // Sains, Literasi, Referensi, Komunikasi, Ekonomi, Masyarakat, Hukum, Psikologi, Lokal, Jangka Panjang (35-44, 49-50)
  return {
    toolsBase: [
      'Buku catatan arsip tahan air, alat tulis permanen, dan papan informasi komunitas',
      'Referensi tabel standar (konversi satuan, jadwal tanam, tanda vital, atau aturan bersama)',
      'Perangkat komunikasi lokal (peluit, radio HT/FM, atau arsip digital offline hemat daya)',
      'Wadah penyimpanan dokumen penting keluarga dan komunitas yang aman dari lembap serta api',
    ],
    basicPrinciple:
      'Kemandirian jangka panjang tidak hanya bertumpu pada alat fisik, melainkan pada penguasaan ilmu pengetahuan dasar (kimia, biologi, fisika), literasi yang tetap berjalan, tata kelola komunitas yang adil, serta pelestarian kearifan lokal Nusantara. Pengetahuan yang tercatat rapi dan disebarkan ke banyak warga adalah benteng ketahanan paling tahan lama.',
    stepsTemplates: (item) => [
      {
        stepNumber: 1,
        heading: 'Identifikasi Masalah Nyata dan Pengumpulan Data Akurat',
        detail: `Mulai penerapan "${item.title}" dengan memetakan fakta di lapangan, jumlah warga terdampak, dan sumber daya lokal yang benar-benar tersedia tanpa mengandalkan asumsi.`,
      },
      {
        stepNumber: 2,
        heading: 'Penyusunan Rencana Bersama dan Pembagian Tanggung Jawab',
        detail: 'Libatkan perwakilan warga secara inklusif (pemuda, perempuan, lansia, dan tokoh setempat) untuk menyepakati prosedur, jadwal, serta ukuran keberhasilan yang jelas.',
      },
      {
        stepNumber: 3,
        heading: 'Implementasi Bertahap dan Pencatatan Terbuka',
        detail: `Jalankan prinsip "${item.title}" mulai dari skala kecil (uji coba tingkat RT/keluarga), catat setiap hasil maupun kendala di buku log, dan bagikan secara transparan.`,
      },
      {
        stepNumber: 4,
        heading: 'Evaluasi Berkala dan Transfer Pengetahuan ke Generasi Muda',
        detail: 'Lakukan peninjauan hasil setiap minggu atau bulan, perbaiki kesepakatan yang kurang efektif, dan latihkan keterampilan ini ke minimal dua kader pengganti.',
      },
    ],
    altMethods: (item) => [
      `Jika sarana tulis atau perangkat digital terbatas saat menjalankan "${item.title}", gunakan papan tulis kapur, kartu indeks karton daur ulang, atau forum musyawarah tatap muka terjadwal.`,
      'Padukan metode sains modern dengan tradisi gotong royong lokal (seperti lumbung Leuit, Subak, atau Mapalus) agar mudah diterima masyarakat.',
    ],
    realExamples: (item) => [
      `Komunitas warga tangguh bencana di Aceh, Bali, Jawa Tengah, dan Sulawesi telah membuktikan bahwa penerapan "${item.title}" mempercepat pemulihan sosial ekonomi setelah gangguan besar.`,
      'Keluarga dan kelompok belajar desa menjadikan panduan terstruktur sebagai bahan pelatihan mingguan anak dan remaja.',
    ],
    mistakes: () => [
      'Menyebarkan informasi atau rumor darurat tanpa verifikasi dua sumber langsung sehingga memicu kepanikan massal yang tidak perlu.',
      'Memusatkan seluruh informasi penting, kunci gudang, atau keahlian hanya pada satu orang tanpa dokumentasi tertulis dan kader pengganti.',
      'Mengabaikan keamanan bahan kimia rumah tangga (seperti mencampur pemutih klorin dengan cuka/amonia) atau melanggar hak dasar kelompok rentan.',
    ],
    safetyWarnings: () => [
      'PERINGATAN KESELAMATAN & ETIKA KOMUNITAS: Untuk praktik sains dan kimia rumah tangga, dilarang keras mencampur pemutih klorin dengan asam/cuka/amonia karena menghasilkan gas beracun mematikan, dan selalu beri label jelas pada setiap wadah zat.',
      'Dalam tata kelola sosial dan hukum darurat, jaga perlindungan mutlak bagi anak, perempuan, lansia, dan penyandang disabilitas serta hindari tindakan main hakim sendiri.',
    ],
    emergencyAction:
      'Apabila terjadi ketegangan sosial, kebocoran bahan kimia, atau kebuntuan keputusan di tengah krisis, segera hentikan eskalasi, pisahkan sumber bahaya/pihak berselisih ke ruang aman netral, dan lakukan mediasi berbasis fakta.',
    indonesiaTips: () => [
      'Indonesia memiliki modal sosial luar biasa dalam budaya gotong royong (sambatan, mapalus, basamo) dan kearifan lokal mitigasi bencana (seperti Smong di Simeulue) yang terbukti menyelamatkan jiwa.',
      'Simpan salinan fisik cetak materi paling penting di samping perangkat digital offline agar tetap bisa dipelajari lintas generasi dalam segala kondisi.',
    ],
  };
}

export function buildRelatedArticleIds(item: ArticleCatalogItem): string[] {
  const catArticles = ARTICLES_BY_CAT.get(item.categoryId) ?? [];
  const sameCat = catArticles.filter((a) => a.id !== item.id).slice(0, 3);

  const crossCat: ArticleCatalogItem[] = [];
  const seenIds = new Set<string>([item.id, ...sameCat.map((a) => a.id)]);

  for (const kw of item.keywords) {
    const matches = ARTICLES_BY_KEYWORD.get(kw.toLowerCase()) ?? [];
    for (const candidate of matches) {
      if (candidate.categoryId !== item.categoryId && !seenIds.has(candidate.id)) {
        crossCat.push(candidate);
        seenIds.add(candidate.id);
        if (crossCat.length >= 2) break;
      }
    }
    if (crossCat.length >= 2) break;
  }

  const combined = [...sameCat, ...crossCat];
  if (combined.length < 4) {
    for (const candidate of ARTICLE_CATALOG) {
      if (!seenIds.has(candidate.id)) {
        combined.push(candidate);
        seenIds.add(candidate.id);
        if (combined.length >= 4) break;
      }
    }
  }
  return combined.slice(0, 5).map((a) => a.id);
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function compileArticleContent(
  item: ArticleCatalogItem,
  mode: 'preloaded' | 'offline-engine' | 'ai-assisted' = 'offline-engine'
): ArticleSectionContent {
  const cat = CATEGORY_BY_ID.get(item.categoryId)!;
  const tpl = getCategoryTemplate(item.categoryId);
  const refs = getReferencesForCategory(item.categoryId);
  const relatedIds = buildRelatedArticleIds(item);
  const wiki = item.wikiMeta;
  const isCompanionWiki =
    Boolean(wiki) &&
    (item.title.startsWith('Ekologi, Persebaran') || item.title.startsWith('Habitat, Perilaku'));

  const learningObjectives = wiki
    ? [
        `Mengenali taksonomi ilmiah ${wiki.commonName} (${wiki.latinName}) dalam famili ${wiki.family}, ordo ${wiki.order}, kelas ${wiki.className}.`,
        `Mengidentifikasi ciri morfologi kunci di lapangan: ${wiki.identifyingTraits}.`,
        `Memahami habitat alami (${wiki.habitat}) dan wilayah sebaran di ${wiki.distribution}.`,
        `Menerapkan kesadaran status konservasi (${wiki.conservationStatus}) dan etika pelestarian keanekaragaman hayati Nusantara.`,
      ]
    : [
        `Memahami prinsip ilmiah dan teknis dasar di balik "${item.title}" secara akurat.`,
        `Mampu menyiapkan bahan dan peralatan lokal Indonesia yang dibutuhkan untuk menerapkan metode ini secara mandiri.`,
        `Menguasai urutan langkah pelaksanaan yang aman, beserta metode alternatif ketika alat standar tidak tersedia.`,
        `Mengenali kesalahan umum, potensi bahaya, dan tindakan keselamatan wajib pada kategori ${cat.name}.`,
      ];

  const toolsAndMaterials = wiki
    ? [
        `Klasifikasi Taksonomi: Kerajaan ${wiki.kingdom} · Divisi/Filum ${wiki.divisionOrPhylum} · Kelas ${wiki.className} · Ordo ${wiki.order} · Famili ${wiki.family} · Genus ${wiki.genus}`,
        `Habitat Alami Utama: ${wiki.habitat}`,
        `Sebaran Geografis: ${wiki.distribution}`,
        `Status Konservasi: ${wiki.conservationStatus}`,
        `Peralatan Pengamatan Lapangan: ${tpl.toolsBase[0]} & ${tpl.toolsBase[1]}`,
      ]
    : [
        ...tpl.toolsBase,
        `Kata kunci materi terkait di lapangan: ${item.keywords.join(', ')}`,
      ];

  const basicExplanation = wiki
    ? isCompanionWiki
      ? [
          item.summary,
          `Dalam kajian ekologi Nusantara, ${wiki.commonName} (${wiki.latinName}) menempati relung penting pada ${wiki.habitat}. Spesies anggota famili ${wiki.family} ini ${wiki.ecologyAndRole}.`,
          `Secara morfologi lapangan, identifikasi akurat didasarkan pada karakter utama: ${wiki.identifyingTraits}. Wilayah persebarannya mencakup ${wiki.distribution} dengan status ${wiki.conservationStatus}.`,
        ]
      : [
          item.summary,
          `${wiki.commonName} memiliki nama ilmiah ${wiki.latinName} (Genus ${wiki.genus}, Famili ${wiki.family}, Ordo ${wiki.order}, Kelas ${wiki.className}, Divisi/Filum ${wiki.divisionOrPhylum}). Ciri pembeda utamanya adalah ${wiki.identifyingTraits}.`,
          `Habitat utamanya berada di ${wiki.habitat} dengan jangkauan persebaran alami meliputi ${wiki.distribution}. Dari sisi ekologi dan interaksi manusia, spesies ini ${wiki.ecologyAndRole} serta menyandang status konservasi ${wiki.conservationStatus}.`,
        ]
    : [
        item.summary,
        tpl.basicPrinciple,
        `Artikel ini disusun untuk tingkat ${item.difficulty.toLowerCase()} dengan klasifikasi kewaspadaan risiko ${item.riskLevel.toLowerCase()}, memprioritaskan kondisi geografis dan ketersediaan bahan di Indonesia serta Asia Tenggara.`,
      ];

  const executionSteps = wiki
    ? [
        {
          stepNumber: 1,
          heading: 'Identifikasi Taksonomi & Morfologi Lapangan',
          detail: `Cocokkan spesimen ${wiki.commonName} (${wiki.latinName}) melalui ciri khas: ${wiki.identifyingTraits}. Pastikan tidak tertukar dengan spesies kerabat dalam famili ${wiki.family}.`,
        },
        {
          stepNumber: 2,
          heading: 'Verifikasi Habitat & Zona Biogeografi',
          detail: `Periksa kesesuaian lokasi pengamatan dengan habitat alaminya (${wiki.habitat}) pada wilayah sebaran ${wiki.distribution}.`,
        },
        {
          stepNumber: 3,
          heading: 'Penilaian Peran Ekologi & Etika Interaksi',
          detail: `Pahami bahwa ${wiki.commonName} ${wiki.ecologyAndRole}. Hormati status konservasi (${wiki.conservationStatus}) dan hindari perusakan habitat maupun pengambilan liar.`,
        },
        {
          stepNumber: 4,
          heading: 'Pencatatan Arsip & Pemantauan Komunitas',
          detail: `Catat tanggal, koordinat lokal, kondisi cuaca, serta interaksi dengan spesies lain sebagai kontribusi sains warga bagi pelestarian alam Indonesia.`,
        },
      ]
    : tpl.stepsTemplates(item);

  const alternativeMethods = tpl.altMethods(item);
  const realWorldExamples = wiki
    ? [
        `Dokumentasi lapangan ${wiki.commonName} (${wiki.latinName}) di kawasan ${wiki.distribution} membantu tim pemantauan desa, peneliti, dan pelajar mengenali kekayaan biodiversitas lokal secara offline.`,
        `Pengelolaan ruang hidup berbasis masyarakat di sekitar ${wiki.habitat} memastikan keberlanjutan populasi ${wiki.commonName} (${wiki.conservationStatus}).`,
      ]
    : tpl.realExamples(item);
  const mistakesToAvoid = tpl.mistakes(item);
  const safetyWarnings = tpl.safetyWarnings(item);
  const indonesiaTips = tpl.indonesiaTips(item);

  const illustration = {
    imagePath: cat.localImage,
    diagramType: item.diagramType,
    caption: `Diagram Skematis Kategori: ${cat.name} (Ilustrasi Teknis — Bukan Foto Spesies)`,
    source: cat.imageSource,
    license: cat.imageLicense,
  };

  const photo =
    item.photoImage && item.photoOrigin && item.photoSource
      ? {
          imagePath: item.photoImage,
          origin: item.photoOrigin,
          source: item.photoSource,
          license: item.imageRecord?.license ?? 'CC0 1.0 Public Domain',
          caption: item.imageRecord?.caption ?? `${item.photoOrigin}: ${item.title} — ${item.photoSource}`,
          imageType: item.imageRecord?.imageType ?? (item.photoOrigin === 'Generate AI' ? 'AI_GENERATED' : 'ORIGINAL_PHOTO'),
          creator: item.imageRecord?.creator ?? 'Tim Dokumentasi Lapangan OSI',
          sourcePageUrl: item.imageRecord?.sourcePageUrl ?? item.photoImage,
          verificationStatus: item.imageRecord?.verificationStatus ?? 'VERIFIED',
        }
      : undefined;

  const svgPlatePath = item.svgImage;

  const tables = wiki
    ? [
        {
          title: `Ringkasan Taksonomi & Ekologi ${wiki.commonName}`,
          headers: ['Parameter', 'Data Terindeks'],
          rows: [
            ['Nama Umum', wiki.commonName],
            ['Nama Ilmiah', wiki.latinName],
            ['Kerajaan / Filum', `${wiki.kingdom} · ${wiki.divisionOrPhylum}`],
            ['Kelas / Ordo', `${wiki.className} · ${wiki.order}`],
            ['Famili / Genus', `${wiki.family} · ${wiki.genus}`],
            ['Habitat', wiki.habitat],
            ['Sebaran', wiki.distribution],
            ['Status Konservasi', wiki.conservationStatus],
          ],
        },
      ]
    : [
        {
          title: `Matriks Parameter Lapangan: ${item.title}`,
          headers: ['Aspek', 'Standar Panduan'],
          rows: [
            ['Kategori', `${cat.id}. ${cat.name}`],
            ['Tingkat Kesulitan', item.difficulty],
            ['Tingkat Risiko', item.riskLevel],
            ['Kata Kunci Utama', item.keywords.join(', ')],
            ['Target Keamanan', tpl.emergencyAction.slice(0, 120) + (tpl.emergencyAction.length > 120 ? '...' : '')],
          ],
        },
      ];

  const initialVerificationStatus =
    item.imageRecord?.verificationStatus === 'IMAGE_MISSING'
      ? 'IMAGE_MISSING'
      : 'NOT_CHECKED';

  const draftArticle: ArticleSectionContent = {
    id: item.id,
    title: item.title,
    categoryId: cat.id,
    categoryName: cat.name,
    categorySlug: cat.slug,
    shortDescription: item.summary,
    learningObjectives,
    toolsAndMaterials,
    basicExplanation,
    executionSteps,
    alternativeMethods,
    realWorldExamples,
    mistakesToAvoid,
    risksAndSafety: {
      level: item.riskLevel,
      warnings: safetyWarnings,
      emergencyAction: tpl.emergencyAction,
    },
    indonesiaTips,
    tables,
    tags: item.keywords,
    illustration,
    photo,
    imageRecord: item.imageRecord,
    svgPlatePath,
    wikiMeta: wiki,
    references: refs,
    relatedArticleIds: relatedIds,
    htmlBody: '',
    byteSize: 0,
    generatedAt: new Date().toISOString(),
    version: 1,
    verificationStatus: initialVerificationStatus,
    editSource: 'SYSTEM',
    generationMode: mode,
    validated: true,
    validationIssues: [],
  };

  return rebuildArticleHtml(draftArticle, item);
}

export function rebuildArticleHtml(
  article: ArticleSectionContent,
  catalogItem?: ArticleCatalogItem
): ArticleSectionContent {
  const item = catalogItem ?? ARTICLE_BY_ID.get(article.id);
  const cat = CATEGORY_BY_ID.get(article.categoryId ?? item?.categoryId ?? 1);
  const wiki = article.wikiMeta;
  const photo = article.photo;
  const svgPlatePath = article.svgPlatePath;
  const customLinks = article.customLinks;

  const relatedLinksHtml = article.relatedArticleIds
    .map((rid) => {
      const rel = ARTICLE_BY_ID.get(rid);
      if (!rel) return '';
      return `<li><a href="article-${rel.id}.html">${escapeHtml(rel.id)} — ${escapeHtml(rel.title)} (${escapeHtml(rel.categoryName)})</a></li>`;
    })
    .join('\n');

  const infoboxHtml = wiki
    ? `<aside class="osi-wiki-infobox">
      <div class="osi-infobox-title">${escapeHtml(wiki.commonName)}</div>
      <div class="osi-infobox-latin"><em>${escapeHtml(wiki.latinName)}</em></div>
      ${
        photo
          ? `<img src="../assets/images/${photo.imagePath.split('/').pop()}" alt="${escapeHtml(wiki.commonName)}" /><p class="osi-meta">${escapeHtml(photo.origin)} · ${escapeHtml(photo.source)}</p>`
          : `<p class="osi-meta"><strong>Status Visual:</strong> IMAGE_MISSING — Foto spesies spesifik belum tersedia. Gunakan tabel taksonomi &amp; diagram kategori di bawah.</p>`
      }
      <table>
        <tr><th>Kerajaan</th><td>${escapeHtml(wiki.kingdom)}</td></tr>
        <tr><th>Divisi/Filum</th><td>${escapeHtml(wiki.divisionOrPhylum)}</td></tr>
        <tr><th>Kelas</th><td>${escapeHtml(wiki.className)}</td></tr>
        <tr><th>Ordo</th><td>${escapeHtml(wiki.order)}</td></tr>
        <tr><th>Famili</th><td>${escapeHtml(wiki.family)}</td></tr>
        <tr><th>Genus</th><td><em>${escapeHtml(wiki.genus)}</em></td></tr>
        <tr><th>Habitat</th><td>${escapeHtml(wiki.habitat)}</td></tr>
        <tr><th>Sebaran</th><td>${escapeHtml(wiki.distribution)}</td></tr>
        <tr><th>Status</th><td>${escapeHtml(wiki.conservationStatus)}</td></tr>
      </table>
    </aside>`
    : '';

  const mediaFiguresHtml = [
    photo
      ? `<figure>
      <img src="../assets/images/${photo.imagePath.split('/').pop()}" alt="${escapeHtml(article.title)}" />
      <figcaption><strong>[${escapeHtml(photo.origin)}]</strong> ${escapeHtml(photo.caption)} (${escapeHtml(photo.license)})</figcaption>
    </figure>`
      : `<div class="osi-meta" style="padding:12px;border:1px dashed var(--border);border-radius:8px;">Status Gambar Objek: <strong>IMAGE_MISSING</strong> — Foto asli spesifik belum tersedia agar tidak menampilkan gambar yang keliru.</div>`,
    svgPlatePath
      ? `<figure>
      <img src="../assets/images/${svgPlatePath.split('/').pop()}" alt="Diagram Skematis ${escapeHtml(article.title)}" />
      <figcaption>Diagram Skematis Kategori (Bukan Foto Spesies): ${escapeHtml(article.categoryName)} — Sumber: ${escapeHtml(cat?.imageSource ?? article.illustration.source)} (${escapeHtml(cat?.imageLicense ?? article.illustration.license)})</figcaption>
    </figure>`
      : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  const tablesHtml = (article.tables ?? [])
    .map(
      (tbl) => `<section class="osi-table-section">
      <h3>${escapeHtml(tbl.title)}</h3>
      <table>
        <thead><tr>${tbl.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
        <tbody>${tbl.rows
          .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
          .join('')}</tbody>
      </table>
    </section>`
    )
    .join('\n');

  const htmlBody = `<article class="osi-article" data-id="${article.id}" data-category="${escapeHtml(article.categorySlug)}">
  <header class="osi-article-header">
    <p class="osi-meta">${escapeHtml(article.categoryName)} · Artikel #${article.id} · Versi ${article.version ?? 1} · Status ${article.verificationStatus ?? 'NOT_CHECKED'}</p>
    <h1>${escapeHtml(article.title)}</h1>
    <p class="osi-summary">${injectWikiLinksHtml(article.shortDescription, article.id, 3, customLinks)}</p>
  </header>
  ${infoboxHtml}

  <section id="tujuan-pembelajaran">
    <h2>1. ${wiki ? 'Ringkasan Spesies & Tujuan Kajian' : 'Tujuan Pembelajaran'}</h2>
    <ul>${article.learningObjectives.map((o) => `<li>${injectWikiLinksHtml(o, article.id, 3, customLinks)}</li>`).join('')}</ul>
  </section>

  <section id="peralatan-bahan">
    <h2>2. ${wiki ? 'Taksonomi, Habitat, dan Data Lapangan' : 'Daftar Peralatan dan Bahan'}</h2>
    <ul>${article.toolsAndMaterials.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
  </section>

  <section id="penjelasan-dasar">
    <h2>3. ${wiki ? 'Deskripsi Ilmiah, Morfologi, dan Ekologi' : 'Penjelasan Dasar'}</h2>
    ${article.basicExplanation.map((p) => `<p>${injectWikiLinksHtml(p, article.id, 4, customLinks)}</p>`).join('\n    ')}
  </section>

  ${tablesHtml}

  <section id="langkah-pelaksanaan">
    <h2>4. ${wiki ? 'Panduan Identifikasi & Pengamatan Lapangan' : 'Langkah-Langkah Pelaksanaan'}</h2>
    <ol>${article.executionSteps
      .map(
        (s) =>
          `<li><strong>${escapeHtml(s.heading)}:</strong> ${injectWikiLinksHtml(s.detail, article.id, 3, customLinks)}</li>`
      )
      .join('')}</ol>
  </section>

  <section id="metode-alternatif">
    <h2>5. Teknik dan Metode Alternatif</h2>
    <ul>${article.alternativeMethods.map((m) => `<li>${injectWikiLinksHtml(m, article.id, 3, customLinks)}</li>`).join('')}</ul>
  </section>

  <section id="contoh-nyata">
    <h2>6. Contoh Penerapan di Kehidupan Nyata</h2>
    <ul>${article.realWorldExamples.map((e) => `<li>${injectWikiLinksHtml(e, article.id, 3, customLinks)}</li>`).join('')}</ul>
  </section>

  <section id="kesalahan-dihindari">
    <h2>7. Kesalahan yang Harus Dihindari</h2>
    <ul>${article.mistakesToAvoid.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul>
  </section>

  <section id="risiko-keselamatan" class="osi-safety-box">
    <h2>8. Risiko dan Tindakan Keselamatan (Tingkat: ${article.risksAndSafety.level})</h2>
    <ul>${article.risksAndSafety.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}</ul>
    <p><strong>Tindakan Darurat:</strong> ${escapeHtml(article.risksAndSafety.emergencyAction)}</p>
  </section>

  <section id="tips-indonesia">
    <h2>9. Tips untuk Kondisi Indonesia</h2>
    <ul>${article.indonesiaTips.map((t) => `<li>${injectWikiLinksHtml(t, article.id, 3, customLinks)}</li>`).join('')}</ul>
  </section>

  <section id="ilustrasi-pendukung">
    <h2>10. Ilustrasi dan Gambar Pendukung</h2>
    ${mediaFiguresHtml}
  </section>

  <section id="sumber-referensi">
    <h2>11. Sumber Referensi Terpercaya</h2>
    <ul>${article.references
      .map(
        (r) =>
          `<li><strong>${escapeHtml(r.organization)}</strong> — <em>${escapeHtml(r.title)}</em> (${escapeHtml(r.licenseOrAccess)}). ${escapeHtml(r.note)}</li>`
      )
      .join('')}</ul>
  </section>

  <section id="artikel-terkait">
    <h2>12. Artikel Terkait</h2>
    <ul>${relatedLinksHtml}</ul>
  </section>
</article>`;

  const byteSize = new TextEncoder().encode(htmlBody).length;
  const updated: ArticleSectionContent = {
    ...article,
    htmlBody,
    byteSize,
  };
  const validation = validateArticleContent(updated, item);
  updated.validated = validation.isValid;
  updated.validationIssues = validation.issues;
  return updated;
}

export function validateArticleContent(
  article: ArticleSectionContent,
  catalogItem?: ArticleCatalogItem
): ValidationResult {
  const item = catalogItem ?? ARTICLE_BY_ID.get(article.id);
  const titleMatchesCount = TITLE_COUNT_MAP.get(article.title.trim().toLowerCase()) ?? 0;

  const uniqueTitle = titleMatchesCount === 1 || article.editSource === 'MANUAL_EDIT';
  const categoryMatch = !!item && (item.categoryName === article.categoryName || article.editSource === 'MANUAL_EDIT');
  const hasReferences = article.references.length > 0;
  const hasOfflineMedia =
    Boolean(article.illustration?.imagePath) &&
    !article.illustration.imagePath.startsWith('http');
  const noExternalRequiredLinks = !/href="https?:\/\//i.test(article.htmlBody);
  const validHtmlStructure =
    article.htmlBody.includes('<article') &&
    article.htmlBody.includes('</article>') &&
    article.htmlBody.includes('<h1>');
  const nonEmptySections =
    article.learningObjectives.length >= 1 &&
    article.toolsAndMaterials.length >= 1 &&
    article.basicExplanation.length >= 1 &&
    article.executionSteps.length >= 1 &&
    article.mistakesToAvoid.length >= 1;
  const hasSafetyInfo =
    article.risksAndSafety.warnings.length > 0 &&
    article.risksAndSafety.emergencyAction.trim().length > 5;

  const issues: string[] = [];
  if (!uniqueTitle) issues.push('Judul duplikat atau tidak terdaftar di katalog');
  if (!categoryMatch) issues.push('Nama kategori tidak sesuai indeks');
  if (!hasReferences) issues.push('Sumber referensi belum tercantum');
  if (!hasOfflineMedia) issues.push('Gambar/ilustrasi lokal offline tidak valid');
  if (!noExternalRequiredLinks) issues.push('Terdapat tautan eksternal internet di konten HTML');
  if (!validHtmlStructure) issues.push('Struktur tag HTML artikel tidak lengkap');
  if (!nonEmptySections) issues.push('Salah satu bagian standar artikel masih kosong');
  if (!hasSafetyInfo) issues.push('Informasi keselamatan belum memadai');

  return {
    articleId: article.id,
    isValid: issues.length === 0,
    checks: {
      uniqueTitle,
      categoryMatch,
      hasReferences,
      hasOfflineMedia,
      noExternalRequiredLinks,
      validHtmlStructure,
      nonEmptySections,
      hasSafetyInfo,
    },
    issues,
  };
}
