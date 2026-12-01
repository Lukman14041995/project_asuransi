import { describe, expect, it } from 'vitest';
import { Role } from '@prisma/client';
import type { AuthUser } from '../types';
import { assertSurveyAttachmentWriteAccess, assertSurveyWriteAccess } from './auth';

const ownerId = 'surveyor-1';
const survey = {
  surveyorId: ownerId,
  soId: 'so-22',
  submitted: true,
  status: 'ONBOARD',
};

const marketing: AuthUser = {
  id: ownerId,
  email: 'marketing@example.test',
  name: 'Marketing',
  role: Role.MARKETING,
  soId: 'so-22',
  soCode: '22',
};

describe('akses lampiran', () => {
  it('Marketing pemilik boleh upload setelah submit (ONBOARD)', () => {
    expect(() => assertSurveyAttachmentWriteAccess(marketing, survey)).not.toThrow();
  });

  it('data survey tetap read-only untuk Marketing setelah submit', () => {
    expect(() => assertSurveyWriteAccess(marketing, survey)).toThrowError(/read-only/);
  });

  it('Marketing pemilik boleh upload saat revisi', () => {
    expect(() => assertSurveyAttachmentWriteAccess(marketing, { ...survey, status: 'REQUEST_REVISE' })).not.toThrow();
    expect(() => assertSurveyAttachmentWriteAccess(marketing, { ...survey, status: 'REVISED' })).not.toThrow();
  });

  it('Marketing pemilik boleh upload pada draft', () => {
    expect(() => assertSurveyAttachmentWriteAccess(marketing, { ...survey, submitted: false, status: 'ONBOARD' })).not.toThrow();
  });

  it('Marketing tidak boleh upload survey orang lain atau status terminal', () => {
    expect(() => assertSurveyAttachmentWriteAccess(marketing, { ...survey, surveyorId: 'other' })).toThrowError(/403|draft\/kirim/);
    expect(() => assertSurveyAttachmentWriteAccess(marketing, { ...survey, status: 'APPROVED' })).toThrow();
    expect(() => assertSurveyAttachmentWriteAccess(marketing, { ...survey, status: 'REVIEW' })).toThrow();
  });

  it('Admin boleh semua; UR hanya SO ter-assign', () => {
    const admin: AuthUser = { id: 'admin', email: 'a@t.test', name: 'A', role: Role.ADMIN };
    const ur: AuthUser = {
      id: 'ur', email: 'ur@t.test', name: 'UR', role: Role.UR, assignedSoIds: ['so-22'],
    };
    expect(() => assertSurveyAttachmentWriteAccess(admin, survey)).not.toThrow();
    expect(() => assertSurveyAttachmentWriteAccess(ur, survey)).not.toThrow();
    expect(() => assertSurveyAttachmentWriteAccess({ ...ur, assignedSoIds: [] }, survey)).toThrow();
  });
});
