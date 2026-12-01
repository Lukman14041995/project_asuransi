import { Prisma } from '@prisma/client';
import { canonicalSoCode } from '../shared/index.js';

/**
 * Filter bersama untuk daftar survey dan statistik dashboard.
 * Pencarian mencakup tertanggung (ownerName), properti/merk, dan alamat risiko.
 */
export function surveyListWhere(input: {
  soCode?: string | null;
  q?: string | null;
  base?: Prisma.SurveyWhereInput;
}): Prisma.SurveyWhereInput {
  const soCode = canonicalSoCode(input.soCode?.trim());
  const q = input.q?.trim();

  return {
    ...input.base,
    ...(soCode ? { so: { code: soCode } } : {}),
    ...(q
      ? {
          OR: [
            { property: { ownerName: { contains: q, mode: 'insensitive' } } },
            { property: { name: { contains: q, mode: 'insensitive' } } },
            { property: { address: { contains: q, mode: 'insensitive' } } },
            { property: { extraData: { path: ['merk'], string_contains: q } } },
            { notes: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
}
