import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..');
const outDir = path.resolve(root, '../Hasil_PDF_Uji/probe2');
fs.mkdirSync(outDir, { recursive: true });
const browser = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const bgPath = path.resolve(root, '../pdf-assest/Laporan Survey Risiko Properti-02.jpg.jpeg');
const bg = `data:image/jpeg;base64,${fs.readFileSync(bgPath).toString('base64')}`;
const cases = [
  { name: 'body-m32-fixed', marginTop: 32, sel: 'body', attach: 'fixed' },
  { name: 'html-m32-fixed', marginTop: 32, sel: 'html', attach: 'fixed' },
  { name: 'body-m0-fixed', marginTop: 0, sel: 'body', attach: 'fixed' },
  { name: 'body-m0-scroll', marginTop: 0, sel: 'body', attach: 'scroll' },
];
for (const c of cases) {
  const cssBg = `background-image:url('${bg}');background-size:210mm 297mm;background-position:top left;background-repeat:no-repeat;background-attachment:${c.attach}`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@page{size:A4;margin:${c.marginTop}mm 14mm 18mm}
html,body{margin:0;padding:0}
${c.sel}{${cssBg}}
.content{position:relative;font:10pt Arial}
.box{height:18mm;border:1px solid #333;margin-bottom:2mm;background:rgba(255,255,255,.85)}
</style></head><body><div class="content">${Array.from({length:16},(_,i)=>`<div class="box">BOX ${i+1}</div>`).join('')}</div></body></html>`;
  const htmlPath = path.join(outDir, `${c.name}.html`);
  const pdfPath = path.join(outDir, `${c.name}.pdf`);
  fs.writeFileSync(htmlPath, html);
  await new Promise((resolve, reject) => {
    const child = spawn(browser,['--headless=new','--disable-gpu','--no-pdf-header-footer',`--print-to-pdf=${pdfPath}`,`file:///${htmlPath.replaceAll('\\','/')}`],{stdio:'ignore'});
    child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(new Error(`${c.name}: ${code}`)));
  });
  console.log(c.name);
}
