import type { Role } from '@prisma/client';
import type { config } from './config';

export type AuthConfig = typeof config;

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  // Akun Marketing terikat satu SO. Null untuk Admin / user lama.
  soId?: string | null;
  soCode?: string | null;
  // Daftar SO yang ditugaskan ke UR (write scope). UR tetap baca semua SO.
  assignedSoIds?: string[];
}