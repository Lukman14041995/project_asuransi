import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { buildSurveyReportHtml, surveyToReportInput } from '../src/lib/surveyReport';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.resolve(root, '../Hasil_PDF_Uji');
fs.mkdirSync(outDir, { recursive: true });

const browser = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
if (!fs.existsSync(browser)) throw new Error(`Edge not found: ${browser}`);

const photoPath = path.resolve(root, '../pdf-assest/Laporan Survey Risiko Properti-01.jpg.jpeg');
const photoDataUrl = `data:image/jpeg;base64,${fs.readFileSync(photoPath).toString('base64')}`;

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

const photoName = 'SD_foto_bangunan_20261130_000001.jpg';
const docName = 'SD_site_layout_20261130_000002.pdf';

function makeSurvey(name: string) {
  return {
    id: 's1',
    propertyId: 'p1',
    surveyorId: 'u1',
    status: 'APPROVED',
    surveyDate: '2026-11-30',
    notes: 'Deskripsi aktivitas utama: Pabrik karet\n\nCatatan akhir.',
    createdAt: '2026-11-30T08:00:00.000Z',
    updatedAt: '2026-11-30T08:00:00.000Z',
    property: {
      id: 'p1',
      name,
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
        lossRows: Array.from({ length: 24 }, (_, i) => ({
          kategori: 'Kebakaran',
          tanggal: `2026-01-${String((i % 28) + 1).padStart(2, '0')}`,
          cause: `Sumber panas ke-${i + 1}`,
          amount: String(10_000_000 + i * 1_250_000),
        })),
        facilities: Array.from({ length: 14 }, (_, i) => ({
          nama: `Fasilitas ${i + 1}`,
          arah: ['Utara', 'Selatan', 'Timur', 'Barat'][i % 4],
          jarak: String(10 + i * 5),
        })),
        gradeNotes: { construction: 'Catatan konstruksi' },
      },
    },
    attachments: [
      { id: 'a1', surveyId: 's1', fileName: photoName, fileKey: 'uploads/foto.jpg', mimeType: 'image/jpeg', sizeBytes: 2048, kind: 'photo', createdAt: '2026-11-30T08:00:00.000Z', downloadUrl: photoDataUrl },
      { id: 'a2', surveyId: 's1', fileName: docName, fileKey: 'uploads/layout.pdf', mimeType: 'application/pdf', sizeBytes: 4096, kind: 'document', createdAt: '2026-11-30T08:00:00.000Z' },
    ],
  } as any;
}

async function render(name: string, insuredName: string, fileBase: string) {
  const input = surveyToReportInput(makeSurvey(insuredName));
  input.uploadNames = [photoName, docName];
  input.attachmentPreviews = { [photoName]: photoDataUrl };
  input.attachmentFields = { [photoName]: '📷 Foto Bangunan', [docName]: '🗺️ General Site Layout' };

  const html = buildSurveyReportHtml(input);
  const htmlPath = path.join(outDir, `${fileBase}.html`);
  const pdfPath = path.join(outDir, `${fileBase}.pdf`);
  fs.writeFileSync(htmlPath, html);

  await new Promise<void>((resolve, reject) => {
    const child = spawn(browser, [
      '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
      `--print-to-pdf=${pdfPath}`,
      `file:///${htmlPath.replaceAll('\\', '/')}`,
    ], { stdio: 'ignore' });
    child.on('error', reject);
    child.on('exit', (code) => code === 0 ? resolve() : reject(new Error(`Edge exited ${code} for ${name}`)));
  });
  console.log(`${name}: ${pdfPath}`);
}

await render('PT ABC', 'PT ABC', 'Survey_Report_PT_ABC_Akhir');
await render('PT DyStar', 'PT DyStar Colours Indonesia', 'Survey_Report_PT_DyStar_Akhir');
await render('Nama panjang', 'PT Perusahaan Dagang Dan Jasa Konstruksi Nusantara Abadi Makmur Sejahtera Terminal', 'Survey_Report_Nama_Panjang_Akhir');
