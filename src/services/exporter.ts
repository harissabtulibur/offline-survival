import JSZip from 'jszip';
import { ARTICLE_BY_ID, ARTICLE_CATALOG, CATEGORY_STATS } from '../data/catalog';
import { CATEGORIES, PHOTO_ASSET_INFO } from '../data/categories';
import { ArticleSectionContent, BatchCheckpoint } from '../types/survival';
import { escapeHtml } from './articleEngine';

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportCatalogCsv() {
  const header = 'ID,Kategori,Judul,Deskripsi Singkat,Tingkat,Risiko,Batch,Kata Kunci\n';
  const rows = ARTICLE_CATALOG.map((a) => {
    const cells = [
      a.id,
      a.categoryName,
      a.title,
      a.summary,
      a.difficulty,
      a.riskLevel,
      String(a.batchNumber),
      a.keywords.join('; '),
    ].map((c) => `"${c.replace(/"/g, '""')}"`);
    return cells.join(',');
  }).join('\n');

  downloadBlob(
    new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' }),
    `daftar-${ARTICLE_CATALOG.length}-artikel-offline-survival-internet.csv`
  );
}

export function exportBackupJson(
  articles: Map<string, ArticleSectionContent>,
  checkpoint: BatchCheckpoint
) {
  const payload = {
    app: 'OFFLINE SURVIVAL INTERNET',
    exportedAt: new Date().toISOString(),
    checkpoint,
    articles: Array.from(articles.values()),
  };
  downloadBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    `osi-backup-checkpoint-batch-${checkpoint.lastBatchNumber}.json`
  );
}

const STANDALONE_CSS = `
:root {
  --bg: #fbf9f5;
  --surface: #f2efe9;
  --border: #e2ddd3;
  --text: #1c1917;
  --muted: #57534e;
  --accent: #14532d;
  --warn-bg: #fff7ed;
  --warn-border: #fdba74;
  --warn-text: #9a3412;
}
html.dark {
  --bg: #0f1412;
  --surface: #171e1b;
  --border: #26312c;
  --text: #f3f1ec;
  --muted: #a8a29e;
  --accent: #34d399;
  --warn-bg: #271a10;
  --warn-border: #9a3412;
  --warn-text: #fdba74;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  line-height: 1.7;
}
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
.osi-container { max-width: 960px; margin: 0 auto; padding: 24px 16px 64px; }
.osi-topbar {
  border-bottom: 1px solid var(--border);
  padding: 14px 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.osi-brand { font-family: Georgia, serif; font-weight: 700; font-size: 18px; color: var(--text); }
.osi-nav { display: flex; gap: 20px; font-size: 14px; }
.osi-btn {
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  padding: 6px 14px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}
.osi-hero { padding: 36px 0 24px; border-bottom: 1px solid var(--border); }
.osi-hero h1 { font-family: Georgia, serif; font-size: clamp(28px, 4vw, 42px); margin: 0 0 8px; }
.osi-tagline { color: var(--muted); font-size: 15px; margin: 0 0 20px; }
.osi-search-input {
  width: 100%;
  padding: 14px 16px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  border-radius: 8px;
  font-size: 16px;
}
.osi-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; margin-top: 24px; }
.osi-card { border: 1px solid var(--border); background: var(--surface); padding: 16px; border-radius: 8px; }
.osi-meta { font-size: 12px; color: var(--muted); margin: 0 0 6px; font-family: ui-monospace, monospace; }
.osi-article { max-width: 72ch; margin: 0 auto; }
.osi-article h1 { font-family: Georgia, serif; font-size: 32px; line-height: 1.25; margin: 8px 0 12px; }
.osi-article h2 { font-family: Georgia, serif; font-size: 20px; margin: 28px 0 10px; border-bottom: 1px solid var(--border); padding-bottom: 4px; }
.osi-safety-box { background: var(--warn-bg); border: 1px solid var(--warn-border); color: var(--warn-text); padding: 16px 20px; border-radius: 8px; margin: 24px 0; }
.osi-article img { max-width: 100%; border-radius: 8px; border: 1px solid var(--border); }
figcaption { font-size: 12px; color: var(--muted); margin-top: 6px; }
.osi-wiki-link { color: var(--accent); text-decoration: underline; text-decoration-style: dotted; text-underline-offset: 3px; }
.osi-wiki-infobox {
  border: 1px solid var(--border);
  background: var(--surface);
  border-radius: 10px;
  padding: 14px;
  margin: 18px 0 24px;
}
.osi-infobox-title { font-family: Georgia, serif; font-size: 18px; font-weight: 700; }
.osi-infobox-latin { font-size: 14px; color: var(--muted); margin-bottom: 10px; }
.osi-wiki-infobox table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 8px; }
.osi-wiki-infobox th, .osi-wiki-infobox td { text-align: left; padding: 6px 8px; border-top: 1px solid var(--border); vertical-align: top; }
.osi-wiki-infobox th { width: 120px; color: var(--muted); font-weight: 600; }
`;

const STANDALONE_THEME_JS = `
(function(){
  var saved = localStorage.getItem('osi_theme');
  if (saved === 'dark') document.documentElement.classList.add('dark');
  window.osiToggleTheme = function(){
    var isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('osi_theme', isDark ? 'dark' : 'light');
  };
})();
`;

const STANDALONE_SEARCH_JS = `
(function(){
  window.osiInitSearch = function(articles, basePath){
    var input = document.getElementById('osi-search-box');
    var select = document.getElementById('osi-cat-filter');
    var out = document.getElementById('osi-search-results');
    if(!input || !out) return;
    function render(){
      var q = (input.value || '').toLowerCase().trim();
      var cat = select ? select.value : 'all';
      var words = q ? q.split(/\\s+/) : [];
      var matches = articles.filter(function(a){
        if(cat !== 'all' && String(a.categoryId) !== cat) return false;
        if(!words.length) return true;
        var hay = (a.id + ' ' + a.title + ' ' + a.categoryName + ' ' + a.summary + ' ' + (a.keywords||[]).join(' ')).toLowerCase();
        return words.every(function(w){ return hay.indexOf(w) !== -1; });
      }).slice(0, 80);
      out.innerHTML = matches.map(function(a){
        var href = a.generated ? basePath + 'articles/article-' + a.id + '.html' : '#';
        var status = a.generated ? 'Tersedia Offline' : 'Katalog (Belum Digenerasi)';
        return '<div class="osi-card"><p class="osi-meta">#' + a.id + ' · ' + a.categoryName + ' · ' + status + '</p>' +
          '<h3 style="margin:0 0 6px;font-size:16px;">' + (a.generated ? '<a href="' + href + '">' + a.title + '</a>' : a.title) + '</h3>' +
          '<p style="margin:0;font-size:14px;color:var(--muted);">' + a.summary + '</p></div>';
      }).join('');
    }
    input.addEventListener('input', render);
    if(select) select.addEventListener('change', render);
    render();
  };
})();
`;

function wrapStandalonePage(
  title: string,
  bodyHtml: string,
  depthPrefix: string,
  extraScript = ''
): string {
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — OFFLINE SURVIVAL INTERNET</title>
  <link rel="stylesheet" href="${depthPrefix}assets/css/style.css" />
  <script src="${depthPrefix}assets/js/theme.js"></script>
</head>
<body>
  <header class="osi-topbar">
    <a class="osi-brand" href="${depthPrefix}index.html">OFFLINE SURVIVAL INTERNET</a>
    <nav class="osi-nav">
      <a href="${depthPrefix}index.html">Beranda</a>
      <a href="${depthPrefix}categories.html">${CATEGORIES.length} Kategori</a>
      <a href="${depthPrefix}search.html">Pencarian</a>
      <a href="${depthPrefix}about.html">Tentang</a>
    </nav>
    <button class="osi-btn" onclick="osiToggleTheme()">Mode Gelap / Terang</button>
  </header>
  <main class="osi-container">
    ${bodyHtml}
  </main>
  ${extraScript}
</body>
</html>`;
}

export async function exportStandaloneOfflineZip(
  articlesMap: Map<string, ArticleSectionContent>,
  checkpoint: BatchCheckpoint,
  onProgress?: (pct: number, msg: string) => void
) {
  const zip = new JSZip();
  const root = zip.folder('OFFLINE_SURVIVAL_INTERNET')!;

  onProgress?.(5, 'Menyiapkan aset CSS, JS, dan ikon lokal...');
  root.file('assets/css/style.css', STANDALONE_CSS);
  root.file('assets/js/theme.js', STANDALONE_THEME_JS);
  root.file('assets/js/search.js', STANDALONE_SEARCH_JS);
  root.file(
    'assets/icons/logo.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#14532d"/><path d="M32 14l14 14-14 22-14-22z" fill="#fbf9f5"/></svg>`
  );

  // Fetch all local bundled images (photos + SVG plates) so ZIP has complete offline image files
  const uniqueImages = Array.from(
    new Set([...Object.keys(PHOTO_ASSET_INFO), ...CATEGORIES.map((c) => c.localImage)])
  );
  onProgress?.(15, `Mengemas seluruh gambar lokal offline (${uniqueImages.length} aset)...`);
  const imageSourcesManifest: Record<
    string,
    {
      path: string;
      origin?: string;
      imageType?: string;
      creator?: string;
      license: string;
      source: string;
      usageNote?: string;
    }
  > = {};
  for (const imgPath of uniqueImages) {
    const filename = imgPath.split('/').pop()!;
    const photoMeta = PHOTO_ASSET_INFO[imgPath];
    const matchingCat = CATEGORIES.find((c) => c.localImage === imgPath);
    imageSourcesManifest[filename] = {
      path: `assets/images/${filename}`,
      origin: photoMeta?.origin ?? 'Diagram Skematis SVG',
      imageType: photoMeta?.imageType ?? 'DIAGRAM',
      creator: photoMeta?.creator ?? 'Tim Diagram Teknis OSI',
      license: photoMeta?.license ?? matchingCat?.imageLicense ?? 'CC0 1.0 Public Domain',
      source: photoMeta?.source ?? matchingCat?.imageSource ?? 'Aset Dokumentasi Lapangan OFFLINE SURVIVAL INTERNET',
      usageNote: photoMeta?.usageNote ?? 'Diagram skematis kategori (bukan foto spesies).',
    };
    try {
      const resp = await fetch(imgPath);
      if (resp.ok) {
        const buf = await resp.arrayBuffer();
        root.file(`assets/images/${filename}`, buf);
      }
    } catch {
      // Skip if unavailable in headless test
    }
  }

  onProgress?.(30, 'Menyusun database JSON & progress checkpoint...');
  const lightweightCatalog = ARTICLE_CATALOG.map((item) => ({
    ...item,
    generated: articlesMap.has(item.id),
  }));

  root.file(
    'data/manifest.json',
    JSON.stringify(
      {
        name: 'OFFLINE SURVIVAL INTERNET',
        tagline: 'Your Knowledge. Always Available.',
        language: 'id',
        totalCategories: CATEGORIES.length,
        totalCatalogArticles: ARTICLE_CATALOG.length,
        generatedArticlesCount: articlesMap.size,
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    )
  );
  root.file('data/categories.json', JSON.stringify(CATEGORIES, null, 2));
  root.file('data/articles.json', JSON.stringify(lightweightCatalog, null, 2));
  root.file('data/image-sources.json', JSON.stringify(imageSourcesManifest, null, 2));
  root.file('progress/generation-progress.json', JSON.stringify(checkpoint, null, 2));
  root.file(
    'progress/completed-articles.json',
    JSON.stringify(checkpoint.completedIds, null, 2)
  );

  // Build category folders
  onProgress?.(45, `Membuat ${CATEGORIES.length} folder kategori...`);
  for (const cat of CATEGORIES) {
    const items = CATEGORY_STATS.get(cat.id)?.items ?? [];
    const listHtml = items
      .map((a) => {
        const isGen = articlesMap.has(a.id);
        return `<div class="osi-card"><p class="osi-meta">#${a.id} · ${a.difficulty} · Risiko ${a.riskLevel}</p><h3 style="margin:0 0 6px;font-size:16px;">${
          isGen
            ? `<a href="../../articles/article-${a.id}.html">${escapeHtml(a.title)}</a>`
            : `${escapeHtml(a.title)} (Belum digenerasi)`
        }</h3><p style="margin:0;font-size:14px;color:var(--muted);">${escapeHtml(a.summary)}</p></div>`;
      })
      .join('\n');

    root.file(
      `categories/${cat.slug}/index.html`,
      wrapStandalonePage(
        cat.name,
        `<p class="osi-meta"><a href="../../categories.html">← Semua ${CATEGORIES.length} Kategori</a></p>
        <h1>${cat.id}. ${escapeHtml(cat.name)}</h1>
        <p>${escapeHtml(cat.description)}</p>
        <div class="osi-grid">${listHtml}</div>`,
        '../../'
      )
    );
  }

  // Build individual article HTML files
  onProgress?.(60, `Menulis ${articlesMap.size} artikel HTML offline...`);
  const generatedList = Array.from(articlesMap.values()).sort(
    (a, b) => parseInt(a.id, 10) - parseInt(b.id, 10)
  );
  for (let i = 0; i < generatedList.length; i++) {
    const art = generatedList[i];
    const numId = parseInt(art.id, 10);
    const prevId = numId > 1 ? String(numId - 1).padStart(4, '0') : null;
    const nextId = numId < ARTICLE_CATALOG.length ? String(numId + 1).padStart(4, '0') : null;

    const navButtons = `<div style="display:flex;justify-content:space-between;margin-top:32px;padding-top:16px;border-top:1px solid var(--border);gap:12px;flex-wrap:wrap;">
      <a class="osi-btn" href="../categories/${escapeHtml(art.categorySlug)}/index.html">← Kategori ${escapeHtml(art.categoryName)}</a>
      <div style="display:flex;gap:8px;">
        ${prevId && articlesMap.has(prevId) ? `<a class="osi-btn" href="article-${prevId}.html">← #${prevId}</a>` : ''}
        ${nextId && articlesMap.has(nextId) ? `<a class="osi-btn" href="article-${nextId}.html">#${nextId} →</a>` : ''}
      </div>
    </div>`;

    root.file(
      `articles/article-${art.id}.html`,
      wrapStandalonePage(art.title, art.htmlBody + navButtons, '../')
    );
  }

  // index.html, categories.html, search.html, about.html
  onProgress?.(85, 'Menyusun halaman utama, pencarian, dan direktori...');
  const catCards = CATEGORIES.map((c) => {
    const cnt = CATEGORY_STATS.get(c.id)?.count ?? 30;
    return `<div class="osi-card"><p class="osi-meta">Kategori ${c.id} · ${cnt} Artikel</p><h3 style="margin:0 0 6px;font-size:16px;"><a href="categories/${c.slug}/index.html">${escapeHtml(c.name)}</a></h3><p style="margin:0;font-size:13px;color:var(--muted);">${escapeHtml(c.description)}</p></div>`;
  }).join('\n');

  const inlineSearchPayload = `<script src="assets/js/search.js"></script><script>osiInitSearch(${JSON.stringify(
    lightweightCatalog.map((a) => ({
      id: a.id,
      categoryId: a.categoryId,
      categoryName: a.categoryName,
      title: a.title,
      summary: a.summary,
      keywords: a.keywords,
      generated: a.generated,
    }))
  )}, "");</script>`;

  const catOptions = CATEGORIES.map(
    (c) => `<option value="${c.id}">${c.id}. ${escapeHtml(c.name)}</option>`
  ).join('');

  root.file(
    'index.html',
    wrapStandalonePage(
      'Beranda',
      `<section class="osi-hero">
        <p class="osi-meta">PERPUSTAKAAN PENGETAHUAN OFFLINE · ${articlesMap.size} / ${ARTICLE_CATALOG.length.toLocaleString('id-ID')} ARTIKEL TERSEDIA · STATUS: OFFLINE LOKAL</p>
        <h1>OFFLINE SURVIVAL INTERNET</h1>
        <p class="osi-tagline">Your Knowledge. Always Available. — Referensi praktis ${CATEGORIES.length} kategori untuk Indonesia &amp; wilayah tropis.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <input id="osi-search-box" class="osi-search-input" style="flex:1;min-width:240px;" placeholder="Cari judul, kata kunci, atau nomor artikel (misal: biosand, oralit, panel surya)..." />
          <select id="osi-cat-filter" class="osi-btn" style="padding:12px;">
            <option value="all">Semua ${CATEGORIES.length} Kategori</option>
            ${catOptions}
          </select>
        </div>
      </section>
      <section style="margin-top:28px;">
        <h2>Hasil Pencarian Cepat &amp; Katalog</h2>
        <div id="osi-search-results" class="osi-grid"></div>
      </section>`,
      '',
      inlineSearchPayload
    )
  );

  root.file(
    'categories.html',
    wrapStandalonePage(
      `${CATEGORIES.length} Kategori Pengetahuan`,
      `<h1>${CATEGORIES.length} Kategori Pengetahuan Survival &amp; Ensiklopedia Flora-Fauna</h1>
      <p>Total ${ARTICLE_CATALOG.length.toLocaleString('id-ID')} judul artikel terorganisir menjadi ${CATEGORIES.length} kategori (30 artikel per kategori survival dan 60 artikel per kategori Wikipedia Flora/Fauna).</p>
      <div class="osi-grid">${catCards}</div>`,
      ''
    )
  );

  root.file(
    'search.html',
    wrapStandalonePage(
      'Mesin Pencari Offline',
      `<h1>Pencarian Offline</h1>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:20px;">
        <input id="osi-search-box" class="osi-search-input" style="flex:1;min-width:240px;" placeholder="Ketik kata kunci pencarian offline..." />
        <select id="osi-cat-filter" class="osi-btn" style="padding:12px;">
          <option value="all">Semua Kategori</option>
          ${catOptions}
        </select>
      </div>
      <div id="osi-search-results" class="osi-grid"></div>`,
      '',
      inlineSearchPayload
    )
  );

  root.file(
    'about.html',
    wrapStandalonePage(
      'Tentang Proyek',
      `<h1>Tentang OFFLINE SURVIVAL INTERNET</h1>
      <p>Arsip ensiklopedia pengetahuan praktis berbahasa Indonesia yang dirancang untuk tetap dapat diakses secara penuh tanpa koneksi internet, tanpa server, dan tanpa ketergantungan layanan eksternal.</p>
      <p><strong>Status Paket Saat Ekspor:</strong> ${articlesMap.size} dari ${ARTICLE_CATALOG.length.toLocaleString('id-ID')} artikel penuh telah dibuat dan divalidasi (${checkpoint.completedCategoryIds.length} dari ${CATEGORIES.length} kategori lengkap).</p>
      <p><strong>Sumber Referensi Utama:</strong> WHO, UNICEF, FAO, IFRC, FEMA, USGS, NOAA, BNPB, BMKG, Kemenkes RI, BRIN, OpenStax, dan Wikimedia (CC0/Public Domain).</p>`,
      ''
    )
  );

  onProgress?.(95, 'Mengompres arsip ZIP...');
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  onProgress?.(100, 'Selesai!');
  downloadBlob(
    blob,
    `OFFLINE_SURVIVAL_INTERNET_${articlesMap.size}_of_${ARTICLE_CATALOG.length}.zip`
  );
}
