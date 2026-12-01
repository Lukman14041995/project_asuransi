import type { FastifyInstance } from 'fastify';
import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../plugins/prisma';
import { authenticate, requireRole } from '../plugins/auth';
import { ok, AppError } from '../lib/http';
import type { AuthUser } from '../types';
import { canonicalSoCode } from '../shared/index.js';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
  role: z.nativeEnum(Role).optional(),
  // Marketing terikat satu SO; UR bisa beberapa SO (write scope).
  soCode: z.string().optional(),
  soCodes: z.array(z.string()).optional(),
});

async function soContext(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      soId: true,
      so: { select: { code: true } },
      urSo: { select: { soId: true } },
    },
  });
  return {
    soId: user?.soId ?? null,
    soCode: user?.so?.code ?? null,
    assignedSoIds: user?.urSo.map((a) => a.soId) ?? [],
  };
}

function publicUser(user: {
  id: string;
  email: string;
  name: string;
  role: Role;
}, ctx: Awaited<ReturnType<typeof soContext>>): AuthUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    soId: ctx.soId,
    soCode: ctx.soCode,
    assignedSoIds: ctx.assignedSoIds,
  };
}

async function activeSoByCode(code: string) {
  const canonical = canonicalSoCode(code);
  const so = await prisma.so.findFirst({
    where: { code: canonical, active: true },
    select: { id: true },
  });
  if (!so) throw new AppError(`SO dengan kode "${canonical}" tidak ditemukan atau tidak aktif`, 400);
  return so.id;
}

async function syncUrAssignments(userId: string, soIds: string[]) {
  await prisma.urSo.deleteMany({ where: { userId } });
  if (soIds.length > 0) {
    await prisma.urSo.createMany({
      data: soIds.map((soId) => ({ userId, soId })),
      skipDuplicates: true,
    });
  }
}

export async function authRoutes(fastify: FastifyInstance) {
  fastify.post('/auth/login', async (request, reply) => {
    const body = loginSchema.parse(request.body);

    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user) {
      throw new AppError('Email atau password salah', 401);
    }

    const valid = await bcrypt.compare(body.password, user.passwordHash);
    if (!valid) {
      throw new AppError('Email atau password salah', 401);
    }

    const ctx = await soContext(user.id);
    const payload = publicUser(user, ctx);
    const token = fastify.jwt.sign(payload);

    // Web & API di domain berbeda (cross-site) → cookie HARUS SameSite=None +
    // Secure di production, kalau tidak browser akan menolaknya. Di lokal (http)
    // pakai Lax. Lihat DEPLOY.md.
    const isProd = process.env.NODE_ENV === 'production';
    reply.setCookie(fastify.config.jwtCookieName, token, {
      httpOnly: true,
      sameSite: isProd ? 'none' : 'lax',
      secure: isProd,
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return ok({ user: payload });
  });

  fastify.post('/auth/register', { preHandler: [authenticate(), requireRole(Role.ADMIN)] }, async (request, _reply) => {
    const body = registerSchema.parse(request.body);

    const exists = await prisma.user.findUnique({ where: { email: body.email } });
    if (exists) {
      throw new AppError('Email sudah terdaftar', 409);
    }

    const role = body.role ?? Role.SURVEYOR;
    const passwordHash = await bcrypt.hash(body.password, 10);

    let soId: string | null = null;
    let urSoIds: string[] = [];

    if (role === Role.MARKETING) {
      if (!body.soCode) throw new AppError('Akun Marketing wajib memiliki SO', 400);
      soId = await activeSoByCode(body.soCode);
    } else if (role === Role.UR) {
      const codes = body.soCodes ?? (body.soCode ? [body.soCode] : []);
      if (codes.length === 0) throw new AppError('Akun UR wajib memiliki minimal satu SO penugasan', 400);
      urSoIds = [];
      for (const code of codes) {
        const id = await activeSoByCode(code);
        if (!urSoIds.includes(id)) urSoIds.push(id);
      }
    }

    const user = await prisma.user.create({
      data: {
        email: body.email,
        passwordHash,
        name: body.name,
        role,
        soId,
        urSo: { create: urSoIds.map((id) => ({ soId: id })) },
      },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });

    const ctx = await soContext(user.id);
    return ok({ user: publicUser(user, ctx) });
  });

  fastify.post('/auth/logout', async (_request, reply) => {
    reply.clearCookie(fastify.config.jwtCookieName, {
      path: '/',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      secure: process.env.NODE_ENV === 'production',
    });
    return ok({ message: 'Logged out' });
  });

  fastify.get('/auth/me', { preHandler: [authenticate()] }, async (request) => {
    const { id } = request.user!;
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new AppError('User tidak ditemukan', 404);

    const ctx = await soContext(user.id);
    return ok({ user: publicUser(user, ctx) });
  });
}

export { activeSoByCode, syncUrAssignments, soContext, publicUser };
