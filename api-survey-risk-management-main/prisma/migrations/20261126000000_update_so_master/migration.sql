-- Master SO resmi: 32 kode (trial-role-access).
-- Baris lama 022/015 DIPERT AHANKAN (id tidak berubah) agar User.soId,
-- UrSo.soId, dan Survey.soId tetap valid. Hanya kode/namenya yang disesuaikan.
UPDATE "So" SET "code" = '22', "name" = 'Jakarta Pondok Indah', "updatedAt" = CURRENT_TIMESTAMP WHERE "code" = '022';
UPDATE "So" SET "code" = '15', "name" = 'Jakarta Utama', "updatedAt" = CURRENT_TIMESTAMP WHERE "code" = '015';

-- Sisanya di-upsert: aman dijalankan ulang, tidak menghapus akun/survey.
INSERT INTO "So" ("id", "code", "name", "active", "createdAt", "updatedAt")
VALUES
  ('so-master-00',  '00',  'Kantor Pusat',         true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-01',  '01',  'Kalibesar',           true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-02',  '02',  'Semarang',            true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-03',  '03',  'Cirebon',             true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-04',  '04',  'Padang',              true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-05',  '05',  'Pontianak',           true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-06',  '06',  'Medan',               true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-08',  '08',  'Bandar Lampung',      true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-09',  '09',  'Surabaya',            true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-100', '100', 'Micro Insurance',     true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-11',  '11',  'Bandung',             true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-12',  '12',  'Denpasar',            true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-14',  '14',  'Palembang',           true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-15',  '15',  'Jakarta Utama',       true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-16',  '16',  'Ujung Pandang',       true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-17',  '17',  'Jakarta Senen',       true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-18',  '18',  'Surakarta',           true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-19',  '19',  'Malang',              true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-20',  '20',  'Batam',               true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-21',  '21',  'Jakarta Tanah Abang', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-22',  '22',  'Jakarta Pondok Indah',true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-23',  '23',  'Pekanbaru',           true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-24',  '24',  'Tangerang',           true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-25',  '25',  'Bekasi',              true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-26',  '26',  'Yogyakarta',          true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-27',  '27',  'Surabaya Jemursari',  true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-28',  '28',  'Jambi',               true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-29',  '29',  'Balikpapan',          true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-30',  '30',  'Manado',              true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-31',  '31',  'Banjarmasin',         true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-32',  '32',  'Jember',              true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('so-master-33',  '33',  'Bogor',               true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO UPDATE SET
  "name" = EXCLUDED."name",
  "active" = true,
  "updatedAt" = CURRENT_TIMESTAMP;
