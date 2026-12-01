/** Opsi SO/cabang yang diambil dari endpoint `/so` (bukan hardcode).
 *  Nilai select memakai KODE karena stabil; tampilan memakai format resmi. */
export interface SoOption {
  code: string;
  name: string;
  region?: string | null;
  active?: boolean;
}

/** Format tampilan: SO Jakarta Pondok Indah (22). */
export function soLabel(so: Pick<SoOption, 'code' | 'name'>): string {
  const cleanName = so.name.replace(/^SO\s+/i, '').trim();
  return `SO ${cleanName} (${so.code})`;
}

/** Teks pencarian dropdown: kode atau nama sama-sama cocok. */
export function soMatches(so: Pick<SoOption, 'code' | 'name'>, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return so.code.toLowerCase().includes(q) || soLabel(so).toLowerCase().includes(q);
}
