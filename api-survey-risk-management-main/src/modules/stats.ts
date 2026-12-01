import type { FastifyInstance } from 'fastify';
import { Role, SurveyStatus } from '@prisma/client';
import { prisma } from '../plugins/prisma';
import { authenticate, requireRole } from '../plugins/auth';
import { ok } from '../lib/http';
import { SURVEY_STATUSES } from '../shared/index.js';
import { surveyListWhere } from '../lib/survey-filter.js';

export async function statsRoutes(fastify: FastifyInstance) {
  fastify.get('/stats', { preHandler: [authenticate(), requireRole(Role.ADMIN, Role.UR)] }, async (request) => {
    const user = request.user!;
    const showGrade = user.role === Role.UR; // Admin tidak melihat Risk Grading
    const query = request.query as Record<string, string | undefined>;
    const where = surveyListWhere({ soCode: query.soCode, q: query.q });

    const [grouped, totalSurveys, surveys] = await Promise.all([
      prisma.survey.groupBy({ by: ['status'], where, _count: { _all: true } }),
      prisma.survey.count({ where }),
      prisma.survey.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          status: true,
          propertyId: true,
          property: { select: { name: true } },
          grade: { select: { totalScore: true, category: true } },
        },
      }),
    ]);

    // Total properti mengikuti filter yang sama dengan daftar survey.
    const totalProperties = new Set(surveys.map((s) => s.propertyId)).size;

    const statusCounts = grouped.reduce<Record<string, number>>((acc, g) => {
      acc[g.status] = g._count._all;
      return acc;
    }, {});

    const byStatus = SURVEY_STATUSES.map((s) => ({
      status: s as SurveyStatus,
      count: statusCounts[s] ?? 0,
    }));

    const latestPerProperty = new Map<string, (typeof surveys)[number]>();
    for (const s of surveys) {
      if (!latestPerProperty.has(s.propertyId)) latestPerProperty.set(s.propertyId, s);
    }
    const graded = showGrade ? [...latestPerProperty.values()].filter((s) => s.grade) : [];

    const distribution = { GOOD: 0, AVERAGE: 0, MARGINAL: 0, POOR: 0 };
    for (const s of graded) distribution[s.grade!.category]++;

    const highRisk = distribution.MARGINAL + distribution.POOR;
    const avgScore = graded.length
      ? Math.round(graded.reduce((sum, s) => sum + s.grade!.totalScore, 0) / graded.length)
      : null;

    const rankings = graded
      .slice()
      .sort((a, b) => a.grade!.totalScore - b.grade!.totalScore)
      .slice(0, 5)
      .map((s) => ({
        surveyId: s.id,
        propertyId: s.propertyId,
        name: s.property.name,
        score: s.grade!.totalScore,
        category: s.grade!.category,
        status: s.status,
      }));

    return ok({
      stats: {
        byStatus,
        totalSurveys,
        totalProperties,
        highRisk,
        avgScore,
        critical: distribution.POOR,
        distribution,
        rankings,
        showGrade,
      },
    });
  });
}
