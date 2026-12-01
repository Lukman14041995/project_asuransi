import { afterEach, describe, expect, it, vi } from 'vitest';
import { compressImageForUpload } from './compressImage';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('compressImageForUpload', () => {
  it('melewatkan file non-gambar apa adanya', async () => {
    const pdf = new File([new Uint8Array(2 * 1024 * 1024)], 'laporan.pdf', {
      type: 'application/pdf',
    });
    await expect(compressImageForUpload(pdf)).resolves.toBe(pdf);
  });

  it('melewatkan gambar kecil (<= 300 KB)', async () => {
    const photo = new File([new Uint8Array(200 * 1024)], 'kecil.jpg', { type: 'image/jpeg' });
    await expect(compressImageForUpload(photo)).resolves.toBe(photo);
  });

  it('melewatkan format yang tidak boleh dikodekan ulang (GIF)', async () => {
    const gif = new File([new Uint8Array(2 * 1024 * 1024)], 'anim.gif', { type: 'image/gif' });
    await expect(compressImageForUpload(gif)).resolves.toBe(gif);
  });

  it('mengembalikan file asli bila gambar tidak bisa dibaca/di-encode', async () => {
    // JPEG palsu (isi acak) — decode gagal, kompresi tidak boleh melempar error.
    const broken = new File([new Uint8Array(2 * 1024 * 1024)], 'rusak.jpg', {
      type: 'image/jpeg',
    });
    await expect(compressImageForUpload(broken)).resolves.toBe(broken);
  });

  it('mengecilkan foto besar (4000×3000 → 2000×1500) dan menyimpannya sebagai JPEG', async () => {
    const original = new File([new Uint8Array(800 * 1024)], 'foto.png', { type: 'image/png' });
    const close = vi.fn();
    const drawArgs: number[] = [];
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => ({ width: 4000, height: 3000, close })),
    );
    vi.stubGlobal('document', {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({
          drawImage: (_src: unknown, _x: number, _y: number, w: number, h: number) => {
            drawArgs.push(w, h);
          },
        }),
        toBlob: (cb: (blob: Blob | null) => void) =>
          cb(new Blob([new Uint8Array(100 * 1024)], { type: 'image/jpeg' })),
      }),
    });

    const out = await compressImageForUpload(original);

    expect(out.name).toBe('foto.jpg');
    expect(out.type).toBe('image/jpeg');
    expect(out.size).toBeLessThan(original.size);
    expect(drawArgs).toEqual([2000, 1500]);
    expect(close).toHaveBeenCalled();
  });

  it('mempertahankan file asli bila hasil kompresi lebih besar', async () => {
    const original = new File([new Uint8Array(400 * 1024)], 'foto.jpg', { type: 'image/jpeg' });
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => ({ width: 1000, height: 1000, close: vi.fn() })),
    );
    vi.stubGlobal('document', {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({ drawImage: () => undefined }),
        toBlob: (cb: (blob: Blob | null) => void) =>
          cb(new Blob([new Uint8Array(600 * 1024)], { type: 'image/jpeg' })),
      }),
    });

    await expect(compressImageForUpload(original)).resolves.toBe(original);
  });
});
