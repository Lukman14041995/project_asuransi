import { describe, expect, it } from 'vitest';
import { UPLOAD_BUCKETS, uploadFieldLabel } from './uploadFields';

describe('uploadFieldLabel', () => {
  it('mengenali nama file bucket (SD_<field>_<timestamp>)', () => {
    expect(uploadFieldLabel('SD_foto_20261030_132500.jpg')).toBe('📷 Foto Bangunan');
    expect(uploadFieldLabel('SD_site_layout_20261030_132500.pdf')).toBe('🗺️ General Site Layout');
    expect(uploadFieldLabel('SD_fire_layout_20261030_132500.docx')).toBe(
      '🔥 Layout Proteksi Kebakaran',
    );
    expect(uploadFieldLabel('SD_hot_work_20261030_132500.jpg')).toBe('📝 Form Hot Work Permit');
    expect(uploadFieldLabel('SD_msds_20261030_132500.xlsx')).toBe(
      '🧪 MSDS (UNTUK PABRIK DAN GUDANG KIMIA)',
    );
  });

  it('suffix anti-tabrakan (_2) tetap terbaca', () => {
    expect(uploadFieldLabel('SD_foto_20261030_132500_2.jpg')).toBe('📷 Foto Bangunan');
  });

  it('mengenali foto checklist gudang tembakau', () => {
    expect(uploadFieldLabel('8.1_foto_20261030_132500.jpg')).toBe(
      '8.1 — Foto jenis kemasan tembakau',
    );
    expect(uploadFieldLabel('8.4_foto_20261030_132500.jpg')).toBe(
      '8.4 — Foto kondisi ventilasi gudang',
    );
  });

  it('format lama "8.1 - nama.jpg" tetap terbaca', () => {
    expect(uploadFieldLabel('8.2 - foto tumpukan.jpg')).toBe('8.2 — Foto ketinggian tumpukan');
  });

  it('nama file asli/tanpa pola → null (tanpa label)', () => {
    expect(uploadFieldLabel('foto-depan.jpg')).toBeNull();
    expect(uploadFieldLabel('IMG_1234.HEIC')).toBeNull();
    expect(uploadFieldLabel('')).toBeNull();
  });

  it('semua bucket punya label', () => {
    for (const b of UPLOAD_BUCKETS) {
      expect(uploadFieldLabel(`SD_${b.key}_20261030_132500.bin`)).toBe(b.label);
    }
  });
});
