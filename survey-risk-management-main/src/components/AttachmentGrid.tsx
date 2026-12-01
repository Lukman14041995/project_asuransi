import type { SurveyAttachment } from '../api/types';
import { formatBytes } from '../lib/format';
import { uploadFieldLabel } from '../lib/uploadFields';

/**
 * Grid lampiran dengan pratinjau: gambar tampil sebagai thumbnail dan video
 * sebagai player kecil — diklik membuka file (presigned URL) di tab baru.
 * Dipakai di halaman detail survei, review admin, dan detail laporan admin.
 */
export function AttachmentGrid({
  attachments,
  colsClass = 'sm:grid-cols-3',
}: {
  attachments: SurveyAttachment[];
  colsClass?: string;
}) {
  return (
    <div className={`grid grid-cols-2 gap-3 ${colsClass}`}>
      {attachments.map((att) => {
        const isImage = att.mimeType.startsWith('image/');
        const isVideo = att.mimeType.startsWith('video/');
        const fieldLabel = uploadFieldLabel(att.fileName);
        return (
          <a
            key={att.id}
            href={att.downloadUrl ?? '#'}
            target="_blank"
            rel="noreferrer"
            className="flex flex-col overflow-hidden rounded-lg border border-slate-200 transition-colors hover:border-brand-500"
            title={`Buka ${att.fileName}`}
          >
            {att.downloadUrl && isImage && (
              <img
                src={att.downloadUrl}
                alt={att.fileName}
                loading="lazy"
                className="h-32 w-full border-b border-slate-100 bg-slate-100 object-cover"
              />
            )}
            {!isImage && isVideo && att.downloadUrl && (
              <video
                src={att.downloadUrl}
                preload="metadata"
                controls
                className="h-32 w-full border-b border-slate-100 bg-slate-950 object-cover"
              />
            )}
            {!isImage && !isVideo && (
              <div className="flex h-32 w-full items-center justify-center border-b border-slate-100 bg-slate-50 text-4xl">
                📄
              </div>
            )}
            <div className="flex flex-1 flex-col p-3">
              {fieldLabel && (
                <div className="mb-0.5 truncate text-[11px] font-semibold text-brand-600" title="Field tempat file diunggah">
                  {fieldLabel}
                </div>
              )}
              <div className="truncate text-sm font-medium text-slate-700">{att.fileName}</div>
              <div className="mt-1 text-xs text-slate-400">
                {att.kind} · {formatBytes(att.sizeBytes)}
              </div>
            </div>
          </a>
        );
      })}
    </div>
  );
}
