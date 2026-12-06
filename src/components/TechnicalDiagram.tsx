import React from 'react';
import { DiagramType } from '../types/survival';

interface TechnicalDiagramProps {
  type: DiagramType;
  title: string;
}

export const TechnicalDiagram: React.FC<TechnicalDiagramProps> = ({ type, title }) => {
  return (
    <figure className="my-6 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/70 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-4 pb-3 mb-4 border-b border-stone-200 dark:border-stone-800">
        <span className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Diagram Teknis Offline (SVG Lokal)
        </span>
        <span className="text-xs text-stone-500 dark:text-stone-400">
          CC0 · Bebas Ketergantungan Internet
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        {type === 'water-filter' && (
          <svg viewBox="0 0 640 280" className="w-full max-w-2xl mx-auto h-auto text-stone-800 dark:text-stone-200" role="img" aria-label={`Diagram ${title}`}>
            <rect x="140" y="24" width="200" height="220" rx="8" fill="none" stroke="currentColor" strokeWidth="2.5" />
            <rect x="144" y="34" width="192" height="32" fill="#0ea5e9" fillOpacity="0.2" />
            <rect x="144" y="66" width="192" height="58" fill="#d6b478" fillOpacity="0.45" />
            <rect x="144" y="124" width="192" height="44" fill="#334155" fillOpacity="0.7" />
            <rect x="144" y="168" width="192" height="36" fill="#94a3b8" fillOpacity="0.45" />
            <rect x="144" y="204" width="192" height="36" fill="#64748b" fillOpacity="0.55" />
            <path d="M340 222 H410 V140 H445" fill="none" stroke="#0284c7" strokeWidth="4" />
            <circle cx="445" cy="215" r="22" fill="#0ea5e9" fillOpacity="0.25" stroke="#0284c7" strokeWidth="2" />
            <text x="240" y="54" textAnchor="middle" fontSize="12" fill="currentColor" fontWeight="600">Air Baku + Biofilm</text>
            <text x="240" y="99" textAnchor="middle" fontSize="12" fill="currentColor" fontWeight="600">Pasir Halus (30–40 cm)</text>
            <text x="240" y="150" textAnchor="middle" fontSize="12" fill="#f8fafc" fontWeight="600">Karbon Aktif Tempurung</text>
            <text x="240" y="190" textAnchor="middle" fontSize="12" fill="currentColor" fontWeight="600">Kerikil Halus</text>
            <text x="240" y="226" textAnchor="middle" fontSize="12" fill="currentColor" fontWeight="600">Batu Dasar Penahan</text>
            <text x="480" y="144" fontSize="12" fill="currentColor" fontWeight="600">Pipa Keluar</text>
            <text x="480" y="162" fontSize="11" fill="currentColor" opacity="0.8">Wajib rebus / klorin</text>
            <text x="480" y="177" fontSize="11" fill="currentColor" opacity="0.8">sebelum diminum</text>
          </svg>
        )}

        {type === 'rain-harvest' && (
          <svg viewBox="0 0 640 260" className="w-full max-w-2xl mx-auto h-auto text-stone-800 dark:text-stone-200" role="img" aria-label={`Diagram ${title}`}>
            <polygon points="40,100 260,30 260,100" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="2.5" />
            <path d="M260 100 L290 100 L290 155" fill="none" stroke="#0284c7" strokeWidth="4" />
            <rect x="275" y="155" width="30" height="70" rx="4" fill="#d97706" fillOpacity="0.25" stroke="#d97706" strokeWidth="2" />
            <path d="M290 135 H390 V150" fill="none" stroke="#0284c7" strokeWidth="4" />
            <rect x="360" y="150" width="140" height="90" rx="8" fill="#0ea5e9" fillOpacity="0.18" stroke="currentColor" strokeWidth="2.5" />
            <text x="165" y="88" textAnchor="middle" fontSize="12" fill="currentColor" fontWeight="600">Atap Penangkap Hujan</text>
            <text x="225" y="195" textAnchor="end" fontSize="12" fill="currentColor" fontWeight="600">First-Flush</text>
            <text x="225" y="210" textAnchor="end" fontSize="11" fill="currentColor" opacity="0.8">(Buang 10–15 mnt awal)</text>
            <text x="430" y="192" textAnchor="middle" fontSize="13" fill="currentColor" fontWeight="600">Tandon Tertutup</text>
            <text x="430" y="210" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.8">Kasa Anti Nyamuk</text>
          </svg>
        )}

        {type === 'solar-wiring' && (
          <svg viewBox="0 0 640 260" className="w-full max-w-2xl mx-auto h-auto text-stone-800 dark:text-stone-200" role="img" aria-label={`Diagram ${title}`}>
            <rect x="30" y="55" width="120" height="90" rx="6" fill="#1e3a8a" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" />
            <line x1="30" y1="85" x2="150" y2="85" stroke="currentColor" strokeOpacity="0.4" />
            <line x1="30" y1="115" x2="150" y2="115" stroke="currentColor" strokeOpacity="0.4" />
            <line x1="70" y1="55" x2="70" y2="145" stroke="currentColor" strokeOpacity="0.4" />
            <line x1="110" y1="55" x2="110" y2="145" stroke="currentColor" strokeOpacity="0.4" />
            <text x="90" y="168" textAnchor="middle" fontSize="12" fill="currentColor" fontWeight="600">Panel Surya (PV)</text>

            <rect x="240" y="55" width="140" height="90" rx="8" fill="#047857" fillOpacity="0.2" stroke="currentColor" strokeWidth="2" />
            <text x="310" y="95" textAnchor="middle" fontSize="13" fill="currentColor" fontWeight="700">SCC MPPT/PWM</text>
            <text x="310" y="114" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.85">Pasang Aki Dulu!</text>

            <rect x="460" y="55" width="140" height="90" rx="8" fill="#d97706" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" />
            <text x="530" y="95" textAnchor="middle" fontSize="13" fill="currentColor" fontWeight="700">Beban DC 12V</text>
            <text x="530" y="114" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.85">Lampu, Radio, USB</text>

            <rect x="240" y="185" width="140" height="55" rx="6" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="2" />
            <text x="310" y="216" textAnchor="middle" fontSize="13" fill="currentColor" fontWeight="700">Aki 12V + Sekring</text>

            <line x1="150" y1="85" x2="240" y2="85" stroke="#dc2626" strokeWidth="3" />
            <line x1="150" y1="115" x2="240" y2="115" stroke="currentColor" strokeWidth="2.5" />
            <line x1="380" y1="100" x2="460" y2="100" stroke="#dc2626" strokeWidth="3" />
            <line x1="285" y1="145" x2="285" y2="185" stroke="#dc2626" strokeWidth="3" />
            <line x1="335" y1="145" x2="335" y2="185" stroke="currentColor" strokeWidth="2.5" />
            <rect x="275" y="156" width="20" height="14" rx="2" fill="#dc2626" />
            <text x="268" y="167" textAnchor="end" fontSize="10" fill="#dc2626" fontWeight="700">FUSE</text>
          </svg>
        )}

        {type === 'first-aid' && (
          <svg viewBox="0 0 640 250" className="w-full max-w-2xl mx-auto h-auto text-stone-800 dark:text-stone-200" role="img" aria-label={`Diagram ${title}`}>
            <rect x="30" y="30" width="175" height="185" rx="8" fill="currentColor" fillOpacity="0.05" stroke="currentColor" strokeWidth="1.5" />
            <text x="118" y="58" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">1. D-R-A-B-C</text>
            <text x="48" y="88" fontSize="12" fill="currentColor">D : Danger (Aman Lokasi)</text>
            <text x="48" y="112" fontSize="12" fill="currentColor">R : Response (Sadar/AVPU)</text>
            <text x="48" y="136" fontSize="12" fill="currentColor">A : Airway (Jalan Napas)</text>
            <text x="48" y="160" fontSize="12" fill="currentColor">B : Breathing (Napas)</text>
            <text x="48" y="184" fontSize="12" fill="currentColor">C : Circulation (Perdarahan)</text>

            <rect x="232" y="30" width="175" height="185" rx="8" fill="#dc2626" fillOpacity="0.08" stroke="#dc2626" strokeWidth="1.5" />
            <text x="320" y="58" textAnchor="middle" fontSize="13" fontWeight="700" fill="#dc2626">2. Hentikan Darah</text>
            <circle cx="320" cy="112" r="28" fill="none" stroke="#dc2626" strokeWidth="2.5" />
            <path d="M320 96 V128 M304 112 H336" stroke="#dc2626" strokeWidth="4" />
            <text x="320" y="164" textAnchor="middle" fontSize="12" fill="currentColor">Tekan langsung kain bersih</text>
            <text x="320" y="184" textAnchor="middle" fontSize="12" fill="currentColor">Jaga suhu korban hangat</text>

            <rect x="434" y="30" width="175" height="185" rx="8" fill="#15803d" fillOpacity="0.08" stroke="#15803d" strokeWidth="1.5" />
            <text x="522" y="58" textAnchor="middle" fontSize="13" fontWeight="700" fill="#15803d">3. Catat & Rujuk</text>
            <text x="452" y="96" fontSize="12" fill="currentColor">• Jam kejadian & tindakan</text>
            <text x="452" y="122" fontSize="12" fill="currentColor">• Nadi & laju napas</text>
            <text x="452" y="148" fontSize="12" fill="currentColor">• Jam pasang torniket</text>
            <text x="452" y="174" fontSize="12" fill="currentColor">• Segera rujuk ke medis</text>
          </svg>
        )}

        {type === 'shelter-frame' && (
          <svg viewBox="0 0 640 250" className="w-full max-w-2xl mx-auto h-auto text-stone-800 dark:text-stone-200" role="img" aria-label={`Diagram ${title}`}>
            <line x1="60" y1="210" x2="580" y2="210" stroke="currentColor" strokeWidth="2" />
            <line x1="160" y1="210" x2="320" y2="60" stroke="#78350f" strokeWidth="6" />
            <line x1="480" y1="210" x2="320" y2="60" stroke="#78350f" strokeWidth="6" />
            <line x1="215" y1="160" x2="425" y2="160" stroke="#15803d" strokeWidth="5" />
            <path d="M135 210 L155 225 L175 210" fill="none" stroke="#0284c7" strokeWidth="2.5" />
            <path d="M465 210 L485 225 L505 210" fill="none" stroke="#0284c7" strokeWidth="2.5" />
            <text x="320" y="42" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">Tali Punggungan (Ridgeline) & Ikatan Silang</text>
            <text x="320" y="148" textAnchor="middle" fontSize="12" fontWeight="600" fill="#15803d">Lantai Terangkat 40 cm (Bebas Lembap & Lintah)</text>
            <text x="155" y="242" textAnchor="middle" fontSize="11" fill="#0284c7">Parit Drainase</text>
            <text x="485" y="242" textAnchor="middle" fontSize="11" fill="#0284c7">Parit Drainase</text>
          </svg>
        )}

        {type === 'radio-antenna' && (
          <svg viewBox="0 0 640 250" className="w-full max-w-2xl mx-auto h-auto text-stone-800 dark:text-stone-200" role="img" aria-label={`Diagram ${title}`}>
            <line x1="320" y1="30" x2="320" y2="170" stroke="currentColor" strokeWidth="3" />
            <line x1="120" y1="55" x2="520" y2="55" stroke="#0284c7" strokeWidth="4" strokeDasharray="6 4" />
            <circle cx="320" cy="55" r="8" fill="#dc2626" />
            <rect x="275" y="170" width="90" height="50" rx="6" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="2" />
            <text x="320" y="200" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">Radio / HT</text>
            <text x="220" y="42" textAnchor="middle" fontSize="12" fill="currentColor">Lengan ¼ λ</text>
            <text x="420" y="42" textAnchor="middle" fontSize="12" fill="currentColor">Lengan ¼ λ</text>
            <text x="320" y="240" textAnchor="middle" fontSize="12" fill="currentColor">Panjang Total Antena Dipole (m) = 142.5 / Frekuensi (MHz)</text>
          </svg>
        )}

        {type === 'compass-nav' && (
          <svg viewBox="0 0 640 250" className="w-full max-w-2xl mx-auto h-auto text-stone-800 dark:text-stone-200" role="img" aria-label={`Diagram ${title}`}>
            <circle cx="200" cy="125" r="82" fill="none" stroke="currentColor" strokeWidth="2.5" />
            <polygon points="200,52 212,125 200,115 188,125" fill="#dc2626" />
            <polygon points="200,198 212,125 200,135 188,125" fill="currentColor" fillOpacity="0.35" />
            <text x="200" y="34" textAnchor="middle" fontSize="13" fontWeight="700" fill="#dc2626">U (0°)</text>
            <text x="296" y="130" fontSize="13" fontWeight="700" fill="currentColor">T (90°)</text>
            <text x="200" y="228" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">S (180°)</text>
            <text x="104" y="130" textAnchor="end" fontSize="13" fontWeight="700" fill="currentColor">B (270°)</text>
            <text x="370" y="88" fontSize="13" fontWeight="700" fill="currentColor">Rumus Azimuth Balik:</text>
            <text x="370" y="114" fontSize="12" fill="currentColor">• Jika Azimuth &lt; 180° → Tambah 180°</text>
            <text x="370" y="138" fontSize="12" fill="currentColor">• Jika Azimuth ≥ 180° → Kurang 180°</text>
            <text x="370" y="168" fontSize="12" fill="currentColor" opacity="0.8">Jauhkan kompas ≥ 1 m dari logam/HP</text>
          </svg>
        )}

        {(type === 'sanitation-pit' || type === 'food-dehydrator' || type === 'agro-contour' || type === 'fire-stove' || type === 'ecology-cycle') && (
          <svg viewBox="0 0 640 240" className="w-full max-w-2xl mx-auto h-auto text-stone-800 dark:text-stone-200" role="img" aria-label={`Diagram ${title}`}>
            <rect x="40" y="35" width="160" height="165" rx="8" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeWidth="2" />
            <text x="120" y="85" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">1. Persiapan</text>
            <text x="120" y="112" textAnchor="middle" fontSize="11" fill="currentColor">Material Lokal</text>
            <text x="120" y="130" textAnchor="middle" fontSize="11" fill="currentColor">& Zona Aman</text>
            <path d="M205 118 H235" stroke="currentColor" strokeWidth="2.5" markerEnd="url(#arrow)" />

            <rect x="240" y="35" width="160" height="165" rx="8" fill="#15803d" fillOpacity="0.1" stroke="#15803d" strokeWidth="2" />
            <text x="320" y="85" textAnchor="middle" fontSize="13" fontWeight="700" fill="#15803d">2. Proses Inti</text>
            <text x="320" y="112" textAnchor="middle" fontSize="11" fill="currentColor">Sirkulasi / Aliran</text>
            <text x="320" y="130" textAnchor="middle" fontSize="11" fill="currentColor">& Kontrol Mutu</text>
            <path d="M405 118 H435" stroke="currentColor" strokeWidth="2.5" />

            <rect x="440" y="35" width="160" height="165" rx="8" fill="#0284c7" fillOpacity="0.1" stroke="#0284c7" strokeWidth="2" />
            <text x="520" y="85" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0284c7">3. Hasil & Rawat</text>
            <text x="520" y="112" textAnchor="middle" fontSize="11" fill="currentColor">Higienis, Awet</text>
            <text x="520" y="130" textAnchor="middle" fontSize="11" fill="currentColor">& Siklus Berkelanjutan</text>
          </svg>
        )}
      </div>

      <figcaption className="mt-3 text-xs text-stone-600 dark:text-stone-400">
        Skema Referensi: {title} — Disimpan secara lokal di dalam berkas aplikasi untuk pembacaan tanpa internet.
      </figcaption>
    </figure>
  );
};
