/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL backend saat build production (lihat src/api/client.ts). */
  readonly VITE_API_URL?: string;
  /** 'true' = tampilkan tombol Quick Fill akun trial di halaman login (deployment uji coba). */
  readonly VITE_SHOW_TRIAL_ACCOUNTS?: string;
}
