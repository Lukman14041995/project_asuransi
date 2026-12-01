/**
 * Definisi field langkah Upload Dokumen & pemetaan nama file → field asal.
 *
 * Dipakai bersama oleh SurveyorNewSurvey (wizard) dan AttachmentGrid (pratinjau
 * lampiran di halaman detail/review/laporan) supaya label tiap lampiran selalu
 * konsisten dengan field tempat file diunggah.
 *
 * Nama file yang dihasilkan wizard mengikuti pola:
 *   bucket   : SD_<key>_<YYYYMMDD_HHmmss>.<ext>   (lihat attachmentFileName)
 *   foto 8.x : <8.x>_foto_<YYYYMMDD_HHmmss>.<ext>
 * sehingga field asal bisa diparsing dari nama file tanpa kolom DB tambahan.
 */

// Bucket lampiran — 1:1 seksi Upload Dokumen pada prototipe HTML revisi terbaru
// ("Dokumen Legal & Pendukung" dihapus; Layout Proteksi Kebakaran, Form Hot
// Work Permit, dan MSDS ditambahkan — poin review #7).
export const UPLOAD_BUCKETS = [
  {
    key: 'foto',
    label: '📷 Foto Bangunan',
    fieldLabel: 'Tampak Depan, Samping, Dalam, dll.',
    hint: 'Bisa pilih beberapa foto sekaligus',
    accept: 'image/*',
    kind: 'photo' as const,
    multiple: true,
  },
  {
    key: 'site_layout',
    label: '🗺️ General Site Layout',
    fieldLabel: 'Upload general site layout / denah keseluruhan lokasi',
    hint: 'Contoh: site plan, denah bangunan, posisi area utama, akses masuk/keluar.',
    accept: 'image/*,.pdf,.doc,.docx',
    kind: 'document' as const,
    multiple: false,
  },
  {
    key: 'fire_layout',
    label: '🔥 Layout Proteksi Kebakaran',
    fieldLabel: 'Upload layout proteksi kebakaran',
    hint: 'Tunjukkan posisi APAR, hydrant, automatic fire detection system, sprinkler, dan proteksi lain yang tersedia.',
    accept: 'image/*,.pdf,.doc,.docx',
    kind: 'document' as const,
    multiple: false,
  },
  {
    key: 'hot_work',
    label: '📝 Form Hot Work Permit',
    fieldLabel: 'Upload form / contoh Hot Work Permit',
    hint: 'Dokumen izin kerja panas yang digunakan di lokasi, jika tersedia.',
    accept: 'image/*,.pdf,.doc,.docx',
    kind: 'document' as const,
    multiple: false,
  },
  {
    key: 'msds',
    label: '🧪 MSDS (UNTUK PABRIK DAN GUDANG KIMIA)',
    fieldLabel: 'Upload Material Safety Data Sheet (MSDS)',
    hint: 'Digunakan untuk okupansi Pabrik dan Gudang Kimia. Bisa unggah lebih dari satu dokumen.',
    accept: 'image/*,.pdf,.doc,.docx,.xls,.xlsx',
    kind: 'document' as const,
    multiple: true,
  },
] as const;

export type UploadBucketKey = (typeof UPLOAD_BUCKETS)[number]['key'];

/** Foto checklist Gudang Tembakau 8.1–8.4 (revisi prototipe). */
export const TB_PHOTO_FIELDS = [
  { key: 'tb81', prefix: '8.1', label: '8.1 — Foto jenis kemasan tembakau' },
  { key: 'tb82', prefix: '8.2', label: '8.2 — Foto ketinggian tumpukan' },
  { key: 'tb83', prefix: '8.3', label: '8.3 — Foto jarak antar tumpukan' },
  { key: 'tb84', prefix: '8.4', label: '8.4 — Foto kondisi ventilasi gudang' },
] as const;

export type TbPhotoKey = (typeof TB_PHOTO_FIELDS)[number]['key'];

/**
 * Field asal sebuah lampiran, diparsing dari nama filenya.
 * Mengembalikan null untuk file dengan nama lama (unggahan sebelum fitur
 * penamaan per-field) — tampilan cukup menampilkan nama file apa adanya.
 */
export function uploadFieldLabel(fileName: string): string | null {
  const name = (fileName ?? '').trim();

  // Pola baru: SD_<bucket>_<YYYYMMDD_HHmmss>[_n].<ext>
  const bucket = /^SD_([a-z0-9]+(?:_[a-z0-9]+)*)_?\d{8}_\d{6}(?:_\d+)?\.[a-z0-9]+$/i.exec(name);
  if (bucket) {
    const hit = UPLOAD_BUCKETS.find((b) => b.key === bucket[1]);
    if (hit) return hit.label;
  }

  // Pola baru foto checklist: 8.1_foto_<ts>.<ext> …
  const tb = /^(\d\.\d)_foto_?\d{8}_\d{6}(?:_\d+)?\.[a-z0-9]+$/i.exec(name);
  if (tb) {
    const hit = TB_PHOTO_FIELDS.find((f) => f.prefix === tb[1]);
    if (hit) return hit.label;
  }

  // Nama lama: "8.1 - foto.jpg" (penamaan sebelum revisi).
  const legacy = /^(\d\.\d)\s*-\s*/.exec(name);
  if (legacy) {
    const hit = TB_PHOTO_FIELDS.find((f) => f.prefix === legacy[1]);
    if (hit) return hit.label;
  }

  return null;
}
