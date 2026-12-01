import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..');
const outDir = path.resolve(root, '../Hasil_PDF_Uji/probe4');
fs.mkdirSync(outDir, { recursive: true });
const browser = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const bgPath = path.resolve(root, '../pdf-assest/Laporan Survey Risiko Properti-02.jpg.jpeg');
const bg = `data:image/jpeg;base64,${fs.readFileSync(bgPath).toString('base64')}`;
for (const m of [16,20,24,28,30,32]) {
  const name = `m${m}`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@page{size:A4;margin:${m}mm 14mm 18mm}
html,body{margin:0;padding:0}
.bg{position:fixed;left:-14mm;top:-${m}mm;width:210mm;height:297mm;background-image:url('${bg}');background-size:210mm 297mm;background-position:left top;background-repeat:no-repeat;z-index:0}
.content{position:relative;z-index:1;font:10pt Arial;padding-top:0}
.box{height:18mm;border:1px solid #333;margin-bottom:2mm;background:rgba(255,255,255,.85)}
</style></head><body><div class="bg"></div><div class="content">${Array.from({length:8},(_,i)=>`<div class="box">BOX ${i+1}</div>`).join('')}</div></body></html>`;
  const htmlPath = path.join(outDir, `${name}.html`);
  const pdfPath = path.join(outDir, `${name}.pdf`);
  fs.writeFileSync(htmlPath, html);
  await new Promise((resolve, reject) => { const child=spawn(browser,['--headless=new','--disable-gpu','--no-pdf-header-footer',`--print-to-pdf=${pdfPath}`,`file:///${htmlPath.replaceAll('\\','/')}`],{stdio:'ignore'}); child.on('error',reject); child.on('exit',c=>c===0?resolve():reject(new Error(`${name}: ${c}`))); });
  console.log(name);
}
