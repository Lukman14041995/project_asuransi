import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.resolve(root, '../Hasil_PDF_Uji');
fs.mkdirSync(outDir, { recursive: true });

const browser = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
if (!fs.existsSync(browser)) throw new Error(`Edge not found: ${browser}`);

const backgroundPath = path.resolve(root, '../pdf-assest/Laporan Survey Risiko Properti-02.jpg.jpeg');
const backgroundDataUrl = `data:image/jpeg;base64,${fs.readFileSync(backgroundPath).toString('base64')}`;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@page { size: A4; margin: 16mm 14mm 18mm; }
html,body { margin:0; padding:0; }
.bg { position:fixed; top:0; left:0; width:210mm; height:297mm; background-image:url('${backgroundDataUrl}'); background-size:210mm 297mm; background-position:top left; background-repeat:no-repeat; z-index:0; }
.content { position:relative; z-index:1; font:11pt Arial,sans-serif; padding-top:8mm; }
.box { margin:0 0 5mm; padding:3mm; border:1px solid rgba(0,0,0,.25); background:rgba(255,255,255,.65); }
h1 { font-size:18pt; margin:0 0 4mm; }
</style></head><body>
<div class="bg"></div><div class="content"><h1>Original background diagnostic</h1>
<div class="box">CONTENT AREA TOP</div><div class="box">ROW 1</div><div class="box">ROW 2</div>
</div></body></html>`;

const htmlPath = path.join(outDir, 'diagnostic-original-background.html');
const pdfPath = path.join(outDir, 'diagnostic-original-background.pdf');
fs.writeFileSync(htmlPath, html);

await new Promise((resolve, reject) => {
  const child = spawn(browser, [
    '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
    `--print-to-pdf=${pdfPath}`, `file:///${htmlPath.replaceAll('\\', '/')}`,
  ], { stdio: 'ignore', shell: false });
  child.on('error', reject);
  child.on('exit', (code) => code === 0 ? resolve() : reject(new Error(`Edge exited ${code}`)));
});
console.log(pdfPath);
