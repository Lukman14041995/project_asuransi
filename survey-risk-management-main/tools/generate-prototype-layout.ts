/**
 * Prototype layout TERPISAH untuk evaluasi visual.
 *
 * TIDAK mengubah generator PDF Survey utama (tools/generate-survey-pdfs.ts)
 * maupun src/lib/surveyReport.ts. Asset cover/background dipakai apa adanya
 * lewat data URL yang sama dengan laporan resmi.
 *
 * Acuan: contoh laporan survey risiko properti dijadikan contoh.jpeg
 * di folder aktual `pdf-assest` (ekstensi asli .jpeg).
 *
 * Output: Hasil_PDF_Uji/Prototype_Layout_Survey_Aswata_Revisi.pdf
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import coverSurveyDataUrl from '../src/assets/cover-survey.b64';
import backgroundSurveyDataUrl from '../src/assets/background-survey.b64';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.resolve(root, '../Hasil_PDF_Uji');
fs.mkdirSync(outDir, { recursive: true });

const browser = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
if (!fs.existsSync(browser)) throw new Error(`Edge not found: ${browser}`);

// Data dummy — nama tertanggung tetap berasal dari satu variabel data survey.
const tertanggung = 'PT ABC';
const lokasiRisiko = 'Jakarta Pusat, 10110';
const tanggalSurvey = '30 November 2026';
const tsi = 'Rp 500,000,000';

const esc = (value: unknown): string =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const coverNameFont =
  tertanggung.length > 150 ? '12pt'
    : tertanggung.length > 110 ? '14pt'
      : tertanggung.length > 75 ? '16pt'
        : tertanggung.length > 45 ? '18pt'
          : '20pt';

const tocItems = [
  '1. Data Objek Pertanggungan',
  '2. Survey Umum',
  '3. Survey Khusus Okupansi',
  '4. Management',
  '5. Construction',
  '6. Occupancy',
  '7. Protection',
  '8. Exposure',
  '9. Natural Hazards',
  '10. Loss Estimate & Other Perils',
  '11. Riwayat Klaim & Kerugian',
  '12. Catatan Akhir Surveyor',
  '13. Lampiran Foto & Dokumen',
];

const section1Rows: Array<[string, string]> = [
  ['Nama Tertanggung', tertanggung],
  ['Nama Komersial / Merk', 'Maju Mart'],
  ['Alamat Risiko', 'Jl. Merdeka No. 12, Jakarta Pusat'],
  ['Kabupaten / Kota', 'Jakarta Pusat'],
  ['Kode Pos', '10110'],
  ['Koordinat GPS', '-6.2, 106.8'],
  ['Tanggal Survey', tanggalSurvey],
  ['Pelaksana Survey', 'Andi Wijaya'],
  ['PIC di Lokasi', 'Sari'],
  ['Cabang', 'Cabang Jakarta'],
  ['Nilai Pertanggungan (TSI)', tsi],
];

// Tabel multikolom panjang untuk mendemonstrasikan header berulang dan pagination.
const claimRows = Array.from({ length: 18 }, (_, i) => ({
  no: String(i + 1),
  kategori: 'Kebakaran',
  tanggal: `2026-01-${String((i % 28) + 1).padStart(2, '0')}`,
  cause: `Sumber panas peralatan produksi ke-${i + 1}; area diperiksa dan dipadamkan awal.`,
  amount: `Rp ${(10_000_000 + i * 1_250_000).toLocaleString('en-US')}`,
}));

const tocPage = `<section class="proto-toc-page">
  <nav class="proto-toc">
    <h2>Daftar Isi</h2>
    <ol>${tocItems
      .map(
        (title) =>
          `<li><span class="toc-label">${esc(title)}</span><span class="proto-toc-no"></span></li>`,
      )
      .join('')}</ol>
  </nav>
</section>`;

const summary = `<div class="summary">
  <div class="sum-item"><span>Tertanggung</span><b>${esc(tertanggung)}</b></div>
  <div class="sum-item"><span>Lokasi Risiko</span><b>${esc(lokasiRisiko)}</b></div>
  <div class="sum-item"><span>Tanggal Survey</span><b>${esc(tanggalSurvey)}</b></div>
  <div class="sum-item"><span>Nilai Pertanggungan</span><b>${esc(tsi)}</b></div>
</div>`;

const contentPage = `<section class="proto-content">
  ${summary}
  <h2>1. Data Objek Pertanggungan</h2>
  <table class="proto-table"><tbody>${section1Rows
    .map(([label, value]) => `<tr><td class="k">${esc(label)}</td><td>${esc(value)}</td></tr>`)
    .join('')}</tbody></table>

  <h2>11. Riwayat Klaim &amp; Kerugian</h2>
  <table class="proto-table proto-multi">
    <thead><tr>
      <th style="width:7%">No.</th>
      <th style="width:18%">Kategori</th>
      <th style="width:14%">Tanggal</th>
      <th>Penyebab / Uraian</th>
      <th style="width:20%">Amount of Loss</th>
    </tr></thead>
    <tbody>${claimRows
      .map(
        (r) => `<tr>
          <td>${esc(r.no)}</td>
          <td>${esc(r.kategori)}</td>
          <td>${esc(r.tanggal)}</td>
          <td>${esc(r.cause)}</td>
          <td>${esc(r.amount)}</td>
        </tr>`,
      )
      .join('')}</tbody>
  </table>
  <p class="note"><b>Ringkasan kejadian &amp; tindak lanjut:</b> Belum diisi.</p>
</section>`;

const css = `
:root{--survey-bg:url(${backgroundSurveyDataUrl})}
@page{
  size:A4;
  margin:32mm 14mm 18mm 0;
  @top-left{content:"";background-image:var(--survey-bg);background-size:210mm 297mm;background-position:0 0;background-repeat:no-repeat}
  @top-center{content:"";background-image:var(--survey-bg);background-size:210mm 297mm;background-position:-65.333mm 0;background-repeat:no-repeat}
  @top-right{content:"";background-image:var(--survey-bg);background-size:210mm 297mm;background-position:-130.667mm 0;background-repeat:no-repeat}
  @top-right-corner{content:"";background-image:var(--survey-bg);background-size:210mm 297mm;background-position:-196mm 0;background-repeat:no-repeat}
  @bottom-left{content:"";background-image:var(--survey-bg);background-size:210mm 297mm;background-position:0 -279mm;background-repeat:no-repeat}
  @bottom-center{content:"";background-image:var(--survey-bg);background-size:210mm 297mm;background-position:-65.333mm -279mm;background-repeat:no-repeat}
  @bottom-right{content:counter(page);background-image:var(--survey-bg);background-size:210mm 297mm;background-position:-130.667mm -279mm;background-repeat:no-repeat;background-origin:border-box;background-clip:border-box;font-size:11pt;font-weight:700;line-height:1;color:#1E3A5F;text-align:right;padding-right:3mm;padding-bottom:2mm}
  @bottom-right-corner{content:"";background-image:var(--survey-bg);background-size:210mm 297mm;background-position:-196mm -279mm;background-repeat:no-repeat}
}
@page:first{margin:0;@bottom-right{content:none}}

*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{
  font-family:"Segoe UI",Calibri,Arial,sans-serif;
  font-size:11.5pt;
  line-height:1.5;
  color:#1A2332;
  margin:0;
  background-image:var(--survey-bg);
  background-size:210mm 297mm;
  background-position:0 -32mm;
  background-repeat:no-repeat;
  background-attachment:fixed;
}

/* Cover: aset resmi tidak diubah; hanya nama tertanggung yang otomatis. */
.proto-cover{
  margin:8px 8px 0;
  height:296mm;
  position:relative;
  z-index:2;
  background-image:url(${coverSurveyDataUrl});
  background-size:210mm 297mm;
  background-position:center top;
  background-repeat:no-repeat;
}
.proto-cover .cover-name{
  position:absolute;
  left:8mm;
  top:248mm;
  width:135mm;
  max-height:30mm;
  overflow:hidden;
  padding:1.5mm 2mm;
  background:rgba(255,255,255,.9);
  border-left:2pt solid #2E6DA4;
  border-radius:2pt;
  font-size:${coverNameFont};
  font-weight:800;
  line-height:1.12;
  color:#1E3A5F;
  word-break:break-word;
  overflow-wrap:anywhere;
  text-align:left;
}

/* Daftar Isi: halaman 2, menyatu dengan background. */
.proto-toc-page{
  position:relative;
  z-index:1;
  min-height:234mm;
  padding:8mm 0 2mm 12mm;
  break-after:page;
  page-break-after:always;
}
.proto-toc h2{
  margin:0 0 12pt;
  padding:0 0 8pt;
  font-size:17pt;
  font-weight:700;
  line-height:1.25;
  color:#1E3A5F;
  background:transparent;
  border:0;
  border-bottom:1.25pt solid #AFC4D8;
}
.proto-toc ol{list-style:none;margin:0;padding:0}
.proto-toc li{
  display:flex;
  justify-content:space-between;
  gap:10pt;
  margin:0;
  padding:6.5pt 0;
  font-size:11.5pt;
  line-height:1.45;
  color:#1A2332;
  border-bottom:1px solid #D7E3EF;
}
.proto-toc-label{flex:1}
.proto-toc-no{min-width:12mm;white-space:nowrap;color:#66788C}

/* Halaman isi. */
.proto-content{
  position:relative;
  z-index:1;
  padding:1mm 0 0 12mm;
}

/* Ringkasan awal: wajib ada, menyatu dengan background (tanpa card putih tebal). */
.summary{
  display:grid;
  grid-template-columns:repeat(4,1fr);
  gap:8pt;
  margin:0 0 10pt;
}
.sum-item{
  padding:4pt 2pt 5pt;
  border-bottom:1px solid #CBD9E8;
  break-inside:avoid;
}
.sum-item span{
  display:block;
  font-size:10pt;
  font-weight:600;
  letter-spacing:.2pt;
  text-transform:uppercase;
  color:#4F657B;
}
.sum-item b{
  display:block;
  margin-top:3pt;
  font-size:11.5pt;
  line-height:1.35;
  font-weight:700;
  color:#1E3A5F;
  word-break:break-word;
  overflow-wrap:anywhere;
}

.proto-content h2{
  margin:14pt 0 8pt;
  padding:0 0 6pt;
  font-size:14.5pt;
  font-weight:700;
  line-height:1.3;
  color:#1E3A5F;
  background:transparent;
  border:0;
  border-bottom:1.25pt solid #AFC4D8;
  break-after:avoid;
  page-break-after:avoid;
}
.proto-table{
  width:100%;
  border-collapse:collapse;
  margin:0 0 10pt;
  font-size:11.5pt;
  line-height:1.45;
  background:transparent;
}
.proto-table thead{display:table-header-group}
.proto-table tr{break-inside:avoid;page-break-inside:avoid}
.proto-table td,.proto-table th{
  border:1px solid #C7D6E5;
  padding:6pt 7pt;
  vertical-align:top;
  background:transparent;
}
.proto-table th{
  background:#E8F1F8;
  color:#1E3A5F;
  font-size:10.5pt;
  font-weight:700;
  text-align:left;
  border-color:#B8CCDF;
}
.proto-table td.k{
  width:32%;
  font-weight:600;
  color:#2D4A6B;
  border-right-color:#D7E3EF;
}
.proto-table tbody tr:nth-child(even) td{background:rgba(232,241,248,.35)}
.proto-multi td,.proto-multi th{font-size:11pt}
.proto-multi th{font-size:10.5pt}

.note{
  margin:8pt 0 0;
  padding:5pt 0 5pt 9pt;
  border-left:1.5pt solid #9FB8D0;
  font-size:11.5pt;
  line-height:1.5;
  color:#283747;
  break-inside:avoid;
}
`;

const html = `<!doctype html>
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <title>Prototype Layout Survey Aswata Revisi</title>
  <style>${css}</style>
</head>
<body>
  <section class="proto-cover"><div class="cover-name">${esc(tertanggung)}</div></section>
  ${tocPage}
  ${contentPage}
</body>
</html>`;

const htmlPath = path.join(outDir, 'Prototype_Layout_Survey_Aswata_Revisi.html');
const pdfPath = path.join(outDir, 'Prototype_Layout_Survey_Aswata_Revisi.pdf');
fs.writeFileSync(htmlPath, html);

await new Promise<void>((resolve, reject) => {
  const child = spawn(
    browser,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-pdf-header-footer',
      `--print-to-pdf=${pdfPath}`,
      `file:///${htmlPath.replaceAll('\\', '/')}`,
    ],
    { stdio: 'ignore' },
  );
  child.on('error', reject);
  child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`Edge exited ${code}`))));
});

console.log(`Prototype: ${pdfPath}`);
