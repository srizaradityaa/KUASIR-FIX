# Operasi, cadangan, privasi (MS-10.4)

Status: **rancangan operasional; belum dijalankan** — butuh akses ke proyek Supabase berbayar dan Cloudflare R2 milik pemilik.

## 1. Cadangan harian ke R2 (BR-DAT-01)
- Proyek produksi wajib paket Supabase berbayar (backup harian/PITR; Tech_stack §11).
- Cadangan tambahan ke R2: tugas terjadwal di luar Supabase (mis. Cloudflare Worker cron) menjalankan `pg_dump` terenkripsi ke bucket R2 privat, simpan 30 hari. Kunci R2 hanya di rahasia Worker, tidak pernah di kode klien (TS-SEC-06, dijaga `packages/shared/secrets.test.mjs`).
- Latihan pemulihan (tiap kuartal): pulihkan cadangan ke proyek staging, naikkan `platform_state.restore_epoch` (BR-DAT-04), buka dua perangkat uji, pastikan perangkat mengirim ulang kejadian 60 hari dan angka laporan cocok.

## 2. Kebijakan privasi & masa simpan (usulan, perlu penasihat hukum/pajak — BR-DAT-03)
- Data yang disimpan: profil toko, anggota (nama, foto, PIN ter-hash), transaksi, pelanggan (nama, telepon), supplier.
- Admin tidak membaca transaksi kecuali pemilik menyalakan "Izinkan akses dukungan"; tiap akses tercatat (`audit_log`).
- Data tidak dihapus karena masa aktif habis (BR-TOK-05). Hapus akun hanya atas permintaan pemilik lewat admin setelah masa simpan pembukuan (usulan 10 tahun); pelanggan dapat dianonimkan (FR-PLG).
- Pemilik dapat mengekspor semua data kapan saja (Pengaturan > Data toko).

## 3. Pemantauan galat
- Rencana: Sentry (atau setara) pada klien dengan `dsn` publik, tanpa data transaksi; peringatan email ke operator. Belum terpasang.
- Sementara: Supabase Logs/Advisors diperiksa mingguan; `health_ping` untuk uptime.

## 4. Pengaturan yang harus dihidupkan operator
- Supabase Auth: *Leaked password protection* (dashboard).
- Notifikasi terjadwal: panggil `notify_scan`/`notify-dispatch` dari cron eksternal (tak ada `pg_cron`).
- Header keamanan: `apps/web/public/_headers` (CSP, HSTS, dll.) aktif otomatis di Cloudflare Pages.
