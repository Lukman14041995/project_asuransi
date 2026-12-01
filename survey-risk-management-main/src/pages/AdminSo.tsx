import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { Spinner } from '../components/Spinner';
import { errorMessage } from '../lib/format';
import { soLabel, type SoOption } from '../shared/so';

interface SoRow extends SoOption {
  id: string;
  active: boolean;
}

export function AdminSo() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [region, setRegion] = useState('');
  const [error, setError] = useState('');

  const { data: sos, isLoading } = useQuery({
    queryKey: ['admin-so'],
    queryFn: async () => (await api.get('/so', { params: { all: 'true' } })).data.data.sos as SoRow[],
  });

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-so'] }),
      queryClient.invalidateQueries({ queryKey: ['so'] }),
    ]);
  }

  const save = useMutation({
    mutationFn: async () => {
      const payload = { code, name, region: region || undefined };
      if (editingId) await api.patch(`/so/${editingId}`, payload);
      else await api.post('/so', payload);
    },
    onSuccess: async () => {
      setEditingId(null);
      setCode('');
      setName('');
      setRegion('');
      setError('');
      await refresh();
    },
    onError: (err) => setError(errorMessage(err)),
  });

  const toggle = useMutation({
    mutationFn: async (so: SoRow) => api.patch(`/so/${so.id}`, { active: !so.active }),
    onSuccess: refresh,
    onError: (err) => setError(errorMessage(err)),
  });

  function startEdit(so: SoRow) {
    setEditingId(so.id);
    setCode(so.code);
    setName(so.name);
    setRegion(so.region ?? '');
    setError('');
  }

  function cancelEdit() {
    setEditingId(null);
    setCode('');
    setName('');
    setRegion('');
    setError('');
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    save.mutate();
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-slate-800">Master SO / Cabang</h2>

      <form onSubmit={submit} className="card grid grid-cols-1 gap-3 sm:grid-cols-3">
        <input
          className="input"
          placeholder="Kode (mis. 22, 00)"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          required
        />
        <input
          className="input"
          placeholder="Nama SO (tanpa awalan SO)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          className="input"
          placeholder="Region (opsional)"
          value={region}
          onChange={(e) => setRegion(e.target.value)}
        />
        {error && <p className="text-sm text-red-600 sm:col-span-3">{error}</p>}
        <div className="flex gap-2 sm:col-span-3">
          <button className="btn-primary" disabled={save.isPending}>
            {save.isPending ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah SO'}
          </button>
          {editingId && (
            <button type="button" className="btn-secondary" onClick={cancelEdit}>
              Batal
            </button>
          )}
        </div>
      </form>

      {isLoading ? <Spinner /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b text-xs uppercase text-slate-400">
              <tr>
                <th className="py-2 pr-3">Kode</th>
                <th className="py-2 pr-3">Nama Tampilan</th>
                <th className="py-2 pr-3">Region</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(sos ?? []).map((so) => (
                <tr key={so.id} className={editingId === so.id ? 'bg-brand-50' : ''}>
                  <td className="py-2 pr-3 font-medium">{so.code}</td>
                  <td className="py-2 pr-3">{soLabel(so)}</td>
                  <td className="py-2 pr-3 text-slate-500">{so.region ?? '-'}</td>
                  <td className="py-2 pr-3">
                    <button
                      type="button"
                      className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600"
                      onClick={() => toggle.mutate(so)}
                    >
                      {so.active ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                  <td className="py-2">
                    <button
                      type="button"
                      className="text-xs font-medium text-brand-600 hover:underline"
                      onClick={() => startEdit(so)}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
