import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { Survey } from '../api/types';
import { Spinner } from '../components/Spinner';
import { AttachmentGrid } from '../components/AttachmentGrid';

export function AdminReportDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['survey', id],
    queryFn: async () => {
      const res = await api.get(`/surveys/${id}`);
      return res.data.data.survey as Survey;
    },
    enabled: !!id,
  });

  const attachments = data?.attachments ?? [];

  return (
    <div className="space-y-4">
      <button type="button" className="btn-secondary" onClick={() => navigate('/admin/reports')}>
        ← Kembali ke Laporan
      </button>

      {isLoading ? (
        <Spinner />
      ) : (
        <>
          {/* Lampiran survei — pratinjau gambar/video, klik untuk unduh */}
          <div className="card">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
              Lampiran Survei{attachments.length > 0 ? ` (${attachments.length})` : ''}
            </h3>
            {attachments.length === 0 ? (
              <div className="text-sm text-slate-400">Survei ini tidak memiliki lampiran.</div>
            ) : (
              <AttachmentGrid attachments={attachments} />
            )}
          </div>

          <div className="card py-16 text-center">
            <p className="text-sm font-medium text-slate-600">Detail Laporan</p>
            <p className="mt-1 text-sm text-slate-400">
              Halaman detail laporan akan menyusul. ID: <code>{id}</code>
            </p>
          </div>
        </>
      )}
    </div>
  );
}
