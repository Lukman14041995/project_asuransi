import { describe, expect, it } from 'vitest';
import type { Survey } from '../api/types';
import {
  buildRiskGradingHtml,
  buildSurveyReportHtml,
  reportFileSuffix,
  surveyToReportInput,
} from './surveyReport';

/** Input penilaian yang menghasilkan total 38 (AVERAGE): 6+6+6+8+3+3+3+3. */
const GRADE_INPUTS = {
  mAnswers: { m1: 'yes', m2: 'yes', m3: 'yes', m4: 'yes', m7: 'no' },
  mKlaim: '0',
  mImprovement: '',
  mRekomendasi: '',
  cKelas: '6',
  cSandwich: 'no',
  cAcp: 'no',
  oHazard: '6a',
  pApar: 'good',
  pHidran: 'good',
  pDetektor: 'good',
  pSprinkler: 'good',
  pDamkar: '8',
  exKondisi: '3',
  nhGempa: 'avg',
  nhBanjir: 'avg',
  nhPetir: 'avg',
  lePemisah: '',
  leJmlBangunan: '1',
  tsi: 500000000,
  cLantai: 3,
  spJenis: 'pabrik',
  oHazardCat: 'mhr3',
};

function makeSurvey(propertyOverrides: Partial<Survey['property']> = {}): Survey {
  return {
    id: 's1',
    propertyId: 'p1',
    surveyorId: 'u1',
    status: 'APPROVED',
    surveyDate: '2026-10-15',
    notes: 'Deskripsi aktivitas utama: Pabrik karet\n\nCatatan akhir.',
    createdAt: '2026-10-15T08:00:00.000Z',
    updatedAt: '2026-10-15T08:00:00.000Z',
    property: {
      id: 'p1',
      name: 'PT Maju Jaya',
      address: 'Jl. Merdeka No. 1',
      ownerName: 'Budi Santoso',
      occupationId: 'o1',
      extraData: {
        merk: 'Maju Mart',
        kota: 'Jakarta Pusat',
        kodePos: '10110',
        gps: '-6.2,106.8',
        pelaksana: 'Andi Wijaya',
        marketing: 'Cabang Jakarta',
        pic: 'Sari',
        tsi: 500000000,
        jenisOkupansi: 'pabrik',
        general: { gu_pemilik: 'Budi Santoso' },
        special: { sp_produksi: 'Karet' },
        gradeInputs: GRADE_INPUTS,
        occupancyDesc: 'Pabrik karet',
        uploadNotes: 'Foto kondisi terkini',
        gempaZone: '3',
        lossRows: [
          { kategori: 'Kebakaran', tanggal: '2026-01-01', cause: 'Korsleting', amount: '10000000' },
        ],
        facilities: [{ nama: 'APAR', arah: 'Utara', jarak: '10' }],
        gradeNotes: { construction: 'Catatan konstruksi' },
      },
      ...propertyOverrides,
    },
    attachments: [
      {
        id: 'a1',
        surveyId: 's1',
        fileName: 'foto-depan.jpg',
        fileKey: 'uploads/foto-depan.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 2048,
        kind: 'photo',
        createdAt: '2026-10-15T08:00:00.000Z',
      },
    ],
  };
}

describe('reportFileSuffix', () => {
  it('menjadikan nama aman untuk nama file PDF', () => {
    expect(reportFileSuffix('PT Maju Jaya')).toBe('PT_Maju_Jaya');
    expect(reportFileSuffix('PT. Maju & Jaya!')).toBe('PT_Maju_Jaya');
    expect(reportFileSuffix('  1234  ')).toBe('1234');
  });

  it('fallback bila tidak ada karakter aman', () => {
    expect(reportFileSuffix('')).toBe('Tertanggung');
    expect(reportFileSuffix('///')).toBe('Tertanggung');
  });
});

describe('surveyToReportInput', () => {
  const input = surveyToReportInput(makeSurvey());

  it('mengambil identitas objek dari property & extraData', () => {
    expect(input.info.tertanggung).toBe('PT Maju Jaya');
    expect(input.info.merk).toBe('Maju Mart');
    expect(input.info.kota).toBe('Jakarta Pusat');
    expect(input.info.tsi).toBe('500000000');
    expect(input.info.surveyDate).toBe('2026-10-15');
    expect(input.info.pelaksana).toBe('Andi Wijaya');
  });

  it('membawa nama lampiran sesuai urutan upload', () => {
    expect(input.uploadNames).toEqual(['foto-depan.jpg']);
  });

  it('jenis okupansi & field khusus ikut terbawa', () => {
    expect(input.spJenis).toBe('pabrik');
    expect(input.special.sp_produksi).toBe('Karet');
    expect(input.general.gu_pemilik).toBe('Budi Santoso');
  });

  it('menghitung ulang skor dari gradeInputs tersimpan', () => {
    expect(input.result.total).toBe(6 + 6 + 6 + 8 + 3 + 6 + 3 + 3);
    expect(input.result.total).toBe(41);
    expect(input.result.category).toBe('AVERAGE');
    expect(input.result.scores.management).toBe(6);
    expect(input.result.scores.protection).toBe(8);
  });

  it('memetakan tabel loss & fasilitas', () => {
    expect(input.lossRows).toEqual([
      { kategori: 'Kebakaran', tanggal: '2026-01-01', cause: 'Korsleting', amount: '10000000' },
    ]);
    expect(input.facilities).toEqual([{ nama: 'APAR', arah: 'Utara', jarak: '10' }]);
  });

  it('menghapus prefix "Deskripsi aktivitas utama" dari catatan akhir', () => {
    expect(input.occupancyDesc).toBe('Pabrik karet');
    expect(input.finalNotes).toBe('Catatan akhir.');
  });

  it('extraData kosong/tidak lengkap tidak membuat crash', () => {
    const bare = makeSurvey({ extraData: null });
    const bareInput = surveyToReportInput(bare);
    expect(bareInput.info.tertanggung).toBe('PT Maju Jaya');
    expect(bareInput.uploadNames).toEqual(['foto-depan.jpg']);
    expect(bareInput.lossRows).toEqual([]);
    expect(bareInput.result.total).toBeGreaterThanOrEqual(0);
    expect(buildSurveyReportHtml(bareInput)).toContain('PT Maju Jaya');
  });

  it('tanpa tanggal survey memakai createdAt', () => {
    const noDate = makeSurvey();
    noDate.surveyDate = null;
    expect(surveyToReportInput(noDate).info.surveyDate).toBe('2026-10-15');
  });
});

describe('buildSurveyReportHtml', () => {
  const input = surveyToReportInput(makeSurvey());
  const html = buildSurveyReportHtml(input);

  it('berbentuk dokumen HTML lengkap', () => {
    expect(html.startsWith('<html')).toBe(true);
    expect(html.endsWith('</html>')).toBe(true);
    expect(html).toContain('<title>');
    expect(html).toContain('<style>');
  });

  it('memuat data objek, lampiran, dan format Rupiah TSI', () => {
    expect(html).toContain('PT Maju Jaya');
    expect(html).toContain('Jl. Merdeka No. 1');
    expect(html).toContain('foto-depan.jpg');
    expect(html).toContain('Rp 500,000,000');
    expect(html).toContain('Jakarta Pusat');
  });

  it('menandai isian kosong sebagai "Belum dijawab"', () => {
    // mRekomendasi, lePemisah, dan beberapa field GU sengaja kosong
    expect(html).toContain('Belum dijawab');
  });

  it('memakai cover dan background desain Aswata, dengan nama tertanggung dinamis', () => {
    expect(html).toContain('<section class="survey-cover">');
    expect(html).toContain('<div class="cover-name">PT Maju Jaya</div>');
    expect(html.match(/class="survey-cover"/g)?.length).toBe(1);
    expect(html.match(/data:image\/jpeg;base64/g)?.length).toBe(2);
    expect(html).toContain(':root{--survey-bg:url(data:image/jpeg;base64,');
    // Full-bleed: margin @page 0 tanpa size:A4 — halaman mengikuti kertas yang
    // dipilih sehingga latar fixed (diulang di tiap halaman) selalu memenuhinya.
    expect(html).toContain('@page{margin:0}');
    expect(html).not.toContain('@page{size:A4;margin:0}');
    expect(html).not.toContain('@top-left{');
    expect(html).not.toContain('@bottom-left{');
    expect(html).not.toContain('background-attachment:fixed');
    // Latar dua lapis: badan direntangkan 100%×100%, kop proporsional di atasnya;
    // dilebihkan 1mm tiap sisi agar pembulatan piksel tidak menyisakan garis putih.
    expect(html).toContain('.page-bg,.page-bg-head{position:fixed;top:-1mm;left:-1mm;width:calc(100% + 2mm)');
    expect(html).toContain('.page-bg{height:calc(100% + 2mm);background-size:100% 100%}');
    expect(html).toContain('.page-bg-head{aspect-ratio:210/32;background-size:100% auto}');
    expect(html).toContain('<div class="page-bg"></div><div class="page-bg-head"></div>');
    expect(html).toContain('.survey-cover{width:100%;height:100vh;');
    expect(html).toContain('.survey-cover:before{content:"";position:absolute;top:-1mm;left:-1mm;right:-1mm;bottom:-1mm;');
    // Ruang aman kop & kaki diulang per halaman lewat thead/tfoot bingkai.
    expect(html).toContain('<table class="page-frame"><thead><tr><td><div class="pf-top"></div>');
    expect(html).toContain('<tfoot><tr><td><div class="pf-bottom"></div>');
    expect(html).toContain('.page-frame>tbody>tr{break-inside:auto');
    expect(html).toContain('class="survey-body"');
    expect(html).not.toContain('class="print-background"');
    // Tidak ada kop/header generator yang menduplikasi logo pada background desain.
    expect(html).not.toContain('<header class="doc-head">');
    // Tanda tangan tidak dipakai.
    expect(html).not.toContain('Mengetahui');
  });

  it('Daftar Isi menjadi halaman tersendiri dan tidak memakai nomor perkiraan', () => {
    expect(html).toContain('<div class="toc-page">');
    expect(html).not.toContain('.toc-page{position:relative;z-index:1;min-height:240mm;padding:8mm 3mm 2mm;break-before:page');
    expect(html).toContain('break-after:page;page-break-after:always');
    expect(html.match(/class="toc-page-no"><\/span>/g)?.length).toBe(13);
    expect(html.indexOf('class="toc-page"')).toBeLessThan(html.indexOf('class="survey-body"'));
    expect(html).toContain('13. Lampiran Foto &amp; Dokumen');
  });

  it('menyatu dengan background: sel tabel semi-transparan dan header tabel diulang', () => {
    expect(html).not.toContain('background-color:rgba(255,255,255,');
    expect(html).toContain('.toc-page .toc{max-width:none;margin:0;background:transparent;border:0;padding:0}');
    expect(html).toContain('.toc-page .toc h2{font-size:16pt;font-weight:700;line-height:1.25;color:#1E3A5F');
    expect(html).toContain('.survey-body > *{position:relative;background:transparent');
    expect(html).toContain('.survey-body h2{background:transparent;border:0;border-bottom:1.25pt solid #1E3A5F');
    // Latar putih ada di sel, bukan <table>: latar tabel ikut terbawa ke ruang
    // kosong di dasar halaman saat baris tabel pindah halaman.
    expect(html).toContain('.survey-body table{width:100%;margin:4pt 0 8pt;border-collapse:collapse;background:transparent');
    expect(html).toContain('.survey-body td{font-size:9.5pt;font-weight:400;color:#1A2332;background:rgba(255,255,255,.82)}');
    expect(html).toContain('.survey-body th{background:#1E3A5F;color:#fff');
    expect(html).toContain('thead{display:table-header-group}');
    expect(html).toContain('<table><thead><tr><th>Kategori</th>');
    expect(html).toContain('</tr></thead><tbody>');
    expect(html).toContain('<table><thead><tr><th>Nama Fasilitas</th>');
    expect(buildRiskGradingHtml(input)).toContain('th{background:#1E3A5F;color:#fff');
  });

  it('kaki halaman: nama perusahaan fixed di dasar setiap halaman, tanpa nomor halaman', () => {
    expect(html).toContain('<div class="page-foot">PT Asuransi Wahana Tata</div>');
    expect(html).toContain('.page-foot{position:fixed;left:12mm;bottom:7.5mm');
    // Margin 0 → tidak ada kotak margin untuk counter(page).
    expect(html).not.toContain('counter(page)');
    expect(html).not.toContain('Halaman ');
    expect(html).not.toContain('doc-foot');
    // PDF Risk Grading tetap memakai nomor halaman di margin.
    expect(buildRiskGradingHtml(input)).toContain('@bottom-right{content:counter(page)');
  });

  it('tipografi isi konsisten dan label tabel lebar', () => {
    expect(html).toContain('.toc-page .toc li{display:flex;justify-content:space-between;gap:8pt;margin:0;padding:6pt 0;font-size:10.5pt');
    expect(html).toContain('.survey-body{position:relative;font-size:10pt;line-height:1.45');
    expect(html).toContain('.survey-body td.k{background:rgba(232,241,248,.9);width:38%;font-size:9.5pt;font-weight:600');
    expect(html).toContain('.survey-body .summary{display:grid;grid-template-columns:1fr 1.6fr 1fr 1.2fr');
    // Lampiran foto mulai di halaman baru dengan bingkai foto seragam.
    expect(html).toContain('<h2 id="sec-13" class="appendix-head">');
    expect(html).toContain('.survey-body .att img{display:block;width:100%;height:62mm');
    // Tidak ada zoom/transform yang menskalakan seluruh halaman.
    expect(html).not.toContain('transform:scale');
    expect(html).not.toContain('zoom:');
    // Cover tetap memakai font dinamisnya sendiri, bukan ukuran isi.
    expect(html).toContain('.survey-cover .cover-name{position:absolute;left:3.8%;top:83.5%;width:64%');
  });

  it('nama tertanggung panjang tetap ter-escape dan font cover menyesuaian', () => {
    const longInput = surveyToReportInput(makeSurvey({ name: 'PT Perusahaan Dagang Dan Jasa Konstruksi Nusantara Abadi Makmur Sejahtera Terminal' }));
    const longHtml = buildSurveyReportHtml(longInput);
    expect(longHtml).toContain('class="cover-name">PT Perusahaan Dagang Dan Jasa Konstruksi');
    expect(longHtml).toContain('left:3.8%;top:83.5%;width:64%;max-height:30mm');
    expect(longHtml).toContain('font-size:16pt');
    expect(html).toContain('font-size:20pt');
    expect(longHtml).not.toContain('<script>');
  });

  it('ikut mencetak bagian essay/catatan', () => {
    expect(html).toContain('Catatan konstruksi');
    expect(html).toContain('Catatan akhir.');
    expect(html).toContain('Foto kondisi terkini');
  });

  it('me-escape konten berbahaya dari data survei', () => {
    const evil = makeSurvey({ name: 'Mall <script>alert(1)</script>' });
    const evilHtml = buildSurveyReportHtml(surveyToReportInput(evil));
    expect(evilHtml).toContain('&lt;script&gt;');
    expect(evilHtml).not.toContain('<script>alert(1)</script>');
  });

  it('tidak menampilkan Risk Grading internal, termasuk nilai yang tersisip di field', () => {
    const graded = surveyToReportInput(makeSurvey());
    graded.occItem = { code: '1001', description: 'Pabrik umum', riskKey: 'mhr3', riskLabel: 'Medium High Risk 3', score: 6, rating: 'Average', sourceSheet: '' };
    graded.result = {
      total: 41,
      category: 'AVERAGE',
      scores: { management: 6, construction: 6, occupancy: 6, protection: 8, exposure: 3, natural_hazards: 6, other_perils: 3, loss_estimate: 3 },
      incompleteByItem: {},
    } as any;
    const out = buildSurveyReportHtml(graded);
    // Judul/hasil grading
    expect(out).not.toContain('Hasil Grading');
    expect(out).not.toContain('Risk Grading');
    expect(out).not.toContain('41 / 55');
    expect(out).not.toContain('41/55');
    // Nilai grading tersisip di field
    expect(out).not.toContain('Kategori Hazard Risk');
    expect(out).not.toContain('Medium High Risk 3');
    expect(out).not.toContain('Skor 6');
    expect(out).not.toContain('(Average)');
    expect(out.toLowerCase()).not.toContain('average · 41');
    // Informasi faktual tetap ada
    expect(out).toContain('1001 — Pabrik umum');
  });
});

describe('pratinjau lampiran di PDF', () => {
  it('gambar lampiran masuk grid pratinjau beserta label field asalnya', () => {
    const survey = makeSurvey();
    survey.attachments = [
      {
        ...survey.attachments![0],
        fileName: 'SD_foto_20261030_132500.jpg',
        downloadUrl: 'https://cdn.example.com/a.jpg?sig=x&y=1',
      },
    ];
    const html = buildSurveyReportHtml(surveyToReportInput(survey));
    expect(html).toContain('class="att-grid"');
    // URL di-escape supaya query string tidak merusak atribut
    expect(html).toContain('src="https://cdn.example.com/a.jpg?sig=x&amp;y=1"');
    expect(html).toContain('SD_foto_20261030_132500.jpg');
    // label field diparsing dari nama file
    expect(html).toContain('📷 Foto Bangunan');
  });

  it('tanpa URL pratinjau tidak ada grid', () => {
    const html = buildSurveyReportHtml(surveyToReportInput(makeSurvey()));
    // CSS selalu memuat kelas .att-grid — yang dicek adalah elemennya
    expect(html).not.toContain('<div class="att-grid">');
    expect(html).toContain('foto-depan.jpg');
  });

  it('section 13 menggabungkan lampiran: foto di grid, dokumen non-gambar di daftar, tanpa duplikasi nama foto', () => {
    const survey = makeSurvey();
    survey.attachments = [
      { ...survey.attachments![0], fileName: 'SD_foto_20261030_132500.jpg', downloadUrl: 'https://cdn.example.com/a.jpg?sig=x' },
      { ...survey.attachments![0], fileName: 'SD_site_layout_20261030_132500.pdf', mimeType: 'application/pdf', downloadUrl: 'https://cdn.example.com/a.pdf' },
    ];
    const html = buildSurveyReportHtml(surveyToReportInput(survey));
    expect(html).toContain('13. Lampiran Foto &amp; Dokumen');
    expect(html).toContain('<div class="att-grid">');
    expect(html).toContain('src="https://cdn.example.com/a.jpg?sig=x"');
    expect(html).toContain('Lampiran Dokumen');
    expect(html).toContain('SD_site_layout_20261030_132500.pdf');
    // Nama foto tampil di caption grid, bukan di daftar <li> dokumen berulang.
    expect(html).not.toContain('<li><b>📷 Foto Bangunan:</b> SD_foto_20261030_132500.jpg</li>');
  });

  it('dokumen non-gambar tidak ikut grid pratinjau', () => {
    const survey = makeSurvey();
    survey.attachments = [
      {
        ...survey.attachments![0],
        fileName: 'SD_site_layout_20261030_132500.pdf',
        mimeType: 'application/pdf',
        downloadUrl: 'https://cdn.example.com/a.pdf',
      },
    ];
    const input = surveyToReportInput(survey);
    expect(input.attachmentPreviews).toEqual({});
    const html = buildSurveyReportHtml(input);
    expect(html).not.toContain('<div class="att-grid">');
    // label field tetap tercantum pada daftar nama file
    expect(html).toContain('🗺️ General Site Layout');
  });

  it('label field dari input eksplisit (wizard) mengalahkan parsing nama', () => {
    const input = surveyToReportInput(makeSurvey());
    input.attachmentFields = { 'foto-depan.jpg': '📷 Foto Bangunan' };
    expect(buildSurveyReportHtml(input)).toContain('📷 Foto Bangunan');
  });
});

describe('buildRiskGradingHtml', () => {
  const input = surveyToReportInput(makeSurvey());
  const html = buildRiskGradingHtml(input);

  it('memuat judul, kategori, dan total skor', () => {
    expect(html).toContain('Risk Grading');
    expect(html).toContain('PT Maju Jaya');
    expect(html).toContain('AVERAGE');
    expect(html).toContain('41 / 55 poin');
  });

  it('PDF Risk Grading tidak terkena desain cover/background Survey Report', () => {
    expect(html).not.toContain('survey-cover');
    expect(html).not.toContain('survey-body');
    expect(html).toContain('<header class="doc-head">');
    expect(html).not.toContain('@page:first');
  });

  it('memuat tabel 8 item + TOTAL + skala penilaian', () => {
    expect(html).toContain('Management');
    expect(html).toContain('Construction');
    expect(html).toContain('Loss Estimate');
    expect(html).toContain('TOTAL');
    expect(html).toContain('Skala Penilaian');
    expect(html).toContain('46–55 poin = GOOD');
  });

  it('rating per item mengikuti skornya', () => {
    // management 6 → Average, construction 6 → Average, exposure 3 → Marginal
    expect(html).toContain('Average');
    expect(html).toContain('Marginal');
  });
});
