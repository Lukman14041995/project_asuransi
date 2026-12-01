import type { FastifyInstance } from 'fastify';
import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../plugins/prisma';
import { authenticate, requireRole } from '../plugins/auth';
import { ok, AppError } from '../lib/http';
import { activeSoByCode, publicUser, soContext, syncUrAssignments } from './auth';

// Pembaruan user oleh admin — semua field opsional; password dikirim hanya
// saat ganti password (min 6, sama dengan aturan register).
const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  role: z.nativeEnum(Role).optional(),
  password: z.string().min(6).optional(),
  // Marketing: satu SO. UR: beberapa SO penugasan.
  soCode: z.string().optional(),
  soCodes: z.array(z.string()).optional(),
});

export async function userRoutes(fastify: FastifyInstance) {
  /**
   * GET /users — daftar semua user (admin saja), termasuk SO dan penugasan UR.
   */
  fastify.get('/users', { preHandler: [authenticate(), requireRole(Role.ADMIN)] }, async () => {
    const users = await prisma.user.findMany({
      include: {
        so: { select: { id: true, code: true, name: true } },
        urSo: { include: { so: { select: { id: true, code: true, name: true } } } },
        _count: { select: { surveys: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return ok({
      users: users.map(({ _count, urSo, ...u }) => ({
        ...u,
        surveyCount: _count.surveys,
        assignedSos: urSo.map((a) => a.so),
      })),
    });
  });

  /**
   * PATCH /users/:id — ubah nama / email / role / password / penugasan SO.
   */
  fastify.patch('/users/:id', { preHandler: [authenticate(), requireRole(Role.ADMIN)] }, async (request) => {
    const { id } = request.params as { id: string };
    const body = updateUserSchema.parse(request.body);

    const target = await prisma.user.findUnique({
      where: { id },
      include: { urSo: { select: { soId: true } } },
    });
    if (!target) throw new AppError('User tidak ditemukan', 404);

    if (body.email && body.email !== target.email) {
      const exists = await prisma.user.findUnique({ where: { email: body.email } });
      if (exists) throw new AppError('Email sudah terdaftar', 409);
    }

    const nextRole = body.role ?? target.role;
    if (body.role && body.role !== target.role && target.role === Role.ADMIN) {
      const adminCount = await prisma.user.count({ where: { role: Role.ADMIN } });
      if (adminCount <= 1) {
        throw new AppError('Tidak bisa menurunkan role admin terakhir — buat admin lain dulu', 400);
      }
    }

    let nextSoId: string | null | undefined = undefined;
    if (nextRole === Role.MARKETING) {
      if (body.soCode) nextSoId = await activeSoByCode(body.soCode);
      else if (!target.soId) throw new AppError('Akun Marketing wajib memiliki SO', 400);
    }
    if (nextRole === Role.UR) {
      const codes = body.soCodes ?? (body.soCode ? [body.soCode] : []);
      if (codes.length === 0 && target.urSo.length === 0) {
        throw new AppError('Akun UR wajib memiliki minimal satu SO penugasan', 400);
      }
    }

    const data: {
      name?: string;
      email?: string;
      role?: Role;
      passwordHash?: string;
      soId?: string | null;
    } = {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.email !== undefined ? { email: body.email } : {}),
      ...(body.role !== undefined ? { role: body.role } : {}),
      ...(body.password ? { passwordHash: await bcrypt.hash(body.password, 10) } : {}),
      ...(nextSoId !== undefined ? { soId: nextSoId } : {}),
    };

    await prisma.user.update({ where: { id }, data });

    if (nextRole === Role.UR && body.soCodes) {
      const soIds: string[] = [];
      for (const code of body.soCodes) {
        const soId = await activeSoByCode(code);
        if (!soIds.includes(soId)) soIds.push(soId);
      }
      await syncUrAssignments(id, soIds);
    }
    if (nextRole !== Role.UR) {
      await prisma.urSo.deleteMany({ where: { userId: id } });
    }

    const updated = await prisma.user.findUnique({ where: { id } });
    if (!updated) throw new AppError('User tidak ditemukan', 404);
    const ctx = await soContext(id);
    return ok({ user: publicUser(updated, ctx) });
  });

  /**
   * DELETE /users/:id — admin saja. Pengaman sama seperti sebelumnya.
   */
  fastify.delete('/users/:id', { preHandler: [authenticate(), requireRole(Role.ADMIN)] }, async (request) => {
    const { id } = request.params as { id: string };

    if (id === request.user!.id) {
      throw new AppError('Tidak bisa menghapus akun sendiri', 400);
    }

    const target = await prisma.user.findUnique({
      where: { id },
      include: { _count: { select: { surveys: true } } },
    });
    if (!target) throw new AppError('User tidak ditemukan', 404);

    if (target._count.surveys > 0) {
      throw new AppError(
        `User masih memiliki ${target._count.surveys} survei — hapus atau transfer surveinya dulu sebelum menghapus akun`,
        400,
      );
    }

    if (target.role === Role.ADMIN) {
      const adminCount = await prisma.user.count({ where: { role: Role.ADMIN } });
      if (adminCount <= 1) {
        throw new AppError('Tidak bisa menghapus admin terakhir', 400);
      }
    }

    await prisma.user.delete({ where: { id } });
    return ok({ message: 'User dihapus' });
  });
}
