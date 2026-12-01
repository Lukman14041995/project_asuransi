import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..');
const outDir = path.resolve(root, '../Hasil_PDF_Uji/probe6');
fs.mkdirSync(outDir, { recursive: true });
const browser = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const bgPath = path.resolve(root, '../pdf-assest/Laporan Survey Risiko Properti-02.jpg.jpeg');
const bg = `data:image/jpeg;base64,${fs.readFileSync(bgPath).toString('base64')}`;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
:root{--bg:url('${bg}')}
@page{
  size:A4;margin:32mm 14mm 18mm;
  @top-left{content:"";background-image:var(--bg);background-size:210mm 297mm;background-position:0 0;background-repeat:no-repeat}
  @top-center{content:"";background-image:var(--bg);background-size:210mm 297mm;background-position:-14mm 0;background-repeat:no-repeat}
}
html,body{margin:0;padding:0;background-image:var(--bg);background-size:210mm 297mm;background-position:-14mm -32mm;background-repeat:no-repeat;background-attachment:fixed}
</style></head><body><div style="height:10mm">x</div></body></html>`;
const htmlPath = path.join(outDir, 'var-margin.html');
const pdfPath = path.join(outDir, 'var-margin.pdf');
fs.writeFileSync(htmlPath, html);
await new Promise((resolve, reject) => { const child=spawn(browser,['--headless=new','--disable-gpu','--no-pdf-header-footer',`--print-to-pdf=${pdfPath}`,`file:///${htmlPath.replaceAll('\\','/')}`],{stdio:'ignore'}); child.on('error',reject); child.on('exit',c=>c===0?resolve():reject(new Error(String(c)))); });
console.log(pdfPath);
