/** Master Sales Office resmi (32 kode). Kode disimpan sebagai string —
 *  nol di depan pada kode seperti "00"/"01" tidak boleh dihapus. */
export interface SoMaster {
  code: string;
  name: string;
}

export const SO_MASTER: SoMaster[] = [
  { code: '00', name: 'Kantor Pusat' },
  { code: '01', name: 'Kalibesar' },
  { code: '02', name: 'Semarang' },
  { code: '03', name: 'Cirebon' },
  { code: '04', name: 'Padang' },
  { code: '05', name: 'Pontianak' },
  { code: '06', name: 'Medan' },
  { code: '08', name: 'Bandar Lampung' },
  { code: '09', name: 'Surabaya' },
  { code: '100', name: 'Micro Insurance' },
  { code: '11', name: 'Bandung' },
  { code: '12', name: 'Denpasar' },
  { code: '14', name: 'Palembang' },
  { code: '15', name: 'Jakarta Utama' },
  { code: '16', name: 'Ujung Pandang' },
  { code: '17', name: 'Jakarta Senen' },
  { code: '18', name: 'Surakarta' },
  { code: '19', name: 'Malang' },
  { code: '20', name: 'Batam' },
  { code: '21', name: 'Jakarta Tanah Abang' },
  { code: '22', name: 'Jakarta Pondok Indah' },
  { code: '23', name: 'Pekanbaru' },
  { code: '24', name: 'Tangerang' },
  { code: '25', name: 'Bekasi' },
  { code: '26', name: 'Yogyakarta' },
  { code: '27', name: 'Surabaya Jemursari' },
  { code: '28', name: 'Jambi' },
  { code: '29', name: 'Balikpapan' },
  { code: '30', name: 'Manado' },
  { code: '31', name: 'Banjarmasin' },
  { code: '32', name: 'Jember' },
  { code: '33', name: 'Bogor' },
];

/**
 * Alias demo lama → kode master resmi. Hanya dua kode ini yang dipetakan:
 * kode resmi 22/15 tidak memakai nol di depan, sedangkan akun lama memakai
 * 022/015. Tidak ada SO baru yang dibuat untuk alias ini.
 */
const LEGACY_SO_CODES: Record<string, string> = {
  '022': '22',
  '015': '15',
};

/** Terima input lama, kembalikan kode kanonik yang dipakai di database. */
export function canonicalSoCode(code: string | null | undefined): string {
  const trimmed = (code ?? '').trim();
  return LEGACY_SO_CODES[trimmed] ?? trimmed;
}

/** Bandingkan dua kode SO sebagai cabang yang sama (termasuk alias lama). */
export function sameSoCode(a: string, b: string): boolean {
  const ca = canonicalSoCode(a);
  const cb = canonicalSoCode(b);
  if (ca === cb) return true;
  const na = Number(ca);
  const nb = Number(cb);
  return Number.isFinite(na) && Number.isFinite(nb) && na === nb;
}
