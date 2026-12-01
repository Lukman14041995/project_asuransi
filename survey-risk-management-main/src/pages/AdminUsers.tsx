import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { Spinner } from '../components/Spinner';
import { errorMessage } from '../lib/format';
import { USER_ROLES, type UserRole } from '../shared';
import { useSoOptions } from '../api/useSoOptions';
import { SoMultiSelect, SoSelect } from '../components/SoSelect';
import { soLabel } from '../shared/so';

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  soId?: string | null;
  so?: { code: string; name: string } | null;
  assignedSos?: Array<{ code: string; name: string }>;
  surveyCount: number;
}

export function AdminUsers() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('MARKETING');
  const [soCode, setSoCode] = useState('');
  const [soCodes, setSoCodes] = useState<string[]>([]);
  const [error, setError] = useState('');
  const { options: sos } = useSoOptions();

  const { data: users, isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => (await api.get('/users')).data.data.users as AdminUser[],
  });

  const create = useMutation({
    mutationFn: async () => {
      await api.post('/auth/register', {
        email,
        name,
        password,
        role,
        ...(role === 'MARKETING' ? { soCode } : {}),
        ...(role === 'UR' ? { soCodes } : {}),
      });
    },
    onSuccess: async () => {
      setEmail('');
      setName('');
      setPassword('');
      setSoCode('');
      setSoCodes([]);
      setError('');
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => setError(errorMessage(err)),
  });

  const changeRole = useMutation({
    mutationFn: async ({ id, nextRole }: { id: string; nextRole: UserRole }) => {
      await api.patch(`/users/${id}`, { role: nextRole });
    },
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
    onError: (err) => setError(errorMessage(err)),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    create.mutate();
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-slate-800">Kelola Akun</h2>

      <form onSubmit={submit} className="card grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input className="input" placeholder="Nama" value={name} onChange={(e) => setName(e.target.value)} required />
        <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <select className="input" value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
          {USER_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        {role === 'MARKETING' && (
          <div className="sm:col-span-2">
            <SoSelect label="SO akun" options={sos} value={soCode} onChange={setSoCode} />
          </div>
        )}
        {role === 'UR' && (
          <div className="sm:col-span-2">
            <SoMultiSelect
              label="SO penugasan (boleh lebih dari satu)"
              options={sos}
              value={soCodes}
              onChange={setSoCodes}
              hint="UR tetap bisa membaca semua SO; penugasan ini hanya membatasi aksi tindak lanjut."
            />
          </div>
        )}
        {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}
        <button className="btn-primary sm:col-span-2" disabled={create.isPending}>
          {create.isPending ? 'Menyimpan...' : 'Tambah Akun'}
        </button>
      </form>

      {isLoading ? <Spinner /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b text-xs uppercase text-slate-400">
              <tr>
                <th className="py-2 pr-3">Nama</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">SO</th>
                <th className="py-2">Survey</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(users ?? []).map((u) => (
                <tr key={u.id}>
                  <td className="py-2 pr-3 font-medium">{u.name}</td>
                  <td className="py-2 pr-3 text-slate-500">{u.email}</td>
                  <td className="py-2 pr-3">
                    <select
                      className="input py-1"
                      value={u.role}
                      onChange={(e) => changeRole.mutate({ id: u.id, nextRole: e.target.value as UserRole })}
                    >
                      {USER_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </td>
                  <td className="py-2 pr-3 text-slate-500">
                    {u.so
                      ? soLabel(u.so)
                      : u.assignedSos?.length
                        ? u.assignedSos.map((s) => soLabel(s)).join(', ')
                        : '-'}
                  </td>
                  <td className="py-2">{u.surveyCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
