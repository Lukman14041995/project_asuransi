import path from 'node:path';
import { execFileSync } from 'node:child_process';

const pdfPath = process.argv[2];
if (!pdfPath) throw new Error('Usage: node render-pdf-pages.mjs <pdf> [outDir]');
const script = path.resolve(import.meta.dirname, 'render-pdf-pages.ps1');
const args = ['-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass', '-File', script, '-PdfPath', path.resolve(pdfPath)];
if (process.argv[3]) args.push('-OutDir', path.resolve(process.argv[3]));
const result = execFileSync('powershell.exe', args, { encoding: 'utf8' });
process.stdout.write(result);
