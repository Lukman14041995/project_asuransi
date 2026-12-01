/**
 * Laporan naratif Survey Report + Risk Grading (PDF via dialog cetak browser).
 *
 * Port dari `buildReport()` / `buildRiskGradingReport()` / `_printGeneratedDoc()`
 * pada prototipe `src/public/Surver_Report__Revisi_Terbaru.html`
 * (SURVEY_HTML_B64, revisi terbaru) — poin review #9: hasil unduhan harus
 * menggambarkan isi form lengkap, baik isian biasa maupun catatan/essay.
 */
import { bandLabelOfScore, computeGradeScores, type GradeInputs, type GradeResult } from '../shared';
import type { Survey } from '../api/types';
import { GRADE_SECTION_META, GRADE_SECTION_ORDER } from './gradeSections';
import {
  ARAH_OPTIONS,
  DETEKTOR_DETAIL_FIELDS,
  GU_GROUPS,
  HIDRAN_DETAIL_FIELDS,
  OCC_BLOCKS,
  SPRINKLER_DETAIL_FIELDS,
  fieldValueLabel,
  isFieldVisible,
  type FieldDef,
} from './surveyForm';
import {
  C_KELAS_OPTIONS,
  C_PENALTY_OPTIONS,
  EX_KONDISI_OPTIONS,
  LE_JML_BANGUNAN_OPTIONS,
  LE_PEMISAH_OPTIONS,
  LOSS_KATEGORI_OPTIONS,
  M_CHECKLIST_ITEMS,
  M_IMPROVEMENT_OPTIONS,
  M_KLAIM_OPTIONS,
  M_REKOMENDASI_OPTIONS,
  NH_FLOOD_CRITERIA,
  NH_PETIR_OPTIONS,
  O_KIMIA_OPTIONS,
  OP_ADA_OPTIONS,
  P_APAR_OPTIONS,
  P_COMPONENT_OPTIONS,
  P_DAMKAR_OPTIONS,
  P_HIDRAN_OPTIONS,
} from './gradeOptions';
import { formatRp } from './format';
import { uploadFieldLabel } from './uploadFields';
import type { OccBreakdownItem } from './occBreakdown';
import coverSurveyDataUrl from '../assets/cover-survey.b64';
import backgroundSurveyDataUrl from '../assets/background-survey.b64';

export interface SurveyReportInput {
  info: {
    tertanggung: string;
    merk: string;
    alamat: string;
    kota: string;
    kodePos: string;
    gps: string;
    surveyDate: string;
    pelaksana: string;
    marketing: string;
    /** ID surveyor dari sesi login — opsional, dipakai caller bila perlu. */
    soId?: string;
    tsi: string;
    pic: string;
  };
  general: Record<string, string>;
  spJenis: string;
  special: Record<string, string>;
  upNotes: string;
  /** Nama file lampiran per bucket + foto tembakau 8.1–8.4. */
  uploadNames: string[];
  /**
   * Pratinjau gambar lampiran untuk PDF — key = nama file persis seperti pada
   * `uploadNames`, value = URL gambar (object URL dari File di wizard,
   * presigned URL dari storage pada halaman detail).
   */
  attachmentPreviews?: Record<string, string>;
  /**
   * Label field asal per nama file (opsional) — dipakai wizard yang masih
   * memegang file lokal (namanya belum mengikuti pola SD_<field>_<ts>).
   * Bila kosong, label diparsing dari nama file (uploadFieldLabel).
   */
  attachmentFields?: Record<string, string>;
  mAnswers: Record<string, string>;
  mKlaim: string;
  mImprovement: string;
  mRekomendasi: string;
  cKelas: string;
  cSandwich: string;
  cAcp: string;
  pApar: string;
  pHidran: string;
  pDetektor: string;
  pSprinkler: string;
  pDamkar: string;
  exKondisi: string;
  nhPetir: string;
  lePemisah: string;
  leJmlBangunan: string;
  gradeNotes: Record<string, string>;
  lossRows: Array<{ kategori: string; tanggal: string; cause: string; amount: string }>;
  claimRingkasan: string;
  occItem: OccBreakdownItem | null;
  occupancyDesc: string;
  facilities: Array<{ nama: string; arah: string; jarak: string }>;
  nhFlood: Record<string, string>;
  finalNotes: string;
  gempaZone: string;
  result: GradeResult;
}

// ---------------- helper ----------------

type Pair = [string, string];

const esc = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '\u0026amp;')
    .replace(/</g, '\u0026lt;')
    .replace(/>/g, '\u0026gt;');

/** esc + aman untuk atribut HTML (ikut meng-escape tanda kutip). */
const escAttr = (value: unknown): string => esc(value).replace(/"/g, '&quot;');

/** nilai yes/no → label Ya/Tidak; kosong → ''. */
function yn(value: string): string {
  if (value === 'yes') return 'Ya';
  if (value === 'no') return 'Tidak';
  return value ?? '';
}

function optLabel(options: Array<{ value: string; label: string }> | undefined, value: string): string {
  if (!value) return '';
  return options?.find((o) => o.value === value)?.label ?? value;
}

/** Tampilkan nilai atau penanda belum diisi. */
function filled(value: string): string {
  const v = (value ?? '').trim();
  return v === '' ? 'Belum dijawab' : v;
}

/** Baris dari deskcriptor field (hanya field yang tampil sesuai showWhen). */
function fieldRows(fields: FieldDef[], values: Record<string, string>): Pair[] {
  return fields
    .filter((f) => f.type !== 'heading' && f.type !== 'notice' && isFieldVisible(f, values))
    .map((f) => [f.label, fieldValueLabel(f, values[f.key] ?? '') || 'Belum dijawab'] as Pair);
}

function pairsTable(rows: Pair[]): string {
  return `<table class="data-table">${rows
    .map(([k, v]) => `<tr><td class="k">${esc(k)}</td><td>${esc(v)}</td></tr>`)
    .join('')}</table>`;
}

function section(title: string, rows: Pair[], extra = '', id?: string): string {
  const body = rows.length ? pairsTable(rows) : '<p><i>Belum diisi.</i></p>';
  const attr = id ? ` id="${escAttr(id)}"` : '';
  return `<h2${attr}>${esc(title)}</h2>${body}${extra}`;
}

/** Blok essay/catatan (harus ikut tercetak — poin review #9). */
function essay(label: string, value: string, keepTogether = false): string {
  const v = (value ?? '').trim();
  const style = keepTogether || v.length < 220 ? ' style="break-inside:avoid;page-break-inside:avoid"' : '';
  return v
    ? `<p class="essay"${style}><b>${esc(label)}:</b> ${esc(v)}</p>`
    : `<p class="essay"${style}><i>${esc(label)}: belum diisi.</i></p>`;
}

function scoreTable(result: GradeResult): string {
  const rows = GRADE_SECTION_ORDER.map((code) => {
    const meta = GRADE_SECTION_META[code];
    const score = result.scores[code];
    const band = bandLabelOfScore(score);
    return `<tr><td>${esc(meta.no)}</td><td>${esc(meta.name)}</td><td>${esc(meta.bobot)}</td><td><span class="band g-${esc(
      band.toLowerCase(),
    )}">${esc(band)}</span></td><td><b>${esc(String(score))}</b></td></tr>`;
  }).join('');
  const cat = result.category.toLowerCase();
  return `<table class="score-table"><thead><tr><th>#</th><th>Kategori</th><th>Bobot</th><th>Rating</th><th>Skor</th></tr></thead><tbody>${rows}
    <tr class="total-row"><td></td><td><b>TOTAL</b></td><td></td><td><span class="band g-${esc(
      cat,
    )}">${esc(result.category)}</span></td><td><b>${esc(String(result.total))}</b></td></tr></tbody></table>`;
}

function scaleTip(): string {
  return `<div class="tip"><strong>Skala Penilaian:</strong>
    <span class="legend"><i class="dot g-good"></i>46–55 poin = GOOD</span>
    <span class="legend"><i class="dot g-average"></i>31–45 poin = AVERAGE</span>
    <span class="legend"><i class="dot g-marginal"></i>21–30 poin = MARGINAL</span>
    <span class="legend"><i class="dot g-poor"></i>≤ 20 poin = POOR</span>
  </div>`;
}

// Grid pratinjau lampiran dirakit di appendix "Lampiran Foto & Dokumen".

/** Label field asal lampiran: dari input eksplisit, atau diparsing dari nama file. */
function fieldOf(data: SurveyReportInput, name: string): string | null {
  return data.attachmentFields?.[name] ?? uploadFieldLabel(name);
}

/**
 * Kop dokumen bermerek. Logo dibuat inline (SVG + wordmark) supaya ikut
 * tercetak walau dokumen dibuka dari iframe blob — tidak bergantung file/URL.
 */
function brandHeader(docCode: string): string {
  const headSub = docCode.includes('RG') ? 'Risk Grading — Property' : 'Survey Report — Property';
  return `<header class="doc-head">
    <div class="head-left">
      <svg class="head-logo" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-label="Logo Aswata">
        <rect x="1" y="1" width="46" height="46" rx="11" fill="#FFFFFF"/>
        <path d="M12 35 L24 11 L36 35" fill="none" stroke="#1E3A5F" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M17 27 H31" stroke="#2E6DA4" stroke-width="3.4" stroke-linecap="round"/>
        <circle cx="24" cy="39" r="2.1" fill="#2E6DA4"/>
      </svg>
      <div>
        <div class="brand-name">aswata<span>insurance</span></div>
        <div class="brand-legal">PT Asuransi Wahana Tata</div>
      </div>
    </div>
    <div class="head-right">
      <div class="head-code">${esc(docCode)}</div>
      <div class="head-sub">${esc(headSub)}</div>
    </div>
  </header>`;
}

/**
 * Pembungkus dokumen cetak: kop merek, judul, isi, dan footer.
 * Style sengaja inline & print-exact karena dokumen ditulis ke iframe tersembunyi.
 */
function wrapDoc(title: string, subtitle: string, body: string, design?: { tertanggung: string; toc?: string }): string {
  const docCode = title.toLowerCase().includes('grading') ? 'FORM · RG / PROPERTY' : 'FORM · SR / PROPERTY';
  const surveyDesign = !!design;
  const insuredName = design?.tertanggung ?? '';
  // Nama normal 20pt; nama panjang diturunkan bertahap supaya tetap muat
  // di bawah judul cover tanpa menimpa informasi perusahaan di sisi kanan.
  const coverNameFont =
    insuredName.length > 150 ? '12pt'
      : insuredName.length > 110 ? '14pt'
        : insuredName.length > 75 ? '16pt'
          : insuredName.length > 45 ? '18pt'
            : '20pt';
  const pageRule = surveyDesign
    ? // Background A4 dicetak lewat body (area konten) + margin-box atas/bawah.
      // Elemen fixed terpotong area konten @page, jadi tidak dipakai lagi.
      ':root{--survey-bg:url(' +
      backgroundSurveyDataUrl +
      ')}' +
      // Chrome membagi margin atas/bawah menjadi 3 kotak sama lebar untuk
      // sisi kiri/tengah/kanan (di sini: 196mm / 3 = 65.333mm per kotak).
      '@page{size:A4;margin:32mm 14mm 18mm 0;' +
      '@top-left{content:"";background-image:var(--survey-bg);background-size:210mm 297mm;background-position:0 0;background-repeat:no-repeat}' +
      '@top-center{content:"";background-image:var(--survey-bg);background-size:210mm 297mm;background-position:-65.333mm 0;background-repeat:no-repeat}' +
      '@top-right{content:"";background-image:var(--survey-bg);background-size:210mm 297mm;background-position:-130.667mm 0;background-repeat:no-repeat}' +
      '@top-right-corner{content:"";background-image:var(--survey-bg);background-size:210mm 297mm;background-position:-196mm 0;background-repeat:no-repeat}' +
      '@bottom-left{content:"";background-image:var(--survey-bg);background-size:210mm 297mm;background-position:0 -279mm;background-repeat:no-repeat}' +
      '@bottom-center{content:"";background-image:var(--survey-bg);background-size:210mm 297mm;background-position:-65.333mm -279mm;background-repeat:no-repeat}' +
      '@bottom-right{content:counter(page);background-image:var(--survey-bg);background-size:210mm 297mm;background-position:-130.667mm -279mm;background-repeat:no-repeat;background-origin:border-box;background-clip:border-box;font-size:11pt;font-weight:700;line-height:1;color:#1E3A5F;text-align:right;padding-right:3mm;padding-bottom:2mm}' +
      '@bottom-right-corner{content:"";background-image:var(--survey-bg);background-size:210mm 297mm;background-position:-196mm -279mm;background-repeat:no-repeat}' +
      '}' +
      '@page:first{margin:0;@bottom-right{content:none}}'
    : '@page{size:A4;margin:16mm 14mm 20mm;@bottom-right{content:counter(page);font-size:7.5pt;color:#66788C}}';
  return (
    '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
    '<head><meta charset="utf-8"><title>' +
    esc(title) +
    '</title><style>' + pageRule +
    '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    'body{font-family:"Segoe UI",Calibri,Arial,sans-serif;font-size:10pt;line-height:1.45;color:#1A2332}' +
    '.doc-head{display:flex;align-items:center;justify-content:space-between;gap:10pt;background:#1E3A5F;color:#fff;padding:8pt 12pt;border-radius:5pt;margin-bottom:10pt}' +
    '.head-left{display:flex;align-items:center;gap:9pt}.head-logo{width:34pt;height:34pt;flex:none}' +
    '.brand-name{font-size:17pt;font-weight:800;letter-spacing:-.5pt;line-height:1}' +
    '.brand-name span{font-size:6.5pt;font-weight:700;letter-spacing:1.4pt;text-transform:uppercase;color:#BBD4EC;margin-left:5pt}' +
    '.brand-legal{font-size:7.5pt;color:#D6E4F0;margin-top:3pt;letter-spacing:.2pt}' +
    '.head-right{text-align:right}.head-code{display:inline-block;background:#2E6DA4;border-radius:20pt;padding:3pt 9pt;font-size:7.5pt;font-weight:700;letter-spacing:.8pt}' +
    '.head-sub{font-size:7.5pt;color:#D6E4F0;margin-top:4pt}' +
    '.doc-title{border-bottom:2pt solid #2E6DA4;padding-bottom:6pt;margin-bottom:10pt}' +
    'h1{font-size:16pt;color:#1E3A5F;margin:0 0 2pt;letter-spacing:-.2pt}h1:before{content:"";display:inline-block;width:5pt;height:16pt;background:#2E6DA4;border-radius:2pt;margin-right:7pt;vertical-align:-2pt}' +
    '.sub{color:#66788C;font-size:8.5pt;margin-left:12pt}' +
    'h2{font-size:11pt;color:#1E3A5F;background:#EEF5FB;border-left:3.5pt solid #2E6DA4;border-radius:0 3pt 3pt 0;padding:5pt 8pt;margin:13pt 0 5pt;break-after:avoid;page-break-after:avoid}' +
    'p{margin:5pt 0}.essay{background:#F8FAFC;border:1px solid #E1E7EF;border-radius:3pt;padding:5pt 7pt;font-size:9.5pt}' +
    'table{border-collapse:collapse;width:100%;margin:5pt 0;font-size:9pt}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}' +
    'td,th{border:1px solid #D6E4F0;padding:4pt 6pt;vertical-align:top;text-align:left}' +
    'tbody tr:nth-child(even) td{background:#F8FAFC}' +
    'th{background:#1E3A5F;color:#fff;font-size:8.5pt;text-transform:uppercase;letter-spacing:.3pt}' +
    'td.k{background:#EEF5FB;width:34%;font-weight:700;color:#2D4A6B}' +
    '.tip{background:#EEF5FB;border:1px solid #BBD4EC;border-left:3pt solid #2E6DA4;border-radius:3pt;padding:6pt 8pt;font-size:8.5pt;margin-top:8pt}' +
    '.legend{display:inline-block;margin:2pt 8pt 0 0;white-space:nowrap}.dot{display:inline-block;width:7pt;height:7pt;border-radius:50%;margin-right:3pt;vertical-align:0}' +
    '.band,.grade-cat,.sum-item b.grade-val{display:inline-block;border-radius:20pt;padding:2pt 8pt;font-size:8pt;font-weight:800;letter-spacing:.3pt}' +
    '.g-good{background:#EAF3DE!important;color:#2E844A!important}.g-average{background:#FEF3E2!important;color:#B76800!important}' +
    '.g-marginal{background:#FCE9EA!important;color:#BA0517!important}.g-poor{background:#F3EEFF!important;color:#5A31AA!important}' +
    '.summary{display:grid;grid-template-columns:repeat(4,1fr);gap:6pt;margin-bottom:10pt}' +
    '.sum-item{background:#F8FAFC;border:1px solid #D6E4F0;border-top:2.5pt solid #2E6DA4;border-radius:4pt;padding:6pt 7pt;break-inside:avoid}' +
    '.sum-item span{display:block;font-size:7pt;color:#66788C;text-transform:uppercase;letter-spacing:.4pt}' +
    '.sum-item b{display:block;font-size:9.5pt;color:#1A2332;margin-top:3pt;line-height:1.25}.sum-item b.grade-val{margin-top:4pt}' +
    '.grade-hero{display:flex;align-items:center;justify-content:space-between;gap:12pt;border:1.5pt solid #2E6DA4;border-radius:6pt;padding:12pt 14pt;margin-bottom:8pt;background:linear-gradient(90deg,#EEF5FB 0%,#FFFFFF 100%)}' +
    '.grade-hero.g-good{border-color:#2E844A}.grade-hero.g-average{border-color:#E07B00}.grade-hero.g-marginal{border-color:#BA0517}.grade-hero.g-poor{border-color:#5A31AA}' +
    '.hero-kicker{font-size:7.5pt;color:#66788C;letter-spacing:1pt;font-weight:700}' +
    '.hero-cat{font-size:20pt;font-weight:800;color:#1E3A5F;line-height:1.2;margin-top:3pt}' +
    '.hero-line{font-size:9pt;color:#44546A;margin-top:4pt}' +
    '.hero-score{font-size:32pt;font-weight:800;color:#1E3A5F;line-height:1}.hero-score span{font-size:12pt;color:#66788C;font-weight:600}' +
    '.grade-total{font-size:10pt;background:#EEF5FB;border-radius:3pt;padding:6pt 9pt;margin:0 0 8pt}' +
    '.score-table td:last-child,.score-table th:last-child{text-align:right}.total-row td{background:#EEF5FB!important;border-top:1.5pt solid #1E3A5F}' +

    '.toc{background:#F8FAFC;border:1px solid #D6E4F0;border-radius:4pt;padding:8pt 10pt;margin:0 0 10pt;break-inside:avoid}' +
    '.toc h2{margin:0 0 6pt;padding:0;background:none;border:0;font-size:11pt}' +
    '.toc ol{margin:0;padding-left:0;list-style:none}.toc li{margin:2pt 0;font-size:9pt;border-bottom:1px dotted #D6E4F0;padding:2pt 0}' +
    '.toc a{color:#1E3A5F;text-decoration:none}' +
    '.att-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10pt;margin-top:8pt}' +
    '.att{margin:0;break-inside:avoid;page-break-inside:avoid;background:#F8FAFC;border:1px solid #D6E4F0;border-radius:4pt;padding:6pt}' +
    '.att img{display:block;width:100%;max-height:260px;height:auto;object-fit:contain;border:1px solid #D6E4F0;border-radius:3pt;background:#fff}' +
    '.att figcaption{font-size:8.5pt;color:#44546A;margin-top:5pt;line-height:1.35}' +
    '.att figcaption b{color:#1E3A5F}' +
    '.appendix{margin-top:14pt;break-before:auto;page-break-before:auto}' +
    (surveyDesign
      ? // body background mengisi area konten tiap halaman; margin-box atas/bawah
        // melengkapi bagian gambar yang terpotong oleh margin @page.
        'body{background-image:var(--survey-bg);background-size:210mm 297mm;background-position:0 -32mm;background-repeat:no-repeat;background-attachment:fixed}' +
        // 296mm, bukan 297mm: cover penuh tinggi A4 + break halaman berikutnya
        // sebelumnya menyisipkan halaman kosong di Chrome/Edge.
        '.survey-cover{height:296mm;position:relative;z-index:2;background-image:url(' + coverSurveyDataUrl + ');background-size:210mm 297mm;background-position:center top;background-repeat:no-repeat}' +
        '.survey-cover .cover-name{position:absolute;left:8mm;top:248mm;width:135mm;max-height:30mm;overflow:hidden;padding:1.5mm 2mm;background:rgba(255,255,255,.9);border-left:2pt solid #2E6DA4;border-radius:2pt;font-size:' + coverNameFont + ';font-weight:800;line-height:1.12;color:#1E3A5F;word-break:break-word;overflow-wrap:anywhere;text-align:left;text-shadow:0 1px 2px rgba(255,255,255,.9)}' +
        // Tidak pakai break-before: cover 296mm sudah hampir penuh, jadi blok
        // TOC otomatis turun ke halaman 2. break-before justru menyisipkan
        // halaman kosong tambahan pada mesin cetak Chrome/Edge.
        // @page top margin 32mm sudah menjadi area aman di semua halaman,
        // termasuk halaman lanjutan. Tidak ada header duplikat.
        // Referensi Aswata: konten mulai sedikit lebih ke kiri dan judul TOC
        // turun sekitar 6mm di bawah garis pemisah header. min-height dikurangi
        // supaya total tinggi blok tetap 240mm dan tidak menyisipkan halaman kosong.
        '.toc-page{position:relative;z-index:1;min-height:234mm;padding:6mm 0 2mm 12mm;break-after:page;page-break-after:always}' +
        // TOC tanpa card: judul + garis pemisah saja, latar tetap background asli.
        '.toc-page .toc{max-width:none;margin:0;background:transparent;border:0;padding:0}' +
        '.toc-page .toc h2{font-size:16pt;font-weight:700;line-height:1.25;color:#1E3A5F;margin:0 0 10pt;padding:0 0 7pt;background:transparent;border:0;border-bottom:1.25pt solid #AFC4D8}' +
        '.toc-page .toc li{display:flex;justify-content:space-between;gap:8pt;margin:0;padding:6pt 0;font-size:10.5pt;line-height:1.45;border-bottom:1px dotted #CBD9E8}' +
        '.toc-page .toc a{color:#1E3A5F;text-decoration:none}' +
        '.toc-page .toc-page-no{white-space:nowrap;color:#66788C;font-variant-numeric:tabular-nums}' +
        '.survey-body{position:relative;z-index:1;min-height:0;padding:0 0 2mm 12mm;font-size:10.5pt;line-height:1.5}' +
        '.survey-body > *{position:relative;background:transparent;border-radius:0;padding-left:0;padding-right:0}' +
        '.survey-body h2{background:transparent;border:0;border-bottom:1.25pt solid #AFC4D8;padding:6pt 0 5pt;margin:10pt 0 7pt;font-size:13.5pt;font-weight:700;line-height:1.3;color:#1E3A5F;break-after:avoid;page-break-after:avoid}' +
        // Semua blok isi transparan supaya background Aswata tidak tertutup panel
        // putih. Garis memakai biru-abu lembut; tabel memakai lebar area konten.
        '.survey-body .summary,.survey-body .essay,.survey-body .tip,.survey-body table,.survey-body .att{background:transparent;border:0;border-radius:0;padding:0}' +
        '.survey-body .summary{gap:5pt;margin:2pt 0 5pt}' +
        '.survey-body .sum-item{background:transparent;border:0;border-bottom:1px solid #CBD9E8;border-radius:0;padding:3pt 2pt}' +
        '.survey-body .sum-item span{font-size:9.5pt;letter-spacing:.3pt}' +
        '.survey-body .sum-item b{font-size:11pt;line-height:1.3}' +
        '.survey-body .essay,.survey-body .tip{border-left:1.5pt solid #9FB8D0;padding:5pt 0 5pt 9pt;font-size:10.5pt;line-height:1.5;color:#283747}' +
        '.survey-body .data-table,.survey-body table{width:100%;margin:6pt 0 10pt;border-color:#C7D6E5;font-size:10.5pt;line-height:1.5}' +
        '.survey-body td,.survey-body th{border:1px solid #C7D6E5;padding:5pt 6pt;line-height:1.5}' +
        '.survey-body th{background:#E8F1F8;color:#1E3A5F;font-size:10pt;font-weight:700;border-color:#B8CCDF}' +
        '.survey-body td{font-size:10.5pt;font-weight:400}' +
        // Lebar kolom label mengikuti referensi: jawaban mulai lebih awal,
        // sehingga area nilai lebih lapang tanpa melebar ke margin kanan.
        '.survey-body td.k{background:transparent;border-right-color:#D7E3EF;width:32%;font-size:10.5pt;font-weight:600;color:#2D4A6B}' +
        '.survey-body tbody tr:nth-child(even) td{background:rgba(232,241,248,.45)}' +
        '.survey-body ul,.survey-body ol{font-size:10.5pt;line-height:1.5;margin:5pt 0;padding-left:18pt}' +
        '.survey-body .att-grid{gap:10pt}' +
        '.survey-body .att img{border:1px solid #C7D6E5;border-radius:0;background:transparent;padding:0}' +
        '.survey-body .att figcaption{font-size:10.5pt;line-height:1.45;color:#44546A}' +
        ''
      : '') +
    '</style></head><body>' +
    (surveyDesign
      ? '<section class="survey-cover"><div class="cover-name">' + esc(insuredName || 'Belum diisi') + '</div></section>' +
        (design?.toc ?? '') + '<div class="survey-body">' + body + '</div>'
      : brandHeader(docCode) +
        '<div class="doc-title"><h1>' +
        esc(title) +
        '</h1><p class="sub">' +
        esc(subtitle) +
        '</p></div>' +
        body) +
    '</body></html>'
  );
}

/** Nama file aman untuk dialog simpan PDF. */
export function reportFileSuffix(name: string): string {
  const safe = name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return safe || 'Tertanggung';
}

// ---------------- laporan lengkap (isian + essay) ----------------

export function buildSurveyReportHtml(data: SurveyReportInput): string {
  const { info } = data;

  // 1. Data objek
  const infoRows: Pair[] = [
    ['Nama Tertanggung', filled(info.tertanggung)],
    ['Nama Komersial / Merk', filled(info.merk)],
    ['Alamat Risiko', filled(info.alamat)],
    ['Kabupaten / Kota', filled(info.kota)],
    ['Kode Pos', filled(info.kodePos)],
    ['Koordinat GPS', filled(info.gps)],
    ['Tanggal Survey', filled(info.surveyDate)],
    ['Pelaksana Survey', filled(info.pelaksana)],
    ['PIC di Lokasi', filled(info.pic)],
    ['Cabang', filled(info.marketing)],
    ['Nilai Pertanggungan (TSI)', formatRp(info.tsi) || 'Belum dijawab'],
  ];

  // 2. Survey Umum — semua field yang tampil beserta nilainya
  const guRows: Pair[] = GU_GROUPS.flatMap((group) => fieldRows(group.fields, data.general));

  // 3. Survey Khusus Okupansi
  const spBlock = OCC_BLOCKS[data.spJenis];
  const spRows: Pair[] = [
    ['Kategori Okupansi', spBlock ? spBlock.label : 'Belum dipilih'],
    ...spBlock ? fieldRows(spBlock.fields, data.special) : [],
  ];

  // 13. Lampiran Foto & Dokumen — foto asli di akhir laporan; dokumen non-gambar
  // dicantumkan sebagai lampiran dokumen tanpa mengulang daftar nama foto.
  const photoEntries = data.uploadNames
    .map((name) => ({ name, url: data.attachmentPreviews?.[name] }))
    .filter((e): e is { name: string; url: string } => !!e.url);
  const docEntries = data.uploadNames.filter((name) => !data.attachmentPreviews?.[name]);
  const photoGrid = photoEntries.length
    ? `<div class="att-grid">${photoEntries
        .map((e) => {
          const field = fieldOf(data, e.name);
          return `<figure class="att"><img src="${escAttr(e.url)}" alt="${escAttr(e.name)}" />` +
            `<figcaption><b>${esc(field ?? 'Lampiran Foto')}</b><br />${esc(e.name)}</figcaption></figure>`;
        })
        .join('')}</div>`
    : '<p><i>Tidak ada foto terunggah yang dapat ditampilkan. Lampiran foto hanya muncul setelah file berhasil diunggah.</i></p>';
  const docList = docEntries.length
    ? `<div class="subhead">Lampiran Dokumen</div><ul>${docEntries
        .map((name) => {
          const field = fieldOf(data, name);
          return `<li>${field ? `<b>${esc(field)}:</b> ` : ''}${esc(name)}</li>`;
        })
        .join('')}</ul>`
    : '';

  // 5. Management
  // 0 klaim → dua field tindak lanjut tidak berlaku (tidak ikut dinilai).
  const noClaim = data.mKlaim === '0';
  const naClaim = 'Tidak berlaku (0 klaim)';
  const mgmtRows: Pair[] = [
    ...M_CHECKLIST_ITEMS.map((item) => [item.label, yn(data.mAnswers[item.id] ?? '') || 'Belum dijawab'] as Pair),
    ['Jumlah klaim dalam 5 tahun terakhir', optLabel(M_KLAIM_OPTIONS, data.mKlaim) || 'Belum dijawab'],
    [
      'Risk improvement atas klaim sebelumnya',
      noClaim ? naClaim : optLabel(M_IMPROVEMENT_OPTIONS, data.mImprovement) || 'Belum dijawab',
    ],
    [
      '> 50% rekomendasi Aswata telah dijalankan?',
      noClaim ? naClaim : optLabel(M_REKOMENDASI_OPTIONS, data.mRekomendasi) || 'Belum dijawab',
    ],
  ];
  const lossTable = data.lossRows.length
    ? `<table><thead><tr><th>Kategori</th><th>Date of Loss</th><th>Cause of Loss</th><th>Amount of Loss</th></tr></thead><tbody>${data.lossRows
        .map(
          (row) =>
            `<tr><td>${esc(optLabel(LOSS_KATEGORI_OPTIONS, row.kategori) || '-')}</td><td>${esc(
              row.tanggal || '-',
            )}</td><td>${esc(row.cause || '-')}</td><td>${esc(formatRp(row.amount) || '-')}</td></tr>`,
        )
        .join('')}</tbody></table>`
    : '<p><i>Tidak ada riwayat kerugian yang dicatat.</i></p>';
  // Section 5 dirakit di body assembly (dengan id untuk TOC).

  // 6. Construction
  const constructionRows: Pair[] = [
    ['Kelas Konstruksi Bangunan', optLabel(C_KELAS_OPTIONS, data.cKelas) || 'Belum dijawab'],
    ['Jumlah Lantai', filled(data.special.c_lantai ?? '')],
    ['Luas Bangunan (m²)', filled(data.special.c_luas ?? '')],
    ['Tahun Dibangun', filled(data.special.c_tahun ?? '')],
    ['Combustible Sandwich Panel > 30% floor area?', optLabel(C_PENALTY_OPTIONS, data.cSandwich) || 'Belum dijawab'],
    ['Combustible ACP > 30% surface area?', optLabel(C_PENALTY_OPTIONS, data.cAcp) || 'Belum dijawab'],
  ];

  // 7. Occupancy
  const occupancyRows: Pair[] = [
    ['Breakdown Okupansi ASWATA', data.occItem ? `${data.occItem.code} — ${data.occItem.description}` : 'Belum dipilih'],
    ['Deskripsi aktivitas utama di lokasi', filled(data.occupancyDesc)],
    ['Penyimpanan / penggunaan bahan kimia berbahaya', optLabel(O_KIMIA_OPTIONS, data.special.o_kimia ?? '') || 'Belum dijawab'],
  ];

  // 8. Protection — status + blok detail yang tampil
  const protectionRows: Pair[] = [
    ['APAR — Alat Pemadam Api Ringan', optLabel(P_APAR_OPTIONS, data.pApar) || 'Belum dijawab'],
    ['Hidran — Unit Boks / Pillar Hidran', optLabel(P_HIDRAN_OPTIONS, data.pHidran) || 'Belum dijawab'],
  ];
  if (data.pHidran === 'good' || data.pHidran === 'avg') {
    protectionRows.push(...fieldRows(HIDRAN_DETAIL_FIELDS, data.special));
  }
  protectionRows.push(['Detektor Kebakaran Otomatis', optLabel(P_COMPONENT_OPTIONS, data.pDetektor) || 'Belum dijawab']);
  if (data.pDetektor === 'good' || data.pDetektor === 'avg') {
    protectionRows.push(...fieldRows(DETEKTOR_DETAIL_FIELDS, data.special));
  }
  protectionRows.push(['Sprinkler', optLabel(P_COMPONENT_OPTIONS, data.pSprinkler) || 'Belum dijawab']);
  if (data.pSprinkler === 'good' || data.pSprinkler === 'avg') {
    protectionRows.push(...fieldRows(SPRINKLER_DETAIL_FIELDS, data.special));
  }
  protectionRows.push([
    'Pemadam Kebakaran Publik — Estimasi Respons Time',
    optLabel(P_DAMKAR_OPTIONS, data.pDamkar) || 'Belum dijawab',
  ]);

  // 9. Exposure
  const exposureRows: Pair[] = [
    ['Kondisi fasilitas di sekitar bangunan tertanggung', optLabel(EX_KONDISI_OPTIONS, data.exKondisi) || 'Belum dijawab'],
  ];
  const facilityTable = data.facilities.length
    ? `<table><thead><tr><th>Nama Fasilitas</th><th>Arah</th><th>Jarak</th></tr></thead><tbody>${data.facilities
        .map(
          (row) =>
            `<tr><td>${esc(row.nama || '-')}</td><td>${esc(optLabel(ARAH_OPTIONS, row.arah) || '-')}</td><td>${esc(
              row.jarak || '-',
            )}</td></tr>`,
        )
        .join('')}</tbody></table>`
    : '';

  // 10. Natural Hazards
  const nhRows: Pair[] = [
    [
      'Gempa — Tarif & Zona Gempa OJK',
      data.gempaZone ? `Zona ${data.gempaZone}` : 'Belum terisi (isi Kabupaten/Kota di Info Umum)',
    ],
    ...NH_FLOOD_CRITERIA.map((c) => [c.label, yn(data.nhFlood[c.key] ?? '') || 'Belum dijawab'] as Pair),
    ['Petir — Penangkal Petir', optLabel(NH_PETIR_OPTIONS, data.nhPetir) || 'Belum dijawab'],
  ];

  // 11. Loss Estimate & Other Perils
  const lossRowsTable: Pair[] = [
    ['Ada Pemisah Antar Bangunan (Fire Wall / Jarak Aman)?', optLabel(LE_PEMISAH_OPTIONS, data.lePemisah) || 'Belum dijawab'],
    ['Jumlah Bangunan', optLabel(LE_JML_BANGUNAN_OPTIONS, data.leJmlBangunan) || 'Belum dijawab'],
    ['Other Perils — risiko khusus lain', optLabel(OP_ADA_OPTIONS, data.special.op_ada ?? '') || 'Belum dijawab'],
  ];

  // 13. Catatan akhir surveyor dirakit di body assembly (dengan id untuk TOC).

  // Ringkasan eksekutif di halaman pertama — informasi faktual objek survei.
  // Hasil Risk Grading internal tidak ditampilkan di PDF Survey.
  const summary = `<div class="summary">
    <div class="sum-item"><span>Tertanggung</span><b>${esc(filled(info.tertanggung))}</b></div>
    <div class="sum-item"><span>Lokasi Risiko</span><b>${esc([info.kota, info.kodePos].filter(Boolean).join(' · ') || filled(info.alamat))}</b></div>
    <div class="sum-item"><span>Tanggal Survey</span><b>${esc(filled(info.surveyDate))}</b></div>
    <div class="sum-item"><span>Nilai Pertanggungan</span><b>${esc(formatRp(info.tsi) || 'Belum dijawab')}</b></div>
  </div>`;

  const tocItems: Array<{ id: string; title: string }> = [
    { id: 'sec-1', title: '1. Data Objek Pertanggungan' },
    { id: 'sec-2', title: '2. Survey Umum' },
    { id: 'sec-3', title: '3. Survey Khusus Okupansi' },
    { id: 'sec-4', title: '4. Management' },
    { id: 'sec-5', title: '5. Construction' },
    { id: 'sec-6', title: '6. Occupancy' },
    { id: 'sec-7', title: '7. Protection' },
    { id: 'sec-8', title: '8. Exposure' },
    { id: 'sec-9', title: '9. Natural Hazards' },
    { id: 'sec-10', title: '10. Loss Estimate & Other Perils' },
    { id: 'sec-11', title: '11. Riwayat Klaim & Kerugian' },
    { id: 'sec-12', title: '12. Catatan Akhir Surveyor' },
    { id: 'sec-13', title: '13. Lampiran Foto & Dokumen' },
  ];
  // Slot nomor halaman sengaja dikosongkan: generator cetak browser tidak bisa
  // menghitung halaman tujuan secara andal tanpa proses dua-pass. Isi slot ini
  // hanya jika mekanisme pengukuran halaman akurat sudah disetujui.
  const toc = `<nav class="toc"><h2 id="sec-toc">Daftar Isi</h2><ol>${tocItems
    .map(
      (it) =>
        `<li><span class="toc-label"><a href="#${escAttr(it.id)}">${esc(it.title)}</a></span><span class="toc-page-no"></span></li>`,
    )
    .join('')}</ol></nav>`;
  const tocPage = `<div class="toc-page">${toc}</div>`;

  const body =
    summary +
    section('1. Data Objek Pertanggungan', infoRows, '', 'sec-1') +
    section('2. Survey Umum', guRows, '', 'sec-2') +
    section('3. Survey Khusus Okupansi', spRows, '', 'sec-3') +
    section('4. Management', mgmtRows, lossTable + essay('Catatan Management', data.gradeNotes.management ?? ''), 'sec-4') +
    section('5. Construction', constructionRows, essay('Catatan Konstruksi', data.gradeNotes.construction ?? ''), 'sec-5') +
    section('6. Occupancy', occupancyRows, essay('Deskripsi / Catatan Occupancy', data.gradeNotes.occupancy ?? ''), 'sec-6') +
    section('7. Protection', protectionRows, essay('Keterangan tambahan proteksi kebakaran', data.gradeNotes.protection ?? ''), 'sec-7') +
    section('8. Exposure', exposureRows, facilityTable + essay('Deskripsi fasilitas / bangunan di sekitar', data.gradeNotes.exposure ?? ''), 'sec-8') +
    section('9. Natural Hazards', nhRows, essay('Catatan Natural Hazards', data.gradeNotes.natural_hazards ?? ''), 'sec-9') +
    section('10. Loss Estimate & Other Perils', lossRowsTable,
      essay('Penjelasan risiko khusus lain', data.gradeNotes.other_peril ?? '') +
      essay('Catatan tambahan surveyor', data.gradeNotes.loss_estimate ?? ''), 'sec-10') +
    `<h2 id="sec-11">11. Riwayat Klaim &amp; Kerugian</h2>${essay('Ringkasan kejadian & tindak lanjut', data.claimRingkasan)}` +
    `<h2 id="sec-12">12. Catatan Akhir Surveyor</h2>${data.finalNotes.trim() ? `<p>${esc(data.finalNotes)}</p>` : '<p><i>Belum diisi.</i></p>'}` +
    `<h2 id="sec-13">13. Lampiran Foto &amp; Dokumen</h2>${photoGrid}<div style="break-inside:avoid;page-break-inside:avoid">${docList}${essay('Catatan Terkait Dokumen / Foto', data.upNotes, true)}</div>`;

  return wrapDoc(
    'Laporan Survey Risiko Properti',
    `PT Asuransi Wahana Tata — Survey Report · ${info.tertanggung || '-'}`,
    body,
    { tertanggung: info.tertanggung, toc: tocPage },
  );
}

// ---------------- laporan ringkas risk grading ----------------

export function buildRiskGradingHtml(data: SurveyReportInput): string {
  const cat = data.result.category.toLowerCase();
  // Kartu hasil jadi fokus halaman; angka total tetap ditulis utuh supaya
  // mudah dibaca & disalin (dan dipakai test existing: "41 / 55 poin").
  const hero = `<div class="grade-hero g-${esc(cat)}">
    <div>
      <div class="hero-kicker">HASIL RISK GRADING — PROPERTY</div>
      <div class="hero-cat">${esc(data.result.category)}</div>
      <div class="hero-line">${esc(data.info.tertanggung || '(belum diisi)')} — Survey: ${esc(
        data.info.surveyDate || '-',
      )}</div>
    </div>
    <div class="hero-score">${esc(String(data.result.total))}<span>/ 55</span></div>
  </div>
  <p class="grade-total"><b>${esc(data.result.category)}</b> — Total Skor: <b>${esc(
    String(data.result.total),
  )} / 55 poin</b></p>`;
  const body = hero + scoreTable(data.result) + scaleTip();
  return wrapDoc('Risk Grading — Property', `Internal ASWATA · ${data.info.tertanggung || '-'}`, body);
}

// ---------------- cetak via iframe tersembunyi ----------------

/**
 * Tunggu semua <img> di dokumen hasil tulis benar-benar termuat sebelum
 * dicetak. Tanpa ini, `print()` yang dipanggil terlalu cepat menghasilkan
 * kotak gambar kosong di PDF — foto lampiran presigned butuh waktu jaringan,
 * object URL butuh waktu decode. Batas tunggu `timeoutMs`: gambar yang gagal
 * atau telat dibiarkan, cetak tetap jalan.
 */
function waitForImages(doc: Document, timeoutMs = 12000): Promise<void> {
  const pending = Array.from(doc.images).filter((img) => !img.complete);
  if (pending.length === 0) return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    let remaining = pending.length;
    const finish = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve();
      }
    };
    const timer = setTimeout(finish, timeoutMs);
    for (const img of pending) {
      const settle = () => {
        remaining -= 1;
        if (remaining <= 0) finish();
      };
      img.addEventListener('load', settle, { once: true });
      img.addEventListener('error', settle, { once: true });
    }
  });
}

/**
 * Port `_printGeneratedDoc`: tulis dokumen ke iframe nol-ukuran lalu buka
 * dialog cetak browser (pilih "Save as PDF" untuk mengunduh).
 *
 * Async: promise selesai setelah `print()` kembali (dialog cetak ditutup),
 * sehingga pemanggil yang memakai object URL sementara boleh me-revoke URL
 * di belakang `await` — tidak lebih awal, yang membuat gambar jadi kosong.
 */
export async function printGeneratedDoc(doc: string, fname: string): Promise<void> {
  document.getElementById('pdf-frame')?.remove();
  const frame = document.createElement('iframe');
  frame.id = 'pdf-frame';
  frame.setAttribute('title', 'Pratinjau dokumen survei');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(frame);
  const oldTitle = document.title;
  try {
    const win = frame.contentWindow;
    if (!win) {
      window.print();
      return;
    }
    const docWin = win.document;
    docWin.open();
    docWin.write(doc);
    docWin.close();
    document.title = fname;
    await waitForImages(docWin);
    try {
      win.focus();
      win.print();
    } catch {
      window.print();
    }
  } finally {
    document.title = oldTitle;
    frame.remove();
  }
}

// ---------------- konversi Survey (API) → SurveyReportInput ----------------

/**
 * Susun input laporan dari survey tersimpan (property.extraData) supaya halaman
 * detail — baik surveyor maupun admin — bisa mengunduh Survey Report & Risk
 * Grading dengan format yang sama persis dengan step "Hasil" di wizard.
 */
const EMPTY_GRADE_INPUTS: GradeInputs = {
  mAnswers: { m1: '', m2: '', m3: '', m4: '', m7: '' },
  mChecklist: [],
  mKlaim: '',
  mImprovement: '',
  mRekomendasi: '',
  cKelas: '',
  cSandwich: '',
  cAcp: '',
  oHazard: '',
  pApar: '',
  pHidran: '',
  pDetektor: '',
  pSprinkler: '',
  pDamkar: '',
  exKondisi: '',
  nhGempa: '',
  nhBanjir: '',
  nhPetir: '',
  lePemisah: '',
  leJmlBangunan: '',
  tsi: 0,
  cLantai: 0,
  spJenis: '',
  oHazardCat: '',
};

export function surveyToReportInput(survey: Survey): SurveyReportInput {
  const ex = (survey.property.extraData ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof ex[k] === 'string' ? (ex[k] as string).trim() : '');
  const num = (k: string) => (typeof ex[k] === 'number' ? String(ex[k]) : '');
  const rec = (k: string) =>
    ex[k] && typeof ex[k] === 'object' ? (ex[k] as Record<string, string>) : {};

  // Okupasi breakdown ASWATA
  const occRaw = (ex.occBreakdown ?? null) as Record<string, unknown> | null;
  const occItem =
    occRaw && typeof occRaw.code === 'string'
      ? {
          code: occRaw.code,
          description: String(occRaw.description ?? ''),
          riskKey: String(occRaw.riskKey ?? ''),
          riskLabel: String(occRaw.riskLabel ?? ''),
          score: Number(occRaw.score ?? 0),
          rating: String(occRaw.rating ?? ''),
          sourceSheet: '',
        }
      : null;

  // Input penilaian tersimpan (gradeInputs = effInputs dari wizard, sudah
  // termasuk field turunan seperti oHazard/nhGempa/tsi).
  const gi = { ...EMPTY_GRADE_INPUTS, ...(ex.gradeInputs as Partial<GradeInputs> | null) };
  const result = computeGradeScores(gi);

  const lossRows = (Array.isArray(ex.lossRows)
    ? (ex.lossRows as Array<Record<string, string>>)
    : []
  ).map((r) => ({
    kategori: r.kategori ?? '',
    tanggal: r.tanggal ?? '',
    cause: r.cause ?? '',
    amount: r.amount ?? '',
  }));

  const facilities = (Array.isArray(ex.facilities)
    ? (ex.facilities as Array<Record<string, string>>)
    : []
  ).map((r) => ({ nama: r.nama ?? '', arah: r.arah ?? '', jarak: r.jarak ?? '' }));

  // notes = "Deskripsi aktivitas utama: …\n\n<catatan akhir>" (lihat submitSurvey)
  let finalNotes = survey.notes ?? '';
  const descPrefix = `Deskripsi aktivitas utama: ${str('occupancyDesc')}`;
  if (str('occupancyDesc') && finalNotes.startsWith(descPrefix)) {
    finalNotes = finalNotes.slice(descPrefix.length).replace(/^\n+/, '');
  }

  const info: SurveyReportInput['info'] = {
    tertanggung: survey.property.name,
    merk: str('merk'),
    alamat: survey.property.address,
    kota: str('kota'),
    kodePos: str('kodePos'),
    gps: str('gps'),
    surveyDate: (survey.surveyDate ?? survey.createdAt).slice(0, 10),
    pelaksana: str('pelaksana'),
    marketing: str('marketing'),
    tsi: num('tsi'),
    pic: str('pic'),
  };

  return {
    info,
    general: rec('general'),
    spJenis: typeof ex.jenisOkupansi === 'string' ? ex.jenisOkupansi : '',
    special: rec('special'),
    upNotes: str('uploadNotes'),
    uploadNames: (survey.attachments ?? []).map((a) => a.fileName),
    // Pratinjau gambar lampiran — presigned URL storage (dipakai <img> di PDF).
    attachmentPreviews: Object.fromEntries(
      (survey.attachments ?? [])
        .filter((a) => a.mimeType?.startsWith('image/') && a.downloadUrl)
        .map((a) => [a.fileName, a.downloadUrl as string]),
    ),
    mAnswers: gi.mAnswers,
    mKlaim: gi.mKlaim,
    mImprovement: gi.mImprovement,
    mRekomendasi: gi.mRekomendasi,
    cKelas: gi.cKelas,
    cSandwich: gi.cSandwich,
    cAcp: gi.cAcp,
    pApar: gi.pApar,
    pHidran: gi.pHidran,
    pDetektor: gi.pDetektor,
    pSprinkler: gi.pSprinkler,
    pDamkar: gi.pDamkar,
    exKondisi: gi.exKondisi,
    nhPetir: gi.nhPetir,
    lePemisah: gi.lePemisah,
    leJmlBangunan: gi.leJmlBangunan,
    gradeNotes: rec('gradeNotes'),
    lossRows,
    claimRingkasan: str('lossRingkasan'),
    occItem,
    occupancyDesc: str('occupancyDesc'),
    facilities,
    nhFlood: rec('nhFlood'),
    finalNotes,
    gempaZone: str('gempaZone'),
    result,
  };
}
