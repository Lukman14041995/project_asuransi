import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { errorMessage } from '../lib/format';

// Akun trial untuk uji pembagian akses. Tombol hanya mengisi form — pengguna
// tetap menekan "Masuk" supaya alur login asli teruji.
// Hanya tampil saat development (`pnpm dev`) atau bila deployment uji coba
// secara eksplisit men-set VITE_SHOW_TRIAL_ACCOUNTS=true saat build. Di build
// production biasa, daftar ini (termasuk password) terbuang dari bundle —
// jangan sampai kredensial akun (termasuk Admin Trial) terpampang publik.
const SHOW_TRIAL_ACCOUNTS =
  import.meta.env.DEV || import.meta.env.VITE_SHOW_TRIAL_ACCOUNTS === 'true';
const TRIAL_ACCOUNTS = SHOW_TRIAL_ACCOUNTS
  ? [
      { label: 'Marketing 022', email: 'marketing.022@trial.local', password: 'trial123' },
      { label: 'Marketing 015', email: 'marketing.015@trial.local', password: 'trial123' },
      { label: 'UR (semua SO)', email: 'ur@trial.local', password: 'trial123' },
      { label: 'Admin Trial', email: 'admin.trial@trial.local', password: 'trial123' },
    ]
  : [];

function homeOf(role: string): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'UR') return '/admin/surveys';
  return '/surveys';
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(homeOf(user.role), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-700 to-slate-900 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center text-white">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 text-xl font-bold">A</div>
          <h1 className="text-2xl font-bold">SurveyRisK</h1>
          <p className="mt-1 text-sm text-white/70">Sistem Survey & Penilaian Risiko Property</p>
        </div>

        <form onSubmit={onSubmit} className="card space-y-4">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@perusahaan.com"
              autoComplete="username"
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </div>

          {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</div>}

          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? 'Masuk...' : 'Masuk'}
          </button>
        </form>

        {SHOW_TRIAL_ACCOUNTS && (
          <>
            <div className="mt-4 rounded-xl bg-white/10 p-3">
              <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-wide text-white/70">
                Quick Fill akun trial
              </p>
              <div className="grid grid-cols-2 gap-2">
                {TRIAL_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    className="rounded-lg bg-white/15 px-2 py-2 text-xs font-medium text-white transition-colors hover:bg-white/25"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.password);
                      setError('');
                    }}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-4 text-center text-xs text-white/50">
              Akun lama tetap tersedia: admin@survey.local · surveyor@survey.local
            </p>
          </>
        )}
      </div>
    </div>
  );
}
