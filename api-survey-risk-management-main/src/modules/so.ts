import type { FastifyInstance } from 'fastify';
import { Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../plugins/prisma';
import { authenticate, requireRole } from '../plugins/auth';
import { ok, AppError } from '../lib/http';
import { canonicalSoCode, sameSoCode } from '../shared/index.js';

const createSoSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  region: z.string().optional(),
  active: z.boolean().optional(),
});

const updateSoSchema = createSoSchema.partial();

/** Tolak kode yang secara numerik sama dengan SO lain (mis. 022 vs 22). */
async function assertCodeAvailable(code: string, exceptId?: string) {
  const all = await prisma.so.findMany({ select: { id: true, code: true } });
  const clash = all.find((s) => s.id !== exceptId && sameSoCode(s.code, code));
  if (clash) throw new AppError('Kode SO sudah terdaftar', 409);
}

/**
 * Master SO / cabang. GET dipakai semua role yang login; create/update hanya Admin.
 * Admin bisa meminta ?all=true untuk melihat SO nonaktif juga.
 */
export async function soRoutes(fastify: FastifyInstance) {
  fastify.get('/so', { preHandler: [authenticate()] }, async (request) => {
    const user = request.user!;
    const query = request.query as Record<string, string | undefined>;
    const includeInactive = user.role === Role.ADMIN && query.all === 'true';

    const sos = await prisma.so.findMany({
      where: includeInactive ? {} : { active: true },
      select: { id: true, code: true, name: true, region: true, active: true },
      orderBy: { code: 'asc' },
    });
    return ok({ sos });
  });

  fastify.post('/so', { preHandler: [authenticate(), requireRole(Role.ADMIN)] }, async (request, reply) => {
    const body = createSoSchema.parse(request.body);
    const code = canonicalSoCode(body.code);
    await assertCodeAvailable(code);

    const so = await prisma.so.create({
      data: {
        code,
        name: body.name.trim(),
        region: body.region?.trim() || null,
        active: body.active ?? true,
      },
      select: { id: true, code: true, name: true, region: true, active: true },
    });
    return reply.code(201).send(ok({ so }));
  });

  fastify.patch('/so/:id', { preHandler: [authenticate(), requireRole(Role.ADMIN)] }, async (request) => {
    const { id } = request.params as { id: string };
    const body = updateSoSchema.parse(request.body);

    const target = await prisma.so.findUnique({ where: { id } });
    if (!target) throw new AppError('SO tidak ditemukan', 404);

    const nextCode = body.code !== undefined ? canonicalSoCode(body.code) : target.code;
    if (nextCode !== target.code) await assertCodeAvailable(nextCode, id);

    const so = await prisma.so.update({
      where: { id },
      data: {
        code: nextCode,
        ...(body.name !== undefined ? { name: body.name.trim() } : {}),
        ...(body.region !== undefined ? { region: body.region.trim() || null } : {}),
        ...(body.active !== undefined ? { active: body.active } : {}),
      },
      select: { id: true, code: true, name: true, region: true, active: true },
    });
    return ok({ so });
  });
}
