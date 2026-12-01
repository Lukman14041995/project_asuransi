import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.resolve(root, '../Hasil_PDF_Uji/probe8');
fs.mkdirSync(outDir, { recursive: true });
const browser = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@page{
  size:A4;margin:32mm 14mm 18mm 0;
  @top-left-corner{content:"";background:#FF0000}
  @top-left{content:"";background:#00FF00}
  @top-center{content:"";background:#0000FF}
  @top-right{content:"";background:#FFFF00}
  @top-right-corner{content:"";background:#FF00FF}
  @bottom-left-corner{content:"";background:#FF0000}
  @bottom-left{content:"";background:#00FF00}
  @bottom-center{content:"";background:#0000FF}
  @bottom-right{content:"";background:#FFFF00}
  @bottom-right-corner{content:"";background:#FF00FF}
}
html,body{margin:0;padding:0}
</style></head><body><div style="height:1mm"></div></body></html>`;
const htmlPath = path.join(outDir, 'map.html');
const pdfPath = path.join(outDir, 'map.pdf');
fs.writeFileSync(htmlPath, html);
await new Promise((resolve, reject) => {
  const c = spawn(browser, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${pdfPath}`, `file:///${htmlPath.replaceAll('\\', '/')}`], { stdio: 'ignore' });
  c.on('error', reject); c.on('exit', code => code === 0 ? resolve() : reject(new Error(String(code))));
});
console.log(pdfPath);
