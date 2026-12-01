import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..');
const outDir = path.resolve(root, '../Hasil_PDF_Uji/probe5');
fs.mkdirSync(outDir, { recursive: true });
const browser = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const bgPath = path.resolve(root, '../pdf-assest/Laporan Survey Risiko Properti-02.jpg.jpeg');
const bg = `data:image/jpeg;base64,${fs.readFileSync(bgPath).toString('base64')}`;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@page{
  size:A4;margin:32mm 14mm 18mm;
  @top-left{content:"";background-image:url('${bg}');background-size:210mm 297mm;background-position:0 0;background-repeat:no-repeat}
  @top-center{content:"";background-image:url('${bg}');background-size:210mm 297mm;background-position:-14mm 0;background-repeat:no-repeat}
  @top-right{content:"";background-image:url('${bg}');background-size:210mm 297mm;background-position:-196mm 0;background-repeat:no-repeat}
}
html,body{margin:0;padding:0;background-image:url('${bg}');background-size:210mm 297mm;background-position:-14mm -32mm;background-repeat:no-repeat;background-attachment:fixed}
.content{position:relative;font:10pt Arial}
.box{height:18mm;border:1px solid #333;margin-bottom:2mm;background:rgba(255,255,255,.85)}
</style></head><body><div class="content">${Array.from({length:12},(_,i)=>`<div class="box">BOX ${i+1}</div>`).join('')}</div></body></html>`;
const htmlPath = path.join(outDir, 'margin-bg.html');
const pdfPath = path.join(outDir, 'margin-bg.pdf');
fs.writeFileSync(htmlPath, html);
await new Promise((resolve, reject) => { const child=spawn(browser,['--headless=new','--disable-gpu','--no-pdf-header-footer',`--print-to-pdf=${pdfPath}`,`file:///${htmlPath.replaceAll('\\','/')}`],{stdio:'ignore'}); child.on('error',reject); child.on('exit',c=>c===0?resolve():reject(new Error(String(c)))); });
console.log(pdfPath);
