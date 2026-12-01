/**
 * Kompresi foto di browser sebelum dikirim ke object storage (Backblaze B2).
 *
 * Alasan: batas upload server 5 MB per file dan kuota B2 gratis 10 GB.
 * Foto dari HP sering 4–12 MB; tanpa kompresi banyak foto ditolak 413 dan
 * storage cepat penuh. Kompresi di sini berarti:
 *   1. diperkecil maks. 2000 px pada sisi terpanjang (cukup untuk laporan A4),
 *   2. di-encode ulang sebagai JPEG kualitas 82%.
 *
 * File yang dilewatkan apa adanya:
 *   - bukan gambar (PDF, video, msds, ...),
 *   - animasi/vektor yang akan rusak kalau dikodekan ulang (GIF, SVG, HEIC),
 *   - sudah kecil (<= 300 KB) — kompresi hanya membuang kualitas,
 *   - gagal dibaca/di-encode — biarkan server yang menolak dengan pesan jelas.
 *
 * Nama file dasar dipertahankan (hanya ekstensi jadi .jpg) supaya penamaan
 * foto checklist ("8.1 - ...") dan riwayat upload tetap konsisten.
 */

/** Di bawah ukuran ini kompresi tidak menghemat apa-apa. */
const MIN_COMPRESS_BYTES = 300 * 1024;
/** Sisi terpanjang hasil kompresi. */
const MAX_DIMENSION = 2000;
const JPEG_QUALITY = 0.82;
/** Format yang tidak boleh dikodekan ulang. */
const SKIP_MIME = new Set(['image/gif', 'image/svg+xml', 'image/heic', 'image/heif']);

interface DecodedImage {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
  close: () => void;
}

/** Decode gambar ke objek yang bisa digambar ke canvas (EXIF orientation dihormati). */
async function decodeImage(file: File): Promise<DecodedImage | null> {
  // Jalur utama: createImageBitmap — memutar foto sesuai EXIF, jadi foto HP
  // tidak jadi miring setelah dikompresi.
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, width, height) => ctx.drawImage(bitmap, 0, 0, width, height),
        close: () => bitmap.close(),
      };
    } catch {
      // lanjut ke fallback <img> di bawah
    }
  }

  // Fallback: <img> + object URL (browser lama / format yang tidak didukung
  // createImageBitmap). URL baru direvoke setelah gambar selesai dipakai.
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, width, height) => ctx.drawImage(img, 0, 0, width, height),
      close: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    return null;
  }
}

/**
 * Kompres satu file gambar untuk upload. Mengembalikan File baru berukuran
 * lebih kecil, atau file asli bila kompresi tidak memberi manfaat.
 */
export async function compressImageForUpload(file: File): Promise<File> {
  if (file.size <= MIN_COMPRESS_BYTES) return file;
  if (!file.type.startsWith('image/') || SKIP_MIME.has(file.type)) return file;

  let decoded: DecodedImage | null = null;
  try {
    decoded = await decodeImage(file);
  } catch {
    return file; // lingkungan tanpa canvas/Image — biarkan server yang menolak
  }
  if (!decoded || decoded.width === 0 || decoded.height === 0) return file;

  try {
    const scale = Math.min(1, MAX_DIMENSION / Math.max(decoded.width, decoded.height));
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    decoded.draw(ctx, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
    );
    // Hasil lebih besar/kurang terkompresi → pakai file asli.
    if (!blob || blob.size >= file.size) return file;

    const base = file.name.replace(/\.[^.]+$/, '') || file.name;
    return new File([blob], `${base}.jpg`, {
      type: 'image/jpeg',
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  } finally {
    decoded.close();
  }
}
