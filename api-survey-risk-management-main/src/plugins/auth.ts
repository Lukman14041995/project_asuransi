import type { FastifyReply, FastifyRequest } from 'fastify';
import { Role } from '@prisma/client';
import type { AuthUser } from '../types';
import type { SurveyStatus } from '../shared/statuses.js';
import { AppError } from '../lib/http';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: AuthUser;
    user: AuthUser;
  }
}

export function authenticate(): (request: FastifyRequest, reply: FastifyReply) => Promise<void> {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch {
      return reply.code(401).send({ error: 'Unauthorized' });
    }
  };
}

export function requireRole(...roles: Role[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user || !roles.includes(request.user.role)) {
      return reply.code(403).send({ error: 'Forbidden' });
    }
  };
}

interface SurveyScope {
  surveyorId: string;
  soId?: string | null;
  submitted?: boolean;
  status?: SurveyStatus | string | null;
}

export function hasRole(user: AuthUser | undefined, ...roles: Role[]): boolean {
  return !!user && roles.includes(user.role);
}

/**
 * Baca detail survey.
 * - Admin: semua survey (tetapi grade/responses dibuang oleh sanitizeSurvey).
 * - Surveyor lama: miliknya sendiri (perilaku lama dipertahankan).
 * - Marketing: miliknya sendiri, termasuk yang sudah submit (read-only).
 * - UR: semua survey yang sudah submit, lintas SO.
 */
export function assertSurveyReadAccess(user: AuthUser, survey: SurveyScope): void {
  if (user.role === Role.ADMIN) return;
  if (user.role === Role.SURVEYOR || user.role === Role.MARKETING) {
    if (user.id === survey.surveyorId) return;
    throw new AppError('Anda tidak memiliki akses ke survei ini', 403);
  }
  if (user.role === Role.UR) {
    if (survey.submitted !== false) return;
    throw new AppError('Survey ini belum disubmit', 403);
  }
  throw new AppError('Anda tidak memiliki akses ke survei ini', 403);
}

/** Kompatibilitas dengan pemanggil lama. */
export function assertSurveyAccess(user: AuthUser, surveyorId: string): void {
  assertSurveyReadAccess(user, { surveyorId });
}

/**
 * Tulis/edit survey.
 * - Admin: semua (kelola keberjalanan web).
 * - Surveyor lama: miliknya sendiri.
 * - Marketing: HANYA miliknya yang belum submit (draft/REQUEST_REVISE).
 *   Lampiran memakai `assertSurveyAttachmentWriteAccess` di bawah.
 * - UR: survey submitted pada SO yang ditugaskan.
 */
export function assertSurveyWriteAccess(user: AuthUser, survey: SurveyScope): void {
  if (user.role === Role.ADMIN) return;
  if (user.role === Role.SURVEYOR) {
    if (user.id === survey.surveyorId) return;
    throw new AppError('Anda tidak memiliki akses ke survei ini', 403);
  }
  if (user.role === Role.MARKETING) {
    if (user.id === survey.surveyorId && survey.submitted === false) return;
    throw new AppError('Survey sudah disubmit dan bersifat read-only', 403);
  }
  if (user.role === Role.UR) {
    if (survey.submitted !== false && survey.soId && (user.assignedSoIds ?? []).includes(survey.soId)) return;
    throw new AppError('Anda hanya bisa menindaklanjuti SO yang ditugaskan', 403);
  }
  throw new AppError('Anda tidak memiliki akses ke survei ini', 403);
}

/**
 * Hak khusus lampiran. Berbeda dari `assertSurveyWriteAccess`: upload lampiran
 * adalah bagian dari proses kirim/revisi, jadi Marketing pemilik boleh mengunggah
 * pada survey sendiri setelah `POST /surveys` menandai `submitted = true`
 * (status ONBOARD), atau saat revisi (REQUEST_REVISE / REVISED).
 *
 * Data survey, status, dan Risk Grading TETAP mengikuti `assertSurveyWriteAccess`
 * — helper ini hanya dipakai endpoint attachments.
 */
const ATTACHMENT_EDIT_STATUSES: string[] = ['ONBOARD', 'REQUEST_REVISE', 'REVISED'];

export function assertSurveyAttachmentWriteAccess(user: AuthUser, survey: SurveyScope): void {
  if (user.role === Role.ADMIN) return;
  if (user.role === Role.SURVEYOR) {
    if (user.id === survey.surveyorId) return;
    throw new AppError('Anda tidak memiliki akses ke survei ini', 403);
  }
  if (user.role === Role.MARKETING) {
    const draft = survey.submitted === false;
    const inSubmitOrRevision = !!survey.status && ATTACHMENT_EDIT_STATUSES.includes(survey.status);
    if (user.id === survey.surveyorId && (draft || inSubmitOrRevision)) return;
    throw new AppError('Lampiran hanya bisa diunggah pada survei sendiri saat draft/kirim/revisi', 403);
  }
  if (user.role === Role.UR) {
    if (survey.submitted !== false && survey.soId && (user.assignedSoIds ?? []).includes(survey.soId)) return;
    throw new AppError('Anda hanya bisa mengakses SO yang ditugaskan', 403);
  }
  throw new AppError('Anda tidak memiliki akses ke survei ini', 403);
}

/** UR hanya boleh menulis pada SO yang ditugaskan; Admin boleh semua. */
export function assertSoWriteAccess(user: AuthUser, soId: string | null | undefined): void {
  if (user.role === Role.ADMIN) return;
  if (user.role === Role.UR && soId && (user.assignedSoIds ?? []).includes(soId)) return;
  throw new AppError('Anda hanya bisa mengakses SO yang ditugaskan', 403);
}

/**
 * Siapa boleh melihat Risk Grading / skor:
 * - Admin: TIDAK pernah.
 * - Marketing: hanya survey miliknya yang sudah submit.
 * - UR: semua survey submitted.
 * - Surveyor lama: miliknya sendiri (perilaku lama).
 */
export function canSeeGrade(user: AuthUser, survey: SurveyScope): boolean {
  if (user.role === Role.ADMIN) return false;
  if (user.role === Role.SURVEYOR || user.role === Role.MARKETING) {
    return user.id === survey.surveyorId && survey.submitted === true;
  }
  if (user.role === Role.UR) return survey.submitted === true;
  return false;
}

/** Buang skor resmi untuk role yang tidak berhak. Tidak mengubah data di DB. */
export function sanitizeSurvey<T extends Record<string, unknown>>(survey: T, user: AuthUser): T {
  if (canSeeGrade(user, survey as unknown as SurveyScope)) return survey;
  const copy = { ...survey } as Record<string, unknown>;
  delete copy.grade;
  delete copy.responses;
  return copy as T;
}
