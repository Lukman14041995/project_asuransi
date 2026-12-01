import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..');
const outDir = path.resolve(root, '../Hasil_PDF_Uji/probe7');
fs.mkdirSync(outDir, { recursive: true });
const browser = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@page{size:A4;margin:32mm 0 18mm;@bottom-right{content:counter(page);font-size:12pt;color:#333;padding-right:10mm}}
html,body{margin:0;padding:0}
</style></head><body><div style="height:10mm">x</div></body></html>`;
const htmlPath = path.join(outDir, 'footer.html');
const pdfPath = path.join(outDir, 'footer.pdf');
fs.writeFileSync(htmlPath, html);
await new Promise((resolve,reject)=>{const c=spawn(browser,['--headless=new','--disable-gpu','--no-pdf-header-footer',`--print-to-pdf=${pdfPath}`,`file:///${htmlPath.replaceAll('\\','/')}`],{stdio:'ignore'});c.on('error',reject);c.on('exit',x=>x===0?resolve():reject(new Error(String(x))));});
console.log(pdfPath);
