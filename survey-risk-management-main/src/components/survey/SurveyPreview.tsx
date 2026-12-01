import { useEffect, useMemo, useState } from 'react';
import {
  C_KELAS_OPTIONS,
  EX_KONDISI_OPTIONS,
  LE_JML_BANGUNAN_OPTIONS,
  LE_PEMISAH_OPTIONS,
  LOSS_KATEGORI_OPTIONS,
  M_CHECKLIST_ITEMS,
  M_IMPROVEMENT_OPTIONS,
  M_KLAIM_OPTIONS,
  M_REKOMENDASI_OPTIONS,
  NH_FLOOD_CRITERIA,
  NH_PETIR_OPTIONS,
  O_KIMIA_OPTIONS,
  P_APAR_OPTIONS,
  P_COMPONENT_OPTIONS,
  P_DAMKAR_OPTIONS,
  P_HIDRAN_OPTIONS,
} from '../../lib/gradeOptions';
import {
  ARAH_OPTIONS,
  DETEKTOR_DETAIL_FIELDS,
  GU_GROUPS,
  HIDRAN_DETAIL_FIELDS,
  OCC_BLOCKS,
  SPRINKLER_DETAIL_FIELDS,
  fieldValueLabel,
  isFieldVisible,
  type FieldDef,
} from '../../lib/surveyForm';
import { UPLOAD_BUCKETS, TB_PHOTO_FIELDS, type UploadBucketKey, type TbPhotoKey } from '../../lib/uploadFields';
import { formatRp } from '../../lib/format';
import type { OccBreakdownItem } from '../../lib/occBreakdown';
import { SectionCard, Divider } from './SectionCard';
import { TipBox } from './TipBox';

type GradeInputsDraft = {
  mAnswers: Record<string, string>;
  mChecklist: string[];
  mKlaim: string;
  mImprovement: string;
  mRekomendasi: string;
  cKelas: string;
  cSandwich: string;
  cAcp: string;
  cPenalti: boolean;
  cKetinggian: boolean;
  cJarak: boolean;
  cDinding: boolean;
  cAtap: boolean;
  cPondasi: boolean;
  cTiang: boolean;
  cLantai: boolean;
  cKusen: boolean;
  cCat: boolean;
  cWaterproof: boolean;
  cFasad: boolean;
  cMaterial: boolean;
  cRangkaAtap: boolean;
  cVoid: boolean;
  cLain: boolean;
  cNote: string;
  oHazard: string;
  oSpecial: string;
  oKimia: string;
  oAsbes: boolean;
  oB3: boolean;
  oConfine: boolean;
  oKetinggianKerja: boolean;
  oLifting: boolean;
  oHotWork: boolean;
  oDust: boolean;
  oNoise: boolean;
  oErgonomi: boolean;
  oNote: string;
  pApar: string;
  pHidran: string;
  pDetektor: string;
  pSprinkler: string;
  pDamkar: string;
  pNote: string;
  exKondisi: string;
  exNote: string;
  lePemisah: string;
  leJmlBangunan: string;
  leNote: string;
};

type UploadStatus = 'queued' | 'uploading' | 'uploaded' | 'failed';

const UPLOAD_STATUS_LABEL: Record<UploadStatus, { text: string; cls: string }> = {
  queued: { text: 'Belum terunggah', cls: 'text-amber-700 bg-amber-50 border-amber-200' },
  uploading: { text: 'Mengunggah…', cls: 'text-blue-700 bg-blue-50 border-blue-200' },
  uploaded: { text: 'Terkirim', cls: 'text-green-700 bg-green-50 border-green-200' },
  failed: { text: 'Gagal upload', cls: 'text-red-700 bg-red-50 border-red-200' },
};

function bucketFileKey(bucketKey: string, file: File) {
  return `${bucketKey}:${file.name}:${file.size}`;
}
function tbFileKey(fieldKey: string, file: File) {
  return `tb:${fieldKey}:${file.name}:${file.size}`;
}

export interface SurveyPreviewProps {
  info: {
    tertanggung: string;
    merk: string;
    alamat: string;
    kota: string;
    kodePos: string;
    gps: string;
    surveyDate: string;
    pelaksana: string;
    marketing: string;
    soCode: string;
    tsi: string;
    pic: string;
  };
  general: Record<string, string>;
  spJenis: string;
  special: Record<string, string>;
  uploads: Record<UploadBucketKey, File[]>;
  tbFotos: Record<TbPhotoKey, File[]>;
  upNotes: string;
  gi: GradeInputsDraft;
  gradeNotes: Record<string, string>;
  lossRows: Array<{ id: string; kategori: string; tanggal: string; cause: string; amount: string }>;
  claimRingkasan: string;
  facilities: Array<{ id: string; nama: string; arah: string; jarak: string }>;
  nhFlood: Record<string, string>;
  nhPetir: string;
  gempaZone: string;
  occItem: OccBreakdownItem | null;
  occupancyDesc: string;
  onBack: () => void;
  uploadStatus?: Record<string, UploadStatus>;
  uploadTargetId?: string | null;
}

const SECTIONS = [
  { id: 'pv-info', label: 'Informasi Umum' },
  { id: 'pv-umum', label: 'Survey Umum' },
  { id: 'pv-khusus', label: 'Khusus Okupansi' },
  { id: 'pv-management', label: 'Management' },
  { id: 'pv-construction', label: 'Construction' },
  { id: 'pv-occupancy', label: 'Occupancy' },
  { id: 'pv-protection', label: 'Protection' },
  { id: 'pv-exposure', label: 'Exposure' },
  { id: 'pv-nh', label: 'Natural Hazards' },
  { id: 'pv-loss', label: 'Loss Estimate' },
  { id: 'pv-upload', label: 'Upload & Lampiran' },
] as const;

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function ReadRow({ label, value }: { label: string; value?: string | null }) {
  const v = (value ?? '').trim();
  return (
    <div className="flex flex-col gap-0.5 border-b border-survey-g2/70 py-2 last:border-0 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-[12px] font-medium text-survey-g3 sm:w-[45%]">{label}</dt>
      <dd className="text-[13px] text-survey-dark sm:w-[55%] sm:text-right whitespace-pre-wrap break-words">
        {v || <span className="text-slate-300">—</span>}
      </dd>
    </div>
  );
}

function ReadFields({ fields, values }: { fields: FieldDef[]; values: Record<string, string> }) {
  const visible = fields.filter((f) => isFieldVisible(f, values));
  return (
    <div className="space-y-1">
      {visible.map((f) => {
        if (f.type === 'heading') {
          return (
            <div key={f.key} className="pt-3 pb-1 text-[12px] font-bold uppercase tracking-wide text-survey-navy">
              {f.label}
            </div>
          );
        }
        if (f.type === 'notice') {
          const tone = f.tone === 'danger' ? 'warn' : f.tone === 'warn' ? 'warn' : 'info';
          return (
            <TipBox key={f.key} tone={tone}>
              {f.label}
            </TipBox>
          );
        }
        const raw = (values[f.key] ?? '').trim();
        const display = raw ? fieldValueLabel(f, raw) : '';
        return <ReadRow key={f.key} label={f.label} value={display} />;
      })}
    </div>
  );
}

function choiceLabel(options: Array<{ value: string; label: string }>, value: string): string {
  const v = (value ?? '').trim();
  if (!v) return '';
  return options.find((o) => o.value === v)?.label ?? v;
}

function ynLabel(v: string) {
  if (v === 'yes' || v === 'ya') return 'Ya';
  if (v === 'no' || v === 'tidak') return 'Tidak';
  if (v === 'tidak_tahu') return 'Tidak Tahu';
  return v || '';
}

type UploadPreviewRow = {
  label: string;
  files: Array<{ file: File; key: string; status: UploadStatus; previewUrl: string | null }>;
};

export function SurveyPreview(props: SurveyPreviewProps) {
  const {
    info, general, spJenis, special, uploads, tbFotos, upNotes, gi, gradeNotes,
    lossRows, claimRingkasan, facilities, nhFlood, nhPetir, gempaZone, occItem, occupancyDesc, onBack,
    uploadStatus = {}, uploadTargetId = null,
  } = props;

  const spBlock = spJenis ? OCC_BLOCKS[spJenis] : undefined;
  const visibleSpecialFields = useMemo(
    () => (spBlock ? spBlock.fields.filter((f) => isFieldVisible(f, special)) : []),
    [spBlock, special],
  );

  const uploadRows = useMemo<UploadPreviewRow[]>(() => {
    const rows: UploadPreviewRow[] = [];
    const pushFiles = (label: string, files: File[], keyOf: (f: File) => string) => {
      if (!files.length) return;
      rows.push({
        label,
        files: files.map((file) => {
          const key = keyOf(file);
          const status = (uploadStatus[key] ?? 'queued') as UploadStatus;
          const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
          return { file, key, status, previewUrl };
        }),
      });
    };
    for (const meta of UPLOAD_BUCKETS) pushFiles(meta.label, uploads[meta.key] ?? [], (f) => bucketFileKey(meta.key, f));
    for (const meta of TB_PHOTO_FIELDS) pushFiles(meta.label, tbFotos[meta.key] ?? [], (f) => tbFileKey(meta.key, f));
    return rows;
  }, [uploads, tbFotos, uploadStatus]);

  useEffect(() => {
    return () => {
      for (const row of uploadRows) for (const f of row.files) if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    };
  }, [uploadRows]);

  const [lightbox, setLightbox] = useState<{ url: string; name: string } | null>(null);

  return (
    <div className="space-y-5" style={{ maxWidth: '980px', margin: '0 auto' }}>
      <div className="sticky top-2 z-20 rounded-xl border border-survey-g2 bg-white/95 p-3 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-survey-navy">Preview Seluruh Form (Read-only)</div>
            <div className="text-[11px] text-survey-g3">Periksa semua isian sebelum submit. Tidak mengubah status/data.</div>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg bg-survey-navy px-4 py-2 text-[13px] font-semibold text-white hover:bg-survey-navy2"
          >
            ← Kembali Edit
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => scrollTo(s.id)}
              className="rounded-full border border-survey-g2 bg-survey-g1 px-2.5 py-1 text-[11px] font-medium text-survey-dark hover:bg-survey-llblue"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div id="pv-info">
        <SectionCard icon="clipboard" title="Informasi Umum Survey" sub="Read-only">
          <dl className="space-y-0">
            <ReadRow label="Nama Tertanggung" value={info.tertanggung} />
            <ReadRow label="Nama Komersial / Merk" value={info.merk} />
            <ReadRow label="Alamat Risiko Lengkap" value={info.alamat} />
            <ReadRow label="Kabupaten / Kota" value={info.kota} />
            <ReadRow label="Kode Pos" value={info.kodePos} />
            <ReadRow label="Koordinat GPS" value={info.gps} />
            <ReadRow label="Tanggal Survey" value={info.surveyDate} />
            <ReadRow label="Pelaksana Survey" value={info.pelaksana} />
            <ReadRow label="Cabang / SO" value={info.marketing || info.soCode} />
            <ReadRow label="Nilai Pertanggungan / TSI (Rp)" value={info.tsi ? formatRp(info.tsi) : ''} />
            <ReadRow label="PIC di Lokasi" value={info.pic} />
          </dl>
        </SectionCard>
      </div>

      <div id="pv-umum">
        <SectionCard icon="compass" title="Survey Umum" sub="Read-only">
          {GU_GROUPS.map((group, i) => (
            <div key={group.title ?? i} className="space-y-2">
              {i > 0 && <Divider />}
              {group.title && <div className="text-[12px] font-bold uppercase tracking-wide text-survey-navy">{group.title}</div>}
              {group.tip && <TipBox>{group.tip}</TipBox>}
              <ReadFields fields={group.fields} values={general} />
            </div>
          ))}
        </SectionCard>
      </div>

      <div id="pv-khusus">
        <SectionCard icon="target" title="Survey Khusus Okupansi" sub="Read-only">
          <dl className="space-y-0">
            <ReadRow label="Kategori Okupansi" value={spBlock?.label ?? ''} />
            <ReadRow label="Deskripsi Aktivitas Utama" value={occupancyDesc} />
            <ReadRow label="Breakdown Okupansi ASWATA" value={occItem ? `${occItem.code} — ${occItem.description}` : ''} />
          </dl>
          {spBlock ? (
            <>
              <Divider />
              {spBlock.tip && <TipBox>{spBlock.tip}</TipBox>}
              <ReadFields fields={visibleSpecialFields} values={special} />
            </>
          ) : (
            <p className="text-sm text-slate-400">Belum ada kategori okupansi dipilih.</p>
          )}
        </SectionCard>
      </div>

      <div id="pv-management">
        <SectionCard icon="briefcase" title="Management" sub="Read-only">
          <dl className="space-y-0">
            {M_CHECKLIST_ITEMS.map((item) => (
              <ReadRow key={item.id} label={item.label} value={ynLabel(gi.mAnswers[item.id] ?? '')} />
            ))}
          </dl>
          <Divider />
          <dl className="space-y-0">
            <ReadRow label="Jumlah klaim dalam 5 tahun terakhir" value={choiceLabel(M_KLAIM_OPTIONS, gi.mKlaim)} />
            <ReadRow label="Risk improvement atas klaim sebelumnya" value={choiceLabel(M_IMPROVEMENT_OPTIONS, gi.mImprovement)} />
            <ReadRow label="> 50% rekomendasi Aswata telah dijalankan?" value={choiceLabel(M_REKOMENDASI_OPTIONS, gi.mRekomendasi)} />
            <ReadRow label="Ringkasan Kejadian & Tindak Lanjut" value={claimRingkasan} />
            <ReadRow label="Catatan Management" value={gradeNotes.management} />
          </dl>
          <div className="mt-3">
            <div className="text-[12px] font-bold uppercase tracking-wide text-survey-navy mb-2">Detail Kerugian / Klaim</div>
            {lossRows.length === 0 ? (
              <p className="text-sm text-slate-400">Tidak ada baris kerugian.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-[12px]">
                  <thead><tr className="border-b text-survey-g3"><th className="py-1 pr-2">Kategori</th><th className="py-1 pr-2">Date of Loss</th><th className="py-1 pr-2">Cause</th><th className="py-1">Amount</th></tr></thead>
                  <tbody>
                    {lossRows.map((r) => (
                      <tr key={r.id} className="border-b border-survey-g2/60">
                        <td className="py-1.5 pr-2">{choiceLabel(LOSS_KATEGORI_OPTIONS, r.kategori) || '—'}</td>
                        <td className="py-1.5 pr-2">{r.tanggal || '—'}</td>
                        <td className="py-1.5 pr-2">{r.cause || '—'}</td>
                        <td className="py-1.5">{r.amount ? formatRp(r.amount) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </SectionCard>
      </div>

      <div id="pv-construction">
        <SectionCard icon="construction" title="Construction" sub="Read-only">
          <dl className="space-y-0">
            <ReadRow label="Kelas Konstruksi Bangunan" value={choiceLabel(C_KELAS_OPTIONS, gi.cKelas)} />
            <ReadRow label="Jumlah Lantai" value={special.c_lantai ?? ''} />
            <ReadRow label="Luas Bangunan (m²)" value={special.c_luas ?? ''} />
            <ReadRow label="Tahun Dibangun" value={special.c_tahun ?? ''} />
            <ReadRow label="Combustible Sandwich Panel > 30% floor area?" value={gi.cSandwich === 'yes' ? 'Ya' : gi.cSandwich === 'no' ? 'Tidak' : ''} />
            <ReadRow label="Combustible ACP > 30% surface area?" value={gi.cAcp === 'yes' ? 'Ya' : gi.cAcp === 'no' ? 'Tidak' : ''} />
            <ReadRow label="Catatan Construction" value={gradeNotes.construction} />
          </dl>
        </SectionCard>
      </div>

      <div id="pv-occupancy">
        <SectionCard icon="factory" title="Occupancy" sub="Read-only">
          <dl className="space-y-0">
            <ReadRow label="Breakdown Okupasi ASWATA" value={occItem ? `${occItem.code} — ${occItem.description}` : ''} />
            <ReadRow label="Penyimpanan bahan kimia" value={choiceLabel(O_KIMIA_OPTIONS, gi.oKimia)} />
            <ReadRow label="Catatan Occupancy" value={gradeNotes.occupancy} />
          </dl>
        </SectionCard>
      </div>

      <div id="pv-protection">
        <SectionCard icon="flame" title="Protection" sub="Read-only">
          <dl className="space-y-0">
            <ReadRow label="APAR" value={choiceLabel(P_APAR_OPTIONS, gi.pApar)} />
            <ReadRow label="Hidran" value={choiceLabel(P_HIDRAN_OPTIONS, gi.pHidran)} />
            <ReadRow label="Detektor" value={choiceLabel(P_COMPONENT_OPTIONS, gi.pDetektor)} />
            <ReadRow label="Sprinkler" value={choiceLabel(P_COMPONENT_OPTIONS, gi.pSprinkler)} />
            <ReadRow label="Jarak Damkar" value={choiceLabel(P_DAMKAR_OPTIONS, gi.pDamkar)} />
          </dl>
          <Divider />
          <div className="text-[12px] font-bold uppercase tracking-wide text-survey-navy mb-1">Detail Proteksi</div>
          <ReadFields fields={HIDRAN_DETAIL_FIELDS} values={special} />
          <Divider />
          <ReadFields fields={DETEKTOR_DETAIL_FIELDS} values={special} />
          <Divider />
          <ReadFields fields={SPRINKLER_DETAIL_FIELDS} values={special} />
          <Divider />
          <ReadRow label="Catatan Protection" value={gradeNotes.protection} />
        </SectionCard>
      </div>

      <div id="pv-exposure">
        <SectionCard icon="target" title="Exposure" sub="Read-only">
          <dl className="space-y-0">
            <ReadRow label="Kondisi sekitar" value={choiceLabel(EX_KONDISI_OPTIONS, gi.exKondisi)} />
            <ReadRow label="Catatan Exposure" value={gradeNotes.exposure} />
          </dl>
          <div className="mt-3">
            <div className="text-[12px] font-bold uppercase tracking-wide text-survey-navy mb-2">Fasilitas Sekitar</div>
            {facilities.length === 0 ? (
              <p className="text-sm text-slate-400">Tidak ada fasilitas.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-[12px]">
                  <thead><tr className="border-b text-survey-g3"><th className="py-1 pr-2">Nama</th><th className="py-1 pr-2">Arah</th><th className="py-1">Jarak (m)</th></tr></thead>
                  <tbody>
                    {facilities.map((f) => (
                      <tr key={f.id} className="border-b border-survey-g2/60">
                        <td className="py-1.5 pr-2">{f.nama || '—'}</td>
                        <td className="py-1.5 pr-2">{choiceLabel(ARAH_OPTIONS, f.arah) || '—'}</td>
                        <td className="py-1.5">{f.jarak || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </SectionCard>
      </div>

      <div id="pv-nh">
        <SectionCard icon="volcano" title="Natural Hazards" sub="Read-only">
          <dl className="space-y-0">
            <ReadRow label="Zona Gempa OJK" value={gempaZone ? `Zona ${gempaZone}` : ''} />
            <ReadRow label="Penangkal Petir" value={choiceLabel(NH_PETIR_OPTIONS, nhPetir)} />
            <ReadRow label="Catatan Natural Hazards" value={gradeNotes.natural_hazard} />
          </dl>
          <div className="mt-3">
            <div className="text-[12px] font-bold uppercase tracking-wide text-survey-navy mb-2">Kriteria Banjir</div>
            <dl className="space-y-0">
              {NH_FLOOD_CRITERIA.map((c) => (
                <ReadRow key={c.key} label={c.label} value={ynLabel(nhFlood[c.key] ?? '')} />
              ))}
            </dl>
          </div>
        </SectionCard>
      </div>

      <div id="pv-loss">
        <SectionCard icon="coins" title="Loss Estimate" sub="Read-only">
          <dl className="space-y-0">
            <ReadRow label="Ada Pemisah Antar Bangunan" value={choiceLabel(LE_PEMISAH_OPTIONS, gi.lePemisah)} />
            <ReadRow label="Jumlah Bangunan" value={choiceLabel(LE_JML_BANGUNAN_OPTIONS, gi.leJmlBangunan)} />
            <ReadRow label="Other Perils — Ada risiko khusus lain?" value={special.op_ada === 'yes' ? 'Ada catatan khusus' : special.op_ada === 'no' ? 'Tidak ada catatan khusus' : ''} />
            <ReadRow label="Jika ada, jelaskan risiko khusus" value={gradeNotes.other_peril} />
            <ReadRow label="Catatan tambahan surveyor" value={gradeNotes.loss_estimate} />
          </dl>
        </SectionCard>
      </div>

      <div id="pv-upload">
        <SectionCard icon="paperclip" title="Upload & Lampiran Foto/Dokumen" sub="Read-only">
          {uploadRows.length === 0 ? (
            <p className="text-sm text-slate-400">Belum ada file dipilih.</p>
          ) : (
            <div className="space-y-4">
              {!uploadTargetId && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
                  File dipilih di form ini <b>belum tersimpan</b> ke Neon Object Storage Trial. File akan diunggah saat proses <b>Kirim Survei</b>.
                </div>
              )}
              {uploadRows.map((row) => (
                <div key={row.label} className="border-b border-survey-g2/70 pb-3 last:border-0 last:pb-0">
                  <div className="mb-2 text-[12px] font-semibold text-survey-navy">{row.label}</div>
                  <div className="space-y-2">
                    {row.files.map((f) => {
                      const st = UPLOAD_STATUS_LABEL[f.status] ?? UPLOAD_STATUS_LABEL.queued;
                      const isImage = f.file.type.startsWith('image/');
                      return (
                        <div key={f.key} className="flex items-start gap-3 rounded-lg border border-survey-g2 bg-white p-2">
                          {isImage && f.previewUrl ? (
                            <button
                              type="button"
                              onClick={() => setLightbox({ url: f.previewUrl as string, name: f.file.name })}
                              className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-md border border-survey-g2 bg-survey-g1"
                              title="Lihat ukuran penuh"
                            >
                              <img src={f.previewUrl} alt={f.file.name} className="h-full w-full object-cover" />
                              <span className="absolute inset-0 hidden items-center justify-center bg-black/35 text-[10px] font-semibold text-white group-hover:flex">Lihat</span>
                            </button>
                          ) : (
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md border border-survey-g2 bg-survey-g1 text-[10px] text-survey-g3">
                              FILE
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[13px] font-medium text-survey-dark" title={f.file.name}>{f.file.name}</div>
                            <div className="text-[11px] text-survey-g3">{(f.file.size / 1024).toFixed(0)} KB</div>
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>
                                {st.text}
                              </span>
                              {isImage && f.previewUrl && (
                                <button
                                  type="button"
                                  onClick={() => setLightbox({ url: f.previewUrl as string, name: f.file.name })}
                                  className="text-[11px] font-medium text-survey-blue underline underline-offset-2"
                                >
                                  Lihat ukuran penuh
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
          <Divider />
          <ReadRow label="Catatan Dokumen" value={upNotes} />
        </SectionCard>
      </div>


      <div className="flex justify-end">
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg bg-survey-navy px-5 py-3 text-[13px] font-semibold text-white hover:bg-survey-navy2"
        >
          ← Kembali Edit
        </button>
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau gambar ukuran penuh"
          onClick={() => setLightbox(null)}
        >
          <div className="max-h-full max-w-5xl overflow-auto rounded-xl bg-white p-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <div className="min-w-0 truncate text-[13px] font-semibold text-survey-dark" title={lightbox.name}>{lightbox.name}</div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="rounded-md border border-survey-g2 px-2 py-1 text-[12px] text-survey-g3 hover:bg-survey-g1"
              >
                Tutup
              </button>
            </div>
            <img src={lightbox.url} alt={lightbox.name} className="max-h-[75vh] w-auto max-w-full rounded-md object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
